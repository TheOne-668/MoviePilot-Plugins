"""TMDB 季集数 → 订阅 total_episode 只扩不缩同步。

自 MpTtdLink 2.5.5 搬家（2026-12-15 用户批准）：语义与原实现一致——
全部状态的 TV 订阅都查，只认 media_source=themoviedb 的 TMDB 身份，
取 TMDB seasons[] 中对应季的 episode_count，TMDB 值不大于现值时不动
（只扩不缩，manual_total_episode 不豁免、跟随扩），写前重读复核、
写后重读核对，单条异常跳过不中断，同 TMDB 多季每轮只查一次。
调度间隔由配置 tmdb_total_episode_sync_interval_hours 控制（默认 6 小时）。

v1.1.1 膨胀封顶例外：TMDB 把加更/纯享/花絮编进同一季时
episode_count 膨胀（如《现在就出发》S04 正片 20 集、季集数 51），
扩集前查分集表，命中 shared.media.inflated_tail_cap 全部证据
门槛时有效总集数封顶到正片 finale；存量已膨胀的 total 缩回
封顶值（只扩不缩的唯一例外），并置 manual_total_episode=1，
防止 MP 本体元数据刷新再按 episode_count 扩回去。尾集后来
出现播出日期时封顶自动解除，恢复只扩不缩跟随扩集。
"""
import threading
from typing import Any, Callable, Dict, Optional

from app.sdk.logging import logger

from ..shared.log import detail
from ..shared.media import inflated_tail_cap
from ..shared.subscribe import format_subscribe_label, subscribe_tmdb_id
from ..shared.update import update_subscribe


def _is_tv_subscribe(subscribe: Any) -> bool:
    """订阅类型归一化判定 TV（兼容中文枚举与英文值，与原实现一致）。"""
    raw = getattr(subscribe, "type", None)
    value = getattr(raw, "value", raw)
    if isinstance(value, str):
        value = value.strip().lower()
    return value in ("电视剧", "tv", "series")


def _season_of(subscribe: Any) -> int:
    """订阅的季号（缺失时默认 1；无效值抛错由调用方按单条跳过处理）。"""
    return int(getattr(subscribe, "season", None) or 1)


class TotalEpisodeSync:
    """周期把 TV 订阅总集数只扩不缩同步到 TMDB 季集数。"""

    def __init__(self, subscribe_oper=None,
                 tmdb_info_fn: Optional[Callable[[int], Optional[dict]]] = None,
                 tmdb_episodes_fn: Optional[Callable] = None,
                 cooldown_days: int = 14):
        """注入订阅仓储与 TMDB 查询；tmdb_info_fn 缺省走 MP 内置 TmdbChain。

        tmdb_episodes_fn 供膨胀封顶查分集表，缺省时不封顶（保持
        原只扩不缩语义）；cooldown_days 为封顶冷却期，与
        season_cooldown_days 配置同口径。
        """
        self._subscribe_oper = subscribe_oper
        self._tmdb_info_fn = tmdb_info_fn
        self._tmdb_episodes_fn = tmdb_episodes_fn
        self._cooldown_days = cooldown_days
        self._lock = threading.Lock()

    def _episodes_cached(self, subscribe: Any, tmdb_id: int, season: int,
                         episodes_cache: Dict) -> list:
        """带缓存查 TMDB 分集表；无查询能力或失败返回空表。"""
        if self._tmdb_episodes_fn is None:
            return []
        cache_key = (tmdb_id, season, getattr(subscribe, "episode_group", None))
        if cache_key not in episodes_cache:
            try:
                episodes_cache[cache_key] = list(self._tmdb_episodes_fn(
                    tmdb_id, season,
                    episode_group=getattr(subscribe, "episode_group", None),
                ) or [])
            except Exception as err:
                detail(f"集数同步：TMDB 分集查询失败 tmdb_id={tmdb_id} S{season}，不封顶：{err}")
                episodes_cache[cache_key] = []
        return episodes_cache[cache_key]

    def _inflated_cap(self, subscribe: Any, tmdb_id: int, season: int,
                      episodes_cache: Dict) -> Optional[dict]:
        """查分集表判定膨胀封顶；无分集查询能力或失败时返回 None 不封顶。"""
        episodes = self._episodes_cached(subscribe, tmdb_id, season, episodes_cache)
        if not episodes:
            return None
        return inflated_tail_cap(
            subscribe, episodes, cooldown_days=self._cooldown_days)

    def _manual_complete_locked(self, subscribe: Any, tmdb_id: int,
                                season: int, old_total: int,
                                episodes_cache: Dict) -> bool:
        """manual 锁定且已下载齐全时不被 TMDB 膨胀季集数冲开扩集。

        v1.1.2（哥哥 2026-12-22 批准口径）：manual_total_episode=1
        且 lack=0、已下载集完整覆盖 start..total 的订阅视为手动
        锁定完结范围，集数同步不扩集；在追订阅（lack>0 或未齐）
        照常跟随扩集。若 total 之后出现有播出日期的集（真新集
        排期），锁定自动解除、恢复扩集，不永久锁死。分集表查
        不到时保守不扩（尊重 manual 意图）。
        """
        if not getattr(subscribe, "manual_total_episode", None):
            return False
        try:
            lack = int(getattr(subscribe, "lack_episode", 0) or 0)
        except (TypeError, ValueError):
            return False
        if lack != 0 or old_total <= 0:
            return False
        try:
            start = int(getattr(subscribe, "start_episode", None) or 1)
        except (TypeError, ValueError):
            start = 1
        if start < 1:
            start = 1
        downloaded = set()
        for item in getattr(subscribe, "note", None) or []:
            try:
                downloaded.add(int(item))
            except (TypeError, ValueError):
                continue
        raw_priority = getattr(subscribe, "episode_priority", None)
        if isinstance(raw_priority, dict):
            for ep_key, ep_pri in raw_priority.items():
                try:
                    if float(ep_pri) > 0:
                        downloaded.add(int(ep_key))
                except (TypeError, ValueError):
                    continue
        if any(ep not in downloaded for ep in range(start, old_total + 1)):
            return False
        episodes = self._episodes_cached(subscribe, tmdb_id, season, episodes_cache)
        for episode in episodes:
            raw_number = episode.get("episode_number") if isinstance(episode, dict) \
                else getattr(episode, "episode_number", None)
            raw_air = episode.get("air_date") if isinstance(episode, dict) \
                else getattr(episode, "air_date", None)
            try:
                number = int(raw_number)
            except (TypeError, ValueError):
                continue
            if number > old_total and str(raw_air or "").strip():
                return False
        return True

    def _tmdb_raw_info(self, tmdb_id: int) -> Optional[Dict[str, Any]]:
        """取 TMDB 原始详情字典；失败返回 None，调用方跳过该订阅。"""
        try:
            if self._tmdb_info_fn is not None:
                raw = self._tmdb_info_fn(int(tmdb_id))
            else:
                from app.chain.tmdb import TmdbChain
                from app.schemas.types import MediaType
                raw = TmdbChain().tmdb_info(tmdbid=int(tmdb_id), mtype=MediaType.TV)
            if isinstance(raw, dict) and raw:
                return raw
        except Exception as err:
            detail(f"集数同步：TMDB 查询失败 tmdb_id={tmdb_id}，跳过：{err}")
        return None

    @staticmethod
    def tmdb_season_episode_count(raw: Any, season: Any) -> Optional[int]:
        """从 TMDB 原始详情取指定季的季集数 episode_count。

        只认 seasons[].episode_count（该季总集数），不用 number_of_episodes
        （已播集数）；季不存在、字段缺失或值无效时返回 None，调用方跳过。
        """
        if not isinstance(raw, dict):
            return None
        try:
            want_season = int(season or 1)
        except (TypeError, ValueError):
            return None
        for item in raw.get("seasons") or []:
            if not isinstance(item, dict):
                continue
            try:
                item_season = int(item.get("season_number"))
                count = int(item.get("episode_count"))
            except (TypeError, ValueError):
                continue
            if item_season == want_season:
                return count if count > 0 else None
        return None

    @staticmethod
    def total_episode_update_fields(subscribe: Any, new_total: int,
                                    old_total: int) -> Dict[str, Any]:
        """准备订阅总集数扩集的写库字段。

        优先复用 MP 元数据刷新自己的
        prepare_total_episode_change_fields：普通 TV 按差值重算 lack；
        分集洗版 TV 同步重算 episode_priority / current_priority / lack。
        MP 内部模块不可用时用等价本地计算兜底。两种路径都不写 state 与
        manual_total_episode：状态保持原样，manual 标志保留（manual=1 继续
        由本插件只扩不缩同步，避免 MP 刷新在 TMDB 回退时缩 total）。
        """
        try:
            from app.application.subscription.contract import SubscriptionSnapshot
            from app.application.subscription.priority import (
                prepare_total_episode_change_fields,
            )
            snapshot = SubscriptionSnapshot(
                id=int(getattr(subscribe, "id")),
                name=str(getattr(subscribe, "name", "") or ""),
                type=getattr(subscribe, "type", None),
                season=getattr(subscribe, "season", None),
                total_episode=old_total,
                start_episode=getattr(subscribe, "start_episode", None),
                lack_episode=getattr(subscribe, "lack_episode", None),
                note=getattr(subscribe, "note", None),
                state=str(getattr(subscribe, "state", "R") or "R"),
                best_version=getattr(subscribe, "best_version", None),
                best_version_full=getattr(subscribe, "best_version_full", None),
                current_priority=getattr(subscribe, "current_priority", None),
                episode_priority=getattr(subscribe, "episode_priority", None),
                manual_total_episode=getattr(
                    subscribe, "manual_total_episode", None),
                media_id=(str(getattr(subscribe, "media_id"))
                          if getattr(subscribe, "media_id", None) is not None
                          else None),
            )
            fields = prepare_total_episode_change_fields(
                snapshot, int(new_total), int(old_total))
            if isinstance(fields, dict) and fields.get("total_episode") == new_total:
                return dict(fields)
        except Exception as err:
            detail(f"集数同步：MP 总集数变更字段准备失败，改用本地计算：{err}")

        # 本地等价计算（仅 MP 内部函数不可用时）：口径与 MP 函数一致。
        if not getattr(subscribe, "best_version", None):
            try:
                old_lack = int(getattr(subscribe, "lack_episode", 0) or 0)
            except (TypeError, ValueError):
                old_lack = 0
            return {
                "total_episode": int(new_total),
                "lack_episode": max(old_lack + int(new_total) - int(old_total), 0),
            }
        try:
            start_episode = int(getattr(subscribe, "start_episode", None) or 1)
        except (TypeError, ValueError):
            start_episode = 1
        target = set(range(start_episode, int(new_total) + 1)) \
            if int(new_total) >= start_episode else set()
        raw_priority = getattr(subscribe, "episode_priority", None)
        priority: Dict[str, int] = {}
        if isinstance(raw_priority, dict):
            for ep_key, ep_pri in raw_priority.items():
                try:
                    priority[str(int(ep_key))] = int(ep_pri)
                except (TypeError, ValueError):
                    continue
        is_full = bool(getattr(subscribe, "best_version_full", None))
        current_priority = getattr(subscribe, "current_priority", None)
        if not priority and not is_full and current_priority is not None:
            # 与 MP get_episode_priority 一致：按集表为空时用当前优先级
            # 回填旧目标范围，避免扩集后旧集优先级被误判为 0。
            try:
                backfill = int(current_priority)
            except (TypeError, ValueError):
                backfill = 0
            priority = {
                str(ep): backfill
                for ep in range(start_episode, int(old_total) + 1)
            } if int(old_total) >= start_episode else {}
        filtered = {
            ep_key: ep_pri for ep_key, ep_pri in priority.items()
            if int(ep_key) in target
        }
        if is_full:
            new_current = 0 if int(new_total) > int(old_total) else current_priority
        elif not target:
            new_current = 0
        else:
            new_current = min(filtered.get(str(ep), 0) for ep in target)
        downloaded = set()
        for ep_no in getattr(subscribe, "note", None) or []:
            try:
                ep_int = int(ep_no)
            except (TypeError, ValueError):
                continue
            if ep_int in target:
                downloaded.add(ep_int)
        for ep_key, ep_pri in filtered.items():
            if ep_pri > 0 and int(ep_key) in target:
                downloaded.add(int(ep_key))
        return {
            "total_episode": int(new_total),
            "episode_priority": filtered,
            "current_priority": new_current,
            "lack_episode": len(target - downloaded),
        }

    def run_once(self, oper: Any = None) -> Dict[str, int]:
        """跑一轮集数同步：TV 订阅 total 只扩不缩跟随 TMDB 季集数。

        覆盖 manual 与非 manual 全部 TV 订阅（非 manual 与 MP 元数据刷新
        幂等共存）；电影跳过；TMDB 查询失败/无季数据跳过该订阅。
        不发用户通知，只记插件日志。返回 {checked, updated, skipped, capped}。
        锁防首轮/周期/全量巡检并发重入，拿不到锁直接返回空汇总。
        """
        result = {"checked": 0, "updated": 0, "skipped": 0, "capped": 0}
        if not self._lock.acquire(blocking=False):
            detail("集数同步：上一轮仍在执行，本轮跳过")
            return result
        try:
            return self._run_once_locked(oper, result)
        finally:
            self._lock.release()

    def _run_once_locked(self, oper: Any, result: Dict[str, int]) -> Dict[str, int]:
        """持锁执行一轮同步，语义见 run_once。"""
        if oper is None:
            oper = self._subscribe_oper
        if oper is None:
            detail("集数同步：跳过，SubscribeOper 不可用")
            return result
        try:
            subscribes = oper.list() or []
        except Exception as err:
            logger.warning(f"集数同步：读取订阅列表失败：{err}")
            return result
        raw_by_tmdb: Dict[int, Optional[Dict[str, Any]]] = {}
        episodes_by_key: Dict = {}
        for subscribe in subscribes:
            try:
                if not _is_tv_subscribe(subscribe):
                    continue
                tmdb_id = subscribe_tmdb_id(subscribe)
                if not tmdb_id:
                    result["skipped"] += 1
                    continue
                result["checked"] += 1
                if tmdb_id not in raw_by_tmdb:
                    # 同一 TMDB 多季订阅每轮只查一次。
                    raw_by_tmdb[tmdb_id] = self._tmdb_raw_info(tmdb_id)
                season = _season_of(subscribe)
                tmdb_total = self.tmdb_season_episode_count(
                    raw_by_tmdb.get(tmdb_id), season)
                if tmdb_total is None:
                    result["skipped"] += 1
                    continue
                try:
                    old_total = int(getattr(subscribe, "total_episode", 0) or 0)
                except (TypeError, ValueError):
                    old_total = 0
                try:
                    lack = int(getattr(subscribe, "lack_episode", 0) or 0)
                except (TypeError, ValueError):
                    lack = 0
                # v1.1.2 manual 锁定已齐：不被膨胀季集数冲开扩集
                # （尾集出现日期时锁定自动解除，见 helper）。
                if tmdb_total > old_total and self._manual_complete_locked(
                        subscribe, tmdb_id, season, old_total, episodes_by_key):
                    result["capped"] += 1
                    logger.info(
                        f"集数同步：{format_subscribe_label(subscribe)} "
                        f"manual 锁定已齐不扩集 total {old_total}"
                        f"（TMDB S{season} 季集数 {tmdb_total}，"
                        f"lack 0，manual_total_episode=1）")
                    continue
                # v1.1.1 膨胀封顶：仅在可能扩集或仍有缺集时查分集表，
                # 已齐且不扩的订阅不额外外调。封顶命中时有效总集数
                # 取封顶值，存量膨胀 total 允许缩回（唯一缩集例外）。
                cap_info = None
                if tmdb_total > old_total or lack > 0:
                    cap_info = self._inflated_cap(
                        subscribe, tmdb_id, season, episodes_by_key)
                effective_total = tmdb_total
                if cap_info:
                    effective_total = min(tmdb_total, cap_info["cap"])
                if effective_total == old_total:
                    if cap_info and not getattr(subscribe, "manual_total_episode", None):
                        # total 已在封顶值但未锁 manual 时补锁，
                        # 防止 MP 本体刷新再按膨胀季集数扩回去。
                        sid = int(getattr(subscribe, "id"))
                        fresh = oper.get(sid)
                        if fresh is not None and subscribe_tmdb_id(fresh) == tmdb_id \
                                and _season_of(fresh) == season \
                                and int(getattr(fresh, "total_episode", 0) or 0) == effective_total \
                                and not getattr(fresh, "manual_total_episode", None):
                            update_subscribe(oper, sid, {"manual_total_episode": 1})
                            result["capped"] += 1
                            logger.info(
                                f"集数同步：{format_subscribe_label(fresh)} "
                                f"膨胀封顶锁定 total {effective_total}"
                                f"（TMDB S{season} 季集数 {tmdb_total}，"
                                f"finale E{cap_info['cap']} 后 "
                                f"{cap_info['tail_count']} 集无日期尾集排除，"
                                f"manual_total_episode=1）")
                    continue
                if effective_total < old_total and not cap_info:
                    # 只扩不缩：TMDB 更小视为数据回退，绝不缩（封顶除外）。
                    continue
                sid = int(getattr(subscribe, "id"))
                # 写前重读最新订阅并复核，避免用旧列表覆盖用户刚做的修改。
                fresh = oper.get(sid)
                if fresh is None or not _is_tv_subscribe(fresh):
                    result["skipped"] += 1
                    continue
                if subscribe_tmdb_id(fresh) != tmdb_id \
                        or _season_of(fresh) != season:
                    result["skipped"] += 1
                    continue
                try:
                    fresh_total = int(getattr(fresh, "total_episode", 0) or 0)
                except (TypeError, ValueError):
                    fresh_total = 0
                if cap_info:
                    # 写前按最新订阅复核封顶证据，避免旧列表误封。
                    cap_info = self._inflated_cap(
                        fresh, tmdb_id, season, episodes_by_key)
                    if not cap_info:
                        continue
                    effective_total = min(tmdb_total, cap_info["cap"])
                if effective_total == fresh_total:
                    continue
                if effective_total < fresh_total and not cap_info:
                    continue
                old_state = str(getattr(fresh, "state", "") or "")
                fields = self.total_episode_update_fields(
                    fresh, effective_total, fresh_total)
                if cap_info:
                    fields["manual_total_episode"] = 1
                update_subscribe(oper, sid, fields)
                verified = oper.get(sid)
                verified_total = None
                verified_state = ""
                if verified is not None:
                    try:
                        verified_total = int(
                            getattr(verified, "total_episode", 0) or 0)
                    except (TypeError, ValueError):
                        verified_total = None
                    verified_state = str(getattr(verified, "state", "") or "")
                label = format_subscribe_label(fresh)
                if verified_total != effective_total:
                    logger.warning(
                        f"集数同步：核对不一致 {label} "
                        f"期望 total {effective_total}，实际 {verified_total}")
                    result["skipped"] += 1
                    continue
                if verified_state != old_state:
                    logger.warning(
                        f"集数同步：同步后状态变化 {label} "
                        f"{old_state} -> {verified_state}")
                result["updated"] += 1
                if cap_info:
                    result["capped"] += 1
                    logger.info(
                        f"集数同步：{label} 膨胀封顶 total "
                        f"{fresh_total} -> {effective_total}"
                        f"（TMDB S{season} 季集数 {tmdb_total}，"
                        f"finale E{cap_info['cap']} 后 "
                        f"{cap_info['tail_count']} 集无日期尾集排除，"
                        f"最后有日期 E{cap_info['last_dated_episode']}"
                        f" {cap_info['last_dated_air_date']}，"
                        f"lack {getattr(verified, 'lack_episode', None)}，"
                        f"state {verified_state or old_state}，"
                        f"manual_total_episode=1）")
                else:
                    logger.info(
                        f"集数同步：{label} total {fresh_total} -> {effective_total}"
                        f"（TMDB S{season} 季集数 {tmdb_total}，"
                        f"lack {getattr(verified, 'lack_episode', None)}，"
                        f"state {verified_state or old_state}）")
            except Exception as err:
                result["skipped"] += 1
                detail(f"集数同步：跳过一条订阅：{err}")
        logger.info(
            f"集数同步：完成，检查 {result['checked']} 部 TV 订阅，"
            f"更新 {result['updated']} 部，跳过 {result['skipped']} 部，"
            f"膨胀封顶 {result.get('capped', 0)} 部")
        return result
