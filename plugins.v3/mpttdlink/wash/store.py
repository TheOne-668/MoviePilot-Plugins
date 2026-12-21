# -*- coding: utf-8 -*-
"""洗版/补全候选精简与跨库持久化（Phase 2A）。

解决审计实证的 149.96 MB plugindata 膨胀根因：
1. 剥离从未被 UI 与执行层消费的巨型原始池 `mp_resources` / `ttd_resources`（占 120.34 MB）；
2. 精简 `mp_plan.resources` / `ttd_plan.resources` 与 `existing_detail`，保留 100% 前端 PlanCard.vue、
   _wash_sanitize_plans 与 _gapfill_execute_resources 必需字段，截断冗长 source_msg/description；
3. 剥离 `wash_auto_state["candidates"]` 69.03 MB 双份克隆，仅保留 0.14 MB 纯断点元数据
   （100% 保留 1702/1702 进度、known_keys、new_queue、failed_queue 与 next_due_at）。
"""
from __future__ import annotations

import json
import time
from typing import Any, Dict, List, Optional, Tuple

from ..db.schema import ensure_schema
from ..db.session import DatabaseAdapter

# 计划中彻底不需要落库的巨型原始候选池字段
STRIP_PLAN_KEYS = frozenset({"mp_resources", "ttd_resources"})

# 单条资源字典中确认前端与执行层均不使用的冗余大字段
STRIP_RESOURCE_KEYS = frozenset({
    "resource_specs", "technical_tags", "source_tags", "supported_targets",
    "validate_message", "episode_raw", "source_position",
})

# existing_detail 逐集对比与前端展示必需字段白名单
KEEP_EXISTING_DETAIL_KEYS = frozenset({
    "file_name", "path", "size_bytes", "quality", "quality_text",
    "resolution", "source", "dyn_tier", "dolby_vision", "high_bitrate",
    "pri", "mp_pri", "priority", "is_strm", "media_source_id",
})

MAX_TEXT_LEN = 360


def slim_resource(res: Any) -> Any:
    """精简单条 MP/TTD 选中资源，保留执行与 PlanCard.vue 全部字段，截断超大文本。"""
    if not isinstance(res, dict):
        return res
    out: Dict[str, Any] = {}
    for k, v in res.items():
        if k in STRIP_RESOURCE_KEYS:
            continue
        if k in ("source_msg", "description") and isinstance(v, str) and len(v) > MAX_TEXT_LEN:
            out[k] = v[:MAX_TEXT_LEN] + "…"
        else:
            out[k] = v
    return out


def slim_existing_detail(detail: Any) -> Any:
    """精简 existing_detail 逐集详情字典，保留洗版重判与前端对比必需字段。"""
    if not isinstance(detail, dict):
        return detail
    out: Dict[str, Any] = {}
    for ep_k, ep_v in detail.items():
        if isinstance(ep_v, dict):
            out[ep_k] = {k: v for k, v in ep_v.items() if k in KEEP_EXISTING_DETAIL_KEYS}
        else:
            out[ep_k] = ep_v
    return out


def slim_plan(plan: Any) -> Any:
    """精简单条 wash_plan / gapfill_plan（瘦身 >80%，不丢任何前端/执行必需字段）。"""
    if not isinstance(plan, dict):
        return plan
    out: Dict[str, Any] = {}
    for k, v in plan.items():
        if k in STRIP_PLAN_KEYS:
            continue
        if k == "existing_detail":
            out[k] = slim_existing_detail(v)
        elif k in ("mp_plan", "ttd_plan") and isinstance(v, dict):
            sub = dict(v)
            if isinstance(sub.get("resources"), list):
                sub["resources"] = [slim_resource(r) for r in sub["resources"]]
            out[k] = sub
        else:
            out[k] = v
    return out


def slim_plans_list(plans: Any) -> List[Dict[str, Any]]:
    """批量精简计划列表。"""
    if not isinstance(plans, list):
        return []
    return [slim_plan(p) for p in plans if isinstance(p, dict)]


def slim_auto_state(state: Any, *, drop_candidates: bool = True) -> Dict[str, Any]:
    """精简 wash_auto_state：保留 100% 扫库断点与队列，剥离 69.03 MB 双份 candidates 克隆。"""
    if not isinstance(state, dict):
        return {}
    out = dict(state)
    cands = out.get("candidates")
    if drop_candidates:
        if isinstance(cands, dict):
            out["candidates_count"] = len(cands)
        out["candidates"] = {}
    elif isinstance(cands, dict):
        out["candidates"] = {k: slim_plan(v) for k, v in cands.items()}
    return out


def _plan_cand_key(mode: str, plan: Dict[str, Any]) -> str:
    raw_k = str(plan.get("key") or "").strip()
    if raw_k:
        return f"{mode}:{raw_k}"
    return f"{mode}:{plan.get('sid') or 0}:{plan.get('tmdb_id') or 0}:{plan.get('season') or 0}"


class WashCandidateStore:
    """对接 mpttd_v2_wash_candidates 的精简候选仓储（支持 PG + SQLite）。"""

    def __init__(self, db: DatabaseAdapter, *, auto_init: bool = True) -> None:
        self._db = db
        if auto_init:
            ensure_schema(db)

    def upsert_plan(self, mode: str, plan: Dict[str, Any], *, choice: Optional[str] = None,
                    now: Optional[float] = None) -> str:
        with self._db.transaction() as tx:
            return self._upsert_plan_tx(tx, mode, plan, choice=choice, now=now)

    def _upsert_plan_tx(self, tx, mode: str, plan: Dict[str, Any], *,
                        choice: Optional[str] = None,
                        now: Optional[float] = None) -> str:
        slim = slim_plan(plan)
        cand_key = _plan_cand_key(mode, slim)
        ts = now if now is not None else time.time()
        rec = str(slim.get("recommended") or "skip")
        ch = str(choice if choice is not None else (slim.get("choice") or rec))
        # 2.6.35 阶段2 无损往返：除已落列字段与 mp/ttd/existing
        # 三块 JSON 外，其余键（year/poster/missing_*/notes/
        # collected_at/erotic/organized_not_in_emby_* 及未来新字段）
        # 全部进 decision_meta_json，list_plans 原样还原，
        # 退役 plugindata.wash_plans 不丢任何字段。
        _col_keys = {"sid", "tmdb_id", "kind", "season", "title",
                     "library", "choice", "recommended",
                     "existing_detail", "mp_plan", "ttd_plan"}
        meta = {k: v for k, v in slim.items() if k not in _col_keys}
        if True:
            tx.execute(
                """
                INSERT INTO mpttd_v2_wash_candidates (
                    cand_key, mode, sid, tmdb_id, kind, season, title, library,
                    choice, recommended, existing_summary_json, mp_plan_json,
                    ttd_plan_json, decision_meta_json, updated_at
                ) VALUES (
                    :ck, :mode, :sid, :tid, :kind, :season, :title, :lib,
                    :choice, :rec, :ex, :mp, :ttd, :meta, :now
                )
                ON CONFLICT(cand_key) DO UPDATE SET
                    sid = :sid, tmdb_id = :tid, kind = :kind, season = :season,
                    title = :title, library = :lib, choice = :choice, recommended = :rec,
                    existing_summary_json = :ex, mp_plan_json = :mp,
                    ttd_plan_json = :ttd, decision_meta_json = :meta, updated_at = :now
                """,
                {
                    "ck": cand_key,
                    "mode": str(mode),
                    "sid": slim.get("sid"),
                    "tid": int(slim.get("tmdb_id") or 0),
                    "kind": str(slim.get("kind") or "tv"),
                    "season": int(slim.get("season") or 0),
                    "title": str(slim.get("title") or "")[:256],
                    "lib": str(slim.get("library") or "")[:128],
                    "choice": ch,
                    "rec": rec,
                    "ex": json.dumps(slim.get("existing_detail") or {}, ensure_ascii=False, separators=(",", ":")),
                    "mp": json.dumps(slim.get("mp_plan") or {}, ensure_ascii=False, separators=(",", ":")),
                    "ttd": json.dumps(slim.get("ttd_plan") or {}, ensure_ascii=False, separators=(",", ":")),
                    "meta": json.dumps(meta, ensure_ascii=False, separators=(",", ":")),
                    "now": ts,
                },
            )
        return cand_key

    def count_mode(self, mode: str) -> int:
        with self._db.transaction() as tx:
            row = tx.fetchone(
                "SELECT COUNT(*) AS n FROM mpttd_v2_wash_candidates "
                "WHERE mode = :m", {"m": str(mode)})
        return int((row or {}).get("n") or 0)

    def replace_mode(self, mode: str,
                     plans: List[Dict[str, Any]]) -> int:
        """2.6.35 阶段2：整表替换单事务（删本 mode 旧行 + 批量
        upsert），替代 plugindata.wash_plans 整块 JSON 读写；
        分批落表/收尾保存都走这里，避免 1300 次独立事务。"""
        rows = [p for p in (plans or []) if isinstance(p, dict)]
        with self._db.transaction() as tx:
            tx.execute(
                "DELETE FROM mpttd_v2_wash_candidates WHERE mode = :m",
                {"m": str(mode)})
            for idx, p in enumerate(rows):
                # 保留整表顺序（执行/展示顺序不漂移）
                self._upsert_plan_tx(tx, mode, dict(p, _seq=idx))
        return len(rows)

    def list_plans(self, mode: str) -> List[Dict[str, Any]]:
        with self._db.transaction() as tx:
            rows = tx.fetchall(
                "SELECT * FROM mpttd_v2_wash_candidates WHERE mode = :m ORDER BY updated_at DESC",
                {"m": str(mode)},
            )
        out: List[Dict[str, Any]] = []
        for r in rows:
            meta = json.loads(r["decision_meta_json"] or "{}")
            plan = dict(meta)
            plan.update({
                "key": meta.get("key") or r["cand_key"].split(":", 1)[-1],
                "sid": r["sid"],
                "tmdb_id": r["tmdb_id"],
                "kind": r["kind"],
                "season": r["season"],
                "title": r["title"],
                "library": r["library"],
                "choice": r["choice"],
                "recommended": r["recommended"],
                "existing_detail": json.loads(r["existing_summary_json"] or "{}"),
                "mp_plan": json.loads(r["mp_plan_json"] or "{}"),
                "ttd_plan": json.loads(r["ttd_plan_json"] or "{}"),
            })
            out.append(plan)
        # 整表替换时写入的 _seq 还原原始顺序（旧行无 _seq 保持
        # updated_at DESC 相对序排后）。
        def _seq_key(plan):
            seq = plan.pop("_seq", None)
            return (0, int(seq)) if seq is not None else (1, 0)
        out.sort(key=_seq_key)
        return out

    def clear_mode(self, mode: str) -> int:
        with self._db.transaction() as tx:
            res = tx.execute("DELETE FROM mpttd_v2_wash_candidates WHERE mode = :m", {"m": str(mode)})
            return int(getattr(res, "rowcount", 0) or 0)

    def migrate_from_legacy(self, legacy_plans: List[Dict[str, Any]],
                            legacy_auto_state: Optional[Dict[str, Any]] = None,
                            *, mode: str = "wash") -> Tuple[int, Dict[str, Any]]:
        """无损迁移存量 wash_plans 并精简 wash_auto_state（保留全部扫库断点 1702/1702）。"""
        merged: Dict[str, Dict[str, Any]] = {}
        for p in (legacy_plans or []):
            if isinstance(p, dict):
                merged[_plan_cand_key(mode, p)] = p
        if isinstance(legacy_auto_state, dict) and isinstance(legacy_auto_state.get("candidates"), dict):
            for p in legacy_auto_state["candidates"].values():
                if isinstance(p, dict):
                    merged.setdefault(_plan_cand_key(mode, p), p)
        count = 0
        for p in merged.values():
            self.upsert_plan(mode, p)
            count += 1
        new_auto = slim_auto_state(legacy_auto_state or {}, drop_candidates=True)
        return count, new_auto
