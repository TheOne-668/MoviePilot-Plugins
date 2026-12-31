"""SeasonScope 构建与 high_risk 绝对季风险检测。"""
from typing import Callable, Optional

from .types import SeasonScope
from .signals import _field
from ..shared.media import inflated_tail_cap
from ..shared.subscribe import subscribe_tmdb_id

PRODUCTION_GROUP_TYPE = 7  # TMDB 剧集组类型枚举值 7：按制作/拍摄顺序分组（绝对季常见来源）
HIGH_RISK_EPISODE_THRESHOLD = 80  # 超长绝对季阈值，低于该集数时不单独触发 high_risk。


def build_scope(subscribe, mediainfo, tmdb_episodes_fn: Callable) -> SeasonScope:
    """按订阅季与 episode_group 构建统一的 SeasonScope。"""
    tmdbid = subscribe_tmdb_id(subscribe)
    season = subscribe.season
    episode_group = subscribe.episode_group

    if tmdbid is None:
        episodes = []
        source = "tmdb_unavailable"
    elif episode_group:
        episodes = tmdb_episodes_fn(tmdbid, season, episode_group=episode_group)
        source = "episode_group"
    else:
        episodes = tmdb_episodes_fn(tmdbid, season)
        source = "main_season"

    # v1.1.1：TMDB 加更/花絮无日期尾集膨胀时封顶目标范围，
    # 尾集不进完成证据（证据门槛见 shared.media.inflated_tail_cap）。
    cap_info = inflated_tail_cap(subscribe, episodes or [])
    scope = SeasonScope(
        tmdbid=tmdbid,
        season=season,
        episode_group_id=episode_group,
        episodes=episodes or [],
        total=cap_info["cap"] if cap_info else (len(episodes) if episodes else 0),
        source=source,
        inflated_cap=cap_info["cap"] if cap_info else 0,
        inflated_tail=cap_info["tail_count"] if cap_info else 0,
    )
    scope.high_risk = detect_high_risk(scope, mediainfo)
    return scope


def detect_high_risk(scope: SeasonScope, mediainfo) -> bool:
    """检测 high_risk 范围：超长季、阶段标记或多个制作顺序剧集组。"""
    if getattr(scope, "inflated_cap", 0):
        # v1.1.1：膨胀封顶后目标范围已收窄到正片 finale，
        # 尾集的 finale 标记不再构成绝对季高风险。
        return False
    if len(scope.episodes) >= HIGH_RISK_EPISODE_THRESHOLD:
        return True

    for ep in scope.episodes[:-1]:
        if _field(ep, "episode_type") == "mid_season":
            return True

    finale_episodes = [ep for ep in scope.episodes if _field(ep, "episode_type") == "finale"]
    if len(finale_episodes) == 1 and finale_episodes[0] is not scope.episodes[-1]:
        return True

    production_count = _count_production_groups(mediainfo)
    if production_count >= 2:
        return True

    return False


def _count_production_groups(mediainfo) -> int:
    """统计 production/story 类剧集组数量。"""
    tmdb_info = mediainfo.tmdb_info
    if not tmdb_info:
        return 0
    episode_groups = _field(tmdb_info, "episode_groups", None)
    if not episode_groups:
        return 0
    results = _field(episode_groups, "results", None)
    if not results:
        return 0
    return sum(1 for g in results if _field(g, "type", 0) == PRODUCTION_GROUP_TYPE)
