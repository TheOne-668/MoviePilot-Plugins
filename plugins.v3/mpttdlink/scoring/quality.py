# -*- coding: utf-8 -*-
"""全站唯一画质解析、格式化与来源命名纯函数（Phase 2B）。

铁律：
1. 动态范围严格互斥：杜比视界(DV) > HDR10+ > HDR10 = HDR Vivid > HDR > SDR
   （Vivid 与 HDR10 同档，不为 Vivid 单独洗版；展示仍如实标 HDR Vivid），
   杜比视界永不叠加任何 HDR 标签（消除 DV HDR Vivid / HDR10+·杜比视界 错拼）；
2. 电影绝不输出集号（永不出现 "1集" / "共 1 集" / "S01E07"）；
3. 支持 compact=True（列表卡片精简：省略常见 WEB-DL）与 compact=False（详情页/悬停/通知完整片源）。
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

SOURCE_RANKS: Dict[str, int] = {
    "remux": 5,
    "bdmv": 5,
    "原盘": 5,
    "bluray": 4,
    "blu-ray": 4,
    "bdrip": 4,
    "web-dl": 3,
    "webdl": 3,
    "webrip": 3,
    "web": 3,
    "hdtv": 2,
    "dvd": 1,
}

DYN_LABELS: Dict[int, str] = {
    6: "杜比视界",
    5: "HDR10+",
    4: "HDR Vivid",
    3: "HDR10",
    2: "HDR",
    0: "",
}

DYN_SHORT_LABELS: Dict[int, str] = {
    6: "DV",
    5: "HDR10+",
    4: "HDR Vivid",
    3: "HDR10",
    2: "HDR",
    0: "",
}

# 比较档：dyn_tier 保留展示区分（4=HDR Vivid / 3=HDR10），
# 比较时 4→3 与 HDR10 同档（哥哥 2026-12-22 定）。
DYN_COMPARE_TIER: Dict[int, int] = {4: 3}


def dyn_compare_tier(tier: Any) -> int:
    try:
        t = int(tier or 0)
    except (TypeError, ValueError):
        return 0
    return DYN_COMPARE_TIER.get(t, t)


def parse_resolution_num(text: Any) -> int:
    s = str(text or "").lower()
    if "2160" in s or "4k" in s or "uhd" in s:
        return 2160
    if "1080" in s:
        return 1080
    if "720" in s:
        return 720
    if "576" in s:
        return 576
    if "480" in s:
        return 480
    return 0


def parse_quality_from_title(title: str) -> Dict[str, Any]:
    """从文件名/种子名/分享标题解析标准化质量结构。"""
    s = str(title or "")
    low = s.lower()

    res = parse_resolution_num(s)
    # 片源识别（未知按 WEB-DL=3 兜底用于三尺合一比较，但 source_known=False 可标识）
    source = ""
    if re.search(r"\bremux\b", low):
        source = "Remux"
    elif re.search(r"\b(?:blu-?ray|bdrip|bdmv)\b", low):
        source = "BluRay"
    elif re.search(r"\b(?:web-?dl|webrip)\b", low):
        source = "WEB-DL"
    elif re.search(r"\bhdtv\b", low):
        source = "HDTV"

    dv = bool(re.search(r"(?:^|[\s._\-\[\(])(?:dv|dovi|dolby[\s._-]?vision)(?:$|[\s._\-\]\)])", low) or "杜比视界" in s)
    dyn_tier = 0
    if dv:
        dyn_tier = 6
    elif re.search(r"hdr10\+|hdr10plus", low):
        dyn_tier = 5
    elif re.search(r"hdr[\s._-]?vivid|菁彩", low):
        dyn_tier = 4
    elif re.search(r"\bhdr10\b", low):
        dyn_tier = 3
    elif re.search(r"\bhdr\b", low):
        dyn_tier = 2

    is_hq = bool(re.search(r"(?:^|[\s._\-\[\(])hq(?:$|[\s._\-\]\)])", low) or "高码" in s)
    is_10bit = bool(re.search(r"\b10\s*bit\b", low))
    has_cnsub = bool(re.search(r"中字|中英|双语|简繁|特效字幕|国语|粤语|\bcnsub\b|\bchs\b|\bcht\b", low))

    return {
        "resolution": f"{res}p" if res else "",
        "res_num": res,
        "source": source,
        "source_rank": SOURCE_RANKS.get(source.lower(), 3),  # 未知=WEB-DL(3)
        "dolby_vision": dv,
        "dyn_tier": dyn_tier,
        "high_bitrate": is_hq,
        "is_10bit": is_10bit,
        "has_cnsub": has_cnsub,
    }


def normalize_quality(item: Dict[str, Any]) -> Dict[str, Any]:
    """将任意 MP/TTD/Emby 候选字典归一为统一质量结构。"""
    if not isinstance(item, dict):
        return parse_quality_from_title("")
    title_hint = str(
        item.get("source_title")
        or item.get("file_name")
        or item.get("title")
        or item.get("name")
        or ""
    )
    parsed = parse_quality_from_title(title_hint) if title_hint else parse_quality_from_title("")

    res = parse_resolution_num(item.get("resolution") or item.get("rank") or parsed["res_num"])
    src = str(item.get("source_type") or item.get("quality") or parsed["source"] or "").strip()
    if src.lower() in ("webdl", "web-dl"):
        src = "WEB-DL"
    elif src.lower() in ("bluray", "blu-ray"):
        src = "BluRay"
    elif src.lower() == "remux":
        src = "Remux"
    src_rank = SOURCE_RANKS.get(src.lower(), 3)  # 未知按 WEB-DL=3 兜底

    dv = bool(item.get("dolby_vision") or parsed["dolby_vision"])
    try:
        raw_dyn = int(item.get("dyn_tier") or 0)
    except (TypeError, ValueError):
        raw_dyn = 0
    if dv:
        dyn = 6
    else:
        dyn = max(raw_dyn, int(parsed["dyn_tier"] or 0))
        if dyn >= 6:
            dv = True

    is_hq = bool(item.get("high_bitrate") or item.get("hq") or parsed["high_bitrate"])
    is_10bit = bool(item.get("is_10bit") or parsed["is_10bit"])
    has_cnsub = bool(item.get("has_cnsub") or parsed["has_cnsub"])
    size_bytes = int(item.get("size_bytes") or item.get("size") or 0) if isinstance(item.get("size_bytes") or item.get("size"), (int, float)) else 0

    return {
        "resolution": f"{res}p" if res else "",
        "res_num": res,
        "source": src,
        "source_rank": src_rank,
        "dolby_vision": dv,
        "dyn_tier": dyn,
        "high_bitrate": is_hq,
        "is_10bit": is_10bit,
        "has_cnsub": has_cnsub,
        "size_bytes": max(0, size_bytes),
    }


def format_quality_text(item: Dict[str, Any], *, compact: bool = True, use_short_dv: bool = False) -> str:
    """统一画质文案：
    - 杜比视界绝不叠加 HDR10+ / HDR Vivid / HDR；
    - compact=True（列表卡片）：省略常见 WEB-DL，突出分辨率 + 蓝光/原盘 + 杜比视界/HDR + HQ；
    - compact=False（详情页/悬停/通知）：展示完整片源。
    """
    q = normalize_quality(item)
    parts: List[str] = []
    if q["resolution"]:
        parts.append(q["resolution"])
    src = q["source"]
    if src and (not compact or src.lower() not in ("web-dl", "webdl", "web")):
        parts.append(src)
    dyn_map = DYN_SHORT_LABELS if use_short_dv else DYN_LABELS
    dyn_txt = dyn_map.get(6 if q["dolby_vision"] else q["dyn_tier"], "")
    if dyn_txt:
        parts.append(dyn_txt)
    if q["high_bitrate"]:
        parts.append("HQ")
    return " · ".join(parts) if parts else "—"


def format_origin_label(channel: str, sub_source: str = "", channel_title: str = "") -> str:
    """全站统一来源命名（MP · 站点名 / 115 · Re0 / 115 · 观影 / 115 · 频道(名) / 115 · 离线磁力）。"""
    ch = str(channel or "").strip().lower()
    sub = str(sub_source or "").strip()
    sub_low = sub.lower()
    if ch in ("mp", "mp_qb", "mp-pt", "pt"):
        return f"MP · {sub}" if sub else "MP · 站点下载"
    if "hdhaven" in sub_low or "栖影" in sub:
        return "115 · 栖影"
    if "re0" in sub_low or "hdhive" in sub_low or "oneonefivewpfx" in sub_low:
        return "115 · Re0"
    if "guanying" in sub_low or "观影" in sub:
        return "115 · 观影"
    if ch == "ttd_offline" or "offline" in sub_low or "离线" in sub:
        return "115 · 离线磁力"
    if channel_title:
        return f"115 · 频道（{channel_title}）"
    if "channel" in sub_low or "频道" in sub:
        return "115 · 频道监控"
    if "manual" in sub_low or "手动" in sub:
        return "115 · 手动链接"
    if "share" in sub_low or "分享" in sub:
        return "115 · 分享直扫"
    return f"115 · {sub}" if sub else "115 · 网盘"


def format_media_scope(kind: str, season: int = 0, episodes: Optional[List[int]] = None) -> str:
    """统一媒体范围展示：电影绝不出现集号。"""
    if str(kind or "").lower() in ("movie", "电影"):
        return "电影"
    eps = sorted({int(e) for e in (episodes or []) if int(e) > 0})
    s_prefix = f"S{int(season or 1):02d}"
    if not eps:
        return f"{s_prefix} 整季"
    if len(eps) == 1:
        return f"{s_prefix}E{eps[0]:02d} · 共 1 集"
    if eps[-1] - eps[0] + 1 == len(eps):
        return f"{s_prefix}E{eps[0]:02d}-E{eps[-1]:02d} · 共 {len(eps)} 集"
    return f"{s_prefix} · 共 {len(eps)} 集"
