# -*- coding: utf-8 -*-
"""三尺合一统一优先级与洗版判定引擎（Phase 2B/2C）。

核心规则（已获用户定稿，全部通用可配）：
1. 唯一主尺：MP 13 组优先级规则 pri_order（保留 CNSUB/SPECSUB/CNVOI/UHD/DV/HQ），
   比较已有文件与新候选时自动中性化站内非画质标签（FREE/促销/做种等）；
2. 统一副尺（主尺平手或未命中规则组时启用）：
   片源(至 WEB-DL，未知=WEB-DL) → 动态范围(DV>HDR10+>HDR10=Vivid>HDR>SDR) → 分辨率 → 高码(HQ)；
3. 三道硬守卫：
   - 跨档升级（分辨率/片源/DV·HDR/补中字）不卡体积差，绝不误伤补中字或升杜比视界；
   - 绝不降档守卫；
   - 同规格换压制组体积门槛（默认 >= 20%，由 `wash_min_size_gain_pct` 自定义配置）：
     分辨率/片源/动态范围/中字均未跨档时，体积增幅不足阈值一律判为「同规格近似压制不替换」；
4. 洗版红线：任何已有资源的升级/洗版强制 0 积分；
5. Re0 积分未知策略（可配置 `re0_unknown_points_as_free`，默认 True）：
   - 默认按 0 分/免费尝试，并强制转存请求携带 `enforce_points_limit=True, max_points=0` 服务端硬顶；
   - 关闭时则直接跳过未解锁且 `points_known=False` 的 Re0 候选。
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

from .paid_sources import paid_source_of, unknown_points_blocked
from .quality import DYN_LABELS, dyn_compare_tier, normalize_quality

# 站内动态促销/流量标签（入库整理后必然丢失，中性化后不参与跨库洗版对比）
TRACKER_EPHEMERAL_TAGS = frozenset({
    "free", "2xfree", "50%", "30%", "2x50%", "promo", "hot", "hr", "h&r",
})


def is_re0_unknown_points(cand: Dict[str, Any], *, treat_as_free: bool = False) -> bool:
    """检查是否为 Re0 未解锁且 points_known=False 候选。

    当 `treat_as_free=True`（Phase 2C 默认策略）时返回 False（按 0 分/免费放行，
    配合转存层强制 `enforce_points_limit=True, max_points=0` 硬顶保底）；
    当 `treat_as_free=False` 时返回 True 表示需要直接拦截/识别为未知积分。
    """
    if treat_as_free or not isinstance(cand, dict):
        return False
    if str(cand.get("channel") or "").lower() in ("mp", "mp_qb"):
        return False
    if cand.get("is_unlocked"):
        return False
    # 2.6.88 栖影融合：只认 Re0（栖影未知积分走 unknown_points_blocked 恒拦截，
    # 不进 Re0 按免费尝试口径）。
    return bool(paid_source_of(cand) == "re0"
                and not cand.get("points_known", True))


def needs_zero_points_hard_cap(cand: Dict[str, Any]) -> bool:
    """判断该候选在调用 TTD 转存时是否必须强制附带 `enforce_points_limit=True, max_points=0`。"""
    if not isinstance(cand, dict):
        return False
    if effective_points(cand) == 0:
        return True
    return is_re0_unknown_points(cand, treat_as_free=False)


def effective_points(cand: Dict[str, Any]) -> int:
    """实际预计消耗积分：MP 与已解锁恒为 0；同时兼容 points 与 unlock_points 字段。"""
    if not isinstance(cand, dict):
        return 0
    if str(cand.get("channel") or "").lower() in ("mp", "mp_qb"):
        return 0
    if cand.get("is_unlocked"):
        return 0
    raw = cand.get("points")
    if raw is None:
        raw = cand.get("unlock_points")
    try:
        return max(0, int(raw or 0))
    except (TypeError, ValueError):
        return 0


def neutralized_pri_order(item: Dict[str, Any]) -> Optional[int]:
    """读取 MP 规则组优先级（已中性化站内非画质标签加成）。"""
    if not isinstance(item, dict):
        return None
    # 若显式传入已中性化值 pri_order_neutralized 优先使用，否则回退 pri_order / mp_pri / pri
    for k in ("pri_order_neutralized", "pri_order", "mp_pri", "pri", "priority"):
        v = item.get(k)
        if v is not None:
            try:
                val = int(v)
                if val >= 0:
                    return val
            except (TypeError, ValueError):
                continue
    return None


def secondary_quality_tuple(item: Dict[str, Any]) -> Tuple[int, int, int, int]:
    """统一副尺核心四维：(片源[至WEB-DL], 动态范围, 分辨率, 高码HQ)。"""
    q = normalize_quality(item)
    return (q["source_rank"], dyn_compare_tier(q["dyn_tier"]), q["res_num"], 1 if q["high_bitrate"] else 0)


def is_same_file(current: Dict[str, Any], cand: Dict[str, Any]) -> bool:
    """物理同文件守卫：仅当分辨率、片源、动态范围、中字、高码完全一致且体积差 <= 0.2% 时判同一文件。

    绝不误伤「补中字」「升杜比视界/HDR」「升片源」「升分辨率」等实质跨档升级。
    """
    qc = normalize_quality(current)
    qn = normalize_quality(cand)
    if qc["size_bytes"] <= 0 or qn["size_bytes"] <= 0:
        return False
    if qc["res_num"] != qn["res_num"]:
        return False
    if qc["source_rank"] != qn["source_rank"]:
        return False
    if qc["dyn_tier"] != qn["dyn_tier"]:
        return False
    if bool(qc["has_cnsub"]) != bool(qn["has_cnsub"]):
        return False
    if bool(qc["high_bitrate"]) != bool(qn["high_bitrate"]):
        return False
    diff_ratio = abs(qn["size_bytes"] - qc["size_bytes"]) / max(qc["size_bytes"], qn["size_bytes"])
    return diff_ratio <= 0.002


def _has_core_spec_upgrade(qc: Dict[str, Any], qn: Dict[str, Any]) -> bool:
    """是否存在实质跨档升级（升分辨率 / 升片源 / 升 HDR·DV / 补中字）。"""
    if qn["res_num"] > qc["res_num"] and qn["res_num"] > 0:
        return True
    if qn["source_rank"] > qc["source_rank"]:
        return True
    if dyn_compare_tier(qn["dyn_tier"]) > dyn_compare_tier(qc["dyn_tier"]):
        return True
    if qn["has_cnsub"] and not qc["has_cnsub"]:
        return True
    return False


def _size_gain_ratio(qc: Dict[str, Any], qn: Dict[str, Any]) -> Optional[float]:
    if qc["size_bytes"] <= 0 or qn["size_bytes"] <= 0:
        return None
    return (qn["size_bytes"] - qc["size_bytes"]) / float(qc["size_bytes"])


def describe_upgrade_reason(current: Dict[str, Any], cand: Dict[str, Any],
                            cur_pri: Optional[int] = None, cand_pri: Optional[int] = None,
                            min_size_gain_pct: float = 20.0) -> str:
    """产出精确人话洗版理由，取代千篇一律的「按规则组判定为更优版本」。"""
    qc = normalize_quality(current)
    qn = normalize_quality(cand)
    reasons: List[str] = []
    if qn["res_num"] > qc["res_num"] and qn["res_num"] > 0:
        old_r = qc["resolution"] or "低清"
        reasons.append(f"分辨率提升（{old_r}→{qn['resolution']}）")
    if dyn_compare_tier(qn["dyn_tier"]) > dyn_compare_tier(qc["dyn_tier"]):
        old_d = DYN_LABELS.get(qc["dyn_tier"], "") or "SDR"
        new_d = DYN_LABELS.get(qn["dyn_tier"], "") or "HDR"
        reasons.append(f"动态范围提升（{old_d}→{new_d}）")
    if qn["source_rank"] > qc["source_rank"]:
        reasons.append(f"片源升级（{qc['source'] or 'WEB-DL'}→{qn['source'] or '高规'}）")
    if qn["high_bitrate"] and not qc["high_bitrate"]:
        reasons.append("高码率提升（+HQ）")
    if qn["has_cnsub"] and not qc["has_cnsub"]:
        reasons.append("补齐中文字幕")
    gain = _size_gain_ratio(qc, qn)
    pct_gate = max(0.0, float(min_size_gain_pct))
    if not reasons and gain is not None and gain * 100.0 >= pct_gate:
        reasons.append(f"高码率版本（体积 +{round(gain * 100)}%）")
    if not reasons and cur_pri is not None and cand_pri is not None and cand_pri > cur_pri:
        reasons.append(f"MP 规则组更优（#{cur_pri}→#{cand_pri}）")
    return " · ".join(reasons[:2]) if reasons else "严格更优版本"


def compare_upgrade(
    current: Dict[str, Any],
    cand: Dict[str, Any],
    *,
    wash_min_size_gain_pct: float = 20.0,
    re0_unknown_points_as_free: bool = True,
) -> Tuple[bool, str]:
    """洗版严格更优判定（三尺合一 + 3 道守卫），返回 (是否允许洗版, 人话理由/拒绝原因)。

    - `wash_min_size_gain_pct`: 同规格换压制组最低体积增幅（%），默认 20%，可由用户自定义配置；
    - `re0_unknown_points_as_free`: Re0 积分未知是否按 0 分/免费尝试（默认 True，并强制 TTD max_points=0 硬顶）。
    """
    if is_re0_unknown_points(cand, treat_as_free=re0_unknown_points_as_free):
        return False, "Re0 积分未知且已关闭按免费尝试，跳过洗版"
    if unknown_points_blocked(cand, re0_unknown_as_free=re0_unknown_points_as_free):
        return False, "栖影积分未知，价格未知不得执行，跳过洗版"
    pts = 0 if (re0_unknown_points_as_free and is_re0_unknown_points(cand, treat_as_free=False)) else effective_points(cand)
    if pts > 0:
        return False, f"洗版严禁消耗积分（需 {pts} 分）"
    if is_same_file(current, cand):
        return False, "物理同文件拦截，跳过重复洗版"

    qc, qn = normalize_quality(current), normalize_quality(cand)
    pct_gate = max(0.0, float(wash_min_size_gain_pct))
    core_upgrade = _has_core_spec_upgrade(qc, qn)
    gain = _size_gain_ratio(qc, qn)

    def _same_spec_size_ok() -> Tuple[bool, str]:
        """无跨档升级时（同分辨率/片源/HDR/中字换压制组），需满足自定义体积增幅门槛。"""
        if gain is None:
            return True, ""
        if gain * 100.0 >= pct_gate:
            return True, ""
        return False, f"同规格换压制组体积增幅不足 {int(round(pct_gate))}%（当前 {round(gain * 100, 1)}%），不值得洗版"

    cur_pri = neutralized_pri_order(current)
    cand_pri = neutralized_pri_order(cand)
    cur_sec = secondary_quality_tuple(current)
    cand_sec = secondary_quality_tuple(cand)

    # 主尺：MP 13 组规则 pri_order（存在且不等时一锤定音）
    if cur_pri is not None and cand_pri is not None and cur_pri != cand_pri:
        if cand_pri > cur_pri:
            # 防降档二次守卫：不能用更低分辨率降档洗版（除非明确补中字）
            if qn["res_num"] > 0 and qc["res_num"] > 0 and qn["res_num"] < qc["res_num"] and not (qn["has_cnsub"] and not qc["has_cnsub"]):
                return False, f"防降档守卫拦截（{qc['resolution']}→{qn['resolution']}）"
            # 无跨档画质/字幕升级、仅靠同规格换组或 HQ 命中更高规则组时，同样套用同规格体积门槛
            if not core_upgrade and pct_gate > 0:
                ok_sz, sz_msg = _same_spec_size_ok()
                if not ok_sz:
                    return False, sz_msg
            return True, describe_upgrade_reason(current, cand, cur_pri, cand_pri, min_size_gain_pct=pct_gate)
        return False, f"MP 规则组不优于当前（#{cand_pri} ≤ #{cur_pri}）"

    # 副尺：四维严格比较
    if cand_sec > cur_sec:
        if qn["res_num"] > 0 and qc["res_num"] > 0 and qn["res_num"] < qc["res_num"]:
            return False, f"防降档守卫拦截（{qc['resolution']}→{qn['resolution']}）"
        if not core_upgrade and pct_gate > 0:
            ok_sz, sz_msg = _same_spec_size_ok()
            if not ok_sz:
                return False, sz_msg
        return True, describe_upgrade_reason(current, cand, cur_pri, cand_pri, min_size_gain_pct=pct_gate)
    if cand_sec < cur_sec:
        return False, "画质低于当前版本，禁止降档"

    # 四维打平但存在补中字/特效字幕等实质跨档升级 → 不卡体积差，直接放行
    if core_upgrade:
        return True, describe_upgrade_reason(current, cand, cur_pri, cand_pri, min_size_gain_pct=pct_gate)

    # 四维完全打平且无跨档升级：仅体积增幅达到自定义门槛（默认 >= 20%）才允许洗版
    if gain is not None and gain * 100.0 >= max(1.0, pct_gate):
        return True, describe_upgrade_reason(current, cand, cur_pri, cand_pri, min_size_gain_pct=pct_gate)
    return False, f"同规格版本不替换（体积增幅不足 {int(round(pct_gate))}%）"


def hard_quality_score(cand: Dict[str, Any]) -> float:
    """硬画质基准分 Q（0–100），供第 3 层付费性价比模型计算使用。"""
    q = normalize_quality(cand)
    res_pts = {2160: 40, 1080: 30, 720: 16, 576: 8, 480: 8}.get(q["res_num"], 12)
    src_pts = {5: 18, 4: 15, 3: 12, 2: 6, 1: 3}.get(q["source_rank"], 12)
    dyn_pts = {6: 12, 5: 10, 4: 7, 3: 7, 2: 7, 0: 0}.get(q["dyn_tier"], 0)  # Vivid=HDR10 同档同分
    bonus = (8 if q["high_bitrate"] else 0) + (10 if q["has_cnsub"] else 0) + (4 if cand.get("is_official") else 0)
    return float(min(100, res_pts + src_pts + dyn_pts + bonus))
