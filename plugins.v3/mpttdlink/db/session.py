# -*- coding: utf-8 -*-
"""双引擎数据库适配器（PostgreSQL via SQLAlchemy + SQLite stdlib 兼容）。

设计原则：
1. 全部 SQL 均使用标准命名参数（:name），无方言专有语法；
2. 线上 MoviePilot 优先复用 MP 既有 SQLAlchemy Engine（PG 或 SQLite）；
3. 离线测试或独立单机模式可直接用 sqlite3 文件/内存库运行完全同一套逻辑。
"""
from __future__ import annotations

import contextlib
import logging
import sqlite3
import threading
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional, Tuple

logger = logging.getLogger(__name__)


def is_integrity_error(exc: BaseException) -> bool:
    """跨 SQLite / PostgreSQL (SQLAlchemy / psycopg2) 统一判定唯一约束冲突。"""
    if isinstance(exc, sqlite3.IntegrityError):
        return True
    name = type(exc).__name__
    if name in ("IntegrityError", "UniqueViolation"):
        return True
    orig = getattr(exc, "orig", None)
    if orig is not None and type(orig).__name__ in ("IntegrityError", "UniqueViolation"):
        return True
    msg = str(exc).lower()
    return "unique constraint" in msg or "duplicate key value violates unique constraint" in msg


class _CursorWrapper:
    """统一执行句柄：屏蔽 SQLAlchemy Connection 与 sqlite3 Connection 差异。"""

    def __init__(self, conn: Any, backend: str) -> None:
        self._conn = conn
        self._backend = backend

    def execute(self, sql: str, params: Optional[Dict[str, Any]] = None) -> Any:
        bind = params or {}
        if self._backend == "sqlalchemy":
            from sqlalchemy import text
            return self._conn.execute(text(sql), bind)
        return self._conn.execute(sql, bind)

    def fetchone(self, sql: str, params: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        res = self.execute(sql, params)
        if self._backend == "sqlalchemy":
            row = res.mappings().first()
            return dict(row) if row is not None else None
        row = res.fetchone()
        return dict(row) if row is not None else None

    def fetchall(self, sql: str, params: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        res = self.execute(sql, params)
        if self._backend == "sqlalchemy":
            return [dict(r) for r in res.mappings().all()]
        return [dict(r) for r in res.fetchall()]


class DatabaseAdapter:
    """PG + SQLite 统一轻量事务适配器。"""

    def __init__(self, *, engine: Any = None, sqlite_path: Optional[str] = None) -> None:
        if engine is not None:
            self.backend = "sqlalchemy"
            self._engine = engine
            self._sqlite_conn = None
            self._sqlite_lock = None
        else:
            self.backend = "sqlite"
            self._engine = None
            target = str(sqlite_path or ":memory:")
            if target != ":memory:":
                Path(target).parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(target, check_same_thread=False, timeout=15.0, isolation_level=None)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA synchronous=NORMAL")
            conn.execute("PRAGMA busy_timeout=5000")
            self._sqlite_conn = conn
            self._sqlite_lock = threading.RLock()

    @classmethod
    def from_moviepilot(cls, fallback_sqlite_path: Optional[str] = None) -> "DatabaseAdapter":
        """优先复用 MoviePilot SQLAlchemy Engine；无 MP 运行时回退本地 SQLite。"""
        for mod_name, attr_names in (
            ("app.db", ("Engine", "engine")),
            ("app.db.base", ("Engine", "engine")),
        ):
            try:
                mod = __import__(mod_name, fromlist=list(attr_names))
                for attr in attr_names:
                    eng = getattr(mod, attr, None)
                    if eng is not None and hasattr(eng, "begin"):
                        return cls(engine=eng)
            except Exception as err:
                logger.debug(
                    "MpTtdLink DB 复用 MP Engine 探测失败 %s: %s",
                    mod_name, err)
                continue
        return cls(sqlite_path=fallback_sqlite_path or ":memory:")

    @contextlib.contextmanager
    def transaction(self) -> Iterator[_CursorWrapper]:
        """原子事务上下文：SQLite 使用 BEGIN IMMEDIATE 防止并发读写死锁，PG 使用原生事务。"""
        if self.backend == "sqlalchemy":
            with self._engine.begin() as conn:
                yield _CursorWrapper(conn, "sqlalchemy")
            return
        assert self._sqlite_conn is not None and self._sqlite_lock is not None
        with self._sqlite_lock:
            in_tx = self._sqlite_conn.in_transaction
            if not in_tx:
                self._sqlite_conn.execute("BEGIN IMMEDIATE")
            try:
                yield _CursorWrapper(self._sqlite_conn, "sqlite")
                if not in_tx:
                    self._sqlite_conn.execute("COMMIT")
            except Exception:
                if not in_tx and self._sqlite_conn.in_transaction:
                    self._sqlite_conn.execute("ROLLBACK")
                raise

    def close(self) -> None:
        if self._sqlite_conn is not None:
            try:
                self._sqlite_conn.close()
            except Exception as err:
                logger.debug("MpTtdLink DB SQLite 关闭失败: %s", err)
            self._sqlite_conn = None
