# -*- coding: utf-8 -*-
"""外部依赖熔断器（TTD / CD2 / Emby，Phase 2C）。

连续失败达到阈值（默认 3 次）后自动打开熔断（默认冷却 300 秒），
防止依赖宕机时高频轮询拖垮 MP 线程池；冷却到期后自动进入半开探活态。
"""
from __future__ import annotations

import threading
import time
from typing import Any, Dict, Optional


class ServiceCircuitBreaker:
    """线程安全的多服务轻量熔断器。"""

    def __init__(self, *, failure_threshold: int = 3, cooldown_seconds: int = 300) -> None:
        self._threshold = max(1, int(failure_threshold))
        self._cooldown = max(10, int(cooldown_seconds))
        self._lock = threading.Lock()
        self._state: Dict[str, Dict[str, Any]] = {}

    def _entry(self, service: str) -> Dict[str, Any]:
        key = str(service or "default").strip().lower()
        ent = self._state.get(key)
        if ent is None:
            ent = {
                "service": key,
                "status": "closed",  # closed | open | half_open
                "consecutive_failures": 0,
                "opened_at": 0.0,
                "cooldown_until": 0.0,
                "last_ok_at": 0.0,
                "last_error": "",
                "last_error_at": 0.0,
            }
            self._state[key] = ent
        return ent

    def allow_request(self, service: str, *, now: Optional[float] = None) -> bool:
        """检查当前是否允许向该服务发请求；冷却结束自动切换 half_open 放行探活。"""
        ts = float(now if now is not None else time.time())
        with self._lock:
            ent = self._entry(service)
            if ent["status"] == "closed":
                return True
            if ent["status"] == "open":
                if ts >= ent["cooldown_until"]:
                    ent["status"] = "half_open"
                    return True
                return False
            # half_open：允许单次探活
            return True

    def record_success(self, service: str, *, now: Optional[float] = None) -> None:
        ts = float(now if now is not None else time.time())
        with self._lock:
            ent = self._entry(service)
            ent["status"] = "closed"
            ent["consecutive_failures"] = 0
            ent["opened_at"] = 0.0
            ent["cooldown_until"] = 0.0
            ent["last_ok_at"] = ts
            ent["last_error"] = ""

    def record_failure(self, service: str, error: str = "", *, now: Optional[float] = None) -> str:
        """记录一次失败，返回更新后的熔断状态（closed / open）。"""
        ts = float(now if now is not None else time.time())
        with self._lock:
            ent = self._entry(service)
            ent["consecutive_failures"] = int(ent["consecutive_failures"]) + 1
            ent["last_error"] = str(error or "")[:200]
            ent["last_error_at"] = ts
            if ent["status"] == "half_open" or ent["consecutive_failures"] >= self._threshold:
                ent["status"] = "open"
                ent["opened_at"] = ts
                ent["cooldown_until"] = ts + self._cooldown
            return str(ent["status"])

    def snapshot(self, *, now: Optional[float] = None) -> Dict[str, Dict[str, Any]]:
        """返回各服务熔断状态快照（供 KPI 服务健康灯与诊断 API 使用）。"""
        ts = float(now if now is not None else time.time())
        with self._lock:
            out: Dict[str, Dict[str, Any]] = {}
            for key, ent in self._state.items():
                st = ent["status"]
                if st == "open" and ts >= ent["cooldown_until"]:
                    st = "half_open"
                out[key] = {
                    "status": st,
                    "ok": st == "closed",
                    "consecutive_failures": int(ent["consecutive_failures"]),
                    "retry_after_sec": max(0, int(round(ent["cooldown_until"] - ts))) if st == "open" else 0,
                    "last_error": ent["last_error"],
                    "last_ok_at": ent["last_ok_at"],
                }
            return out
