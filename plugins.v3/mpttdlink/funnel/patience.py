# -*- coding: utf-8 -*-
"""MP 下载动态耐心超时评估器（Phase 2B / D-6 定稿规则）。

规则：
1. 真死种快切：连续 >= 3h 进度 < 5% 且速度 < 50 KB/s → 立即切下一 MP 备选，无备选则切第 3 层付费兜底；
2. 龟速活种给耐心：进度 >= 30% 或近 2h 涨 >= 5% → 宽限至 48h，绝不误杀正在拉取的大片；
3. 场景差异化：新播追更集（播出 < 48h）总等待上限 8h（6–12h 区间），冷门老片 36h（24–48h 区间）。
"""
from __future__ import annotations

from typing import Any, Dict

DEAD_TORRENT_HOURS = 3.0
DEAD_PROGRESS_PCT = 5.0
DEAD_SPEED_BPS = 50 * 1024
LIVE_MIN_PROGRESS_PCT = 30.0
LIVE_DELTA_2H_PCT = 5.0
LIVE_MAX_PATIENCE_HOURS = 48.0
NEW_EP_FALLBACK_HOURS = 8.0
ARCHIVE_FALLBACK_HOURS = 36.0


def evaluate_mp_download_patience(
    *,
    elapsed_hours: float,
    progress_pct: float,
    speed_bps: float,
    progress_delta_2h_pct: float = 0.0,
    is_newly_aired: bool = False,
    has_mp_backup: bool = False,
) -> Dict[str, Any]:
    """评估在途 MP 下载是否应继续等待、切下一个 MP 源，或切第 3 层 TTD 兜底。"""
    elapsed = max(0.0, float(elapsed_hours or 0.0))
    prog = max(0.0, min(100.0, float(progress_pct or 0.0)))
    speed = max(0.0, float(speed_bps or 0.0))
    delta2h = max(0.0, float(progress_delta_2h_pct or 0.0))

    if prog >= 100.0:
        return {"action": "completed", "reason": "下载已完成，等待整理"}

    # 1. 真死种快切（连续 >=3h 且 <5% 且 <50KB/s）
    if elapsed >= DEAD_TORRENT_HOURS and prog < DEAD_PROGRESS_PCT and speed < DEAD_SPEED_BPS:
        if has_mp_backup:
            return {
                "action": "switch_mp_backup",
                "reason": f"死种超 {elapsed:.1f} 小时（进度 {prog:.1f}%），自动切换下一个站点备选",
            }
        return {
            "action": "fallback_tier3",
            "reason": f"死种超 {elapsed:.1f} 小时且无站点备选，转第 3 层网盘付费兜底",
        }

    # 2. 龟速活种给足耐心（>=30% 或近 2h 涨 >=5%，宽限至 48h）
    is_alive = (prog >= LIVE_MIN_PROGRESS_PCT) or (delta2h >= LIVE_DELTA_2H_PCT)
    if is_alive and elapsed < LIVE_MAX_PATIENCE_HOURS:
        return {
            "action": "keep_waiting",
            "reason": f"活种持续推进中（进度 {prog:.1f}%），宽限等待至 {int(LIVE_MAX_PATIENCE_HOURS)} 小时",
        }

    # 3. 场景差异化总超时
    limit_h = NEW_EP_FALLBACK_HOURS if is_newly_aired else ARCHIVE_FALLBACK_HOURS
    if elapsed >= limit_h:
        if has_mp_backup:
            return {
                "action": "switch_mp_backup",
                "reason": f"下载超时 {elapsed:.1f} 小时未完成，切换下一个站点备选",
            }
        return {
            "action": "fallback_tier3",
            "reason": f"下载超时 {elapsed:.1f} 小时且无站点备选，转第 3 层网盘付费兜底",
        }

    return {"action": "keep_waiting", "reason": f"正常下载中（已耗 {elapsed:.1f} 小时，进度 {prog:.1f}%）"}
