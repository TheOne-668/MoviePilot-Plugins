# -*- coding: utf-8 -*-
"""Emby 三阶段验真器 + 5 阶段存储路径追踪（Phase 2C，全通用可配置，零硬编码私服路径）。

核心能力：
1. `StorageStageClassifier`：根据用户可配置的 Emby 路径前缀 + 自动 `.strm` 后缀识别，
   把任意 Emby `MediaSource.Path` 归类为：
   - `SHARE_STRM`（分享 STRM：自动识别 `.strm` 扩展名或命中 `strm_prefixes`）
   - `CD2_115`（网盘挂载实文件：命中 `cloud_prefixes` 或 `midnight_prefixes`）
   - `LOCAL`（本地盘实文件：命中 `local_prefixes`）
   - `UNKNOWN`（其他路径）
   同时自动检测同一作品/单集是否同时存在 `.strm` 与实文件（`STRM_CONFLICT`）。
2. `EmbyMediaVerifier`：三阶段严格解耦：
   - 转存/下载提交 (`SUBMITTED`) ≠ 整理成功 (`ORGANIZED`) ≠ Emby 真入库 (`VERIFIED_IN_EMBY`)；
   - 整理完成超过 `warn_grace_minutes`（默认 60 分钟，2.6.44 统一口径：20 分钟=记录表待 Emby 验真展示窗、60 分钟=VERIFY_WARN 告警窗，废弃 15 分钟死口径）Emby 仍查不到 → 转 `VERIFY_WARN`，绝不误回写；
   - 洗版验真必须对比 `baseline`（路径、大小或画质标签至少一项真正变化），防止把旧文件误认成洗版成功。
3. `reconcile_storage_stages`：零侵入 5 阶段流转巡检（只读核对 Emby 路径，推进
   `LOCAL → CD2_115 → SHARE_STRM / STRM_CONFLICT`，永不覆盖锁定的 `origin` 来源）。
4. `is_midnight_cloud_duplicate`：48 小时内本地洗版后再经午夜同步上云产生的重复记录自动静默合并。
"""
from __future__ import annotations

import os
import re
import time
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from ..ledger.claims import ClaimLedger
from ..scoring.quality import format_quality_text, normalize_quality


def parse_prefix_list(raw: Any) -> Tuple[str, ...]:
    """解析逗号/换行分隔的路径前缀配置，规范化为 `/` 风格前缀元组。"""
    if raw is None:
        return ()
    if isinstance(raw, (list, tuple, set)):
        parts = [str(x or "").strip() for x in raw]
    else:
        parts = re.split(r"[,，;\n]+", str(raw))
    out: List[str] = []
    for p in parts:
        norm = p.replace("\\", "/").strip()
        if not norm:
            continue
        if len(norm) > 1:
            norm = norm.rstrip("/")
        if norm not in out:
            out.append(norm)
    return tuple(out)


def _match_prefix(path_norm: str, prefixes: Sequence[str]) -> bool:
    low = path_norm.lower()
    for pref in prefixes:
        p = pref.lower()
        if not p:
            continue
        if p.startswith("/"):
            if low == p or low.startswith(p + "/"):
                return True
        else:
            # 允许用户填写目录关键词片段（如 "CloudNAS" / "115-strm"）
            if f"/{p}/" in low or low.endswith(f"/{p}") or p in low:
                return True
    return False


class StorageStageClassifier:
    """通用可配置的 Emby 媒体路径 → 存储阶段分类器（零私服硬编码）。"""

    DEFAULT_LOCAL_PREFIXES = ("/media",)
    DEFAULT_CLOUD_PREFIXES = ("/media-115-CD2", "/CloudNAS", "/cd2")
    DEFAULT_STRM_PREFIXES = ("/media-115-strm", "/strm")

    def __init__(
        self,
        *,
        local_prefixes: Any = None,
        cloud_prefixes: Any = None,
        strm_prefixes: Any = None,
        midnight_prefixes: Any = None,
        path_mappings: Any = None,
        exists_fn: Any = None,
    ) -> None:
        # 2.6.19 双源验真：Emby 路径与本进程可见路径可能不同挂载
        # （如 Emby /media = MP /downloads/<整理库>、CD2 同路径直达）。
        # path_mappings 为 (Emby前缀, 本地前缀) 对或 "a=>b,c=>d" 串；
        # exists_fn(path)->True/False/None 供测试注入，None=无法验证。
        self.path_mappings = self._parse_path_mappings(path_mappings)
        self._exists_fn = exists_fn
        self._exists_cache: Dict[str, Optional[bool]] = {}
        self.local_prefixes = parse_prefix_list(
            self.DEFAULT_LOCAL_PREFIXES if local_prefixes is None else local_prefixes
        )
        self.cloud_prefixes = parse_prefix_list(
            self.DEFAULT_CLOUD_PREFIXES if cloud_prefixes is None else cloud_prefixes
        )
        self.strm_prefixes = parse_prefix_list(
            self.DEFAULT_STRM_PREFIXES if strm_prefixes is None else strm_prefixes
        )
        self.midnight_prefixes = parse_prefix_list(midnight_prefixes)

    @staticmethod
    def _parse_path_mappings(raw: Any) -> Tuple[Tuple[str, str], ...]:
        pairs: List[Tuple[str, str]] = []
        items: List[Any] = []
        if raw is None:
            items = []
        elif isinstance(raw, dict):
            items = list(raw.items())
        elif isinstance(raw, str):
            for part in re.split(r"[,;\n]+", raw):
                if "=>" in part:
                    a, b = part.split("=>", 1)
                    items.append((a, b))
        elif isinstance(raw, (list, tuple)):
            items = list(raw)
        for it in items:
            try:
                a, b = str(it[0] or "").strip(), str(it[1] or "").strip()
            except (TypeError, IndexError, KeyError):
                continue
            a, b = a.replace("\\", "/").rstrip("/"), b.replace("\\", "/").rstrip("/")
            if a and b and (a, b) not in pairs:
                pairs.append((a, b))
        # 长前缀优先，避免 /media 先于 /media-115-CD2 误映射
        pairs.sort(key=lambda kv: len(kv[0]), reverse=True)
        return tuple(pairs)

    def _local_candidates(self, path: str) -> List[str]:
        cands = [path]
        for src_pref, dst_pref in self.path_mappings:
            if path == src_pref or path.startswith(src_pref + "/"):
                cand = dst_pref + path[len(src_pref):]
                if cand not in cands:
                    cands.append(cand)
        return cands

    def _path_exists(self, path: str) -> Optional[bool]:
        """实文件存在性三态：True 存在 / False 确认已删 / None 无法验证。

        挂载读空保护：候选根目录不存在或为空、父目录存在但为空时
        一律 None（保守不标双源），不把挂载抖动误判成文件已删/双源。
        任一映射候选存在即 True；全部候选都可验证且不存在才 False。"""
        if path in self._exists_cache:
            return self._exists_cache[path]
        result: Optional[bool] = None
        if self._exists_fn is not None:
            try:
                v = self._exists_fn(path)
            except Exception:
                v = None
            result = None if v is None else bool(v)
            self._exists_cache[path] = result
            return result
        saw_verifiable_missing = False
        for cand in self._local_candidates(path):
            try:
                if os.path.isfile(cand):
                    result = True
                    break
                parent = os.path.dirname(cand)
                # 根/父目录不可见或读空：无法验证该候选
                if not parent or not os.path.isdir(parent):
                    # 父目录缺失：只有当某个祖先目录存在且非空时，
                    # 才能确认是真删除而非整段挂载不可见
                    anc = parent
                    verifiable = False
                    while anc and anc != "/":
                        if os.path.isdir(anc):
                            try:
                                verifiable = bool(os.listdir(anc))
                            except OSError:
                                verifiable = False
                            break
                        anc = os.path.dirname(anc)
                    if verifiable:
                        saw_verifiable_missing = True
                    continue
                try:
                    if not os.listdir(parent):
                        continue  # 父目录读空，保守无法验证
                except OSError:
                    continue
                saw_verifiable_missing = True
            except OSError:
                continue
        if result is None and saw_verifiable_missing:
            result = False
        self._exists_cache[path] = result
        return result

    @staticmethod
    def _stem(path: str) -> str:
        base = os.path.basename(str(path or "").replace("\\", "/"))
        stem = base.rsplit(".", 1)[0] if "." in base else base
        return re.sub(r"[\s._-]+", "", stem).lower()

    def classify_path(self, path: Any) -> Tuple[str, str]:
        """返回 `(storage_stage, category)`：
        - storage_stage: `SHARE_STRM` | `CD2_115` | `LOCAL` | `UNKNOWN`
        - category: `share` | `midnight` | `ttd115` | `mp_local` | `unknown`
        """
        raw = str(path or "").strip().replace("\\", "/")
        if not raw:
            return "UNKNOWN", "unknown"

        # 1. `.strm` 扩展名全平台通用识别，开箱即用无需任何私服路径配置
        if raw.lower().endswith(".strm") or _match_prefix(raw, self.strm_prefixes):
            return "SHARE_STRM", "share"

        # 2. 午夜归档目录（可选自定义前缀）
        if self.midnight_prefixes and _match_prefix(raw, self.midnight_prefixes):
            return "CD2_115", "midnight"

        # 3. 网盘挂载目录（115 / CD2 / CloudNAS 等自定义前缀）
        if _match_prefix(raw, self.cloud_prefixes):
            return "CD2_115", "ttd115"

        # 4. 本地盘目录
        if _match_prefix(raw, self.local_prefixes):
            return "LOCAL", "mp_local"

        # 5. 若所有前缀均留空，默认将非 .strm 真实文件路径视为 LOCAL（通用兜底）
        if not self.local_prefixes and not self.cloud_prefixes and raw.startswith("/"):
            return "LOCAL", "mp_local"

        return "UNKNOWN", "unknown"

    def evaluate_sources(self, media_sources: Sequence[Dict[str, Any]]) -> Dict[str, Any]:
        """分析同一作品/单集在 Emby 中的全部 MediaSources，识别最终阶段与 STRM 冲突。

        2.6.19 双源口径：真双源须 .strm 与实文件同时存在且为不同版本
        （文件 stem 不同）。实文件已删只剩 STRM（同名跨库残留路径）、
        同一文件演进（同 stem 实文件→STRM）、实文件存在性无法验证
        （挂载不可见/读空）时一律只标 SHARE_STRM，不误标双源；
        无法验证另带 conflict_unverified=True 供上层标注待验。"""
        stages: List[str] = []
        paths: List[str] = []
        strm_paths: List[str] = []
        real_paths: List[str] = []
        best_source: Optional[Dict[str, Any]] = None
        for src in media_sources or []:
            if not isinstance(src, dict):
                continue
            p = str(src.get("Path") or src.get("path") or "").strip()
            if not p:
                continue
            st, _ = self.classify_path(p)
            stages.append(st)
            paths.append(p)
            if st == "SHARE_STRM":
                strm_paths.append(p)
            elif st in ("LOCAL", "CD2_115"):
                real_paths.append(p)
            if best_source is None:
                best_source = src

        has_strm = bool(strm_paths)
        conflict = False
        conflict_unverified = False
        verified_real: List[str] = []
        if has_strm and real_paths:
            strm_stems = {self._stem(p) for p in strm_paths}
            for rp in real_paths:
                if self._stem(rp) in strm_stems:
                    continue  # 同一文件演进：只标 STRM
                exists = self._path_exists(rp)
                if exists is True:
                    verified_real.append(rp)
                    conflict = True
                elif exists is None:
                    conflict_unverified = True
                # exists is False：实文件已删，残留路径不算双源
        has_real = bool(real_paths)
        if conflict:
            stage = "STRM_CONFLICT"
        elif has_strm:
            stage = "SHARE_STRM"
        elif "CD2_115" in stages:
            stage = "CD2_115"
        elif "LOCAL" in stages:
            stage = "LOCAL"
        else:
            stage = "UNKNOWN"

        # 优先挑最新阶段对应的 MediaSource 展示
        if stage in ("SHARE_STRM", "CD2_115", "LOCAL"):
            for src in media_sources or []:
                if not isinstance(src, dict):
                    continue
                st, _ = self.classify_path(src.get("Path") or src.get("path") or "")
                if st == stage:
                    best_source = src
                    break

        return {
            "found": bool(paths),
            "storage_stage": stage,
            "has_conflict": bool(conflict),
            "conflict_unverified": bool(conflict_unverified and not conflict),
            "verified_real_paths": verified_real,
            "paths": paths,
            "primary_source": best_source or {},
            "source_count": len(paths),
        }

def _extract_source_meta(src: Dict[str, Any]) -> Dict[str, Any]:
    path = str(src.get("Path") or src.get("path") or "").strip()
    name = os.path.basename(path) if path else str(src.get("Name") or src.get("name") or "")
    size_bytes = int(src.get("Size") or src.get("size_bytes") or 0)
    q = normalize_quality({
        "title": name,
        "file_name": name,
        "resolution": src.get("resolution") or "",
        "size_bytes": size_bytes,
    })
    return {
        "path": path,
        "file_name": name,
        "size_bytes": size_bytes,
        "resolution": q["resolution"],
        "quality_text": format_quality_text(q, compact=True),
    }


def _wash_baseline_changed(baseline: Dict[str, Any], emby_meta: Dict[str, Any]) -> bool:
    """校验洗版后 Emby 中的文件确实相比洗版前基线发生了变化，防把旧文件误认成洗版完成。"""
    if not baseline:
        return True
    old_path = str(baseline.get("path") or baseline.get("file_path") or "").strip()
    old_size = int(baseline.get("size_bytes") or baseline.get("size") or 0)
    old_q = str(baseline.get("quality") or baseline.get("quality_text") or "").strip()

    new_path = str(emby_meta.get("path") or "").strip()
    new_size = int(emby_meta.get("size_bytes") or 0)
    new_q = str(emby_meta.get("quality_text") or "").strip()

    if old_path and new_path and os.path.basename(old_path) != os.path.basename(new_path):
        return True
    if old_size > 0 and new_size > 0 and abs(new_size - old_size) > max(1024 * 1024, int(old_size * 0.002)):
        return True
    if old_q and new_q and old_q != new_q:
        return True
    # 若基线无任何可比字段，放行
    if not old_path and old_size <= 0 and not old_q:
        return True
    return False


class EmbyMediaVerifier:
    """统一认领账本的三阶段 Emby 实查验真器与 5 阶段存储巡检器。"""

    def __init__(
        self,
        claim_ledger: ClaimLedger,
        classifier: Optional[StorageStageClassifier] = None,
        *,
        warn_grace_minutes: int = 60,
    ) -> None:
        self._claims = claim_ledger
        self._classifier = classifier or StorageStageClassifier()
        self._warn_grace_sec = max(60, int(warn_grace_minutes) * 60)

    def verify_claim(
        self,
        claim: Dict[str, Any],
        emby_sources: Sequence[Dict[str, Any]],
        *,
        now_ts: Optional[float] = None,
        actor: str = "emby_verifier",
    ) -> Dict[str, Any]:
        """对照 Emby 实时 MediaSources 核验单条认领是否真入库。

        返回：`{"status": "verified" | "pending" | "verify_warn" | "conflict", "storage_stage": ..., "meta": ...}`
        """
        cid = str(claim.get("claim_id") or "")
        purpose = str(claim.get("purpose") or "gapfill")
        state = str(claim.get("state") or "")
        eval_res = self._classifier.evaluate_sources(emby_sources)

        if eval_res["found"]:
            meta = _extract_source_meta(eval_res["primary_source"])
            stage = eval_res["storage_stage"]
            if purpose == "wash":
                baseline = claim.get("baseline") or {}
                if not _wash_baseline_changed(baseline, meta):
                    # Emby 里还是洗版前的旧文件！不误判为洗版成功
                    return self._handle_not_yet_verified(claim, now_ts=now_ts, actor=actor, reason="Emby 仍为洗版前旧文件，等待新版本扫入")

            self._claims.mark_verified(
                cid,
                verified_media=meta,
                storage_stage=stage,
                enter_washing=False,
                actor=actor,
                message=f"Emby 实查真入库（{stage} · {meta['quality_text']}）",
            )
            return {
                "status": "conflict" if eval_res["has_conflict"] else "verified",
                "claim_id": cid,
                "storage_stage": stage,
                "has_conflict": eval_res["has_conflict"],
                "meta": meta,
            }

        return self._handle_not_yet_verified(claim, now_ts=now_ts, actor=actor, reason="整理完成但 Emby 暂未扫到对应文件")

    def _handle_not_yet_verified(
        self,
        claim: Dict[str, Any],
        *,
        now_ts: Optional[float],
        actor: str,
        reason: str,
    ) -> Dict[str, Any]:
        cid = str(claim.get("claim_id") or "")
        state = str(claim.get("state") or "")
        ts = float(now_ts if now_ts is not None else time.time())
        org_ts = float(claim.get("organized_at_ts") or claim.get("updated_at_ts") or ts)

        if state == "ORGANIZED" and (ts - org_ts) >= self._warn_grace_sec:
            self._claims.mark_verify_warn(cid, actor=actor, message=reason)
            return {"status": "verify_warn", "claim_id": cid, "storage_stage": claim.get("storage_stage") or "", "reason": reason}
        return {"status": "pending", "claim_id": cid, "storage_stage": claim.get("storage_stage") or "", "reason": reason}

    def reconcile_storage_stage(
        self,
        claim: Dict[str, Any],
        emby_sources: Sequence[Dict[str, Any]],
        *,
        actor: str = "strm_watcher",
    ) -> Dict[str, Any]:
        """零侵入 5 阶段巡检（本地 → 115 → 分享 STRM / 冲突），绝不覆盖已锁定的 origin 来源。"""
        cid = str(claim.get("claim_id") or "")
        cur_stage = str(claim.get("storage_stage") or "")
        eval_res = self._classifier.evaluate_sources(emby_sources)
        if not eval_res["found"]:
            return {"changed": False, "claim_id": cid, "storage_stage": cur_stage}

        new_stage = eval_res["storage_stage"]
        meta = _extract_source_meta(eval_res["primary_source"])
        # 只向前推进或进入冲突态，不退回 UNKNOWN
        stage_order = {"": 0, "LOCAL": 1, "CD2_115": 2, "SHARE_STRM": 3, "STRM_CONFLICT": 3}
        if new_stage == "UNKNOWN" or new_stage == cur_stage:
            return {"changed": False, "claim_id": cid, "storage_stage": cur_stage}
        if stage_order.get(new_stage, 0) < stage_order.get(cur_stage, 0) and new_stage != "STRM_CONFLICT":
            return {"changed": False, "claim_id": cid, "storage_stage": cur_stage}

        changed = self._claims.advance_storage_stage(
            cid,
            new_stage,
            path=meta["path"],
            actor=actor,
            message=f"5 阶段路径巡检更新：{cur_stage or 'INIT'} → {new_stage}",
        )
        return {
            "changed": bool(changed),
            "claim_id": cid,
            "old_stage": cur_stage,
            "storage_stage": new_stage,
            "has_conflict": eval_res["has_conflict"],
            "emby_path": meta["path"],
        }


def is_midnight_cloud_duplicate(
    recent_verified_claims: Iterable[Dict[str, Any]],
    *,
    media_type: str,
    tmdb_id: int,
    season: int,
    episode: int,
    now_ts: Optional[float] = None,
    window_hours: int = 48,
) -> bool:
    """48 小时内本地已洗版入库的同一目标，午夜同步上 115 后产生的 `replace` 记录不重复发洗版通知。"""
    ts = float(now_ts if now_ts is not None else time.time())
    cutoff = ts - max(1, int(window_hours)) * 3600.0
    kind = "movie" if str(media_type or "").lower() in ("movie", "电影") else "tv"
    s_no = 0 if kind == "movie" else int(season or 0)
    e_no = 0 if kind == "movie" else int(episode or 0)
    for cl in recent_verified_claims or []:
        if not isinstance(cl, dict):
            continue
        if str(cl.get("state") or "") != "VERIFIED_IN_EMBY":
            continue
        if str(cl.get("purpose") or "") != "wash":
            continue
        if str(cl.get("channel") or "") not in ("mp", "mp_qb", "local"):
            continue
        if (
            str(cl.get("media_type") or "") == kind
            and int(cl.get("tmdb_id") or 0) == int(tmdb_id)
            and int(cl.get("season") or 0) == s_no
            and int(cl.get("episode") or 0) == e_no
        ):
            verified_ts = float(cl.get("verified_at_ts") or cl.get("updated_at_ts") or 0.0)
            if verified_ts >= cutoff:
                return True
    return False
