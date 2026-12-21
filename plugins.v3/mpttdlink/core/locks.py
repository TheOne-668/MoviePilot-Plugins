# -*- coding: utf-8 -*-
"""按域分锁注册表（Phase 2A）。

彻底替代原单文件内 26 处争抢同一把全局 self._data_lock 的设计：
wash / gapfill / ledger / kv / notify 与每个 sid 各自持有独立 RLock，
大键序列化或慢 IO 不再阻塞高频小键写入与前端 API。
"""
import threading
from typing import Dict


class DomainLockRegistry:
    """线程安全的按域与按订阅 ID 分锁容器。"""

    def __init__(self) -> None:
        self._guard = threading.Lock()
        self._locks: Dict[str, threading.RLock] = {
            "wash": threading.RLock(),
            "gapfill": threading.RLock(),
            "ledger": threading.RLock(),
            "kv": threading.RLock(),
            "notify": threading.RLock(),
        }

    def get(self, domain: str) -> threading.RLock:
        key = str(domain or "kv")
        lock = self._locks.get(key)
        if lock is not None:
            return lock
        with self._guard:
            lock = self._locks.get(key)
            if lock is None:
                lock = threading.RLock()
                self._locks[key] = lock
            return lock

    def for_sid(self, sid) -> threading.RLock:
        return self.get(f"sid:{sid}")
