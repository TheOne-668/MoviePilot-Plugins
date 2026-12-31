# -*- coding: utf-8 -*-
"""付费源注册表（2.6.88 栖影融合，哥哥批准）。

Re0 与栖影（HDHaven）同为付费解锁源，各一行注册：
id / 显示名 / 颜色 / 未知积分策略 / 单项上限 / 每日预算键 /
搜索 source key / 选片权重 / 通知积分开关。

定稿口径：
- 同档都付费不论价差优先栖影（单项上限 10 内，超限落回 Re0）；
- 栖影每日上限 100 分，与 Re0 分开记账；
- 免费优先不变；洗版绝不花积分（两源同）；
- 一键补全栖影积分按 0.5 权重计入优选（真实扣分仍按原价记账）；
- 未知积分：Re0 可按 0 分尝试（服务端 max_points=0 硬顶）；
  栖影价格未知不得执行（TTD OpenAPI 明示），直接拦截。
"""
from __future__ import annotations

import re
from typing import Any, Dict, Optional

PAID_SOURCES: Dict[str, Dict[str, Any]] = {
    "re0": {
        "id": "re0",
        "label": "Re0",
        "color": "var(--mpt-gold)",
        "color_hex": "#fbbf24",
        "unknown_points": "free_try",   # 可按 0 分尝试 + max_points=0 硬顶
        "max_single_points": 10,
        "daily_cap_key": "daily_points_cap",
        "daily_cap_default": 100,
        "search_key": "re0",
        "weight": 1.0,
        "show_points_notify": True,
        "resolve": False,
    },
    "hdhaven": {
        "id": "hdhaven",
        "label": "栖影",
        "color": "#2dd4bf",
        "color_hex": "#2dd4bf",
        "unknown_points": "block",      # 价格未知不得执行
        "max_single_points": 10,
        "daily_cap_key": "hdhaven_daily_points_cap",
        "daily_cap_default": 100,
        "search_key": "plugin:ttd-hdhaven-668:hdhaven",
        "weight": 0.5,
        "show_points_notify": True,
        "resolve": True,
    },
}

# TTD 搜索显式 sources（实测 2026-12-27：默认已含栖影；
# 显式带不可用源如 seedhub 会整单 403 RESOURCE_SOURCE_UNAVAILABLE，
# 调用方须在 403 时回退不传 sources）。
TTD_SEARCH_SOURCES = ["re0", "guanying", "plugin:ttd-hdhaven-668:hdhaven"]
HDHAVEN_SEARCH_KEY = PAID_SOURCES["hdhaven"]["search_key"]

_RE0_RE = re.compile(r"(?<![a-z])re0(?![a-z])")


def paid_source_of_text(text: Any) -> str:
    """文本（source/provider/url/标签）→ 付费源 id（re0/hdhaven/''）。"""
    raw = str(text or "")
    low = raw.lower()
    if "hdhaven" in low or "栖影" in raw:
        return "hdhaven"
    if "hdhive" in low or _RE0_RE.search(low) or "oneonefivewpfx" in low:
        return "re0"
    return ""


def paid_source_of(cand: Any) -> str:
    """候选 dict → 付费源 id。优先显式 paid_source 字段，
    其次 source/cand_source/channel_title/provider/url 识别。"""
    if not isinstance(cand, dict):
        return paid_source_of_text(cand)
    explicit = str(cand.get("paid_source") or "").strip().lower()
    if explicit in PAID_SOURCES:
        return explicit
    for key in ("source", "cand_source", "channel_title", "provider",
                "resource_url", "share_url", "source_label", "origin_detail"):
        sid = paid_source_of_text(cand.get(key))
        if sid:
            return sid
    return ""


def paid_label(source_id: Any) -> str:
    row = PAID_SOURCES.get(str(source_id or "").strip().lower())
    return str(row["label"]) if row else ""


def is_paid_source(cand: Any) -> bool:
    return bool(paid_source_of(cand))


def weighted_points(cand: Any, points: int) -> float:
    """一键补全优选权重积分：栖影 0.5、Re0 1.0、免费/其他原值。"""
    pts = max(0, int(points or 0))
    row = PAID_SOURCES.get(paid_source_of(cand))
    if not row:
        return float(pts)
    return pts * float(row.get("weight") or 1.0)


def unknown_points_blocked(cand: Any, *, re0_unknown_as_free: bool = True) -> bool:
    """积分未知是否拦截：栖影恒拦截；Re0 按配置（默认按免费尝试不拦）。"""
    if not isinstance(cand, dict):
        return False
    if cand.get("is_unlocked"):
        return False
    if cand.get("points_known", True):
        return False
    sid = paid_source_of(cand)
    if sid == "hdhaven":
        return True
    if sid == "re0":
        return not re0_unknown_as_free
    return False


def daily_cap_for(source_id: Any, cfg: Optional[Dict[str, Any]] = None) -> int:
    row = PAID_SOURCES.get(str(source_id or "").strip().lower())
    if not row:
        return 100
    if cfg:
        try:
            v = int(cfg.get(row["daily_cap_key"]) or 0)
            if v > 0:
                return v
        except (TypeError, ValueError):
            pass
    return int(row["daily_cap_default"])
