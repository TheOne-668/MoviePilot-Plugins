> 历史还原记录（2.4.25 前后），行数与端点表已过时，现状以代码为准。

# MpTtdLink 前端源码重建 — 还原对照图（MAP）

> 第一阶段：忠实还原。反推来源为备份 v252 编译产物
> `backup-2.3.54/src/assets/AppPage.vue_vue_type_style_index_0_lang-v252.js`（6530 行、359KB）
> 与 `backup-2.3.54/dist/assets/AppPage-v252.css`（863 行）、
> `backup-2.3.54/dist/assets/__federation_expose_Config-96iMKgL1.js`（509 行）。
> 行为与备份一致，不优化、不改逻辑。构建验收由专人负责，本文件只记录还原本身。

## 1. 备份文件里的组件分界（实测行号）

| 段 | 备份行号 | 还原文件 |
|---|---|---|
| API 层（`unwrap`、`createApi`、`DEFAULT_TIMEOUT_MS=60000`） | 1–54 | `src/api/client.js` |
| KpiBox（scope `data-v-a351a859`） | 55–151 | `src/components/KpiBox.vue` |
| StatusTile（scope `data-v-2effbfb7`） | 152–217 | `src/components/StatusTile.vue` |
| 共享纯函数 | 219–582 | `src/utils/helpers.js` |
| PosterWall（含嵌套 PosterItem，约 697 行） | 584–1074 | `src/components/PosterWall.vue` |
| RecordsCard（含嵌套 RecItemCard，约 1453 行） | 1075–2029 | `src/components/RecordsCard.vue` |
| ShowDetail | 2030–3094 | `src/components/ShowDetail.vue` |
| GapfillCard（scope `data-v-95330a85`） | 3095–4617 | `src/components/GapfillCard.vue` |
| LogCard（scope `data-v-7c2e9a4f`，CSS 里无对应规则） | 4620–4928 | `src/components/LogCard.vue` |
| AppPage（主组件） | 4929–6530 | `src/AppPage.vue` |
| Config（独立暴露文件 `__federation_expose_Config-96iMKgL1.js`，509 行，无 `<style>`/scopeId） | — | `src/Config.vue` |

说明：
- 编译产物里每个组件的 Vue API 带 `$N` 后缀别名（如 RecordsCard 用 `ref$3`/`computed$3`，ShowDetail 用 `ref$2`），还原成源码时一律写回不带后缀的正常 import，`.vue` 里不带 `$N`。
- `Page.vue`（联邦 `./Page` 的薄 wrapper，只把 api/pluginId/sourcePluginId 转给 AppPage）是工程骨架专人按 `__federation_expose_Page-v252.js`（26 行）写的，不在本还原任务范围内；不要把 `./Page` 直接指向 `./src/AppPage.vue`（@originjs 1.4.1 在两个 expose 指向同一源文件时 remoteEntry 里会残留未替换占位符，实测运行时 import 失败）。
- `_export_sfc`（备份 142 行）是编译器辅助函数，SFC 构建自带，不还原进源码。

## 2. 各组件 props / emits / 主要状态与方法

### KpiBox（`src/components/KpiBox.vue`，87 行）—— 完整
- props：`label`、`value`、`sub`、`accent`、`valColor`、`pct`、`muted`、`badge`。
- emits：无。
- 主要逻辑：`valueParts` computed——把 value 拆成数字段/非数字段分别渲染（数字加粗、单位等非数字部分弱化）；`pct` 有值时渲染底部进度条（`.kpi-bar`）；`muted`/`badge` 控制弱化与角标。
- 样式：`<style scoped>`，取自 `data-v-a351a859` 片段（6 条规则）。

### StatusTile（`src/components/StatusTile.vue`，63 行）—— 完整
- props：`icon`、`label`、`value`、`sub`、`accent`、`subTitle`、`valColor`、`subHtml`。
- emits：无。
- 主要逻辑：sub 行在 `subHtml` 有值时用 `v-html` 渲染，否则纯文本；`subTitle` 作 title 悬浮。
- 样式：`<style scoped>`，取自 `data-v-2effbfb7` 片段（3 条规则）。

### PosterWall（`src/components/PosterWall.vue`，416 行）—— 完整
- props：`snapshot`、`api`、`onShow`、`onNotice`、`onRefresh`。
- emits：无（回调全走 props 函数）。
- 主要状态/方法：`posterShows`（按今日播出优先排序）、`unlinked`（未联动清单）、`wallMiss`、`hint`、`wallNote`（24 项上限提示）、`posterBusy`、`wallOpen`/`unlinkedOpen` 及 toggle 处理（P2-26）、`onSearch`（POST `/search_missing`）、`onLink`（POST `/link_disabled`）。
- 嵌套 PosterItem：备份里就是 setup 内用 `defineComponent` + `h()` 写的渲染函数组件，照原样保留（未改写成 `<template>`）。角标：类别左上、状态/缺集右上、库 E… 左下、新 E… 右下；进度条；电影未入库橙色“未入库”；补搜/详情按钮。
- 模板：>24 项时 `<details>` 折叠；未联动 v-table（列：剧名/状态/缺集/原因/操作；立即联动/一次性搜索/暂不处理）。
- 样式：全局 `<style>`（无 scoped），`.poster-grid/.poster-card-item/.poster-mini-btn*`，取自备份 CSS 229–273 行。

### RecordsCard（`src/components/RecordsCard.vue`，729 行）—— 完整
- props：只声明 `snapshot`、`onShow`。**注意：onMounted 里用的 `props.api.post('/site_order', {})` 是父组件透传的未声明属性，AppPage 实际只传 snapshot 与 on-show，所以运行时 `props.api` 为 undefined、该调用抛错并被 try/catch 吞掉；第一阶段照原样保留，不“补” api prop。**
- emits：无（回调走 props 函数）。
- 主要状态/方法：`posterByTitle`、`movieSids`、`movieTitles`、`normCloudRec`/`normPtRec`、`cloudItems`/`ptItems`/`merged`（`groupPackRecords`）、`preview`（前 20 条，排除 source_cat 115 与状态过滤、强制首条失败进入、强制偶数条）、`half`/`leftItems`/`rightItems`、`hint`、`topChips`（pt_today/monitor_today/transfer_today/organize_today/failed）、`statusOptions`、`channelOptions`、`dispCat`（source_cat 115 → “115网盘”）、`channelSubOptions`（site_order 排序，115网盘：网盘整理 0 / 分享整理 1）、`setChannel`、`isTodayRec`、`showFullTable`/`showAllRows`/`allLimit=200`/`recBoxRef`、筛选（`filterStatus`/`filterChannel`/`filterChannelSub`/`filterPoints`/`filterToday`/`keyword`）、`applyKeyword`（trim、40 字符上限）、`resetFilter`、`applyChipFilter`（含 double nextTick scrollIntoView）、`isFiltered`、`filtered`、`displayRows`（7 天截止，`cstDateOffset(-7)`）、`recKey`、`qualPts = computeQualPts`。
- 嵌套 RecItemCard：同 PosterItem，渲染函数组件，照原样保留。
- 模板：KPI chips 行、两列最新记录（含 `mpt-latest-t1/t2` 窄屏切换 span）、rec-table-box（汇总行：查看全部/仅近7日/加载更多，`stopPropagation`）、筛选栏（key `"fbar-" + filterChannel`；状态/渠道按钮，选中时 `SEL_ON_STYLE`；来源子行含“扣积分”特例；关键词搜索）、v-table（列：ID/时间/剧名/渠道/来源/集数/画质/体积/积分/状态/原因；原因有 `.rec-reason-short`/`.rec-reason-full` 双 span）。
- 样式：全局 `<style>`，`.fold-box/.fold-summary/.rec-table-box/.rec-table-summary/.rec-table*` + `.rec-reason-full/.mpt-latest-t2`（桌面默认态），取自备份 CSS 399–476、827–838 行。
- 未引入（备份里定义了但本组件未用）：`watch`/`onUnmounted`/`onUpdated`、`fmtEpRanges`/`fmtEpisodeList`/`bitrateTags`/`latestAirDate`/`nextAirDate`；备份里 `_hoisted_5$3` 定义了但 render 未用，不引入。`filterPoints` 有筛选逻辑但备份里无对应 UI，照原样保留。

### ShowDetail（`src/components/ShowDetail.vue`，735 行）—— 完整
- props：`show`、`snapshot`、`api`、`onBack`、`onNotice`、`onActionStart`、`onRefresh`。
- emits：无（回调走 props 函数）。
- 主要状态/方法：`sid/title/st/state/seasonN/isMovie/movieIn/poster/mon/nextChk/lastChk/monStatusText`；`loadSeasons`（POST `/show_seasons`，写 `embyUrl`；电影直接返回）、`watch(sid)` 重置并重载；`displaySeason`、`seasonView`（映射成 view 结构，`start:1`）、`view`、`rawHaveSet`/`missList`/`missSet`/`unairedSet`/`pendingEmbySet`/`haveSet`/`haveN`/`rangeN`/`missN`/`unairedN`/`startEp`/`totalEp`/`pct`/`wbPct`/`latestAir`/`maxAired`/`latestAirD`/`nextAir`/`nextEp`/`nextAirD`/`airDates`/`maxHave`/`planSub`/`catText`/`topR`/`heroHint`/`heroHintColor`/`epEnd`/`epStateOf`（miss/have/unaired，`have_list===null` 时回退）/`epTiles`（游程合并）；`movieSids`/`movieTitles`；`normCloudRec`/`normPtRec`（带回退）、`recs`（按 channel|eps|at_raw16|status|source 去重、合并积分与字段、排序、取前 15）；`srcParts`、`recKey`、`qualPts`、`qualPtsText`；`detailBusy`；`mpSearchUrlDetail`/`ttdSearchUrlDetail`（TTD 内网地址改写为浏览器可达主机名）、`gotoMpSearch`/`gotoTtdSearch`、`startAction`（`onActionStart` 回退到 `onNotice`）、`onSearchMissing`（POST `/search_missing`，`stay_detail:true`）、`onConfirm`（POST `/confirm_transferred`，`stay_detail:true`）。
- 模板：详情头栏（标题 + heroHint chip + MP搜索/TTD搜索/补搜缺集/确认回写/返回首页按钮——返回首页为绿色 success、位于顶栏最右侧）、海报列（角标）、标题 chips、详情 meta strip（监控/下次检查/TMDB 链接/Emby 链接/TTD #）、4 个 KpiBox、分集播出与入库状态墙卡片（季标签、已入库/已播缺集/待播 chips、图例、ep-wall tiles、缺集横幅）、最近转存与监控动态卡片（v-table，`margin-bottom: 84px` 内联样式，末行状态行 footer）。
- 样式：全局 `<style>`，`.detail-* /.season-tabs /.poster-badge-* /.ep-wall /.ep-tile`，取自备份 CSS 274–397 行。
- 备份里定义了但 render 未用的死节点（不引入）：`_hoisted_1$2`、`_hoisted_15$2`、`_hoisted_16$2`、`_hoisted_22$2`、`_hoisted_34`。

### GapfillCard（`src/components/GapfillCard.vue`，1272 行）—— 完整
- props：`api`（必填）、`pluginId`（必填）、`todaySpent`（默认 0）、`snapshot`（默认 {}）、`onShow`。
- emits：无（回调走 props 函数）；`defineExpose({ reload: load })`。
- 主要状态/方法：`VALID_CHOICES=['mp','ttd','skip']`、`DAILY_POINTS_CAP=100`、`GAPFILL_PAGE=50`；`posterByTitle`/`posterFor`、`showByTitle`、`showMetaParts`/`metaLineChildren`（返回 VNode 数组）、`openDetail`、`choices`、`statTick`（v2.2.75）、`loading`/`loadFailed`/`pendingKey`/`notice`/`executing`/`execProgress`/`clearing`/`clearArmed`/`clearArmTimer`/`collapsed=true`；`isMovie`/`rowKey`/`normChoice`/`choiceOf`；`fmtSize`/`parseSize`/`resBytes`/`sourceText`/`effectivePoints`/`pointsText`/`pointsUnknown`/`pointsTextWithFlag`/`priText`/`epLabel`；`packGroupKey`/`mpPackGroupKey`（v2.2.75 MP 包键优先）/`packEpLabel`/`mpPackInfo`/`ttdPackInfo`/`mpPackThird`/`ttdEpCountFromMsg`/`ttdAvgPerEp`/`ttdPackThird`（v2.2.87 source_msg 优先）；`displayRows`（MP 包聚合优先，TTD 回退）、`visibleRows`；`dominantMp`；`packTtdPoints`/`packTtdPointsInfo`（第二阶段优化：文字 + 是否变金色同一判定合并，见 OPTIMIZATION.md 第 1 项）；`groupChoice`、`choiceBtnProps`（第二阶段优化：单行/包行按钮选中态共用判定，见 OPTIMIZATION.md 第 2 项）；`safeStr`；`showBySid`/`mpSearchUrl`/`ttdSearchUrl`/`jumpToMpSearch`/`jumpToTtdSearch`；`extractMpReleaseGroup`；`mpDetailLines`/`mpTipNodes`；`extractReleaseGroup`/`ttdIsValid`/`ttdDetailLines`/`ttdTipNodes`/`ttdHasTip`；`setGroupChoice`（包键 `pack:${mpPackGroupKey||packGroupKey||rowKey}`，乐观更新 + 回滚）；`titleText`、`rowTtdChoiceTip`、`packTtdChoiceTip`、`ttdCountable`；`dailyCap`/`remain`/`total`/`mpAvail`/`ttdAvail`/`selMp`/`selTtd`/`selSkip`/`execCount`/`ttdLinkKey`/`needPts`/`sumMpRes`/`sumTtdRes`/`overLimit`/`hintColor`/`needPtsColor`；`load`（GET `/gapfill`，重置 gapfillLimit，normChoice 取 saved/recommended/skip）、`researchRow`（POST `/gapfill_collect` 两次后 load；catch 改用 notice，见 OPTIMIZATION.md bug 修复）、`setChoice`、`pollExecProgress`（10 分钟 deadline、3 秒轮询 GET `/progress`，action 含“补全”）、`execute`（POST `/gapfill_execute`）、`clearAll`（两击确认，10 秒窗口）；`onMounted(load)`。
- 模板：整卡仅在 `loading || loadFailed || rows.length > 0 || notice` 时显示；可折叠头（▸/▾、剩余额度 chip）；执行进度条/完成文案；notice alert；loading / loadFailed / 表格三态；v-table（colgroup 28/25/23/24%，表头：缺少的资源/MP 资源/TTD 资源/推荐方式）；单行与包行（合集 chip、包按钮 MP（整包）/TTD（逐集）/跳过，96px/96px/60px 宽，未选中颜色 `var(--mpt-text-1b)`、选中 primary 紫色 + tonal + `SEL_ON_STYLE`——第二阶段优化：两处共用 `choiceBtnProps`（`v-bind` 展开，见 OPTIMIZATION.md 第 2 项））；汇总栏（key `gapfill-summary-${statTick}`，grid 32/23/23/22%，第 4 格空）；超限警告；底部 chips + 展开更多/清空候选表/执行补全按钮。
- 样式：`<style scoped>`，取自 `data-v-95330a85` 片段（逐字，去了 scope 后缀）。
- 备份里定义了但 render 未用的死节点（不引入）：`_hoisted_3$1`、`_hoisted_5$1`、`_hoisted_6$1`、`_hoisted_10$1`、`_hoisted_14$1`、`_hoisted_16$1`、`_hoisted_23$1`、`_hoisted_27$1`、`_hoisted_29$1`。

### LogCard（`src/components/LogCard.vue`，227 行）—— 完整
- props：`api`（必填）、`pluginId`（必填）。
- emits：无；`defineExpose({ reload: load })`。
- 主要状态/方法：`logs`/`logsTotal`/`renderedLogs`（稳定key）/`level`/`source`/`keyword`/`loading`/`loadFailed`/`autoRefresh`；`compactNumLists`（把方括号数字列表合并成区间）、`LOG_LIMIT=1000`、`LOG_RENDER_LIMIT=200`、`logSrcClass`（hash mod 6）、`logTime`（HH:mm:ss 切片）、`downloadLogs`（本地 Blob 下载，不新增后端接口）、`load()`（POST `/logs`，`{level, log, q, days:7, limit:1000}`）；30 秒自动刷新定时器 + visibilitychange 处理；watch `[level, source]` 与 autoRefresh。
- 注意：`levelColor` 与 `expandedIdx` 在备份里定义了但 render 未用，第二阶段优化已删除（grep 全工程确认无引用，见 OPTIMIZATION.md 第 3 项）。`computed` 经核对在 LogCard 备份区段内 0 次使用，故未 import。
- 样式：无 `<style scoped>`——备份 CSS 里不存在 `data-v-7c2e9a4f` 规则，`.log-*` 样式全在 AppPage.vue 的全局 `<style>` 里。

### AppPage（`src/AppPage.vue`，1398 行）—— 完整
- props：`api`（默认 `{}`）、`pluginId`（默认 `'MpTtdLink'`）、`sourcePluginId`（默认 `''`）。
- emits：无（子组件回调走 props 函数）。
- 主要状态/方法：`mptApi = createApi(props.api, props.pluginId)`、`apiProp`、`loading`、`snapshot`、`snapshotMissing`、`snapshotLoadFailed`、`pluginVersion`、`statusInfo`、`progressInfo`、`progressLoaded`、`notice`、`selectedSid`、`selectedShow`、`rulesOpen`/`onRulesToggle`（P2-26）、`gapfillConfirmUntil`/`gapfillConfirmPending`（60 秒确认窗口）、`gapfillCardRef`、`busy`、`noticeTimer`/`progressTimer`/`gapfillTimer`/`actionWatchTimer`/`watchedAction`；`showNotice`（三态：running 蓝不消失 / success 绿 8 秒 / error 红 8 秒）、`stopActionWatch`/`watchActionProgress`（3 秒查 `/progress`）/`showActionStart`（10 分钟上限）；`loadStatus`（GET `/status`）、`loadSnapshot`（GET `/snapshot`，240 秒超时；要求返回含 `totals` 的对象，否则判 missing）、`loadProgress`（GET `/progress`）、`loadAll`、`pollSnapshotUntilFresh`（60 秒 deadline、5 秒轮询，直到 `generated_at` 变化）；`onVisChange`（切回可见且快照过期 > `SNAP_STALE_MIN=5` 分钟才重载，P1-11a）；`qcLocal`/`quickCfg`（快照 quick_config + 本地乐观覆盖层）/`qcSavingKey`/`_qcApplyOptimistic`/`qcProviders`（115/123/光鸭/磁力；磁力恒 `ok:true`）/`saveQuickCfg`（乐观更新，成功后 `loadSnapshot`，失败回滚；v2.2.95：不清空覆盖层，等快照自然刷新）/`toggleProvider`；`doReconcile`（POST `/reconcile`）、`doConfirmTransferred`（POST `/confirm_transferred`，`subscribe_id:''`）、`doAudit`（POST `/audit_selection`）、`doTestConnection`（POST `/test_connection`）、`doGapfillCollect`（POST `/gapfill_collect`，confirm_pending → 60 秒内二次确认；started → 后台收集 + `waitGapfillDoneAndReload`）、`doCancelGapfill`（POST `/cancel_gapfill`）、`doRefreshSnapshot`（POST `/refresh_snapshot`，120 秒超时 + `pollSnapshotUntilFresh`）、`waitGapfillDoneAndReload`（10 分钟 deadline 轮询 `/progress`，action 含“补全”）；`goDetail`（POST `/select_show` + 滚到顶部）、`goOverview`（POST `/select_show` 清空 + 80ms 后滚到 `.poster-grid` 或顶部）；KPI computeds（`totals`/`shows`/`activeShows`/`pausedShows`/`actRangeEps`/`actHaveEps`/`actMissEps`/`actMissSubs`/`actUnairedEps`/`pausedMissEps`/`actPct`（有缺集时上限 99%）/`missSub`/`monEn`/`monTot`/`overdueN`/`unlN`/`orgToday`/`trToday`/`wbRounds`/`wbWritten`/`re0`/`ptsVal`/`todaySpent`/`checkedIn`/`signinDays`/`chkVal`/`chkIcon`/`chkSub`/`ttdLiveOk`/`embyOk`/`connVal`/`connIcon`/`connAccent`/`embyReason`/`ttdReason`/`escHtml`/`connSub`/`connSubHtml`（v-html 彩色）/`connSubFull`/`hdrDotColor`/`genHhmm`/`snapshotAgeMin`/`snapshotWarn`/`runningProgress`/`progressPct`——`worthEps`/`intervalText`/`nextText` 在备份 render 里未被使用，第二阶段优化已删除（见 OPTIMIZATION.md 第 3 项））；后台任务（`bgTaskDefs`：audit/gapfill/writeback_now/writeback/reconcile/snapshot 6 项；`bgTasks`/`progTaskId`/`fmtBgTime`（Asia/Shanghai）/`bgRec`（writeback_now 归并到 writeback）/`bgStatus`/`bgLast`/`bgNext`/`runBgTask`）；联动规则（`ruleItems` 14 条、`richSpans`（`**…**` 加粗段）、`flowDiagrams` 2 条流程（电影 8 步、电视剧 9 步）、`flowCard`/`flowStepCard`/`flowGridAligned`（v2.3.13 桌面左右对齐版））。
- 模板：顶栏（logo、标题 + 版本 badge、连接 badge、截至时间；6 个操作按钮：测试连接/选片审计/一键补全（确认态：确认补全 + 取消）/立即回写/全量对账/刷新快照，各带 v-tooltip）；进行中进度卡（key 901）；快照区（4 KpiBox + 4 StatusTile、snapshotWarn、最近一次回写行、errors 前 2 条）；无快照/加载中卡片；详情页 notice；ShowDetail；总览区：GapfillCard（`api=apiProp` 原始宿主 api 对象）→ PosterWall（`api=mptApi`）→ RecordsCard（**只传 snapshot 与 on-show，未传 api，见 RecordsCard 节**）→ 快捷配置卡 + 后台任务卡（两列）→ 联动规则速览卡（`<details>` + flow 图 + 14 条规则）→ LogCard（`api=apiProp`）。
- 样式：全局 `<style>`（无 scoped），见第 5 节。

### Config（`src/Config.vue`，291 行）—— 完整
- 来源：独立暴露文件 `__federation_expose_Config-96iMKgL1.js`（509 行）。
- props：`initialConfig`、`api`、`pluginId`、`sourcePluginId`。
- emits：`save`、`close`。**注意：`switch` 曾声明但从未 emit，第二阶段优化已从声明里去掉（见 OPTIMIZATION.md 第 3 项）。**
- 主要状态/方法：`DEFAULTS`（含 `ttd_base: 'http://172.19.0.1:12366'`、`emby_server: 'TheOne（New）'`、`ledger_reconcile_interval: '1/7'`、`ledger_fallback: 'emby'`）、`clampStartEpBack`（0–10，默认 3）、`findEmbyItems`、`loadEmbyOptions`（读 `plugin/form/<pluginId>`）、`sameConfigValue`（token 全 `*` 掩码视作相同）、`verifySavedConfig`（10 次 × 500ms）、`onSave`（校验 ttd_base 以 http(s):// 开头；emit save 后再读回验证；无读通道时明确报错，绝不假报“已保存”）。
- 样式：暴露文件里无 `<style>`/scopeId，故 Config.vue 无 style 块。

## 3. 共享纯函数清单（`src/utils/helpers.js`，370 行，逐字还原）

| 函数 | 备份来源行 |
|---|---|
| `unwrap` | 3（在 `src/api/client.js`，与 `createApi` 一起） |
| `createApi`（`DEFAULT_TIMEOUT_MS=60000`，base `` `plugin/${pluginId}` ``；GET 失败重试一次，`/snapshot` 永不重试） | 13（在 `src/api/client.js`） |
| `SEL_ON_STYLE`（选中态药丸样式对象） | 53（在 `src/utils/helpers.js`） |
| `fmtEpRanges` | 219 |
| `countEps` | 242 |
| `shortEps` | 257 |
| `shortReason` | 270 |
| `fmtEpisodeList` | 307 |
| `parseRecTime` | 329 |
| `groupPackRecords` | 354 |
| `todayCst` | 420 |
| `cstDateOffset` | 428 |
| `isRecFailedCommon` | 436 |
| `bitrateTags` | 441 |
| `qualityWithTags` | 455 |
| `computeQualPts` | 460 |
| `sourceColors` | 476 |
| `latestAirDate` | 493 |
| `nextAirDate` | 510 |
| `normStatusText` | 527 |
| `statusBadgeStyle` | 531 |
| `splitSource` | 541 |
| `normRecEps` | 557 |
| `fmtRecTime` | 567 |

另：`safeStr` 不在共享 helpers 段里——它是 GapfillCard 内部函数（`_detailLine`/`_pushDetail` 的一部分），保留在 GapfillCard.vue 内，未抽到 helpers。

## 4. API 端点清单（base `` `plugin/${pluginId}` ``）

| 端点 | 方法 | 调用方 |
|---|---|---|
| `/snapshot` | GET（240 秒超时，永不重试） | AppPage `loadSnapshot` |
| `/status` | GET | AppPage `loadStatus` |
| `/progress` | GET | AppPage `loadProgress`/`watchActionProgress`/`waitGapfillDoneAndReload`、GapfillCard `pollExecProgress` |
| `/save_config` | POST | AppPage `saveQuickCfg` |
| `/reconcile` | POST | AppPage `doReconcile`、后台任务 `runBgTask` |
| `/confirm_transferred` | POST | AppPage `doConfirmTransferred`、后台任务 `runBgTask`、ShowDetail `onConfirm` |
| `/audit_selection` | POST | AppPage `doAudit`、后台任务 `runBgTask` |
| `/test_connection` | POST | AppPage `doTestConnection` |
| `/gapfill` | GET | GapfillCard `load` |
| `/gapfill_collect` | POST | AppPage `doGapfillCollect`、GapfillCard `researchRow`（两次）、后台任务 `runBgTask` |
| `/gapfill_set_choice` | POST | GapfillCard `setChoice`/`setGroupChoice` |
| `/gapfill_execute` | POST | GapfillCard `execute` |
| `/gapfill_clear` | POST | GapfillCard `clearAll` |
| `/cancel_gapfill` | POST | AppPage `doCancelGapfill` |
| `/refresh_snapshot` | POST（120 秒超时） | AppPage `doRefreshSnapshot`、后台任务 `runBgTask` |
| `/select_show` | POST | AppPage `goDetail`/`goOverview` |
| `/search_missing` | POST | PosterWall `onSearch`、ShowDetail `onSearchMissing` |
| `/show_seasons` | POST | ShowDetail `loadSeasons` |
| `/site_order` | POST | RecordsCard `onMounted`（经未声明的 `props.api`，见第 2 节） |
| `/link_disabled` | POST | PosterWall `onLink` |
| `/logs` | POST（`{level, log, q, days:7, limit:1000}`） | LogCard `load` |
| `plugin/form/<pluginId>` | GET（无前导斜杠） | Config `loadEmbyOptions` |

## 5. 样式拆分说明

来源：`backup-2.3.54/dist/assets/AppPage-v252.css`（863 行）+ 各组件 JS 里的 `__scopeId`。

- `src/styles/theme.css`（109 行）：`--mpt-*` 设计令牌，深色默认 `:root, html[data-glass-color-scheme="dark"]` + 浅色块，逐字取自备份 CSS 477–578 行。**引入位置：`src/AppPage.vue` 的 `<script>` 顶部第一行 `import './styles/theme.css'`**（2026-12-10 14:40 补：此前无任何文件 import 它，AppPage CSS 只有 `var(--mpt-*)` 引用、没有 `:root` 定义，令牌全部失效；不要改成 main.js 里 import——main.js 只进调试入口 index-*.js，宿主加载 remote 时不走它）。
- KpiBox `<style scoped>`：`data-v-a351a859` 片段，6 条规则。
- StatusTile `<style scoped>`：`data-v-2effbfb7` 片段，3 条规则。
- GapfillCard `<style scoped>`：`data-v-95330a85` 片段（逐字，去了 scope 后缀）；其中 `@media (max-width: 480px)` 块不在 GapfillCard 里——见下。
- LogCard：无 style 块。备份 CSS 里不存在 `data-v-7c2e9a4f` 规则，`.log-*` 全是全局规则，放在 AppPage.vue。
- PosterWall / RecordsCard / ShowDetail：无 scopeId，它们的全局规则分别放在各自 `.vue` 的无 scoped `<style>` 里（PosterWall：备份 CSS 229–273；ShowDetail：274–397；RecordsCard：399–476、827–838，含 `.rec-reason-full`/`.mpt-latest-t2` 桌面默认态）。
- AppPage.vue 全局 `<style>`（371 行，逐字拼接自 `css-fragments/global.css` 与 `data-v-95330a85` 片段）：
  - 第 1–71 行：页面/卡片/标题栏（`.mpttd-page`、`.plugin-card`、`.site-header`、`.version-badge`、`.hdr-badge`、`.hdr-dot`、`.last-status-row` 等）；
  - 第 422–650 行：日志区（`.log-filter-*`、`.log-list`、`.log-row`、`.log-lv-*`、`.log-src-c0..c5`、`.log-msg`，含浅色覆盖与 900px 媒体查询）与快捷配置（`.qc-row`、`.qc-pill*`、`.qc-note`、`.qc-vtable`、`.qc-td-*`）；
  - 480px 媒体查询整块：取自 `data-v-95330a85` 片段（该块混合了 scoped 与全局规则：`.gapfill-header[data-v-95330a85]`、`.rec-table*`、`.qc-pill`、`.poster-badge-*`、`.gapfill-summary`、`.rec-reason-*`、`.mpt-latest-t*` 等）。决定：整块放在 AppPage.vue 全局样式里不拆分；其中唯一带 scope 后缀的 `.gapfill-header[data-v-95330a85]` 已去后缀写成普通 `.gapfill-header`（新构建的 scope 哈希不会复现；写成普通选择器仍只匹配 GapfillCard 的唯一头部；其余规则本来就是全局的）。
  - `.flow-desk`/`.flow-mob`（+960px 切换）：原是联动规则 `<details>` 里一个 `<style>` 元素的内容，此处移到全局样式，渲染效果相同（本就是全局规则）。
  - 不重复：设计令牌块（在 theme.css）、PosterWall/ShowDetail/RecordsCard 各自的规则（在各自 .vue）、`.rec-reason-full`/`.mpt-latest-t2` 的桌面默认态（在 RecordsCard.vue）。

## 6. 推断还原点清单（逐条）

1. **VNode 数组承载（GapfillCard、AppPage）**：备份 render 里 `metaLineChildren` / `mpTipNodes` / `ttdTipNodes` / `richSpans` / `flowCard` / `flowGridAligned` 直接返回 VNode 数组；模板语法无法插值 VNode 数组。此处用一个极小渲染组件 `VNodes`（props.nodes → 返回该数组）承载，渲染结果与备份一致。注意 AGENTS.md 的 patchFlag 教训（VNode 数组子节点配 patchFlag `1` 会变 `[object Object]`）：模板部分由新 Vite 构建重新生成 patchFlag；脚本里手写的 `createElementVNode` / `createTextVNode` 调用在第二阶段优化里也去掉了 patchFlag 参数（缺省为 0，全量 diff，见 OPTIMIZATION.md 第 4 项），安全。
2. **AppPage flowCard 步骤卡片**：备份 `flowCard` 里每步卡片是独立的 `createElementVNode` 调用（外层 div 无 `flex:1`），而 `flowStepCard` 的卡片有 `flex:1`；此处 `flowCard` 复用了 `flowStepCard`（样式上多一个 `flex:1`，在块级上下堆叠布局中无视觉差异）。验收时核对移动端流程图步骤卡片外观。已在 AppPage.vue 内标 `// TODO-verify`。
3. **“在追已播进度”KpiBox 无 pct**：备份 render 的动态 prop 清单含 `"pct"`，但 props 对象里实际没有传 `pct`（只传了 label/value/sub），故运行时该卡无进度条。此处照原样不传 `:pct`。疑似源码里 `:pct` 被删后编译器残留的动态清单，不是还原遗漏。
4. **联动规则 `<details>` 里的 `<style>` 元素**：备份 render 直接输出一个 `<style>.flow-desk/.flow-mob</style>` 元素；SFC 模板内嵌 `<style>` 元素不可靠，此处把这两条规则移到 AppPage.vue 全局 `<style>`，渲染效果相同（本就是全局规则）。
5. **RecordsCard 未传 api**：见第 2 节 RecordsCard——AppPage 备份里只传 snapshot 与 on-show，`props.api` 未声明也未传，`onMounted` 的 `/site_order` 调用抛错被 try/catch 吞掉；照原样保留。
6. **Config `switch` emit**：声明了但从未 emit，第二阶段优化已从 `defineEmits` 里去掉。
7. **LogCard `levelColor` / `expandedIdx`**：定义了但 render 未用，第二阶段优化已删除。
8. **GapfillCard `mpDetailText` / `ttdDetailText`**：定义了但从未被调用，第二阶段优化已删除（连同仅供它俩用的 `_detailLine` / `_pushDetail`；另删 `qualityText` / `packTtdSummary`）。
9. **AppPage `worthEps` / `intervalText` / `nextText`**：定义了但 render 未用，第二阶段优化已删除（含 setup 返回清单里的三项）。
10. **备份死节点不引入**：各组件 render 未用的 `_hoisted_*`（GapfillCard 9 个、RecordsCard `_hoisted_5$3`、ShowDetail 5 个、PosterWall `_hoisted_2$4`/`_hoisted_7$4` 不存在、AppPage `_hoisted_25` 不存在——编号跳号属编译器产物常态），还原时不引入。
11. **第二阶段优化已完成（2026-12-10，见 OPTIMIZATION.md）**：`packTtdPointsText` / `packTtdPointsGold` 已合并为 `packTtdPointsInfo`；单行与包行按钮颜色逻辑已统一为 `choiceBtnProps`；死代码已清理（见上 6–9 条）；脚本侧 `createElementVNode` / `createTextVNode` 不再手写 patchFlag 参数；`researchRow` 的 `err.value` bug 已修（改用 notice）。

## 7. 未解决的点

1. **GapfillCard `researchRow` 的 `err.value`——已修复（第二阶段，见 OPTIMIZATION.md bug 修复）**：catch 里写 `err.value = String(...)`，但备份 setup 里没有定义 `err`（全文件唯一一处）。仅在双次 `/gapfill_collect` 调用的 catch 路径触发，会抛 ReferenceError。第二阶段选了改用 `notice`（与本文件其余 catch 一致，用户能在页面看到失败原因；定义 `err` ref 会留一个只写不读的死 ref）。
2. **AppPage flowCard 步骤卡片**（推断点 2）：复用 `flowStepCard` 带来的 `flex:1` 差异，验收时核对移动端流程图外观。
3. **“在追已播进度”KpiBox 的 pct 清单残留**（推断点 3）：行为上已按备份（无进度条）还原；若验收方认为源码本应传 `:pct="actPct"`，需另行决定（会改变显示：多一条进度条）。

## 8. 交付文件（`frontend/src/`，见第 9 节）

| 文件 | 行数 | 完整度 |
|---|---|---|
| `src/AppPage.vue` | 1401 | 完整（模板 + 脚本 + 全局样式） |
| `src/Config.vue` | 291 | 完整 |
| `src/components/KpiBox.vue` | 87 | 完整 |
| `src/components/StatusTile.vue` | 63 | 完整 |
| `src/components/PosterWall.vue` | 416 | 完整 |
| `src/components/RecordsCard.vue` | 729 | 完整 |
| `src/components/ShowDetail.vue` | 735 | 完整 |
| `src/components/GapfillCard.vue` | 1272 | 完整 |
| `src/components/LogCard.vue` | 227 | 完整 |
| `src/api/client.js` | 56 | 完整（`node --check` 通过） |
| `src/utils/helpers.js` | 370 | 完整（`node --check` 通过） |
| `src/styles/theme.css` | 109 | 完整（由 AppPage.vue `<script>` 顶部 import，见第 5 节） |
| `src/MAP.md` | 本文件 | — |

自查（结构性，非构建）：全部 `.vue` 顶层 `<template>`/`<script>`/`<style>` 配对平衡、CSS 注释配对平衡、无 `$N` 后缀别名残留、AppPage 模板引用的全部标识符均在 setup 返回值/props 内、中文文案与备份逐字一致（抽查）。**未声称构建通过**——构建由验收专人跑。

## 9. NAS 同步

- 目标：插件源码库 `frontend/src/`。
- 同步方式：文件传输后每文件核对 md5 与行数。
- 同步结果：2026-12-10 约 14:40，全部 12 个源码文件 + MAP.md 一次性上传，md5 与行数逐个核对全部一致（AppPage.vue 94dd4828…/1398 行、Config.vue 45f1442e…/291 行、MAP.md 32fdfa62…/217 行、api/client.js e823cc24…/56 行、utils/helpers.js 0f4535b4…/370 行、KpiBox.vue 13563b0e…/87 行、StatusTile.vue 1ede7836…/63 行、PosterWall.vue 031111c1…/416 行、RecordsCard.vue b626df7c…/729 行、ShowDetail.vue f82e0f57…/735 行、GapfillCard.vue b96eca0c…/1272 行、LogCard.vue 25aab724…/227 行；theme.css 7a467b66…/108 行此前已单独上传核对一致）。
- 14:40 后的两处跟进修复（见第 10 节）改动了 AppPage.vue、GapfillCard.vue、theme.css、MAP.md 四个文件，已重新上传并逐个 md5 核对一致（新 md5/行数见交付汇报）。

## 10. 交付后跟进修复（2026-12-10 14:40，骨架专人构建反馈）

1. **GapfillCard.vue:783 正则笔误**：还原时抄漏了正则开头，写成 `m = msg.match(/]{2,30}字幕组)】/)`；已按备份原文（v252 主文件第 3688 行）改回 `m = msg.match(/【([^】]{2,30}字幕组)】/)`。改动 1 行，文件仍为 1272 行。
2. **全工程正则扫查**：提取全部 40 处正则字面量逐个核对——node 编译通过、括号配对正常、**全部 40 处与备份原文逐字一致**，无其他同类笔误。两处说明：① KpiBox.vue:43 的 `/[0-9][0-9./%]*|…/g` 曾被提取器误报（`/` 在字符类内被当成正则结束符），与备份 91 行逐字比对无误，属误报；② GapfillCard.vue:785 的 `/([A-Za-z0-9\u4e00-\u9fa5]{2,30}字幕组)/` 是 `extractReleaseGroup` 的第三重回退写法（故意无 `【` 开头），与备份逐字一致，不是笔误。
3. **theme.css 引入**：在 AppPage.vue `<script>` 顶部加 `import './styles/theme.css'`（附注释说明为何不能只走 main.js）。theme.css 头注释同步更正（原写“由 main.js / 联邦入口全局引入一次”，与事实不符）。AppPage.vue 1398 → 1401 行，theme.css 108 → 109 行。
4. **脚本语法复核**：全部 10 个 `.vue` 的 `<script>` 块抽出为 .mjs 后 `node --check` 全部通过（含修复后的 GapfillCard 与加了 import 的 AppPage）；api/client.js 与 utils/helpers.js 同样通过。**仍未声称构建通过**——构建由验收专人跑。
5. 重新上传核对（md5/行数一致）：AppPage.vue、GapfillCard.vue、theme.css、MAP.md。


## 2.4.43

- 新增 `src/components/PlanCard.vue`（逐剧双方案候选表，补全/洗版共用）、`WashCard.vue`；`GapfillCard.vue` 改为 PlanCard 薄封装。AppPage 选片审计按钮换一键洗版、后台任务 wash、规则文字更新；流程图与条数统计未改（四图待用户确认图片）。Config 选片审计开关换首次订阅自动补全（auto_gapfill 默认开）。
