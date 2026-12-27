# -*- coding: utf-8 -*-
"""三层资源裁决漏斗（D-6 定稿实现）。

仅用于缺失目标（洗版期强制 0 积分，不进入第 3 层）：
- 第 1 层（TTD 免费 0 分最优秒转）：115 免费 / Re0 免费 / 已解锁 0 分；不设 1080p 硬门槛（保护 480p/720p 老片）；
  仅当 MP 有高 ≥2 个分辨率大档的健康热种，或开启可选跨代快热种开关（seeders>=20 且 <=25GB）时才跳过渣版走第 2 层；
- 第 2 层（MP 免费站点最优）：按三尺合一选最优，同档热种优先；
- 第 3 层（TTD 付费性价比兜底，Re0/栖影同池；同档都付费优先栖影）：仅在缺失 + 无免费 + 无 MP（或 MP 超时失败）时触发：
  1) 刚播 <2h 新播集先观望 35 分钟（防付费抢跑白花分），老片/已播 >24h 0 延迟；
  2) 硬约束：points_known=True、0 < points <= 10、日预算充足；
  3) 若池内有 >=1080p 合法付费源则排除 <=720p 付费源（老片全池仅标清照常解锁）；
  4) 性价比公式 Score = Q(硬画质) - λ * (Points / 覆盖缺集数)，偏好模式：
     save(省分优先=5) / balanced(均衡=3, 默认) / quality(画质优先=1)；
  5) 面向界面/通知输出纯人话 decision_reason（绝不暴露 λ 等数学术语）。
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

from ..scoring.evaluator import (
    effective_points,
    hard_quality_score,
    is_re0_unknown_points,
    neutralized_pri_order,
    secondary_quality_tuple,
)
from ..scoring.origin import annotate_origin, health_tier
from ..scoring.paid_sources import paid_source_of, unknown_points_blocked
from ..scoring.quality import format_quality_text, normalize_quality

PREF_LAMBDA: Dict[str, float] = {
    "save": 5.0,
    "balanced": 3.0,
    "quality": 1.0,
}

PREF_LABELS: Dict[str, str] = {
    "save": "省分优先",
    "balanced": "均衡",
    "quality": "画质优先",
}

RES_TIERS = {2160: 4, 1080: 3, 720: 2, 576: 1, 480: 1, 0: 0}


def _rank_key_free(cand: Dict[str, Any]) -> Tuple[int, int, int, int, int, int, int, int, int]:
    pri = neutralized_pri_order(cand)
    pri_val = pri if pri is not None else -1
    sec = secondary_quality_tuple(cand)
    seeders = int(cand.get("seeders") or 0)
    size_b = normalize_quality(cand)["size_bytes"]
    # 2026-12-22 批次2：同档裁决 健康/H&R → 原站选站 → 做种（封顶防
    # 原站>=20不换口径由原站分保证）；画质维仍在最前，不被压。
    health = cand.get("_health_tier")
    if health is None:
        health = health_tier(cand)
    origin = int(cand.get("_origin_score") or 0)
    return (pri_val, sec[0], sec[1], sec[2], sec[3],
            int(health), origin, seeders, size_b)


def _should_skip_low_res_ttd_free(best_ttd_free: Dict[str, Any],
                                  best_mp: Optional[Dict[str, Any]],
                                  fast_hot_skip: bool) -> Tuple[bool, str]:
    """保护 480p/720p 老片无硬 1080p 门槛；仅在 MP 存在显著跨档健康热种时跳过渣版 TTD 免费。"""
    if not best_mp:
        return False, ""
    qt = normalize_quality(best_ttd_free)
    qm = normalize_quality(best_mp)
    t_tier = RES_TIERS.get(qt["res_num"], 0)
    m_tier = RES_TIERS.get(qm["res_num"], 0)
    seeders = int(best_mp.get("seeders") or 0)
    size_gb = qm["size_bytes"] / (1024 ** 3) if qm["size_bytes"] > 0 else 0.0

    # MP 高出至少 2 个分辨率大档且健康热种（如 4K vs 720p/480p 或 1080p vs 480p）
    if m_tier - t_tier >= 2 and seeders >= 5:
        return True, f"MP 站点有高出两档的热种（{qm['resolution']}，做种 {seeders}），跳过低清网盘源"

    # 可选开关（默认关）：MP 跨档快热种（seeders>=20 且 <=25GB）
    if fast_hot_skip and m_tier > t_tier and seeders >= 20 and (size_gb == 0 or size_gb <= 25.0):
        return True, f"MP 有跨档高速热种（{qm['resolution']}，做种 {seeders}），直走站点下载"

    return False, ""


def decide_missing_target(
    *,
    ttd_candidates: List[Dict[str, Any]],
    mp_candidates: List[Dict[str, Any]],
    missing_eps_count: int = 1,
    budget_remaining: Any = 100,
    max_single_points: int = 10,
    preference: str = "balanced",
    fast_hot_torrent_skip_free: bool = False,
    mp_exhausted: bool = False,
    aired_age_minutes: Optional[float] = None,
    new_ep_grace_minutes: int = 35,
    re0_unknown_points_as_free: bool = True,
) -> Dict[str, Any]:
    """三层漏斗裁决主入口，返回结构化决策字典（含人话 decision_reason）。"""
    pref = preference if preference in PREF_LAMBDA else "balanced"
    lam = PREF_LAMBDA[pref]
    single_cap = min(10, max(0, int(max_single_points)))
    # 2.6.88 栖影融合：每日预算按付费源分账。budget_remaining 可传
    # {re0: 剩余, hdhaven: 剩余}；传 int 时两源共用该值（兼容旧调用）。
    if isinstance(budget_remaining, dict):
        _rem_by_src = {str(k).lower(): max(0, int(v or 0))
                       for k, v in budget_remaining.items()}
        rem_budget = max(_rem_by_src.values(), default=0)
    else:
        _rem_by_src = {}
        rem_budget = max(0, int(budget_remaining or 0))

    def _rem_for(c: Dict[str, Any]) -> int:
        if not _rem_by_src:
            return rem_budget
        return _rem_by_src.get(paid_source_of(c) or "re0", rem_budget)

    # Re0 积分未知策略（默认按 0 分/免费尝试，并强制服务端 max_points=0 硬顶防误扣）
    legal_ttd = [
        c for c in (ttd_candidates or [])
        if isinstance(c, dict)
        and not is_re0_unknown_points(c, treat_as_free=re0_unknown_points_as_free)
        and not unknown_points_blocked(c, re0_unknown_as_free=re0_unknown_points_as_free)
    ]
    ttd_free = [
        c for c in legal_ttd
        if effective_points(c) == 0 or (re0_unknown_points_as_free and is_re0_unknown_points(c, treat_as_free=False))
    ]
    ttd_paid = [
        c for c in legal_ttd
        if not (re0_unknown_points_as_free and is_re0_unknown_points(c, treat_as_free=False))
        and 0 < effective_points(c) <= single_cap
        and effective_points(c) <= _rem_for(c)
    ]
    legal_mp = [c for c in (mp_candidates or []) if isinstance(c, dict)] if not mp_exhausted else []
    if legal_mp:
        annotate_origin(legal_mp)

    best_mp = max(legal_mp, key=_rank_key_free) if legal_mp else None
    best_ttd_free = max(ttd_free, key=_rank_key_free) if ttd_free else None

    # ---- 第 1 层：TTD 0 分免费最优秒转 ----
    if best_ttd_free is not None:
        skip_free, skip_reason = _should_skip_low_res_ttd_free(best_ttd_free, best_mp, fast_hot_torrent_skip_free)
        if not skip_free:
            qtxt = format_quality_text(best_ttd_free, compact=True)
            is_unk = is_re0_unknown_points(best_ttd_free, treat_as_free=False)
            tag = "已解锁 0 分" if best_ttd_free.get("is_unlocked") else ("免费尝试(0分封顶)" if is_unk else "免费 0 分")
            return {
                "action": "submit",
                "tier": 1,
                "channel": "ttd",
                "resource": best_ttd_free,
                "points": 0,
                "enforce_points_limit": True,
                "max_points": 0,
                "decision_reason": f"免费网盘最优秒转（{tag} · {qtxt}），入库后由 MP 免费洗版",
            }
        # 跳过渣版进入第 2 层
        qtxt_mp = format_quality_text(best_mp, compact=True)
        return {
            "action": "submit",
            "tier": 2,
            "channel": "mp",
            "resource": best_mp,
            "points": 0,
            "decision_reason": f"{skip_reason}（{qtxt_mp}）",
        }

    # ---- 第 2 层：MP 免费站点最优 ----
    if best_mp is not None:
        qtxt_mp = format_quality_text(best_mp, compact=True)
        site = str(best_mp.get("site_name") or "站点")
        return {
            "action": "submit",
            "tier": 2,
            "channel": "mp",
            "resource": best_mp,
            "points": 0,
            "decision_reason": f"优先免费站点下载（{site} · {qtxt_mp}，0 积分）",
        }

    # ---- 第 3 层：TTD 付费性价比兜底 ----
    if not ttd_paid:
        return {
            "action": "none",
            "tier": 0,
            "channel": None,
            "resource": None,
            "points": 0,
            "decision_reason": "MP 与网盘暂无可用资源（或超积分上限），已记入缺集候选",
        }

    # 新播集付费观望窗（刚播 <2h 且未满观望分钟数，防付费比免费源早发 15 分钟白花分）
    if aired_age_minutes is not None and 0 <= aired_age_minutes < 120 and aired_age_minutes < new_ep_grace_minutes:
        wait_left = int(max(1, round(new_ep_grace_minutes - aired_age_minutes)))
        return {
            "action": "wait_grace",
            "tier": 3,
            "channel": None,
            "resource": None,
            "points": 0,
            "decision_reason": f"新播集刚更新，先观望约 {wait_left} 分钟等待免费源，暂不花积分",
        }

    # 若池内存在 >=1080p 合法付费源，则排除 <=720p 付费源（老片全池仅标清时自动保留！）
    has_hd_paid = any(normalize_quality(c)["res_num"] >= 1080 for c in ttd_paid)
    paid_pool = [c for c in ttd_paid if normalize_quality(c)["res_num"] >= 1080] if has_hd_paid else ttd_paid

    def _score_paid(c: Dict[str, Any]) -> Tuple[float, float, int]:
        pts = effective_points(c)
        covers = c.get("covers")
        cov_n = len(covers) if isinstance(covers, list) and len(covers) > 0 else max(1, int(missing_eps_count or 1))
        per_ep_pts = pts / float(cov_n)
        q_score = hard_quality_score(c)
        total = q_score - lam * per_ep_pts
        return (total, q_score, -pts)

    # 2.6.88 哥哥定：同档都付费不论价差优先栖影（单项/每日上限内；
    # 超限的栖影已在 paid_pool 过滤掉，自然落回 Re0）。
    # 档位 = pri + 副尺四维（片源/动态/分辨率/高码）。实现：先按档
    # 分组、档内栖影优先（同源再比性价比），各档胜者之间仍按原
    # 性价比分数裁决——跨档均衡/省分偏好不变，栖影不压画质，
    # 也不把档位变成绝对优先（均衡档 6 分 4K DV 仍胜 10 分 HQ）。
    def _tier_of(c: Dict[str, Any]):
        pri = neutralized_pri_order(c)
        return (pri if pri is not None else -1,) + secondary_quality_tuple(c)

    _tier_winners: Dict[Any, Dict[str, Any]] = {}
    for _c in paid_pool:
        _t = _tier_of(_c)
        _cur = _tier_winners.get(_t)
        if _cur is None:
            _tier_winners[_t] = _c
            continue
        _h_new = paid_source_of(_c) == "hdhaven"
        _h_cur = paid_source_of(_cur) == "hdhaven"
        if _h_new != _h_cur:
            if _h_new:
                _tier_winners[_t] = _c
        elif _score_paid(_c) > _score_paid(_cur):
            _tier_winners[_t] = _c
    best_paid = max(_tier_winners.values(), key=_score_paid)
    best_total, best_q, _ = _score_paid(best_paid)
    pts = effective_points(best_paid)
    covers = best_paid.get("covers")
    cov_n = len(covers) if isinstance(covers, list) and len(covers) > 0 else max(1, int(missing_eps_count or 1))
    qtxt = format_quality_text(best_paid, compact=True)
    cost_note = f"{pts}分/{cov_n}集" if cov_n > 1 else f"{pts}分"
    prefix = "MP 下载超时兜底" if mp_exhausted else "无免费源兜底解锁"
    return {
        "action": "submit",
        "tier": 3,
        "channel": "ttd",
        "resource": best_paid,
        "points": pts,
        "score": round(best_total, 2),
        "hard_quality": round(best_q, 2),
        "decision_reason": f"{prefix}（{PREF_LABELS[pref]} · {qtxt} · {cost_note}）",
    }
