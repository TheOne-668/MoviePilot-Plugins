# -*- coding: utf-8 -*-
"""
HrLink —— HR 种子定向硬链接

下载提交（DownloadAdded 事件）时命中 Hit&Run 的种子，自动改存到 HR 目录
并打 HR 标签；整理时按 HR 目录的 transfer_type=link 走硬链接，源文件留在
下载目录继续做种、不断种；非 HR 种子不受影响（仍走原目录移动+同步+删除）。

衔接点（2026-12-05 实测）：
- MP 核心层有 TorrentInfo.hit_and_run（布尔），TG 下载通知里显示
  "Hit&Run：是/否"；但整理链不读它，所以传输方式不能按 HR 自动切换，
  只能在下载时把保存路径改到一条 transfer_type=link 的专用目录。
- 整理轮询按下载器实时 save_path 做前缀匹配
  （_covered_by_downloader_monitor：文件路径在某 downloader 型目录的
  download_path 之下即被扫描到），所以只要种子保存路径落在 HR 目录下，
  就会按 HR 目录的 link 方式整理。
- 下载器客户端有 set_torrent_location(hash, location) 与
  set_torrents_tag(ids, tags)，经 DownloaderHelper().get_service(name)
  拿到 service.instance 后调用；删种子用 delete_torrents(delete_file=True)。
- v1.1.0 起清理也由本插件做（每小时一轮，daemon 线程）：按 HR 标签 /
  chdbits tracker + 累计做种 seeding_time >= 144 小时删种子及文件；
  同轮还跑安全网——直接加进 QB、绕过 MP 的 HR 种子不会触发 DownloadAdded
  分流，清理轮次里把仍在普通下载目录的 HR 种子挪进 HR 目录。
  此前这两件事由宿主机脚本 clean-hr-sources.sh + cron 每小时做，
  逻辑原样搬进插件（判定、阈值、跳过条件均不变），宿主机脚本退役后
  由插件接管；cleanup_live 开关关时只记日志不删不挪（dry-run）。
- 彩虹岛站规是小时数：H3 要求下载后 20 天内累计做种满 72 小时，H5 要求
  120 小时；删除阈值取 144 小时（120 小时最严 H5 + 24 小时缓冲）。
"""

import threading
import time
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

try:
    from app.plugins import _PluginBase
except Exception:  # pragma: no cover - standalone 语法检查用
    class _PluginBase:  # type: ignore[no-redef]
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            self._data: Dict[str, Any] = {}

        def get_data(self, key: str = None, default: Any = None, **_: Any) -> Any:
            return self._data.get(key, default)

        def save_data(self, key: str, value: Any, **_: Any) -> None:
            self._data[key] = value

        def update_config(self, config: Dict[str, Any], **_: Any) -> None:
            pass

        def post_message(self, *args: Any, **kwargs: Any) -> None:
            pass

try:
    from app.sdk.events import Event, eventmanager
except Exception:  # pragma: no cover - standalone 语法检查用
    class _EventManager:  # type: ignore[no-redef]
        @staticmethod
        def register(*_: Any, **__: Any):
            def decorator(fn):
                return fn

            return decorator

    eventmanager = _EventManager()  # type: ignore[assignment]

    class Event:  # type: ignore[no-redef]
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            self.event_data: Any = kwargs.get("event_data") or {}

try:
    from app.schemas import NotificationType
except Exception:  # pragma: no cover
    NotificationType = None

try:
    from app.schemas.types import EventType
except Exception:  # pragma: no cover
    EventType = None

try:
    from app.sdk.services import DownloaderHelper
except Exception:  # pragma: no cover
    DownloaderHelper = None

try:
    from app.application.directory import DirectoryHelper
except Exception:  # pragma: no cover
    DirectoryHelper = None

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger("HrLink")


DEFAULT_HR_DIR = "/downloads/HR-未整理/"
DEFAULT_DOWNLOADERS = ["qb"]
DEFAULT_HR_TAG = "HR"
# 分流重试：下载提交后种子可能尚未进入下载器，最多等 60 秒。
MAX_ATTEMPTS = 12
RETRY_INTERVAL = 5
# 整理目录里默认的下载根（兜底；正常走 DirectoryHelper 读配置）。
FALLBACK_ROOTS = ("/downloads/影视中心（未整理）/",)
# 清理默认值（v1.1.0）：每小时一轮；累计做种满 144 小时删种子及文件。
DEFAULT_CLEANUP_ENABLED = True
DEFAULT_CLEANUP_LIVE = False  # 关=只记日志不删不挪（dry-run）；线上配置已开 live
DEFAULT_CLEANUP_INTERVAL_HOURS = 1
DEFAULT_CLEANUP_THRESHOLD_HOURS = 144
# 安全网挪种后校验：最多轮询 3 次、每次间隔 3 秒。
CLEANUP_VERIFY_ATTEMPTS = 3
CLEANUP_VERIFY_INTERVAL = 3
# 清理时跳过的种子状态（正在校验 / 移动中，稍后再挪）。
CLEANUP_SKIP_STATES = ("checkingDL", "checkingUP", "moving")


def _ev_get(data: Any, key: str, default: Any = None) -> Any:
    """事件 payload 可能是 dict 也可能是 pydantic 对象，两种都取得到。"""
    if data is None:
        return default
    if isinstance(data, dict):
        return data.get(key, default)
    return getattr(data, key, default)


class HrLink(_PluginBase):
    # 插件名称
    plugin_name = "HR 保种硬链接"
    # 插件描述
    plugin_desc = "下载时命中 Hit&Run 的种子自动改存到 HR 目录并打 HR 标签，整理时走硬链接不断种；每小时清理到期 HR 种子（累计做种满 144 小时删种子及文件）并补分流绕过 MP 的 HR 种子。非 HR 不受影响。"
    # 插件图标
    plugin_icon = "hrlink.png"
    # 插件版本
    plugin_version = "1.3.1"
    # 插件作者
    plugin_author = "Hana-local"
    author_url = "https://github.com/Hana"
    # 插件配置项 ID 前缀
    plugin_config_prefix = "hrlink_"
    # 加载顺序
    plugin_order = 10
    # 可使用的用户级别
    auth_level = 1

    # 私有属性
    _enabled = True
    _downloaders = list(DEFAULT_DOWNLOADERS)
    _hr_dir = DEFAULT_HR_DIR
    _hr_tag = DEFAULT_HR_TAG
    _notify_on_fail = True
    # v1.1.0 清理配置（默认 dry-run；线上配置已开 live，见部署记录）
    _cleanup_enabled = DEFAULT_CLEANUP_ENABLED
    _cleanup_live = DEFAULT_CLEANUP_LIVE
    _cleanup_interval_hours = DEFAULT_CLEANUP_INTERVAL_HOURS
    _cleanup_threshold_hours = DEFAULT_CLEANUP_THRESHOLD_HOURS
    # 清理循环线程（init_plugin 起、stop_service 停）
    _cleanup_stop: Optional[threading.Event] = None
    _cleanup_thread: Optional[threading.Thread] = None

    def init_plugin(self, config: dict = None):
        if config:
            self._enabled = bool(config.get("enabled", True))
            dl = config.get("downloaders", "qb")
            if isinstance(dl, str):
                self._downloaders = [x.strip() for x in dl.split(",") if x.strip()]
            elif isinstance(dl, (list, tuple)):
                self._downloaders = [str(x).strip() for x in dl if str(x).strip()]
            if not self._downloaders:
                self._downloaders = list(DEFAULT_DOWNLOADERS)
            self._hr_dir = str(config.get("hr_dir") or DEFAULT_HR_DIR).strip()
            if not self._hr_dir.endswith("/"):
                self._hr_dir += "/"
            self._hr_tag = str(config.get("hr_tag") or DEFAULT_HR_TAG).strip() or DEFAULT_HR_TAG
            self._notify_on_fail = bool(config.get("notify_on_fail", True))
            self._cleanup_enabled = bool(config.get("cleanup_enabled", DEFAULT_CLEANUP_ENABLED))
            self._cleanup_live = bool(config.get("cleanup_live", DEFAULT_CLEANUP_LIVE))
            try:
                self._cleanup_interval_hours = max(
                    1, int(config.get("cleanup_interval_hours", DEFAULT_CLEANUP_INTERVAL_HOURS))
                )
            except (TypeError, ValueError):
                self._cleanup_interval_hours = DEFAULT_CLEANUP_INTERVAL_HOURS
            try:
                self._cleanup_threshold_hours = max(
                    1, int(config.get("cleanup_threshold_hours", DEFAULT_CLEANUP_THRESHOLD_HOURS))
                )
            except (TypeError, ValueError):
                self._cleanup_threshold_hours = DEFAULT_CLEANUP_THRESHOLD_HOURS
        logger.info(
            f"[HrLink] 插件已加载：启用={'是' if self._enabled else '否'}，"
            f"监听下载器={','.join(self._downloaders)}，HR 目录={self._hr_dir}，"
            f"HR 标签={self._hr_tag}，分流失败通知={'开' if self._notify_on_fail else '关'}，"
            f"清理={'开' if self._cleanup_enabled else '关'}"
            f"（每 {self._cleanup_interval_hours} 小时，满 {self._cleanup_threshold_hours} 小时删，"
            f"{'真实删除' if self._cleanup_live else 'dry-run 只记日志'})"
        )
        self._start_cleanup_loop()

    def get_state(self) -> bool:
        return self._enabled

    @staticmethod
    def get_render_mode():
        """声明使用 Vue 3 联邦组件渲染详情页与配置页（v1.3.0 方案B升级）。"""
        return "vue", "dist/assets"

    def get_api(self):
        """暴露只读状态、强制刷新与手动触发清理接口，供 Vue 详情页实时交互。"""
        return [
            {
                "path": "/status",
                "endpoint": self._api_status,
                "methods": ["GET"],
                "auth": "bear",
                "summary": "HR 保种与清理状态总览",
                "description": "返回 HR 种子实时列表（带 15 秒短缓存）、KPI 统计、分流与清理历史",
            },
            {
                "path": "/refresh",
                "endpoint": self._api_refresh,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "强制刷新 HR 种子列表",
                "description": "跳过 15 秒缓存，立即向下载器拉取最新 HR 种子状态",
            },
            {
                "path": "/cleanup_now",
                "endpoint": self._api_cleanup_now,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "手动执行一次清理巡检",
                "description": "立即跑一轮清理逻辑（严格遵循 cleanup_live 开关：关=仅演练不删）",
            },
        ]

    def _api_status(self, force: bool = False):
        """返回结构化状态数据（MP V3 统一 success/message/data 响应）。"""
        data = self._build_status_payload(force=bool(force))
        return {"success": True, "message": "ok", "data": data}

    def _api_refresh(self):
        """跳过缓存强制拉取下载器最新 HR 种子。"""
        data = self._build_status_payload(force=True)
        return {"success": True, "message": "已刷新下载器实时状态", "data": data}

    def _api_cleanup_now(self):
        """按当前 cleanup_live 策略手动触发一次清理扫描。"""
        if not self._enabled:
            return {"success": False, "message": "插件未启用", "data": None}
        try:
            self._cleanup_once()
        except Exception as exc:
            return {"success": False, "message": f"清理巡检异常：{exc}", "data": None}
        data = self._build_status_payload(force=True)
        mode = "实删模式" if self._cleanup_live else "演练模式（dry-run）"
        return {"success": True, "message": f"已完成一轮清理巡检（{mode}）", "data": data}

    def _available_downloaders(self) -> list[str]:
        """从 MP DownloaderHelper 读取已配置的下载器名称列表（供设置页下拉多选）。"""
        names: list[str] = []
        if DownloaderHelper is not None:
            for getter in ("get_configs", "get_services"):
                try:
                    fn = getattr(DownloaderHelper(), getter, None)
                    if callable(fn):
                        res = fn()
                        if isinstance(res, dict) and res:
                            names = [str(k).strip() for k in res.keys() if str(k).strip()]
                            break
                except Exception:
                    continue
        return list(dict.fromkeys([*names, *list(self._downloaders or [])]))

    def _build_status_payload(self, force: bool = False) -> dict:
        """汇总 HR 种子结构化列表、KPI、分流与清理历史，供 Vue 详情页消费。"""
        diversions = self._load_data("diversions", [])
        if not isinstance(diversions, list):
            diversions = []
        cleanups = self._load_data("cleanup_runs", [])
        if not isinstance(cleanups, list):
            cleanups = []
        completions = self._load_data("completions", [])
        if not isinstance(completions, list):
            completions = []
        live, live_err = self._live_hr_torrents(force=force)
        threshold_sec = self._cleanup_threshold_hours * 3600
        torrents_out = []
        seeding = downloading = due = organized_count = 0
        total_size = 0
        scanned = 0
        if live is not None:
            scanned, hr_torrents = live
            for t in hr_torrents:
                t = t or {}
                try:
                    prog = float(t.get("progress") or 0)
                except (TypeError, ValueError):
                    prog = 0.0
                try:
                    seed_sec = int(t.get("seeding_time") or 0)
                except (TypeError, ValueError):
                    seed_sec = 0
                tags = {x.strip() for x in str(t.get("tags") or "").split(",") if x.strip()}
                organized = "已整理" in tags
                organized_count += 1 if organized else 0
                state = str(t.get("state") or "")
                if prog >= 1:
                    if organized and seed_sec >= threshold_sec:
                        due += 1
                        status = "到期可清理"
                    elif state in ("pausedUP", "stoppedUP"):
                        status = "已暂停"
                    else:
                        seeding += 1
                        status = "保种中"
                else:
                    downloading += 1
                    status = self._state_label(state, prog)
                size = t.get("size") or t.get("total_size") or 0
                try:
                    size_int = int(size or 0)
                    total_size += size_int
                except (TypeError, ValueError):
                    size_int = 0
                remain = max(0, threshold_sec - seed_sec)
                pct = min(100, seed_sec * 100 // threshold_sec) if threshold_sec else 100
                try:
                    ratio = round(float(t.get("ratio") or 0), 2)
                except (TypeError, ValueError):
                    ratio = None
                added = t.get("added_on") or 0
                try:
                    added_text = datetime.fromtimestamp(int(added)).strftime("%m-%d %H:%M") if int(added) > 0 else "-"
                except (TypeError, ValueError, OSError):
                    added_text = "-"
                in_hr = str(t.get("save_path") or "").startswith(self._hr_dir)
                torrents_out.append({
                    "hash": str(t.get("hash") or ""),
                    "name": str(t.get("name") or ""),
                    "status": status,
                    "status_color": self._status_color(status),
                    "progress": round(prog * 100, 1),
                    "seed_hours": round(seed_sec / 3600.0, 1),
                    "seed_text": self._fmt_hours(seed_sec),
                    "threshold_hours": self._cleanup_threshold_hours,
                    "pct": pct,
                    "remain_sec": remain,
                    "remain_text": "已满" if remain == 0 else f"还差 {self._fmt_hours(remain)}",
                    "ratio": ratio,
                    "size": size_int,
                    "size_text": self._fmt_size(size_int),
                    "organized": organized,
                    "in_hr": in_hr,
                    "added_text": added_text,
                })
            torrents_out.sort(key=lambda r: (
                0 if r["status"] == "到期可清理" else 1 if r["status"] == "保种中" else 2,
                r["name"],
            ))
        hit_ok = sum(1 for d in diversions if "失败" not in str(d.get("status", "")))
        hit_fail = len(diversions) - hit_ok
        total_deleted = sum(int(c.get("deleted") or 0) for c in cleanups)
        total_diverted = sum(int(c.get("diverted") or 0) for c in cleanups)
        cache_ts = getattr(self, "_live_hr_cache_ts", 0.0) or 0.0
        cache_age = round(max(0.0, time.time() - cache_ts), 1) if cache_ts else 0.0
        return {
            "version": self.plugin_version,
            "enabled": self._enabled,
            "live_ok": live is not None,
            "live_err": live_err,
            "cache_age_sec": cache_age,
            "available_downloaders": self._available_downloaders(),
            "config": {
                "downloaders": list(self._downloaders),
                "hr_dir": self._hr_dir,
                "hr_tag": self._hr_tag,
                "notify_on_fail": self._notify_on_fail,
                "cleanup_enabled": self._cleanup_enabled,
                "cleanup_live": self._cleanup_live,
                "cleanup_interval_hours": self._cleanup_interval_hours,
                "cleanup_threshold_hours": self._cleanup_threshold_hours,
            },
            "kpi": {
                "hr_count": len(torrents_out) if live is not None else None,
                "scanned": scanned,
                "total_size_text": self._fmt_size(total_size),
                "seeding": seeding,
                "downloading": downloading,
                "due": due,
                "organized": organized_count,
                "hit_ok": hit_ok,
                "hit_fail": hit_fail,
                "total_deleted": total_deleted,
                "total_diverted": total_diverted,
            },
            "torrents": torrents_out,
            "diversions": list(reversed(diversions[-50:])),
            "cleanups": list(reversed(cleanups[-30:])),
            "completions": list(reversed(completions[-30:])),
        }

    def stop_service(self):
        """停清理循环线程（分流线程均为 daemon，随事件结束）。"""
        stop = self._cleanup_stop
        if stop is not None:
            stop.set()
        self._cleanup_stop = None
        self._cleanup_thread = None
        return

    # ---------------- 插件页面与配置 ----------------

    def get_form(self):
        """配置表单：启用、分流失败通知、监听下载器、HR 目录、HR 标签。"""
        return [
            {
                "component": "VForm",
                "content": [
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {"model": "enabled", "label": "启用插件"},
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {"model": "notify_on_fail", "label": "分流失败时发通知"},
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "downloaders",
                                            "label": "监听的下载器（逗号分隔）",
                                            "placeholder": "qb",
                                            "hint": "只处理这些下载器提交的 HR 种子，默认 qb（8888）；保种/刷流下载器不要填",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "hr_dir",
                                            "label": "HR 下载目录",
                                            "placeholder": DEFAULT_HR_DIR,
                                            "hint": "须与整理目录里 HR-保种那条的 download_path 一致",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "hr_tag",
                                            "label": "HR 标签",
                                            "placeholder": DEFAULT_HR_TAG,
                                            "hint": "分流时打到种子上，清理靠它识别 HR 种子",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {"model": "cleanup_enabled", "label": "启用每小时 HR 清理"},
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {"model": "cleanup_live", "label": "清理真实删除（关=只记日志不删不挪）"},
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "cleanup_interval_hours",
                                            "label": "清理间隔（小时）",
                                            "placeholder": "1",
                                            "hint": "每多少小时跑一轮清理",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "cleanup_threshold_hours",
                                            "label": "做种满多少小时删除",
                                            "placeholder": "144",
                                            "hint": "累计做种满该小时数且已整理才删种子及文件（144=120 最严 H5+24 缓冲）",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                ],
            }
        ], {
            "enabled": self._enabled,
            "downloaders": ",".join(self._downloaders),
            "hr_dir": self._hr_dir,
            "hr_tag": self._hr_tag,
            "notify_on_fail": self._notify_on_fail,
            "cleanup_enabled": self._cleanup_enabled,
            "cleanup_live": self._cleanup_live,
            "cleanup_interval_hours": self._cleanup_interval_hours,
            "cleanup_threshold_hours": self._cleanup_threshold_hours,
        }

    # ---------------- 页面辅助 ----------------

    @staticmethod
    def _fmt_size(value) -> str:
        try:
            size = float(value or 0)
        except (TypeError, ValueError):
            return "-"
        for unit in ("B", "KB", "MB", "GB", "TB"):
            if size < 1024 or unit == "TB":
                return f"{size:.1f} {unit}" if unit != "B" else f"{int(size)} B"
            size /= 1024
        return "-"

    @staticmethod
    def _fmt_hours(seconds) -> str:
        try:
            sec = int(seconds or 0)
        except (TypeError, ValueError):
            sec = 0
        if sec < 3600:
            return f"{sec // 60} 分钟"
        return f"{sec / 3600:.1f} 小时"

    @staticmethod
    def _state_label(state: str, progress: float) -> str:
        labels = {
            "downloading": "下载中", "forcedDL": "强制下载", "metaDL": "获取元数据",
            "queuedDL": "排队下载", "stalledDL": "下载停滞", "checkingDL": "校验中",
            "uploading": "保种中", "forcedUP": "强制保种", "queuedUP": "排队保种",
            "stalledUP": "保种中（无连接）", "checkingUP": "校验中",
            "pausedDL": "已暂停（未完成）", "pausedUP": "已暂停（已完成）",
            "stoppedDL": "已停止（未完成）", "stoppedUP": "已停止（已完成）",
            "error": "出错", "missingFiles": "文件丢失", "moving": "移动中",
        }
        return labels.get(state, state or ("已完成" if progress >= 1 else "未知"))

    # 配色（v1.2.1）：状态分层——绿=正常/完成，橙=待处理/注意，蓝=进行中，
    # 紫=HR 身份，红=失败，灰=空/暂停。深色底上用 Apple 系统色亮度。
    _COLORS = {
        "primary": "#A78BFA", "success": "#30D158", "warning": "#FF9F0A",
        "info": "#64D2FF", "teal": "#5EEAD4", "error": "#FF453A",
        "grey": "#98989F",
    }

    @classmethod
    def _chip(cls, text, color):
        return (str(text), color)

    @classmethod
    def _cell(cls, c):
        # (文字, 颜色名) 渲染为状态胶囊；普通值渲染为纯文本
        if isinstance(c, tuple) and len(c) == 2 and c[1] in cls._COLORS:
            return {"component": "td", "content": [{
                "component": "VChip",
                "props": {"size": "small", "variant": "tonal", "color": c[1],
                          "style": f"color:{cls._COLORS[c[1]]};font-weight:600"},
                "text": str(c[0]),
            }]}
        return {"component": "td", "text": str(c)}

    @classmethod
    def _table(cls, headers, rows, empty_text):
        body = rows or [[empty_text] + [""] * (len(headers) - 1)]
        return {
            "component": "VTable",
            "props": {"density": "compact", "hover": True},
            "content": [
                {"component": "thead", "content": [{"component": "tr", "content": [
                    {"component": "th",
                     "props": {"class": "text-medium-emphasis", "style": "font-size:12px"},
                     "text": h} for h in headers]}]},
                {"component": "tbody", "content": [
                    {"component": "tr", "content": [cls._cell(c) for c in row]}
                    for row in body]},
            ],
        }

    @classmethod
    def _section_title(cls, text, color):
        return {"component": "VCardTitle", "content": [
            {"component": "span",
             "props": {"style": f"color:{cls._COLORS[color]};margin-right:8px;font-size:13px"},
             "text": "●"},
            {"component": "span", "text": text},
        ]}

    @classmethod
    def _kpi(cls, label, value, sub, color="primary", dim=False):
        # dim=True（值为 0/空）时数字转灰，顶边保留身份色，一眼分清有无状态
        hex_color = cls._COLORS.get(color, cls._COLORS["primary"])
        value_color = cls._COLORS["grey"] if dim else hex_color
        return {
            "component": "VCol", "props": {"cols": 6, "md": 3},
            "content": [{
                "component": "VCard",
                "props": {"variant": "tonal", "color": color,
                          "style": f"border-top:3px solid {hex_color}"},
                "content": [{"component": "VCardText", "content": [
                    {"component": "div", "props": {"class": "text-caption text-medium-emphasis"}, "text": label},
                    {"component": "div",
                     "props": {"class": "text-h5",
                               "style": f"color:{value_color};font-weight:600"},
                     "text": str(value)},
                    {"component": "div", "props": {"class": "text-caption text-medium-emphasis"}, "text": sub},
                ]}],
            }],
        }

    @staticmethod
    def _status_color(status):
        if status in ("保种中", "强制保种", "排队保种", "保种中（无连接）"):
            return "success"
        if status == "到期可清理":
            return "warning"
        if "下载" in status or status in ("获取元数据", "移动中"):
            return "info"
        if status in ("出错", "文件丢失", "下载停滞"):
            return "error"
        if "校验" in status:
            return "primary"
        return "grey"

    _LIVE_HR_CACHE_TTL = 15.0

    def _live_hr_torrents(self, force: bool = False):
        """读下载器筛 HR 种子（带 15 秒短缓存防频繁打开页面压垮 qB；force=True 立即重拉）。"""
        now = time.time()
        cached = getattr(self, "_live_hr_cache", None)
        cached_ts = getattr(self, "_live_hr_cache_ts", 0.0) or 0.0
        if not force and cached is not None and (now - cached_ts) < self._LIVE_HR_CACHE_TTL:
            return cached
        client, err = self._cleanup_client()
        if client is None:
            return None, err
        try:
            torrents, is_err = client.get_torrents()
        except Exception as exc:
            return None, f"取种子列表失败：{exc}"
        if is_err:
            return None, "取种子列表失败"
        hr = [t for t in (torrents or []) if self._is_hr_torrent(client, t or {})]
        res = ((len(torrents or []), hr), "")
        self._live_hr_cache = res
        self._live_hr_cache_ts = now
        return res

    def get_page(self):
        """详情页：HR 命中 / 保种进度 / 完成情况总览（实时读下载器）。"""
        diversions = self._load_data("diversions", [])
        if not isinstance(diversions, list):
            diversions = []
        cleanups = self._load_data("cleanup_runs", [])
        if not isinstance(cleanups, list):
            cleanups = []
        completions = self._load_data("completions", [])
        if not isinstance(completions, list):
            completions = []
        live, live_err = self._live_hr_torrents()
        threshold_sec = self._cleanup_threshold_hours * 3600
        rows = []
        seeding = downloading = due = organized_count = 0
        total_size = 0
        scanned = 0
        if live is not None:
            scanned, hr_torrents = live
            for t in hr_torrents:
                t = t or {}
                try:
                    prog = float(t.get("progress") or 0)
                except (TypeError, ValueError):
                    prog = 0
                try:
                    seed_sec = int(t.get("seeding_time") or 0)
                except (TypeError, ValueError):
                    seed_sec = 0
                tags = {x.strip() for x in str(t.get("tags") or "").split(",") if x.strip()}
                organized = "已整理" in tags
                organized_count += 1 if organized else 0
                state = str(t.get("state") or "")
                if prog >= 1:
                    if organized and seed_sec >= threshold_sec:
                        due += 1
                        status = "到期可清理"
                    elif state in ("pausedUP", "stoppedUP"):
                        status = "已暂停"
                    else:
                        seeding += 1
                        status = "保种中"
                else:
                    downloading += 1
                    status = self._state_label(state, prog)
                size = t.get("size") or t.get("total_size") or 0
                try:
                    total_size += int(size or 0)
                except (TypeError, ValueError):
                    pass
                remain = max(0, threshold_sec - seed_sec)
                pct = min(100, seed_sec * 100 // threshold_sec) if threshold_sec else 100
                try:
                    ratio = float(t.get("ratio") or 0)
                    ratio_text = f"{ratio:.2f}"
                except (TypeError, ValueError):
                    ratio_text = "-"
                added = t.get("added_on") or 0
                try:
                    added_text = datetime.fromtimestamp(int(added)).strftime("%m-%d %H:%M") if int(added) > 0 else "-"
                except (TypeError, ValueError, OSError):
                    added_text = "-"
                in_hr = str(t.get("save_path") or "").startswith(self._hr_dir)
                rows.append([
                    str(t.get("name") or "")[:70],
                    self._chip(status, self._status_color(status)),
                    f"{prog * 100:.1f}%",
                    f"{self._fmt_hours(seed_sec)} / {self._cleanup_threshold_hours} 小时（{pct}%）",
                    self._chip("已满", "warning") if remain == 0 else f"还差 {self._fmt_hours(remain)}",
                    ratio_text,
                    self._fmt_size(size),
                    self._chip("已整理", "success") if organized else self._chip("未整理", "warning"),
                    self._chip("HR 目录", "primary") if in_hr else self._chip("普通目录", "warning"),
                    added_text,
                ])
            rows.sort(key=lambda r: (0 if r[1][0] == "到期可清理" else 1 if r[1][0] == "保种中" else 2, r[0]))
        hit_ok = sum(1 for d in diversions if "失败" not in str(d.get("status", "")))
        hit_fail = len(diversions) - hit_ok
        total_deleted = sum(int(c.get("deleted") or 0) for c in cleanups)
        total_diverted = sum(int(c.get("diverted") or 0) for c in cleanups)
        last_cleanup = cleanups[-1] if cleanups else {}
        content = [
            {"component": "VRow", "content": [
                self._kpi("当前 HR 种子", len(rows) if live is not None else "-",
                          f"下载器共 {scanned} 个种子" if live is not None else live_err,
                          "primary", dim=not rows),
                self._kpi("保种中", seeding, f"下载中 {downloading} · 已整理 {organized_count}",
                          "success", dim=seeding == 0),
                self._kpi("到期可清理", due, f"满 {self._cleanup_threshold_hours} 小时且已整理",
                          "warning", dim=due == 0),
                self._kpi("HR 占用空间", self._fmt_size(total_size), "当前 HR 种子总大小",
                          "info", dim=total_size == 0),
            ]},
            {"component": "VRow", "content": [
                self._kpi("累计命中分流", hit_ok, f"失败 {hit_fail}（最近 {len(diversions)} 条记录内）",
                          "teal", dim=hit_ok == 0),
                self._kpi("安全网补分流", total_diverted, "绕过 MP 的 HR 种子补挪",
                          "warning", dim=total_diverted == 0),
                self._kpi("累计清理完成", max(total_deleted, len(completions)), "到期删除种子及文件",
                          "success", dim=max(total_deleted, len(completions)) == 0),
                self._kpi("最近一轮清理", last_cleanup.get("time", "暂无"),
                          f"扫描 {last_cleanup.get('scanned', 0)} · HR {last_cleanup.get('hr', 0)} · "
                          f"到期 {last_cleanup.get('due', 0)} · 已删 {last_cleanup.get('deleted', 0)}"
                          if last_cleanup else "下一轮清理后显示",
                          "grey", dim=not last_cleanup),
            ]},
        ]
        if live is None:
            content.append({"component": "VAlert", "props": {
                "type": "warning", "variant": "tonal", "class": "mt-3",
                "text": f"实时读取下载器失败：{live_err}。下方为历史记录，保种情况暂时看不到。"}})
        elif not rows:
            content.append({"component": "VAlert", "props": {
                "type": "info", "variant": "tonal", "class": "mt-3",
                "text": "当前下载器里没有 HR 种子。下一部命中 Hit&Run 的种子下载时会自动分流到 HR 目录，"
                        "并在这里显示保种进度；历史命中与完成情况见下方。"}})
        content.append({
            "component": "VCard", "props": {"variant": "tonal", "class": "mt-3"},
            "content": [
                self._section_title(f"HR 种子保种情况（{len(rows)} 个）", "success" if seeding else "primary"),
                {"component": "VCardText", "props": {"class": "text-caption text-medium-emphasis"},
                 "text": f"删除条件三者缺一不可：下载完成 + 已整理入库 + 累计做种满 {self._cleanup_threshold_hours} 小时。"
                         "未整理的不删（宁可留着），到期后由每小时清理自动删除。"},
                self._table(
                    ["名称", "状态", "下载进度", "已做种", "距清理", "分享率", "大小", "整理", "目录", "添加时间"],
                    rows, "暂无 HR 种子"),
            ],
        })
        content.append({
            "component": "VCard", "props": {"variant": "tonal", "class": "mt-3"},
            "content": [
                self._section_title("命中分流记录（最近 10 条）", "teal"),
                self._table(
                    ["时间", "名称", "结果", "保存目录"],
                    [[d.get("time", ""), str(d.get("name", ""))[:70],
                      self._chip(d.get("status", ""),
                                 "error" if "失败" in str(d.get("status", ""))
                                 else "warning" if "补分流" in str(d.get("status", ""))
                                 else "success"),
                      d.get("save_path", "")]
                     for d in reversed(diversions[-10:])],
                    "暂无命中记录"),
            ],
        })
        content.append({
            "component": "VCard", "props": {"variant": "tonal", "class": "mt-3"},
            "content": [
                self._section_title("保种完成记录（最近 10 条）", "success"),
                {"component": "VCardText", "props": {"class": "text-caption text-medium-emphasis"},
                 "text": "做种满阈值并已整理、被清理删除的种子记在这里（v1.2.0 起记录）。"},
                self._table(
                    ["完成时间", "名称", "累计做种", "结果"],
                    [[c.get("time", ""), str(c.get("name", ""))[:70],
                      self._fmt_hours(c.get("seeding_time", 0)),
                      self._chip(c.get("status", "已删除种子及文件"), "success")]
                     for c in reversed(completions[-10:])],
                    "暂无完成记录"),
            ],
        })
        content.append({
            "component": "VCard", "props": {"variant": "tonal", "class": "mt-3"},
            "content": [
                self._section_title("清理轮次（最近 5 轮）", "grey"),
                self._table(
                    ["时间", "扫描", "HR", "到期", "已删", "补分流", "模式"],
                    [[c.get("time", ""), c.get("scanned", 0), c.get("hr", 0), c.get("due", 0),
                      c.get("deleted", 0), c.get("diverted", 0),
                      self._chip("真实删除", "warning") if c.get("live") else self._chip("dry-run", "grey")]
                     for c in reversed(cleanups[-5:])],
                    "暂无清理记录"),
                {"component": "VCardText", "props": {"class": "text-caption text-medium-emphasis"},
                 "text": f"配置：{'已启用' if self._enabled else '未启用'} · 监听 {'、'.join(self._downloaders)} · "
                         f"HR 目录 {self._hr_dir} · 标签 {self._hr_tag} · "
                         f"清理{'开' if self._cleanup_enabled else '关'}（每 {self._cleanup_interval_hours} 小时，"
                         f"{'真实删除' if self._cleanup_live else 'dry-run 只记日志'}）· "
                         f"分流失败通知{'开' if self._notify_on_fail else '关'}。非 HR 种子不受影响。"},
            ],
        })
        return content

    # ---------------- 事件：下载提交时分流 ----------------

    @eventmanager.register(EventType.DownloadAdded)
    def download_added(self, event: Event):
        """下载提交事件：命中 Hit&Run 的种子，后台线程改存到 HR 目录。"""
        if not self.get_state():
            return
        try:
            data = event.event_data if event is not None else None
            if not data:
                return
            downloader = _ev_get(data, "downloader")
            if not downloader or downloader not in self._downloaders:
                return
            torrent_hash = _ev_get(data, "hash")
            context = _ev_get(data, "context")
            if not torrent_hash or context is None:
                return
            torrent_info = _ev_get(context, "torrent_info")
            if torrent_info is None:
                return
            if not _ev_get(torrent_info, "hit_and_run"):
                return
            name = (
                _ev_get(torrent_info, "title")
                or _ev_get(torrent_info, "name")
                or torrent_hash
            )
            logger.info(f"[HrLink] 命中 Hit&Run，准备分流：{name}（{torrent_hash}）")
            thread = threading.Thread(
                target=self._divert,
                args=(torrent_hash, downloader, str(name)),
                name="hrlink-divert",
                daemon=True,
            )
            thread.start()
        except Exception as err:
            logger.error(f"[HrLink] 处理下载提交事件失败：{err}")

    # ---------------- 分流执行 ----------------

    def _divert(self, torrent_hash: str, downloader: str, name: str) -> None:
        """把种子改存到 HR 目录并打 HR 标签，带重试与校验；失败发通知。"""
        hr_dir = self._hr_dir
        tag = self._hr_tag
        last_err = ""
        for _ in range(MAX_ATTEMPTS):
            try:
                if DownloaderHelper is None:
                    last_err = "DownloaderHelper 不可用"
                    break
                service = DownloaderHelper().get_service(name=downloader)
                if not service or not getattr(service, "instance", None):
                    last_err = "下载器服务不可用"
                else:
                    client = service.instance
                    if client.is_inactive():
                        last_err = "下载器未连接"
                    else:
                        torrents, is_err = client.get_torrents(ids=[torrent_hash])
                        if is_err or not torrents:
                            last_err = "下载器中暂无该种子"
                        else:
                            current = torrents[0] or {}
                            save_path = str(current.get("save_path") or "").strip()
                            tags = [
                                x.strip()
                                for x in str(current.get("tags") or "").split(",")
                                if x.strip()
                            ]
                            if save_path.startswith(hr_dir):
                                if tag not in tags:
                                    client.set_torrents_tag([torrent_hash], [tag])
                                logger.info(f"[HrLink] 已在 HR 目录：{name}（{save_path}）")
                                self._record_diversion(name, torrent_hash, save_path, "已在 HR 目录")
                                return
                            new_location = self._hr_location(save_path)
                            if not client.set_torrent_location(torrent_hash, new_location):
                                last_err = "设置保存目录失败"
                            else:
                                client.set_torrents_tag([torrent_hash], [tag])
                                time.sleep(2)
                                torrents2, err2 = client.get_torrents(ids=[torrent_hash])
                                if not err2 and torrents2:
                                    sp2 = str(torrents2[0].get("save_path") or "").strip()
                                    if sp2.startswith(hr_dir):
                                        logger.info(f"[HrLink] 已分流到 HR 目录：{name} → {sp2}")
                                        self._record_diversion(name, torrent_hash, sp2, "已分流")
                                        return
                                last_err = "分流后校验未通过（保存目录仍不在 HR 目录下）"
            except Exception as err:
                last_err = str(err)
            time.sleep(RETRY_INTERVAL)
        logger.error(f"[HrLink] HR 分流失败（已重试 60 秒）：{name} {torrent_hash}，原因：{last_err}")
        self._record_diversion(name, torrent_hash, "", f"分流失败：{last_err}")
        if self._notify_on_fail:
            try:
                mtype = NotificationType.Subscribe if NotificationType is not None else None
                self.post_message(
                    mtype=mtype,
                    title="HR 分流失败",
                    text=f"HR 种子 {name} 未能改存到 HR 目录（{last_err}），请手动处理，"
                    "否则整理时会按移动方式整理并断种。",
                )
            except Exception as err:
                logger.warning(f"[HrLink] 发送分流失败通知失败：{err}")

    def _hr_location(self, save_path: str) -> str:
        """把原保存路径的下载根换成 HR 目录，保留后面的分类子目录。"""
        roots: List[str] = []
        try:
            if DirectoryHelper is not None:
                for d in DirectoryHelper().get_download_dirs():
                    p = getattr(d, "download_path", None)
                    if p:
                        roots.append(str(p).rstrip("/") + "/")
        except Exception:
            pass
        for r in FALLBACK_ROOTS:
            if r not in roots:
                roots.append(r)
        best = ""
        for r in roots:
            if save_path.startswith(r) and len(r) > len(best):
                best = r
        if best:
            return self._hr_dir.rstrip("/") + "/" + save_path[len(best):]
        return self._hr_dir

    def _hr_roots(self) -> List[str]:
        """下载根列表（HR 目录本身除外），安全网挪种时判断保存路径归属。"""
        roots: List[str] = []
        try:
            if DirectoryHelper is not None:
                for d in DirectoryHelper().get_download_dirs():
                    p = getattr(d, "download_path", None)
                    if p:
                        p = str(p).rstrip("/") + "/"
                        if p != self._hr_dir and p not in roots:
                            roots.append(p)
        except Exception:
            pass
        for r in FALLBACK_ROOTS:
            if r not in roots:
                roots.append(r)
        return roots

    # ---------------- 每小时清理（v1.1.0） ----------------

    def _start_cleanup_loop(self):
        """起清理循环线程（加载时跑一次首轮，之后按间隔跑；已在跑不重复起）。"""
        thread = self._cleanup_thread
        if thread is not None and thread.is_alive():
            return
        stop = threading.Event()
        self._cleanup_stop = stop
        thread = threading.Thread(
            target=self._cleanup_loop, args=(stop,), name="hrlink-cleanup", daemon=True
        )
        self._cleanup_thread = thread
        thread.start()

    def _cleanup_loop(self, stop: threading.Event):
        """清理循环：首轮立即跑，之后每间隔跑一轮；stop 置位即退出。"""
        first = True
        while not stop.is_set():
            if first:
                first = False
            else:
                # 按间隔等待，等待中收到 stop 即退出（不拖到下一轮）。
                if stop.wait(self._cleanup_interval_hours * 3600):
                    break
            if not self.get_state() or not self._cleanup_enabled:
                continue
            try:
                self._cleanup_once()
            except Exception as err:
                logger.error(f"[HrLink] HR 清理轮次失败：{err}")

    def _cleanup_client(self):
        """取第一个已配置下载器的客户端（只认 qb，不碰 33666 保种实例）。"""
        if DownloaderHelper is None:
            return None, "DownloaderHelper 不可用"
        for name in self._downloaders:
            try:
                service = DownloaderHelper().get_service(name=name)
            except Exception as err:
                return None, f"取下载器服务失败：{err}"
            if not service or not getattr(service, "instance", None):
                continue
            client = service.instance
            if client.is_inactive():
                return None, "下载器未连接"
            return client, ""
        return None, "下载器服务不可用"

    def _is_hr_torrent(self, client, torrent: Dict[str, Any]) -> bool:
        """HR 判定（与宿主机脚本同一口径）：标签含 HR，或 tracker 含 chdbits。

        tracker 字段为空时调 get_trackers 逐个查；查不到按非 HR 处理。
        """
        tags = {
            x.strip()
            for x in str(torrent.get("tags") or "").split(",")
            if x.strip()
        }
        if self._hr_tag in tags:
            return True
        tracker = str(torrent.get("tracker") or "").lower()
        if "chdbits" in tracker:
            return True
        if not tracker:
            try:
                urls = client.get_trackers(str(torrent.get("hash") or ""))
            except Exception:
                return False
            if urls is None:
                return False
            return any("chdbits" in str(u).lower() for u in urls)
        return False

    def _cleanup_verify_diverted(self, client, torrent_hash: str) -> str:
        """安全网挪种后校验：轮询确认保存目录已进 HR 目录且带 HR 标签。"""
        for _ in range(CLEANUP_VERIFY_ATTEMPTS):
            try:
                torrents, is_err = client.get_torrents(ids=[torrent_hash])
                if not is_err and torrents:
                    current = torrents[0] or {}
                    sp = str(current.get("save_path") or "").strip()
                    tags = {
                        x.strip()
                        for x in str(current.get("tags") or "").split(",")
                        if x.strip()
                    }
                    if sp.startswith(self._hr_dir) and self._hr_tag in tags:
                        return sp
            except Exception:
                pass
            time.sleep(CLEANUP_VERIFY_INTERVAL)
        return ""

    def _cleanup_once(self):
        """一轮清理：删到期 HR 种子 + 安全网补分流绕过 MP 的 HR 种子。

        判定与宿主机 clean-hr-sources.sh 同口径（v1.1.0 原样搬进插件）：
        - 到期删除（缺一不可）：HR 种子、已完成（progress==1）、MP 已整理
          （标签含“已整理”，整理失败/从未入库的不删，宁可留着）、
          累计做种 seeding_time >= 阈值（默认 144 小时）。
          删种子及下载目录那份源文件（已整理那份是硬链接，CD2 备份上传后
          才会删组织目录那份，115 上的副本不受影响）。
        - 安全网：仍在普通下载目录的 HR 种子挪进 HR 目录；跳过已在 HR 目录、
          已整理、正在校验/移动中、保存路径不在已知下载目录、本轮已到期删除的。
        - cleanup_live 关时只记日志不删不挪（dry-run）。
        """
        client, err = self._cleanup_client()
        if client is None:
            logger.warning(f"[HrLink] HR 清理跳过：{err}")
            return
        threshold = self._cleanup_threshold_hours * 3600
        live = self._cleanup_live
        hr_dir = self._hr_dir
        hr_tag = self._hr_tag
        torrents, is_err = client.get_torrents()
        if is_err:
            logger.warning("[HrLink] HR 清理跳过：取种子列表失败")
            return
        roots = self._hr_roots()
        scanned = len(torrents)
        hr_count = 0
        due: List[Tuple[str, str, int]] = []
        to_divert: List[Tuple[str, str, str, str]] = []
        for t in torrents:
            t = t or {}
            if not self._is_hr_torrent(client, t):
                continue
            hr_count += 1
            torrent_hash = str(t.get("hash") or "")
            name = str(t.get("name") or torrent_hash)[:80]
            if not torrent_hash:
                continue
            tags = {
                x.strip()
                for x in str(t.get("tags") or "").split(",")
                if x.strip()
            }
            try:
                prog = float(t.get("progress") or 0)
            except (TypeError, ValueError):
                prog = 0
            try:
                seeding = int(t.get("seeding_time") or 0)
            except (TypeError, ValueError):
                seeding = 0
            organized = "已整理" in tags
            save_path = str(t.get("save_path") or "").strip()
            state = str(t.get("state") or "")
            # --- 删除判定 ---
            if prog == 1 and organized and seeding >= threshold:
                due.append((torrent_hash, name, seeding))
                logger.info(
                    f"[HrLink] 清理到期：{name}（seeding_time={seeding}s，约 {seeding // 3600} 小时）"
                )
                continue
            reasons = []
            if prog != 1:
                reasons.append("未完成")
            if not organized:
                reasons.append("未整理")
            if seeding < threshold:
                reasons.append(f"做种 {seeding // 3600} 小时未满 {self._cleanup_threshold_hours} 小时")
            logger.info(f"[HrLink] 清理未到期：{name}（{'、'.join(reasons)}）")
            # --- 安全网：仍在普通下载目录的 HR 种子，挪进 HR 目录 ---
            if save_path.startswith(hr_dir):
                logger.info(f"[HrLink] 安全网跳过：{name}（已在 HR 目录）")
                continue
            if organized:
                logger.info(f"[HrLink] 安全网跳过：{name}（已整理，文件已在媒体库，不挪）")
                continue
            if state in CLEANUP_SKIP_STATES:
                logger.info(f"[HrLink] 安全网跳过：{name}（正在 {state}，稍后再挪）")
                continue
            target = self._hr_location(save_path)
            # _hr_location 兜底会返回 HR 目录本身；保存路径不在已知根下时不挪。
            if not any(save_path.startswith(r) for r in roots):
                logger.info(f"[HrLink] 安全网跳过：{name}（保存路径 {save_path} 不在已知下载目录）")
                continue
            to_divert.append((torrent_hash, name, save_path, target))
        logger.info(
            f"[HrLink] 清理扫描 {scanned} 个种子，HR {hr_count} 个，"
            f"到期 {len(due)} 个，待分流 {len(to_divert)} 个"
            f"（{'真实删除' if live else 'dry-run'}）"
        )
        deleted = 0
        if not due:
            logger.info("[HrLink] 清理：无到期 HR 种子，本轮不删除")
        elif not live:
            for h, name, seeding in due:
                logger.info(f"[HrLink] 清理 DRY-RUN：本应删除 {name}（{h}，seeding_time={seeding}s），未执行")
        else:
            for h, name, seeding in due:
                try:
                    ok = client.delete_torrents(delete_file=True, ids=[h])
                except Exception as err:
                    ok = False
                    logger.error(f"[HrLink] 清理删除失败：{name}（{h}）：{err}")
                if ok:
                    deleted += 1
                    self._record_completion(name, h, seeding)
                    logger.info(f"[HrLink] 清理已删除：{name}（{h}，seeding_time={seeding}s，含文件）")
                else:
                    logger.error(f"[HrLink] 清理删除失败：{name}（{h}，seeding_time={seeding}s）")
        diverted = 0
        if not to_divert:
            logger.info("[HrLink] 安全网：无待分流 HR 种子")
        elif not live:
            for h, name, src, dst in to_divert:
                logger.info(f"[HrLink] 安全网 DRY-RUN：本应分流 {name}（{h}）：{src} → {dst}，未执行")
        else:
            for h, name, src, dst in to_divert:
                try:
                    moved = client.set_torrent_location(h, dst)
                    tagged = client.set_torrents_tag([h], [hr_tag])
                except Exception as err:
                    logger.error(f"[HrLink] 安全网分流失败：{name}（{h}）：{err}")
                    continue
                if not (moved and tagged):
                    logger.error(f"[HrLink] 安全网分流失败：{name}（{h}），移动/打标签未成功")
                    continue
                sp2 = self._cleanup_verify_diverted(client, h)
                if sp2:
                    diverted += 1
                    self._record_diversion(name, h, sp2, "安全网补分流")
                    logger.info(f"[HrLink] 安全网已分流：{name}（{h}）：{src} → {sp2}")
                else:
                    logger.error(f"[HrLink] 安全网分流校验未通过：{name}（{h}），保存目录仍不在 HR 目录下")
            logger.info(f"[HrLink] 安全网：已分流 {diverted}/{len(to_divert)} 个")
        self._record_cleanup_run(scanned, hr_count, len(due), deleted, diverted, live)
        logger.info("[HrLink] 清理完成")

    def _record_cleanup_run(self, scanned: int, hr: int, due: int, deleted: int, diverted: int, live: bool) -> None:
        """记一轮清理摘要（最近 20 轮，详情页展示用）。"""
        try:
            items = self._load_data("cleanup_runs", [])
            if not isinstance(items, list):
                items = []
            items.append(
                {
                    "time": datetime.now().strftime("%m-%d %H:%M"),
                    "scanned": scanned,
                    "hr": hr,
                    "due": due,
                    "deleted": deleted,
                    "diverted": diverted,
                    "live": live,
                }
            )
            self._save_data_safe("cleanup_runs", items[-20:])
        except Exception as err:
            logger.warning(f"[HrLink] 记录清理结果失败：{err}")

    # ---------------- 数据 ----------------

    def _load_data(self, key: str, default: Any = None) -> Any:
        try:
            value = self.get_data(key)
            return default if value is None else value
        except Exception:
            return default

    def _save_data_safe(self, key: str, value: Any) -> None:
        try:
            self.save_data(key, value)
        except Exception as err:
            logger.warning(f"[HrLink] 保存数据 {key} 失败：{err}")

    def _record_diversion(self, name: str, torrent_hash: str, save_path: str, status: str) -> None:
        try:
            items = self._load_data("diversions", [])
            if not isinstance(items, list):
                items = []
            items.append(
                {
                    "time": datetime.now().strftime("%m-%d %H:%M"),
                    "name": str(name)[:60],
                    "hash": torrent_hash,
                    "save_path": save_path,
                    "status": status,
                }
            )
            self._save_data_safe("diversions", items[-20:])
        except Exception as err:
            logger.warning(f"[HrLink] 记录分流结果失败：{err}")

    def _record_completion(self, name: str, torrent_hash: str, seeding_time: int) -> None:
        """记一条保种完成（到期删除），详情页展示用，最近 50 条。"""
        try:
            items = self._load_data("completions", [])
            if not isinstance(items, list):
                items = []
            items.append(
                {
                    "time": datetime.now().strftime("%m-%d %H:%M"),
                    "name": str(name)[:80],
                    "hash": torrent_hash,
                    "seeding_time": int(seeding_time or 0),
                    "status": "已删除种子及文件",
                }
            )
            self._save_data_safe("completions", items[-50:])
        except Exception as err:
            logger.warning(f"[HrLink] 记录保种完成失败：{err}")
