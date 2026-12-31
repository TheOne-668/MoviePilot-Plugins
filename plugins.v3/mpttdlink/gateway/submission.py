# -*- coding: utf-8 -*-
"""统一任务提交网关（SubmissionGateway，Phase 2B）。

职责：
1. 接收 MP `ChainEventType.ResourceDownload`（priority=100，早于 SAP priority=9999），
   在活跃认领冲突时通过 `event_data.cancel = True` 阻断重复下载；
2. 对外提供 `handle_external_claim` / `handle_external_claim_confirm` / `handle_external_claim_release`，
   供 `ttd-toolbox re0_gate` 等外部通道与 MpTtdLink 共用同一份 `mpttd_v2_claims` + `mpttd_v2_points_ledger`；
3. 支持 `mode = "off" | "shadow" | "active"` 灰度开关，确保零风险切流与一键回切。
"""
from __future__ import annotations

import hashlib
from typing import Any, Callable, Dict, List, Optional, Tuple

from ..ledger.budget import PointsBudgetLedger
from ..ledger.claims import ClaimLedger, make_claim_key
from ..scoring.evaluator import effective_points, is_re0_unknown_points
from ..scoring.paid_sources import paid_label, paid_source_of, unknown_points_blocked


def _hash_fingerprint(raw: str) -> str:
    s = str(raw or "").strip()
    if not s:
        return ""
    if len(s) <= 64 and "://" not in s and "?" not in s:
        return s
    return "sha256:" + hashlib.sha256(s.encode("utf-8")).hexdigest()[:32]


class SubmissionGateway:
    """跨 MP、MpTtdLink 与 ttd-toolbox 的统一原子认领与预算协调网关。"""

    def __init__(
        self,
        claim_ledger: ClaimLedger,
        budget_ledger: PointsBudgetLedger,
        *,
        is_sub_actionable_fn: Optional[Callable[[Any, str], Tuple[bool, str]]] = None,
        daily_cap_fn: Optional[Callable[[], int]] = None,
        daily_cap_by_source_fn: Optional[Callable[[str], int]] = None,
        re0_unknown_points_as_free_fn: Optional[Callable[[], bool]] = None,
        activity_evidence_fn: Optional[Callable[[Any], Tuple[str, str]]] = None,
        mode: str = "active",
    ) -> None:
        self._claims = claim_ledger
        self._budget = budget_ledger
        self._is_sub_actionable = is_sub_actionable_fn
        self._daily_cap_fn = daily_cap_fn
        self._daily_cap_by_source_fn = daily_cap_by_source_fn
        self._re0_unknown_points_as_free_fn = re0_unknown_points_as_free_fn
        self._activity_evidence_fn = activity_evidence_fn
        self.mode = mode if mode in ("off", "shadow", "active") else "active"

    def _unknown_as_free(self) -> bool:
        if callable(self._re0_unknown_points_as_free_fn):
            try:
                return bool(self._re0_unknown_points_as_free_fn())
            except Exception:
                return True
        return True

    def _daily_cap(self, source: str = "re0") -> int:
        # 2.6.88 栖影融合：每日上限按付费源分账（栖影 100 独立）。
        if callable(self._daily_cap_by_source_fn):
            try:
                return max(0, int(self._daily_cap_by_source_fn(
                    str(source or "re0").strip().lower() or "re0")))
            except Exception:
                pass
        if callable(self._daily_cap_fn):
            try:
                return max(0, int(self._daily_cap_fn()))
            except Exception:
                return 100
        return 100

    def _check_sub(self, sid: Any, purpose: str) -> Tuple[bool, str]:
        if sid is None or not callable(self._is_sub_actionable):
            return True, ""
        return self._is_sub_actionable(sid, purpose)

    def intercept_mp_resource_download(
        self,
        event_data: Any,
        *,
        subscribe: Any = None,
        tmdb_id: Optional[int] = None,
        media_type: str = "tv",
        season: int = 1,
        episodes: Optional[List[int]] = None,
        site_name: str = "",
        enclosure: str = "",
        title: str = "",
        purpose: str = "gapfill",
        baseline: Optional[Dict[str, Any]] = None,
        origin_channel: str = "unknown",
        trigger_type: str = "unknown",
        trigger_detail: str = "触发方式：未知",
    ) -> Dict[str, Any]:
        """处理 MP `ChainEventType.ResourceDownload` 链式拦截。

        - 若已被其他插件取消或网关关闭，直接短路；
        - 若订阅已暂停(S)，拦截取消；
        - 若目标集已有其他通道在途认领（如 TTD 115 转存中），`active` 模式置 `event_data.cancel = True`；
        - `shadow` 模式仅记账/返回影子诊断结论，不改 `event_data.cancel`。
        """
        if self.mode == "off" or event_data is None or getattr(event_data, "cancel", False):
            return {"action": "pass", "reason": "disabled_or_already_cancelled"}

        sid = getattr(subscribe, "id", None) if subscribe is not None else None
        if subscribe is not None and str(getattr(subscribe, "state", "") or "").upper() == "S":
            if self.mode == "active":
                event_data.cancel = True
                event_data.source = "MpTtdLink"
                event_data.reason = "订阅已暂停(S)，统一网关阻断下载"
            return {"action": "blocked_paused", "sid": sid, "mode": self.mode}

        if not tmdb_id:
            return {"action": "pass", "reason": "no_tmdb_id"}

        kind = "movie" if str(media_type or "").lower() in ("movie", "电影") else "tv"
        eps_list = [0] if kind == "movie" else sorted({int(e) for e in (episodes or []) if int(e) > 0})
        if not eps_list:
            return {"action": "pass", "reason": "no_episodes"}

        # 2.6.86 治本：调用方没带渠道证据（ContextVar 丢失等）
        # 时网关自己按 sid 回查落盘活动，claim 不出生 unknown。
        if origin_channel not in ("mp_search", "mp_rss") and sid \
                and callable(self._activity_evidence_fn):
            try:
                _kind, _src = self._activity_evidence_fn(sid)
            except Exception:
                _kind, _src = "", ""
            _kind = str(_kind or "").strip().lower()
            _src = str(_src or "").strip().lower()
            if _kind == "refresh":
                origin_channel, trigger_type, trigger_detail = (
                    "mp_rss", "rss_refresh",
                    "手动RSS刷新" if _src == "manual" else "RSS推送")
            elif _kind == "search":
                origin_channel, trigger_type, trigger_detail = (
                    "mp_search", "mp_search", {
                        "new": "新增订阅搜索", "fallback": "定时检查",
                        "manual": "手动订阅搜索", "targeted": "定向补搜",
                        "automatic": "自动订阅搜索",
                        "resume": "队列恢复搜索",
                    }.get(_src, "自动订阅搜索"))
        fp = _hash_fingerprint(enclosure)
        claimed_ids: List[str] = []
        conflicts: List[Dict[str, Any]] = []

        for ep in eps_list:
            if self.mode == "shadow":
                ck = make_claim_key(kind, int(tmdb_id), 0 if kind == "movie" else int(season or 1), ep)
                active = self._claims.get_active_by_key(ck)
                if active:
                    conflicts.append({"episode": ep, "reason": "already_claimed", "existing_owner": active.get("owner")})
                continue

            ok, info = self._claims.try_claim(
                media_type=kind, tmdb_id=int(tmdb_id),
                season=0 if kind == "movie" else int(season or 1), episode=ep,
                sid=sid, purpose=purpose, engine="mp_qb", channel="mp", owner="mp_download",
                resource_fingerprint=fp,
                version_snapshot={"origin": f"MP · {site_name}" if site_name else "MP · 站点下载", "title": title, "origin_channel": origin_channel if origin_channel in ("mp_search", "mp_rss", "unknown") else "unknown", "trigger_type": trigger_type or "unknown", "trigger_detail": trigger_detail or "触发方式：未知", "origin_detail": site_name or ""},
                decision_reason=f"MP 站点下载认领（{site_name or '站点'}）",
                baseline=baseline or {},
                # 2.6.41：MP 长下载认领窗与 DownloadAdded 确认后一致
                # 48h——原默认 2h，确认事件漏接/插件重启时下载还在
                # qB 里 claim 先被 sweep 成 TIMED_OUT，在途误显 0
                # 且认领锁提前释放（家在澳门 E01-E04 实证）。
                ttl_seconds=48 * 3600,
            )
            if ok:
                claimed_ids.append(info["claim_id"])
            else:
                conflicts.append({"episode": ep, **info})

        if self.mode == "shadow":
            return {"action": "shadow_conflict" if conflicts else "shadow_ok", "conflicts": conflicts}

        if conflicts:
            # P0-7 全有全无：部分集冲突时放行整包会让冲突集
            # 与在途认领双下；释放本次新认领并取消整包，
            # 未冲突集等下轮搜索/RSS 再提。
            for cid in claimed_ids:
                try:
                    self._claims.release_claim(
                        cid, final_state="RELEASED", actor="mp_download",
                        reason="同包部分集认领冲突整包回滚")
                except Exception:
                    pass
            event_data.cancel = True
            event_data.source = "MpTtdLink"
            first_c = conflicts[0]
            if first_c.get("reason") == "fingerprint_cooldown":
                event_data.reason = "该种子处于手动删种/拒收 7 天冷却期内，跳过防重下"
            else:
                event_data.reason = f"目标集已由其他通道认领在途（{first_c.get('existing_owner') or 'active'}），跳过防重复下载"
            return {"action": "cancelled", "conflicts": conflicts}

        return {"action": "claimed", "claim_ids": claimed_ids, "partial_conflicts": conflicts}

    def handle_external_claim(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """供 `ttd-toolbox re0_gate` 等外部通道调用的原子认领 + 积分预算预留入口。"""
        data = payload if isinstance(payload, dict) else {}
        sid = data.get("sid")
        purpose = str(data.get("purpose") or "gapfill")
        ok_sub, sub_reason = self._check_sub(sid, purpose)
        if not ok_sub:
            return {"success": False, "ok": False, "reason": "sub_blocked", "message": sub_reason}

        # Re0 积分未知策略（默认按 0 分/免费尝试，并要求调用方强制 max_points=0 硬顶）
        unk_as_free = self._unknown_as_free()
        is_unk = is_re0_unknown_points(data, treat_as_free=False)
        if is_unk and not unk_as_free:
            return {"success": False, "ok": False, "reason": "re0_points_unknown", "message": "Re0 积分未知且已关闭按免费尝试，拒绝认领"}
        if unknown_points_blocked(data, re0_unknown_as_free=unk_as_free):
            return {"success": False, "ok": False, "reason": "hdhaven_points_unknown", "message": "栖影积分未知，价格未知不得执行，拒绝认领"}

        kind = "movie" if str(data.get("media_type") or "tv").lower() in ("movie", "电影") else "tv"
        tmdb_id = int(data.get("tmdb_id") or 0)
        if tmdb_id <= 0:
            return {"success": False, "ok": False, "reason": "invalid_tmdb_id", "message": "缺少有效 tmdb_id"}

        season = 0 if kind == "movie" else int(data.get("season") or 1)
        raw_eps = data.get("episodes") or ([0] if kind == "movie" else [])
        eps = [0] if kind == "movie" else sorted({int(e) for e in raw_eps if int(e) > 0})
        if not eps:
            return {"success": False, "ok": False, "reason": "invalid_episodes", "message": "缺少有效集数"}

        pts = 0 if (data.get("free") or (is_unk and unk_as_free)) else effective_points(data)
        # P0-3 无证据不默认：owner/source 缺字段不再冒充
        # re0_gate/re0；re0_gate 本身是频道触发证据才推导。
        owner = str(data.get("owner") or "external_unknown")
        source = str(data.get("source") or "").strip().lower()
        _paid_id = paid_source_of(data) or paid_source_of(
            {"source": source})
        if _paid_id:
            source = _paid_id
        elif owner == "re0_gate":
            source = "re0"
        if pts > 0 and source not in ("re0", "hdhaven"):
            # P0-7 付费 fail-closed：付费源不明不认领不扣分。
            return {"success": False, "ok": False,
                    "reason": "paid_source_unknown",
                    "message": "付费认领缺少可识别付费源（re0/hdhaven），拒绝认领"}
        slug = str(data.get("slug") or "")
        title = str(data.get("title") or "")
        fp = _hash_fingerprint(slug or str(data.get("resource_fingerprint") or ""))
        ttl = int(data.get("ttl_seconds") or 7200)

        claimed_ids: List[str] = []
        conflicts: List[Dict[str, Any]] = []
        for ep in eps:
            ok, info = self._claims.try_claim(
                media_type=kind, tmdb_id=tmdb_id, season=season, episode=ep,
                sid=sid, purpose=purpose, engine="ttd_115", channel=source, owner=owner,
                resource_fingerprint=fp,
                version_snapshot={
                    "origin": f"115 · {paid_label(source) or source}",
                    # 渠道看触发行为不看归属：re0_gate 是 Re0 频道
                    # 帖推来触发=频道监控；显式传 ttd_search 的
                    # 主动搜索才标 TTD搜索。字段复用
                    # version_snapshot_json，不新建表。
                    "origin_channel": (
                        str(data.get("origin_channel") or "").strip()
                        if str(data.get("origin_channel") or "").strip()
                        in ("channel_monitor", "ttd_search",
                            "manual_link", "pan115_stock")
                        else "channel_monitor"
                        if owner == "re0_gate" else "unknown"),
                    "trigger_type": (
                        str(data.get("trigger_type") or "").strip()
                        or ("channel_monitor" if owner == "re0_gate"
                            else "unknown")),
                    "trigger_detail": (
                        str(data.get("trigger_detail") or "").strip()
                        or ("频道新帖命中" if owner == "re0_gate"
                            else "触发方式：未知")),
                    "origin_detail": paid_label(source) or source,
                    "slug": slug, "title": title, "points": pts,
                },
                decision_reason=str(data.get("decision_reason") or ("免费 0 分认领" if pts == 0 else f"付费 {pts} 分缺集解锁")),
                points_reserved=pts if ep == eps[0] else 0,
                ttl_seconds=ttl,
            )
            if ok:
                claimed_ids.append(info["claim_id"])
            else:
                conflicts.append({"episode": ep, **info})

        if conflicts:
            # P0-7 全有全无：部分冲突整包回滚，不提交子集
            # （子集提交会与冲突集在途认领双下/双扣，
            # 且整包积分只预留一次口径对子集不成立）。
            for cid in claimed_ids:
                try:
                    self._claims.release_claim(
                        cid, final_state="RELEASED", actor=owner,
                        reason="同包部分集认领冲突整包回滚")
                except Exception:
                    pass
            return {
                "success": True, "ok": False,
                "reason": conflicts[0].get("reason", "already_claimed"),
                "message": "目标集存在认领冲突，整包跳过防重复提交",
                "conflicts": conflicts,
            }

        # 整包只预留一次积分（绑定主 claim_id = claimed_ids[0]）
        primary_cid = claimed_ids[0]
        if pts > 0:
            bok, binfo = self._budget.reserve(
                claim_id=primary_cid, points=pts, purpose=purpose, source=source,
                slug=slug, title=title, daily_cap=self._daily_cap(source),
            )
            if not bok:
                # 预算不足/违反红线 → 立刻回滚刚刚拿到的所有认领锁！
                for cid in claimed_ids:
                    self._claims.release_claim(cid, final_state="RELEASED", actor=owner, reason=binfo.get("message", "预算拒绝"))
                return {
                    "success": True, "ok": False,
                    "reason": binfo.get("reason", "budget_denied"),
                    "message": binfo.get("message", "积分预算不足"),
                }

        return {
            "success": True, "ok": True,
            "claim_id": primary_cid,
            "claim_ids": claimed_ids,
            "points_reserved": pts,
            "enforce_points_limit": True,
            "max_points": pts,
            "partial_conflicts": conflicts,
        }

    def handle_external_claim_confirm(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """外部通道转存成功后确认扣点与 SUBMITTED 状态。"""
        data = payload if isinstance(payload, dict) else {}
        cids = list(data.get("claim_ids") or [])
        if data.get("claim_id") and data["claim_id"] not in cids:
            cids.insert(0, str(data["claim_id"]))
        if not cids:
            return {"success": False, "message": "缺少 claim_id"}
        if "points_actual" not in data and not data.get("unknown_503"):
            # P0-8 漏传实扣不得记 0 冒充免费：拒绝确认，
            # 预留占位保留待正确上报/超时回收。
            return {"success": False, "ok": False,
                    "reason": "points_actual_missing",
                    "message": "缺少 points_actual，拒绝按 0 分确认"}
        real_pts = max(0, int(data.get("points_actual") or 0))
        actor = str(data.get("owner") or "re0_gate")
        is_503 = bool(data.get("unknown_503"))
        if is_503:
            self._budget.mark_unknown_503(cids[0])
            return {"success": True, "ok": True, "status": "UNKNOWN_503"}
        for idx, cid in enumerate(cids):
            self._claims.confirm_submitted(
                cid, actor=actor, points_actual=real_pts if idx == 0 else 0,
                message=str(data.get("message") or "外部通道转存成功"),
            )
        self._budget.commit(cids[0], points_actual=real_pts)
        return {"success": True, "ok": True, "status": "SUBMITTED", "points_actual": real_pts}

    def handle_external_claim_release(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """仅在外部通道明确失败（非 503/超时）时释放认领并退回预算。"""
        data = payload if isinstance(payload, dict) else {}
        cids = list(data.get("claim_ids") or [])
        if data.get("claim_id") and data["claim_id"] not in cids:
            cids.insert(0, str(data["claim_id"]))
        if not cids:
            return {"success": False, "message": "缺少 claim_id"}
        actor = str(data.get("owner") or "re0_gate")
        reason = str(data.get("reason") or "外部通道明确失败释放")
        final_state = str(data.get("final_state") or "FAILED")
        for cid in cids:
            self._claims.release_claim(cid, final_state=final_state, actor=actor, reason=reason)
        self._budget.refund(cids[0], reason=reason)
        return {"success": True, "ok": True, "released": len(cids)}
