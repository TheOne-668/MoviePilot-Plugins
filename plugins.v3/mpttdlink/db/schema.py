# -*- coding: utf-8 -*-
"""mpttd_v2_* 规范化 4 表 DDL 与幂等迁移（PG + SQLite 100% 同构，零外键耦合 MP 原生表）。"""
from __future__ import annotations

import time
from typing import List

from .session import DatabaseAdapter

SCHEMA_VERSION = 1

DDL_STATEMENTS: List[str] = [
    # 0. 元数据版本表
    """
    CREATE TABLE IF NOT EXISTS mpttd_v2_schema_meta (
        key VARCHAR(64) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DOUBLE PRECISION NOT NULL
    )
    """,
    # 1. 统一任务认领主表（active_lock_key 可空 UNIQUE：PG 与 SQLite 均允许多个 NULL，
    #    活跃态写入 claim_key、终态置 NULL，实现 100% 跨库原子 CAS 互斥锁）
    """
    CREATE TABLE IF NOT EXISTS mpttd_v2_claims (
        claim_id VARCHAR(36) PRIMARY KEY,
        claim_key VARCHAR(64) NOT NULL,
        active_lock_key VARCHAR(64) UNIQUE,
        sid INTEGER,
        media_type VARCHAR(16) NOT NULL,
        tmdb_id INTEGER NOT NULL,
        season INTEGER NOT NULL DEFAULT 0,
        episode INTEGER NOT NULL DEFAULT 0,
        purpose VARCHAR(16) NOT NULL,
        state VARCHAR(24) NOT NULL,
        storage_stage VARCHAR(24) NOT NULL DEFAULT 'NONE',
        storage_updated_at DOUBLE PRECISION,
        engine VARCHAR(24) NOT NULL,
        channel VARCHAR(24) NOT NULL,
        owner VARCHAR(32) NOT NULL,
        resource_fingerprint VARCHAR(128) NOT NULL DEFAULT '',
        version_snapshot_json TEXT NOT NULL DEFAULT '{}',
        decision_reason VARCHAR(256) NOT NULL DEFAULT '',
        points_reserved INTEGER NOT NULL DEFAULT 0,
        points_actual INTEGER NOT NULL DEFAULT 0,
        retry_count INTEGER NOT NULL DEFAULT 0,
        max_retries INTEGER NOT NULL DEFAULT 3,
        baseline_json TEXT NOT NULL DEFAULT '{}',
        verified_media_json TEXT NOT NULL DEFAULT '{}',
        cooldown_until DOUBLE PRECISION,
        submitted_at DOUBLE PRECISION,
        organized_at DOUBLE PRECISION,
        verified_at DOUBLE PRECISION,
        expire_at DOUBLE PRECISION,
        heartbeat_at DOUBLE PRECISION NOT NULL,
        created_at DOUBLE PRECISION NOT NULL,
        updated_at DOUBLE PRECISION NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_key ON mpttd_v2_claims (claim_key)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_sid ON mpttd_v2_claims (sid)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_state ON mpttd_v2_claims (state)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_storage ON mpttd_v2_claims (storage_stage)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_fp ON mpttd_v2_claims (claim_key, resource_fingerprint)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_expire ON mpttd_v2_claims (expire_at)",
    # 2.6.35 阶段2：90 天历史分页/来源锁定索引（零新表，仅加索引）
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_created ON mpttd_v2_claims (created_at)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_claims_tmdb ON mpttd_v2_claims (tmdb_id, season, episode)",
    # 2. 全链路事件时间轴表（供详情页与卡片悬浮渲染完整前世今生与耗时）
    """
    CREATE TABLE IF NOT EXISTS mpttd_v2_claim_events (
        event_id VARCHAR(36) PRIMARY KEY,
        claim_id VARCHAR(36) NOT NULL,
        sid INTEGER,
        stage VARCHAR(32) NOT NULL,
        from_state VARCHAR(24) NOT NULL DEFAULT '',
        to_state VARCHAR(24) NOT NULL DEFAULT '',
        actor VARCHAR(32) NOT NULL DEFAULT '',
        message TEXT NOT NULL DEFAULT '',
        detail_json TEXT NOT NULL DEFAULT '{}',
        created_at DOUBLE PRECISION NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_events_claim ON mpttd_v2_claim_events (claim_id, created_at)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_events_sid ON mpttd_v2_claim_events (sid, created_at)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_events_created ON mpttd_v2_claim_events (created_at)",
    # 3. 统一积分原子预算账本表（单集<=10 / 洗版=0 / 日限100）
    """
    CREATE TABLE IF NOT EXISTS mpttd_v2_points_ledger (
        entry_id VARCHAR(36) PRIMARY KEY,
        biz_date VARCHAR(10) NOT NULL,
        claim_id VARCHAR(36) NOT NULL,
        source VARCHAR(32) NOT NULL,
        slug VARCHAR(128) NOT NULL DEFAULT '',
        title VARCHAR(256) NOT NULL DEFAULT '',
        points_reserved INTEGER NOT NULL DEFAULT 0,
        points_actual INTEGER NOT NULL DEFAULT 0,
        status VARCHAR(24) NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        created_at DOUBLE PRECISION NOT NULL,
        updated_at DOUBLE PRECISION NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_points_date_status ON mpttd_v2_points_ledger (biz_date, status)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_points_claim ON mpttd_v2_points_ledger (claim_id)",
    # 4. 精简候选表（剥离 120.34MB mp_resources/ttd_resources 与 69.03MB 双份克隆）
    """
    CREATE TABLE IF NOT EXISTS mpttd_v2_wash_candidates (
        cand_key VARCHAR(128) PRIMARY KEY,
        mode VARCHAR(16) NOT NULL,
        sid INTEGER,
        tmdb_id INTEGER NOT NULL DEFAULT 0,
        kind VARCHAR(16) NOT NULL DEFAULT 'tv',
        season INTEGER NOT NULL DEFAULT 0,
        title VARCHAR(256) NOT NULL DEFAULT '',
        library VARCHAR(128) NOT NULL DEFAULT '',
        choice VARCHAR(16) NOT NULL DEFAULT 'skip',
        recommended VARCHAR(16) NOT NULL DEFAULT 'skip',
        existing_summary_json TEXT NOT NULL DEFAULT '{}',
        mp_plan_json TEXT NOT NULL DEFAULT '{}',
        ttd_plan_json TEXT NOT NULL DEFAULT '{}',
        decision_meta_json TEXT NOT NULL DEFAULT '{}',
        updated_at DOUBLE PRECISION NOT NULL
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_cand_mode ON mpttd_v2_wash_candidates (mode, updated_at)",
    "CREATE INDEX IF NOT EXISTS idx_mpttd_v2_cand_sid ON mpttd_v2_wash_candidates (sid)",
]


def ensure_schema(db: DatabaseAdapter) -> int:
    """幂等建表并写入 schema_version，返回当前版本号。"""
    now = time.time()
    with db.transaction() as tx:
        for stmt in DDL_STATEMENTS:
            tx.execute(stmt)
        tx.execute(
            """
            INSERT INTO mpttd_v2_schema_meta (key, value, updated_at)
            VALUES (:k, :v, :ts)
            ON CONFLICT(key) DO UPDATE SET value = :v, updated_at = :ts
            """,
            {"k": "schema_version", "v": str(SCHEMA_VERSION), "ts": now},
        )
    return SCHEMA_VERSION
