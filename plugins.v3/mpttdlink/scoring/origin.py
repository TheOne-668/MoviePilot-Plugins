# -*- coding: utf-8 -*-
"""PT 原站选站 + 做种健康（2026-12-22 哥哥批准批次2第1/4项）。

口径：
- 同版（同覆盖集、同画质档、同发布小组、体积相近）优先小组首发原站，
  其次馒头，都没有才其他站转载。
- 原站做种 <20 时，馒头做种 >= 原站 1.5 倍或多 >=5（任一成立）换馒头；
  原站做种 >=20 不换（原站 20 / 馒头 35 仍下原站）。
- 官组映射只认高置信 9 组；QHstudIo/ZmWeb/AilMWeb 等未知不猜原站。
- 只作同档同版裁决：不压画质/免费/积分/H&R（调用方把本分数排在
  画质、积分、健康/H&R 之后）。
- 健康门控：MP 做种 0-2 且无促销兜底为低健康，同画质档降级；
  H&R 同档降级。TTD 无做种概念，按健康计。
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

OFFICIAL_GROUP_SITE: Dict[str, str] = {
    "adweb": "观众",
    "hhweb": "憨憨",
    "ubweb": "UBits",
    "mweb": "馒头",
    "chdweb": "彩虹岛",
    "pterweb": "猫站",
    "hdsweb": "天空",
    "cmctv": "春天",
    "ourtv": "我堡",
}
# 明确未知、绝不猜原站的小组（跨站/归属不明）。
UNKNOWN_GROUPS = frozenset({"qhstudio", "zmweb", "ailmweb"})
MANTOU_SITE = "馒头"


def _norm_group(raw: Any) -> str:
    return re.sub(r"[^0-9a-z]+", "", str(raw or "").strip().lower())


def release_group_of(res: Dict[str, Any]) -> str:
    """发布小组（归一小写去符号）：结构化字段优先，标题尾缀兜底。"""
    if not isinstance(res, dict):
        return ""
    for key in ("release_group", "group", "resource_team", "team"):
        g = _norm_group(res.get(key))
        if g:
            return g
    title = str(res.get("title") or res.get("source_title") or "").strip()
    m = re.search(r"[-_\[\(]([A-Za-z][A-Za-z0-9]{1,20})\]?\s*$", title)
    if m:
        return _norm_group(m.group(1))
    return ""


def origin_site_of(res: Dict[str, Any]) -> str:
    """高置信官组原站；未知小组返回空（不猜）。"""
    g = release_group_of(res)
    if not g or g in UNKNOWN_GROUPS:
        return ""
    return OFFICIAL_GROUP_SITE.get(g, "")


def _seeders(res: Dict[str, Any]) -> Optional[int]:
    raw = (res or {}).get("seeders")
    if raw is None:
        return None
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


def _has_promo(res: Dict[str, Any]) -> bool:
    try:
        factor = float((res or {}).get("download_factor"))
        if factor < 1:
            return True
    except (TypeError, ValueError):
        pass
    promo = str((res or {}).get("promotion") or "")
    return "免费" in promo or "50%" in promo


def health_tier(res: Dict[str, Any]) -> int:
    """做种健康档 0 低 / 1 中 / 2 高。TTD（无做种概念）=2；
    MP 做种未知=1 中性不误杀；0-2 且无促销=0，0-2 有促销=1；
    >=3=2（健康门控只降 0-2 低做种，不让做种量级压原站顺序）；
    H&R 降一档（最低 0）。"""
    if not isinstance(res, dict):
        return 1
    channel = str(res.get("channel") or "").strip().lower()
    seeders = _seeders(res)
    if channel == "ttd" or (channel != "mp" and seeders is None
                            and not res.get("enclosure")):
        tier = 2
    elif seeders is None:
        tier = 1
    elif seeders <= 2:
        tier = 1 if _has_promo(res) else 0
    else:
        tier = 2
    if res.get("hit_and_run"):
        tier = max(0, tier - 1)
    return tier


def mantou_beats_origin(origin_seeders: int, mantou_seeders: int) -> bool:
    """换馒头阈值：原站 <20 且（馒头 >=1.5 倍或多 >=5）任一成立。"""
    o, m = int(origin_seeders or 0), int(mantou_seeders or 0)
    if o >= 20:
        return False
    return m >= o * 1.5 or (m - o) >= 5


def _quality_sig(res: Dict[str, Any]) -> tuple:
    def _i(key):
        try:
            return int(res.get(key) or 0)
        except (TypeError, ValueError):
            return 0
    pri = res.get("pri")
    if pri is None:
        pri = res.get("mp_pri")
    if pri is None:
        pri = res.get("priority")
    try:
        pri_i = int(pri) if pri is not None else -1
    except (TypeError, ValueError):
        pri_i = -1
    return (pri_i, _i("src_tier"), _i("dyn_tier"), _i("rank"),
            1 if res.get("high_bitrate") else 0)


def _covers_key(res: Dict[str, Any]) -> tuple:
    covers = res.get("covers") or []
    try:
        eps = tuple(sorted({int(x) for x in covers}))
    except (TypeError, ValueError):
        eps = ()
    if eps:
        return eps
    try:
        b, e = int(res.get("pack_begin") or 0), int(res.get("pack_end") or 0)
    except (TypeError, ValueError):
        b = e = 0
    return (b, e) if b and e >= b else ()


def annotate_origin(pool: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """给候选池标注 _health_tier / _origin_score / _origin_site（原地）。

    同版组 = 同覆盖 + 同小组（已知官组）+ 同画质档 + 体积相近（±20%，
    未知体积不拆组）。组内按原站/馒头/其他转载打分，阈值成立时
    馒头反超原站。未知小组/无同版对照一律 0 分中性，不猜。
    """
    items = [r for r in (pool or []) if isinstance(r, dict)]
    for r in items:
        r["_health_tier"] = health_tier(r)
        r["_origin_score"] = 0
        r["_origin_site"] = origin_site_of(r)
    groups: Dict[tuple, List[Dict[str, Any]]] = {}
    for r in items:
        site = r["_origin_site"]
        if not site or str(r.get("channel") or "mp").lower() == "ttd":
            continue
        key = (_covers_key(r), release_group_of(r), _quality_sig(r))
        if not key[0]:
            continue
        groups.setdefault(key, []).append(r)
    for members in groups.values():
        if len(members) < 2:
            continue
        # 体积相近才算同版：与组内最小已知体积比 >1.2 的另成一簇。
        clusters: List[List[Dict[str, Any]]] = []
        for r in sorted(members, key=lambda x: int(x.get("size_bytes") or 0)):
            size = int(r.get("size_bytes") or 0)
            placed = False
            for cluster in clusters:
                ref = next((int(c.get("size_bytes") or 0) for c in cluster
                            if int(c.get("size_bytes") or 0) > 0), 0)
                if not size or not ref or size <= ref * 1.2:
                    cluster.append(r)
                    placed = True
                    break
            if not placed:
                clusters.append([r])
        for cluster in clusters:
            if len(cluster) < 2:
                continue
            origin_site = cluster[0]["_origin_site"]
            origin_seed = max((_seeders(r) or 0 for r in cluster
                               if str(r.get("site_name") or "") == origin_site),
                              default=None)
            mantou_seed = max((_seeders(r) or 0 for r in cluster
                               if str(r.get("site_name") or "") == MANTOU_SITE),
                              default=None)
            flip = (origin_site != MANTOU_SITE and origin_seed is not None
                    and mantou_seed is not None
                    and mantou_beats_origin(origin_seed, mantou_seed))
            for r in cluster:
                site = str(r.get("site_name") or "")
                if flip:
                    r["_origin_score"] = (3 if site == MANTOU_SITE else
                                          2 if site == origin_site else 1)
                else:
                    r["_origin_score"] = (3 if site == origin_site else
                                          2 if site == MANTOU_SITE else 1)
    return items
