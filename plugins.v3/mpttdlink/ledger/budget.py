# -*- coding: utf-8 -*-
"""统一积分原子预算账本（PointsBudgetLedger，Phase 2A）。

硬红线（代码级强制，不可绕过）：
1. 洗版（purpose == 'wash'）严禁消耗任何积分；
2. 单次/单集上限硬钳制 <= 10 分；
3. 每日总上限（默认 100 分）在单事务内原子预留（RESERVED + COMMITTED + UNKNOWN_503）；
4. 明确转存失败退回 REFUNDED；遇 503/超时结果未知标 UNKNOWN_503 保留占位防重扣。
"""
from __future__ import annotations

import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

from ..db.schema import ensure_schema
from ..db.session import DatabaseAdapter

HARD_MAX_SINGLE_POINTS = 10


class PointsBudgetLedger:
    """跨 MpTtdLink 与 ttd-toolbox re0_gate 共享的统一积分原子预算服务。

    2.6.88 栖影融合：每日预算按付费源分账（source=re0/hdhaven 各自
    daily_cap，互不占用）；daily_summary 附 by_source 明细。"""

    def __init__(self, db: DatabaseAdapter, *, auto_init: bool = True) -> None:
        self._db = db
        if auto_init:
            ensure_schema(db)

    @staticmethod
    def _today(biz_date: Optional[str] = None) -> str:
        return str(biz_date or time.strftime("%Y-%m-%d"))[:10]

    def reserve(
        self,
        *,
        claim_id: str,
        points: int,
        purpose: str = "gapfill",
        source: str = "re0",
        slug: str = "",
        title: str = "",
        daily_cap: int = 100,
        max_single: int = HARD_MAX_SINGLE_POINTS,
        biz_date: Optional[str] = None,
        now: Optional[float] = None,
    ) -> Tuple[bool, Dict[str, Any]]:
        """原子预留积分预算；0 分资源直接放行（无需占预算），付费资源走单事务原子校验。"""
        pts = max(0, int(points or 0))
        day = self._today(biz_date)
        cap = max(0, int(daily_cap or 0))
        single_cap = min(HARD_MAX_SINGLE_POINTS, max(0, int(max_single if max_single is not None else HARD_MAX_SINGLE_POINTS)))

        if pts == 0:
            return True, {"entry_id": None, "points": 0, "biz_date": day, "free": True}
        if str(purpose or "").lower() == "wash":
            return False, {"reason": "wash_no_paid", "message": f"洗版严禁消耗积分（需 {pts} 分）"}
        if pts > single_cap:
            return False, {"reason": "over_single_cap", "message": f"单条 {pts} 分超上限 {single_cap} 分"}

        ts = now if now is not None else time.time()
        entry_id = str(uuid.uuid4())
        with self._db.transaction() as tx:
            # P0-8 最小并账：PG 下先查后插并发可双过日限，
            # 按 (biz_date, source) 取事务级 advisory lock 串行化
            # 同源预留；SQLite 已 BEGIN IMMEDIATE 全局串行。
            if getattr(tx, "_backend", "") == "sqlalchemy":
                try:
                    tx.execute(
                        "SELECT pg_advisory_xact_lock("
                        "hashtext(:lock_key))",
                        {"lock_key": f"mpttd_points:{day}:"
                         f"{str(source or 're0').strip().lower()}"})
                except Exception:
                    pass  # 非 PG 方言无此函数，退回原事务语义
            row = tx.fetchone(
                """
                SELECT COALESCE(SUM(
                    CASE WHEN status = 'COMMITTED' THEN points_actual ELSE points_reserved END
                ), 0) AS used
                FROM mpttd_v2_points_ledger
                WHERE biz_date = :day AND status IN ('RESERVED', 'COMMITTED', 'UNKNOWN_503')
                  AND LOWER(COALESCE(source, 're0')) = :src
                """,
                {"day": day, "src": str(source or "re0").strip().lower() or "re0"},
            )
            used = int((row or {}).get("used") or 0)
            if used + pts > cap:
                return False, {
                    "reason": "over_daily_cap",
                    "message": f"当日已用 {used} + 本次 {pts} 超日上限 {cap} 分",
                    "used": used,
                    "remaining": max(0, cap - used),
                    "cap": cap,
                }
            tx.execute(
                """
                INSERT INTO mpttd_v2_points_ledger (
                    entry_id, biz_date, claim_id, source, slug, title,
                    points_reserved, points_actual, status, reason, created_at, updated_at
                ) VALUES (
                    :eid, :day, :cid, :src, :slug, :title,
                    :pts, 0, 'RESERVED', '预留积分预算', :now, :now
                )
                """,
                {
                    "eid": entry_id, "day": day, "cid": claim_id, "src": str(source or "re0")[:32],
                    "slug": str(slug or "")[:128], "title": str(title or "")[:256],
                    "pts": pts, "now": ts,
                },
            )
        return True, {
            "entry_id": entry_id,
            "biz_date": day,
            "points": pts,
            "used": used + pts,
            "remaining": max(0, cap - used - pts),
            "cap": cap,
        }

    def commit(self, claim_id: str, points_actual: int, *, reason: str = "转存成功实扣",
               now: Optional[float] = None) -> bool:
        ts = now if now is not None else time.time()
        with self._db.transaction() as tx:
            res = tx.execute(
                """
                UPDATE mpttd_v2_points_ledger
                SET status = 'COMMITTED', points_actual = :pts, reason = :r, updated_at = :now
                WHERE claim_id = :cid AND status IN ('RESERVED', 'UNKNOWN_503')
                """,
                {"pts": min(HARD_MAX_SINGLE_POINTS,
                             max(0, int(points_actual or 0))),
                 "r": reason[:200], "now": ts, "cid": claim_id},
            )
            return bool(getattr(res, "rowcount", 0))

    def refund(self, claim_id: str, *, reason: str = "明确失败退回预算",
               now: Optional[float] = None) -> bool:
        ts = now if now is not None else time.time()
        with self._db.transaction() as tx:
            res = tx.execute(
                """
                UPDATE mpttd_v2_points_ledger
                SET status = 'REFUNDED', points_actual = 0, reason = :r, updated_at = :now
                WHERE claim_id = :cid
                  AND status IN ('RESERVED', 'UNKNOWN_503')
                """,
                {"r": reason[:200], "now": ts, "cid": claim_id},
            )
            return bool(getattr(res, "rowcount", 0))

    def mark_unknown_503(self, claim_id: str, *, reason: str = "转存遇 503/超时，保留预算占位防重扣",
                         now: Optional[float] = None) -> bool:
        ts = now if now is not None else time.time()
        with self._db.transaction() as tx:
            res = tx.execute(
                """
                UPDATE mpttd_v2_points_ledger
                SET status = 'UNKNOWN_503', reason = :r, updated_at = :now
                WHERE claim_id = :cid AND status = 'RESERVED'
                """,
                {"r": reason[:200], "now": ts, "cid": claim_id},
            )
            return bool(getattr(res, "rowcount", 0))

    def daily_summary(self, biz_date: Optional[str] = None, daily_cap: int = 100) -> Dict[str, Any]:
        day = self._today(biz_date)
        cap = max(0, int(daily_cap or 0))
        with self._db.transaction() as tx:
            rows = tx.fetchall(
                "SELECT * FROM mpttd_v2_points_ledger WHERE biz_date = :day ORDER BY created_at DESC",
                {"day": day},
            )
        by_source: Dict[str, Dict[str, int]] = {}
        for r in rows:
            _src = str(r.get("source") or "re0").strip().lower() or "re0"
            _b = by_source.setdefault(_src, {"used": 0, "committed": 0,
                                             "reserved": 0, "unknown_503": 0})
            if r["status"] == "COMMITTED":
                _b["committed"] += int(r["points_actual"] or 0)
            elif r["status"] == "RESERVED":
                _b["reserved"] += int(r["points_reserved"] or 0)
            elif r["status"] == "UNKNOWN_503":
                _b["unknown_503"] += int(r["points_reserved"] or 0)
            _b["used"] = _b["committed"] + _b["reserved"] + _b["unknown_503"]
        committed = sum(int(r["points_actual"] or 0) for r in rows if r["status"] == "COMMITTED")
        reserved = sum(int(r["points_reserved"] or 0) for r in rows if r["status"] == "RESERVED")
        unknown_503 = sum(int(r["points_reserved"] or 0) for r in rows if r["status"] == "UNKNOWN_503")
        used = committed + reserved + unknown_503
        return {
            "biz_date": day,
            "used": used,
            "committed": committed,
            "reserved": reserved,
            "unknown_503": unknown_503,
            "remaining": max(0, cap - used),
            "cap": cap,
            "by_source": by_source,
            "records": [dict(r) for r in rows],
        }

    def list_recent_spent(self, days: int = 90, limit: int = 200) -> List[Dict[str, Any]]:
        """返回近 N 天实扣积分（COMMITTED 且 points_actual>0，或 UNKNOWN_503 占位>0）的明细记录。"""
        cutoff = time.time() - max(1, int(days or 90)) * 86400
        lim = max(1, min(int(limit or 200), 500))
        with self._db.transaction() as tx:
            rows = tx.fetchall(
                """
                SELECT entry_id, biz_date, claim_id, source, slug, title,
                       points_reserved, points_actual, status, reason, created_at, updated_at
                FROM mpttd_v2_points_ledger
                WHERE created_at >= :cutoff
                  AND (
                    (status = 'COMMITTED' AND points_actual > 0)
                    OR (status = 'UNKNOWN_503' AND points_reserved > 0)
                  )
                ORDER BY created_at DESC
                LIMIT :lim
                """,
                {"cutoff": cutoff, "lim": lim},
            )
        return [dict(r) for r in (rows or [])]
