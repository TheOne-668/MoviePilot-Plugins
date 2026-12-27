# -*- coding: utf-8 -*-
"""全套通知统一渲染器与可选夜间静默汇总（Phase 2C）。

严格落实 UI 与通知重构规范（13 种收归 6 大标准类）：
1. 统一两行标题：
   - 媒体事件：`{图标} 《{片名}》({年份})\n{精准动作}`
   - 系统/批量：`{图标} {事件标题}\n{汇总副标}`
2. 统一字段顺序 + 唯一首空行；电影绝不输出「1集」或「S01E01」；质量标签紧凑且 DV 绝不叠 HDR；
3. 同 `(claim_id, event_type)` 自动合并去重；
4. 整理失败交互按钮修复：取消按钮回调使用 `action=cancel`（不再错用 `ignore`）；
5. 新增 `VERIFY_WARN`（Emby 验真告警）交互通知，带「再刷 CD2+Emby」「忽略告警」按钮；
6. 测试通知样例与生产共用同一套渲染函数，杜绝演示与生产两张皮；
7. 可选「夜间通知静默汇总」队列（默认关闭，紧急告警永远即时发送）。
"""
from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Set, Tuple

from ..scoring.quality import format_quality_text

STAGE_LABELS: Dict[str, str] = {
    "LOCAL": "本地盘",
    "CD2_115": "115 网盘",
    "SHARE_STRM": "分享 STRM",
    "STRM_CONFLICT": "STRM 冲突（新旧并存）",
}


def _fmt_size_gb(size_bytes: Any, size_text: str = "") -> str:
    if size_text:
        return str(size_text).strip()
    try:
        b = int(size_bytes or 0)
    except (TypeError, ValueError):
        return ""
    if b <= 0:
        return ""
    gb = b / (1024 ** 3)
    if gb >= 1.0:
        return f"{gb:.2f} GB" if gb < 10 else f"{gb:.1f} GB"
    return f"{b / (1024 ** 2):.1f} MB"


def _fmt_media_title(icon: str, title: str, year: Any, action_label: str) -> str:
    t = str(title or "未知影片").strip()
    y = str(year or "").strip()
    line1 = f"{icon} 《{t}》({y})" if y else f"{icon} 《{t}》"
    return f"{line1}\n{action_label}"


def _parse_hhmm(raw: str, default_min: int) -> int:
    try:
        parts = str(raw or "").strip().split(":")
        h = max(0, min(23, int(parts[0])))
        m = max(0, min(59, int(parts[1]))) if len(parts) > 1 else 0
        return h * 60 + m
    except Exception:
        return default_min


def _simplify_quality_text(value):
    """2.6.83 哥哥定通知质量简洁：同规格默认不显示、只显变化。
    单条省略默认片源 WEB-DL（如 WEB-DL 2160p DV → 2160p DV，
    只剩 WEB-DL 时保留不留空）；箭头对比去掉两侧相同规格，
    只留变化（如 WEB-DL 2160p HDR → WEB-DL 2160p DV 显
    HDR → DV；2.6.84 哥哥定之前只有 WEB-DL（分辨率不算内容）
    时写 WEB-DL → WEB-DL HQ，不写「新增 HQ」，反向同理；
    两侧全同显单条简洁版）。BluRay/Remux 等
    非默认片源照显，变化侧的 WEB-DL 也照显。幂等。"""
    text = str(value or "").strip()
    if not text:
        return text
    phrases = (("HDR Vivid", "HDR-Vivid"),
               ("Dolby Vision", "DV"), ("杜比视界", "DV"))
    def _tokens(side):
        s = str(side or "").strip()
        for a, b in phrases:
            s = re.sub(re.escape(a), b, s, flags=re.I)
        return [t for t in re.split(r"[\s·]+", s) if t]
    def _key(tok):
        k = tok.strip().lower().replace("_", "-")
        if k in ("webdl", "web-dl", "web"):
            return "web-dl"
        if k in ("dv", "dovi", "dolby-vision"):
            return "dv"
        return k
    def _disp(tok):
        return "DV" if _key(tok) == "dv" else tok
    if "→" in text:
        parts = [p.strip() for p in text.split("→")]
        if len(parts) == 2 and all(parts):
            old, new = _tokens(parts[0]), _tokens(parts[1])
            new_keys = [_key(t) for t in new]
            old_keys = [_key(t) for t in old]
            old_diff = [t for t in old if _key(t) not in new_keys]
            new_diff = [t for t in new if _key(t) not in old_keys]
            if not old_diff and not new_diff:
                return _simplify_quality_text(parts[1])
            def _base_only(toks):
                # 分辨率不算内容：只剩片源一个规格时返回该片源
                core = [t for t in toks
                        if not re.fullmatch(r"\d{3,4}p|4k|8k", _key(t))]
                return core[0] if len(core) == 1 else None
            if not old_diff:
                base = _base_only(old)
                if base and _key(base) in new_keys:
                    return "%s → %s %s" % (
                        _disp(base), _disp(base),
                        " ".join(_disp(t) for t in new_diff))
                return "新增 " + " ".join(_disp(t) for t in new_diff)
            if not new_diff:
                base = _base_only(new)
                if base and _key(base) in old_keys:
                    return "%s %s → %s" % (
                        _disp(base),
                        " ".join(_disp(t) for t in old_diff), _disp(base))
                return "去掉 " + " ".join(_disp(t) for t in old_diff)
            return ("%s → %s" % (" ".join(_disp(t) for t in old_diff),
                                  " ".join(_disp(t) for t in new_diff)))
        return text
    toks = _tokens(text)
    kept = [t for t in toks if _key(t) != "web-dl"]
    if kept and len(kept) != len(toks):
        return " ".join(_disp(t) for t in kept)
    return " ".join(_disp(t) for t in toks) if toks else text


def _simplify_quality_line(line):
    """质量行简洁化（见 _simplify_quality_text），非质量行原样。"""
    s = str(line or "")
    if s.startswith("🌟 质量："):
        return "🌟 质量：" + _simplify_quality_text(s[len("🌟 质量："):])
    return s

def _strip_wash_prefix(text):
    """2.6.84 哥哥定：洗版理由不写「高码提升：」等前缀，只留
    变化本身；与 __init__._strip_wash_prefix_line 同口径。"""
    s = str(text or "").strip()
    for p in ("高码提升：", "动态范围提升：", "分辨率提升：",
              "片源提升：", "大小提升：", "画质提升："):
        if s.startswith(p):
            return s[len(p):]
    return s


class QuietHoursQueue:
    """可选夜间静默队列（默认关闭；紧急告警永远不静默）。"""

    URGENT_EVENTS = frozenset({"verify_warn", "organize_failure", "strm_conflict", "budget_cap", "alert"})

    def __init__(self, *, enabled: bool = False, start_hhmm: str = "00:00", end_hhmm: str = "07:30") -> None:
        self.enabled = bool(enabled)
        self.start_hhmm = str(start_hhmm or "00:00")
        self.end_hhmm = str(end_hhmm or "07:30")
        self._buffer: List[Dict[str, Any]] = []

    def is_quiet_now(self, dt: Optional[datetime] = None) -> bool:
        if not self.enabled:
            return False
        now = dt or datetime.now()
        cur = now.hour * 60 + now.minute
        start = _parse_hhmm(self.start_hhmm, 0)
        end = _parse_hhmm(self.end_hhmm, 7 * 60 + 30)
        if start == end:
            return False
        if start < end:
            return start <= cur < end
        # 跨午夜（如 23:00–07:30）
        return cur >= start or cur < end

    def should_defer(self, event_type: str, dt: Optional[datetime] = None) -> bool:
        if str(event_type or "").lower() in self.URGENT_EVENTS:
            return False
        return self.is_quiet_now(dt)

    def enqueue(self, item: Dict[str, Any]) -> int:
        self._buffer.append(dict(item))
        return len(self._buffer)

    def pending_count(self) -> int:
        return len(self._buffer)

    def flush_digest(self) -> Optional[Dict[str, Any]]:
        if not self._buffer:
            return None
        items = list(self._buffer)
        self._buffer.clear()
        lines = ["", f"🌙 夜间静默期间共汇总 {len(items)} 条动态："]
        for idx, it in enumerate(items[:20], 1):
            t_first = str(it.get("title") or "").replace("\n", " · ")
            lines.append(f"{idx}. {t_first}")
        if len(items) > 20:
            lines.append(f"…… 其余 {len(items) - 20} 条请在控制台记录页查看")
        return {
            "event_type": "quiet_digest",
            "title": f"🌅 夜间媒体动态早报\n共 {len(items)} 条已入库/处理",
            "text": "\n".join(lines),
            "buttons": [],
        }


class NotificationRenderer:
    """统一 6 类通知模板渲染与 claim_id 合并去重器。"""

    def __init__(self) -> None:
        self._sent_keys: Set[Tuple[str, str]] = set()

    def mark_or_check_dup(self, claim_id: str, event_type: str) -> bool:
        """返回 True 表示重复应跳过；首次出现则记录并返回 False。"""
        cid = str(claim_id or "").strip()
        if not cid:
            return False
        key = (cid, str(event_type or "").strip().lower())
        if key in self._sent_keys:
            return True
        if len(self._sent_keys) > 4000:
            self._sent_keys.clear()
        self._sent_keys.add(key)
        return False

    @staticmethod
    def _build_body(payload: Dict[str, Any]) -> str:
        """统一字段顺序，唯一首空行，电影绝不输出集数。"""
        # 2.6.82 哥哥定顺序：季集→质量→大小→洗版→评分→类型→
        # 分类→时间→TMDB→来源→小组→积分→折叠，下载/入库/网盘
        # 同口径；小组来源下第一顺位、积分（如有）第二，不输出
        # 站点行（来源里已有）。
        lines: List[str] = [""]
        at_str = str(payload.get("at") or datetime.now().strftime("%Y-%m-%d %H:%M")).strip()

        is_movie = str(payload.get("media_type") or "").lower() in ("movie", "电影")
        ep_label = str(payload.get("episode_label") or "").strip()
        if not is_movie and ep_label:
            lines.append(f"📺 季集：{ep_label}")

        origin = str(payload.get("origin") or payload.get("source") or "").strip()
        stage = str(payload.get("storage_stage") or "").strip()
        group = str(payload.get("group") or payload.get("release_group") or "").strip()
        category = str(payload.get("category") or "").strip()

        old_q = str(payload.get("old_quality") or "").strip()
        new_q = str(payload.get("quality") or "").strip() or format_quality_text(payload, compact=True)
        if old_q and new_q and old_q != new_q:
            lines.append("🌟 质量：" + _simplify_quality_text(
                f"{old_q} → {new_q}"))
        elif new_q and new_q != "标准画质":
            lines.append("🌟 质量：" + _simplify_quality_text(new_q))

        size_txt = _fmt_size_gb(payload.get("size_bytes"), str(payload.get("size_text") or ""))
        if size_txt:
            lines.append(f"💾 大小：{size_txt}")

        wash_reason = str(payload.get("wash_reason") or "").strip()
        if wash_reason:
            lines.append(f"🔄 洗版：{_strip_wash_prefix(wash_reason)}")

        decision_reason = str(payload.get("decision_reason") or "").strip()
        if decision_reason:
            lines.append(f"💡 决策：{decision_reason}")

        # 2.6.82：分类在类型（无则洗版）下方，时间在其后，
        # TMDB→来源→小组→积分，正文中间不留空行。
        if category:
            lines.append(f"📁 分类：{category}")
        lines.append(f"🕐 时间：{at_str}")

        detail_msg = str(payload.get("message") or "").strip()
        if detail_msg:
            lines.append(f"📌 说明：{detail_msg}")

        _tmdb = str(payload.get("tmdb_id") or payload.get("tmdb") or "").strip()
        if _tmdb:
            lines.append(f"🎬 TMDB：{_tmdb}")
        if origin:
            st_txt = STAGE_LABELS.get(stage, "")
            lines.append(f"📡 来源：{origin}（{st_txt}）" if st_txt else f"📡 来源：{origin}")
        if group:
            lines.append(f"👥 小组：{group}")
        # 2.6.88 栖影融合：积分行付费源集合（Re0/栖影）都显，
        # 栖影带源名后缀「🪙 积分：N分（栖影）」，Re0 保持定稿格式。
        _paid_label = ""
        if "栖影" in origin or "hdhaven" in origin.lower() \
                or str(payload.get("paid_source") or "").lower() == "hdhaven":
            _paid_label = "栖影"
        if payload.get("show_points") or ("re0" in origin.lower()) or _paid_label:
            pts = int(payload.get("points") or 0)
            pts_txt = "0 分（免费）" if pts <= 0 else f"{pts} 分"
            if _paid_label:
                pts_txt = (f"{pts}分（{_paid_label}）" if pts > 0
                           else f"0分（免费·{_paid_label}）")
            budget_left = payload.get("budget_remaining")
            if budget_left is not None:
                pts_txt += f" · 今日剩余 {int(budget_left)} 分"
            lines.append(f"🪙 积分：{pts_txt}")
        return "\n".join(lines)

    def render_download(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        is_wash = bool(payload.get("is_wash"))
        action = "洗版下载" if is_wash else "开始下载"
        return {
            "event_type": "download",
            "title": _fmt_media_title("📥", payload.get("title", ""), payload.get("year", ""), action),
            "text": self._build_body(payload),
            "image": str(payload.get("poster") or ""),
            "buttons": [],
        }

    def render_transfer(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        is_wash = bool(payload.get("is_wash"))
        action = "洗版已转存待入库" if is_wash else "已转存待入库"
        return {
            "event_type": "transfer",
            "title": _fmt_media_title("☁️", payload.get("title", ""), payload.get("year", ""), action),
            "text": self._build_body(payload),
            "image": str(payload.get("poster") or ""),
            "buttons": [],
        }

    def render_verified_ingest(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        is_movie = str(payload.get("media_type") or "").lower() in ("movie", "电影")
        is_wash = bool(payload.get("is_wash"))
        if is_wash:
            icon, action = "✨", "洗版入库"
        else:
            icon, action = "✅", ("新入库电影" if is_movie else "新入库剧集")
        return {
            "event_type": "wash_ingest" if is_wash else "verified_ingest",
            "title": _fmt_media_title(icon, payload.get("title", ""), payload.get("year", ""), action),
            "text": self._build_body(payload),
            "image": str(payload.get("poster") or ""),
            "buttons": [],
        }

    def render_verify_warn(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        cid = str(payload.get("claim_id") or "")
        return {
            "event_type": "verify_warn",
            "title": _fmt_media_title("⚠️", payload.get("title", ""), payload.get("year", ""), "Emby 验真告警"),
            "text": self._build_body({
                **payload,
                "message": str(payload.get("message") or "已整理超过 60 分钟但 Emby 仍未扫到该版本，系统每小时自动重刷自愈，也可立即手动触发。"),
            }),
            "image": str(payload.get("poster") or ""),
            "buttons": [[
                {"text": "🔄 立即重刷 CD2+Emby", "callback_data": f"mpt_verify_retry:{cid}"},
                {"text": "✓ 忽略此告警", "callback_data": f"mpt_verify_ignore:{cid}"},
            ]] if cid else [],
        }

    def render_organize_failure(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        rec_id = str(payload.get("record_id") or payload.get("id") or "")
        file_name = str(payload.get("file_name") or payload.get("title") or "未知文件")
        # 严格修复：取消按钮回调必须传 action=cancel（绝不传 ignore）
        buttons = [[
            {"text": "✨ 智能重整理", "callback_data": f"mpt_org_retry:{rec_id}"},
            {"text": "✖ 取消", "callback_data": f"mpt_org_cancel:{rec_id}"},
        ]] if rec_id else []
        return {
            "event_type": "organize_failure",
            "title": f"❌ 115 整理失败需处理\n{file_name}",
            "text": self._build_body(payload),
            "image": str(payload.get("poster") or ""),
            "buttons": buttons,
        }

    def render_test_samples(self) -> List[Dict[str, Any]]:
        """测试通知样例与生产 100% 共用同一渲染器，并统一标明【测试】。"""
        now_s = datetime.now().strftime("%Y-%m-%d %H:%M")
        samples = [
            self.render_download({
                "title": "样例电影·测试", "year": "2026", "media_type": "movie",
                "at": now_s, "origin": "MP · 示例站点", "category": "国产电影",
                "quality": "2160p 杜比视界", "size_text": "18.4 GB",
                "is_wash": True, "old_quality": "2160p HDR",
                "wash_reason": "动态范围提升（HDR→杜比视界）",
            }),
            self.render_transfer({
                "title": "样例剧集·测试", "year": "2026", "media_type": "tv",
                "episode_label": "S01E08", "at": now_s, "origin": "115 · Re0",
                "quality": "2160p HDR", "size_text": "3.2 GB",
                "decision_reason": "免费网盘最优秒转（免费 0 分 · 2160p HDR）",
                "show_points": True, "points": 0, "budget_remaining": 100,
            }),
            self.render_verified_ingest({
                "title": "样例剧集·测试", "year": "2026", "media_type": "tv",
                "episode_label": "S01E08", "at": now_s, "origin": "115 · Re0",
                "storage_stage": "CD2_115", "quality": "2160p HDR", "size_text": "3.2 GB",
            }),
            self.render_verified_ingest({
                "title": "样例电影·测试", "year": "2026", "media_type": "movie",
                "at": now_s, "origin": "MP · 示例站点", "storage_stage": "LOCAL",
                "is_wash": True, "old_quality": "1080p", "quality": "2160p BluRay 杜比视界",
                "size_text": "44.4 GB", "wash_reason": "分辨率提升（1080p→2160p） · 动态范围提升（SDR→杜比视界）",
            }),
            self.render_verify_warn({
                "claim_id": "test-sample-verify-001", "title": "样例电影·测试", "year": "2026",
                "media_type": "movie", "at": now_s, "origin": "115 · Re0",
                "storage_stage": "CD2_115", "quality": "2160p HDR",
            }),
        ]
        for s in samples:
            s["title"] = "【测试】" + s["title"]
        return samples
