# 订阅助手（自用版）来源说明

- 本插件是本地自用 fork，fork 自 InfinityPacer/MoviePilot-Plugins 的
  SubscribeAssistantEnhanced（订阅助手（增强版））v0.7.15，
  上游仓库：https://github.com/InfinityPacer/MoviePilot-Plugins
  上游插件目录：plugins.v3/subscribeassistantenhanced/
- 自用版标识：类名 SubscribeAssistantPlus、目录 subscribeassistantplus、
  显示名「订阅助手（自用版）」、版本 1.0.0。
- 协议：GPL-3.0，全文见同目录 LICENSE。
- 原始未改副本保存在源码库 baseline/，可与本目录做 diff 核对全部改动。

## 改动清单（相对上游 0.7.15）

### 改名

- 类名 SubscribeAssistantEnhanced → SubscribeAssistantPlus，类属性引用同步。
- 显示名「订阅助手（增强版）」→「订阅助手（自用版）」（含前端三语标题、
  子模块 plugin_name 默认值、summary 标题）；plugin_version 0.7.15 → 1.0.0。
- 配置前缀 subscribeassistantenhanced_ → subscribeassistantplus_。
  注意：配置与插件任务数据按新插件 ID/前缀隔离，切换时需迁移或重新配置，
  本源码准备不做数据迁移。
- 图标改本地文件 subscribeassistantplus.png（取自前端 sae-logo.png），
  不再引用上游 raw 图标 URL，离线可用。
- guard.py 三处 data.source 改为 "subscribeassistantplus"。
- 前端：联邦 name 改 SubscribeAssistantPlus；summary 接口路径改
  plugin/SubscribeAssistantPlus/summary；package.json 名称/版本同步；
  vite/tsconfig/eslint/package.json 中的上游目录路径改 subscribeassistantplus。
  配置页「查看文档」链接仍指向上游 README（出处引用，功能说明仍适用）。
  前端内部 CSS 前缀 sae- 与 SaeConfig 类型名、sae-logo.png 文件名保留未改：
  属内部实现命名，改名只会造成大面积无意义 diff，不影响插件标识隔离。
- README 标题与 API/日志路径更新为自用版，历史版本日志保留原样；
  docs/architecture.md 类名与路径同步。

### 三处修复

1. 未入库电影不计时（__init__.py）：电影无下载记录且 note 为空（未入库）时，
   洗版巡检跳过、不写首次观察锚点，存量锚点本轮忽略不删；
   首次有下载记录或入库（note 非空）后才起算。已入库但无下载记录时，
   无起算标记的存量锚点视为未入库期间写入、忽略旧值以当前时间重新起算，
   并补写 best_version_anchor_started 标记；有下载记录时锚点值不变、只补标记。
   剧集分集洗版与已入库电影的既有计时行为不变
   （例外：升级前已入库、无下载记录且锚点无标记的电影，时限会一次性重新起算，
   方向是延长洗版窗口、不会提前终止）。
2. 分集洗版时限 P 态跳过（__init__.py _episode_best_version_overdue）：
   subscribe.state == "P" 时直接返回 False，待定原因未解除前不按时限标记完成。
3. 用户名自动暂停受总开关控制（pause/manager.py check_auto_pause_for_user）：
   pause_enhanced_enabled（构造注入，存于 _pause_enhanced_enabled）关闭时
   直接返回 False，与 README「关闭开关后用户名自动暂停不生效」口径一致。

### v1.0.2（2026-12-15）

- 新增 TMDB 季集数 → 订阅 total_episode 只扩不缩同步
  （lifecycle/total_episode_sync.py，自 MpTtdLink 搬家，语义不变）：
  全部状态 TV 订阅、只认 media_source=themoviedb、取 seasons[].episode_count、
  manual_total_episode 不豁免、写前重读复核、写后重读核对、单条异常跳过、
  同 TMDB 多季每轮只查一次；写字段优先复用 MP
  prepare_total_episode_change_fields，异常时本地等价兜底。
- 配置：tmdb_total_episode_sync_enabled 默认开；
  tmdb_total_episode_sync_interval_hours 默认 6 小时、范围 1–72 小时
  （后端 clamp、前端 min/max），独立 interval job + 加载后首轮，
  改配置热重载生效。旧 MpTtdLink 为每周一轮，本版按用户要求改可调。
