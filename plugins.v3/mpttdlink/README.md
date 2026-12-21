# MpTtdLink 插件（MP-TTD联动）前端工程（可维护源码）

**MpTtdLink 插件（MP-TTD联动）**（MoviePilot × TgtoDrive 联动，插件 ID 不变）的前端部分，与 TTD 侧 **ttd-toolbox（MP-TTD联动工具箱）** 成对使用。

> 现行口径（2026-12-21）：MP 侧 **v2.6.49**、TTD 侧 **v2.4.4**、订阅助手自用版 **v1.1.0**；后端已重构为模块化包（`core/`、`db/`、`ledger/`、`wash/`、`scoring/`、`funnel/`、`gateway/`、`verifier/`、`notify/`），前端完整 Vue 源码在 `frontend/src`（Vue/Vite 工程），构建产物同步到插件根 `dist/`（served）。所有私服/路径均已通用化，支持在 `Config.vue` 中自由自定义，开箱即用。

> **v2.6.49 修复批（2026-12-21，框架不变）**：来源选项改扫 90 天历史与列表同源（旧站点不漏）、渠道「全部」隐藏来源行；电影直转整理/VERIFIED 事件触发快照刷新；同 claim 同文件去重（保留带画质行）；MP 下载证据优先于 115 整理阶段、纯 MP-PT 不再误标 TTD搜索；来源选项按渠道白名单（TTD 只观影/Re0/扣积分末位）；记录旧称「主动订阅」同步 TTD搜索；终态默认隐藏、筛选可见。
>
> **v2.6.47 发布（2026-12-21）**：本批合并 v2.6.31–v2.6.47 全部升级——`mpttd_v2_*` ClaimLedger/WashStore 状态机闭环（认领→提交→整理→Emby 验真、有 claim 来源终身锁定、无 claim 只读兜底不反向覆盖）；6 大渠道与来源统一口径（全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘，定期搜索归 MP搜索、RSS 推送归 MP-RSS、频道监控独立、MP 下载上传 115 仍认最初来源、115 网盘只留非联动存量/自分享、状态删「扣分」/「扣积分」末位、历史无证据不猜）；最新记录双排序（按首次获取/按最终入库，左侧时间与排序键同源）；90 天分页与快照瘦身；海报墙角标（顶档/洗版/缺集/相对时间）；框架 5 条红线归档 `docs/architecture.md`；搜索框在左、115/MP 计数在右、重置在状态筛选行最右侧。ttd-toolbox v2.4.4 与订阅助手 SubscribeAssistantPlus v1.1.0 无新改动，保持现行版本。

---

> 📐 **全链路架构与流程图**：见 [`docs/architecture.md`](docs/architecture.md)（系统全景、新增订阅探源、认领直转、PT 并行与失败回收、Emby Webhook 双线回写、智能洗版、Re0 门控与看门狗运维）；**转存与下载记录标注规则**：见 [`docs/records-rules.md`](docs/records-rules.md)（通用标准版）与 [`docs/records-labeling-rules.md`](docs/records-labeling-rules.md)（终极规格：全状态机矩阵 + 5 流程图 + 区域规格），与架构图并列。

## 联动规则与记录标注（v2.6.47 同步）

插件内「联动规则速览」已嵌入完整流程图原图，顺序与本文一致：

1. **全链路联动架构流程图**（7 图 + 交互规则速查表）：见
   [`docs/architecture.md`](docs/architecture.md)——系统全景、新增订阅探源防抢跑、
   统一认领直转与转存待定、PT 并行与异常自愈、Emby Webhook 双线回写、
   智能洗版、Re0 门控与看门狗运维。
2. **转存与下载记录标注规则**（通用标准版）：见
   [`docs/records-rules.md`](docs/records-rules.md)——端到端流水线、
   来源列与子阶段、状态机、时间与集数与快筛、多阶段折叠与 5 大视图；
   **终极规格**（全状态机矩阵 + 5 流程图 + 16 处根因清单 + 区域规格）：见
   [`docs/records-labeling-rules.md`](docs/records-labeling-rules.md)。

记录标注终极规格要点（v2.6.28 落地，16 处根因一次性清零）：

- **最新记录**固定首屏 20 条两列各 10（过滤主动删除/已删除/过滤/补录/中间行），
  今日不足 20 条顺延历史最新补满（右上角「今日 X 条 · 共展 20 条」），
  今日超 20 条「展开当日剩余 X 条」；排序/判今日/卡片显示共用唯一主时间
  `display_at`（成功终态取整理时间、其余取原时间），杜绝跨日插队。
- **回写补建下载历史**时间按 `organize_at > transfer_at > emby_at` 取真实时间，
  禁用补录时刻；无真实时间标 `is_backfill=true`（历史补录），不进最新记录与
  今日快筛；存量 `direct_fallback` 批量补录按整理/Emby 真实时间校正或标历史补录。
- **状态统一**：原「最新入库」合并为已入库·STRM/115/本地，移除「无冲突」；
  终态悬停继承真实整理/入库时间，为空显示「已完成（时间未记录）」，
  不出现待整理/待入库/已等待。
- **来源子阶段 5 视图**：最新记录/转存记录（近 7 日）/筛选默认隐藏中间阶段，
  筛选可开「显示各阶段明细」；渠道按最初来源匹配，选 115 网盘同时匹配
  115 整理/分享 STRM；查看全部/筛选展开总表只显纯最初来源（子阶段悬停整理方式可见），
  详情页缩进子行「↳ 115整理 / ↳ 分享STRM」，主行始终保留最初来源。
- **集数与今日快筛**：连续集区间压缩（如共7集 · S01 E107-E113，共X集在前、
  具体集数暗色），电影显示「电影」；今日网盘转存计电影，快筛数字与点击明细
  同一谓词严格一致（按条）。

联动规则口径（v2.6.47 与现行逻辑对齐）：新订阅 45 秒探源锁（MP 最多等 25 秒）；
待定(P) 整理成功即解除恢复在追(R)、不等 Emby 扫到，未扫到 20 分钟内标待 Emby 验真；
不设 1080p 硬门槛；洗版自动扫库只产候选、人工确认才执行；双源须验两个不同版本
实文件同时真实存在；Re0 电影+剧集、免费直转、付费四条件、待定/暂停不付费；
超时回收含失败 3 次/2 小时、SAP 3 小时孤儿、48 小时整理失败回收；选片维度
片源→动态范围（HQ 排 10bit 前）→分辨率→高码→单集平均大小。**每次发布前按
`docs/architecture.md` 末尾「发布前核对清单」逐项核对卡片/架构图/README 三处口径。**

v2.6.47 修复（框架不变）：转存记录搜索框与 115/MP 计数徽章对掉（搜索框在左、计数在右，行右侧成组），重置仍在状态筛选行最右侧；搜索框大小不变。 v2.6.46 修复（框架不变）：转存记录 115/MP 计数徽章移搜索框左侧（行右侧成组），重置回状态筛选行最右侧；搜索框大小不变。 v2.6.45 修复（框架不变）：转存记录搜索框+重置移到「转存记录」行右侧（原 115/MP 计数徽章位），计数徽章移标题旁；搜索框大小不变，表格收起时搜索自动展开。 v2.6.44 渠道来源划分定稿（框架不变）：渠道按钮 全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘，悬浮/TG 全称 MP-PT 主动搜索/RSS 监控，MP 历史无证据只显 MP-PT/站点（悬浮触发方式未知）；删状态筛选扣分、TTD搜索来源扣积分恒末位；频道名优先 message_url 映射、无名频道未知；结构化字段复用 mpttd_v2_claims.version_snapshot_json 不新建表；验真 20 分钟展示/60 分钟 VERIFY_WARN、清 15 分钟死口径；rulesFlows.js 重新生成。 v2.6.43 修复（框架不变）：TG 整合通知 TTD 侧「主动订阅」改名「TTD搜索」（MP 站点下载侧保留）。 v2.6.42 修复（框架不变）：记录展示层「主动订阅」改名「TTD搜索」（最新卡/总表/详情/悬停同口径，与首次订阅自动补全区分，内部口径不变）。 v2.6.41 修复（框架不变）：①电影角标改黑色系（半透明黑底白字）。②转存记录搜索框与一键洗版同长 200px 且 flex 不收缩，筛选行拥挤不再被挤短，位置不变。③渠道筛选「主动订阅」改名「TTD搜索」排 MP-PT 后（与首次订阅概念区分，内部口径不变）。④多站/多渠道/多来源悬浮详细表述：按来源逐行列明哪几集来自哪（集数区间+集数），无证据集数明说；前端透传 origin_detail（原归一化丢弃）。⑤下载中在途误显 0 修复（家在澳门 E01-E04 长下载实证）：在途 KPI 改活跃 claim 集 ∪ 记录表下载中集去重计数，MP 网关认领窗 2h→48h 与 DownloadAdded 确认后一致，防长下载 claim 被 sweep 成 TIMED_OUT 后在途归零/锁提前释放。 v2.6.40 修复（框架不变）：①双排序左侧时间与排序键同源严格倒序——按首次获取左侧显首次提交转存/下载时间、按最终入库左侧显入库时间，表头随口径（首次时间/入库时间），最新记录卡同口径；明细改平排按各自入库时间落位（原成组锚定致左侧全局不倒序）。②扣分/积分记录画质·体积·积分三段齐显（原模板有积分时漏体积，总表+详情页同修）。③来源筛选「扣积分」恒放最后一位。④电影角标换暗一档深紫。⑤转存记录搜索框加长 200→280px，位置不变。⑥分享STRM台账有真失败时失败条数标红显示（页面加载即读条数，不必点开）。 v2.6.39 五项修复（框架不变）：双排序切换移卡片标题行右侧（原 115 计数位）、计数移转存记录行右侧；搜索框位置不变只对齐大小（200px×32px/999 圆角/13px，与洗版/补全/订阅中心一致）；阶段明细成组排序（主行双排序口径、阶段跟随且组内时间倒序）+明细显隐完全由口径控制（去明细开关：按最终入库显各阶段明细、按首次获取只显最初来源主行）；海报墙展开点空白收起；海报角标（顶档绿/洗版紫/右下⬇相对时间）+后端透传 best_version/current_priority/last_update，分组改名「电影·暂停与完结」。v2.6.38 双排序一键切换+搜索框对齐（框架不变）：最新记录右列「最新记录（续）」标题行分段胶囊切换按首次获取（first_at 倒序，默认）/按最终入库（final_at 倒序），localStorage 记忆，最新记录与总表同口径，原右列计数徽章移至转存记录标题行右侧；转存记录筛选区搜索框与一键洗版/补全/订阅中心统一 200px×32px 右对齐成组。v2.6.37 收窄修复（框架不变、零新表）：状态链跳跃不借时间戳（CLAIMED→organized/verified、SUBMITTED→verified 一步推进，中间时间戳无真实值保持 None，红线3）；verified_at 只记真实验真时刻与事件/heartbeat 单调时间拆开，verified_media 原建档时间保留供标「已刷新（原建档）」；前端 partial 不锁死缓存、查看全部/筛选态快照刷新自动重拉、去掉 6 页上限拉到 has_more（200 页安全上限）；后端 api_records_page 按缓存时间戳+筛选参数记忆化（TTL 60 秒）逐页只算第一遍；静默 except 补 logger.debug；误补 TTD 查漏（牧神记/武神主宰：有 MP 下载证据一律不补 TTD 历史、去整理/transferred 豁免、证据查询全分页，脏行 4 条备份清理）；docs 补最新记录原地演进/双排序口径。v2.6.36 治本重构阶段3减负瘦身：__init__.py 35418→32298 行，旧 JSON UI 精简为最小实现（MP 端点仍调用 get_page/get_form 实证保留，字段/默认模型不变）、删 4 个死方法、转存监视持锁收窄（网络/发送锁外）、历史备份移出源码根目录归档；无 claim 只读分支与 scoring/ 核实仍在用保留。v2.6.35 治本重构阶段2：下游只读 claims 来源终身锁定、WashStore 切流退役 wash_plans 大 JSON、快照近7天≤300条+90天分页 API。v2.6.34 治本重构阶段1：ClaimLedger 五钩子接通（TTD 直转认领/提交/整理/验真/超时回收）、MP 重搜 45 分钟冷却、三端发版门禁脚本。v2.6.33 收口：电影真实时间/来源回填、emby倒挂不展示、顶档免unknown阻塞、ignored附属行继承主片来源。v2.6.32 家在澳门复盘（框架不变）：体积过滤分母取包内实际集数、账本旧错串回洗、无做种停滞 2 小时告警、汇总区分目标覆盖与包内总集数。v2.6.31 来源归因：直转差集兜底排除真实 MP 站点下载证据，纯 Emby 在库且已有 MP 下载历史的集不再误判 TTD 直转补假历史；真入库通知排除 MpTtdLink-TTD 补录行、真实 MP 行优先。v2.6.30 收口（提交时间台账）：直转/补全转存提交与 PT 下载提交的真实
时刻独立落盘 `submit_time_ledger`，不随转存待定解除销毁；整理/分享行
按 sid+集（tmdb 兜底）继承 `transfer_at`/`submit_at`，悬停显真实提交
时间，存量无证据显 `—` 不编造。悬停时间校验前置：非已转存阶段初始
时间与整理同刻且无真实证据清为 `—`；TTD 历史行不误标 MP-PT/下载提交。
快照合并有 id 按 `(channel, id)` 严格去重；115 整理原始路径含链接
转存/机器人归手动链接/机器人；分享溯源同剧加 tmdb 兜底、TTD 历史候选
以早于整理 >120 秒为门；白名单 advanced 括号片名正则修复。

流程图在插件内由 mermaid 源码预渲染为 SVG 嵌入
（`frontend/src/rulesFlows.js`，无运行时依赖）；改图先改 `docs/` 下 md 原稿，
再重新渲染该文件，勿手改 SVG。

## 前端工程（Vue 源码）

前端是完整的 **Vue 3 + Vuetify 3 + Vite + Module Federation** 工程，
源码在 `frontend/src`，改界面改这里，不要手改构建产物：

- `frontend/src/AppPage.vue` —— 顶层容器（控制台主页）
- `frontend/src/Page.vue` / `frontend/src/Config.vue` —— 联邦暴露的 Page / Config
- `frontend/src/components/` —— RecordsCard（转存记录）、PosterWall（海报墙）、
  GapfillCard（一键补全）、PlanCard、ShowDetail、WashCard、LogCard 等组件
- `frontend/src/api/`、`frontend/src/utils/`、`frontend/src/styles/` —— 接口、工具与样式
- `frontend/vite.config.js` / `frontend/package.json` —— 构建配置（`npm run build`）

构建产物在 `frontend/dist/assets/`，部署时整套同步到插件根 `dist/assets/`
（MP 实际 served 的是插件根 `dist/`，不是 `frontend/dist/`），并同步宿主与
容器两处副本。产物文件名带内容哈希（如
`__federation_expose_AppPage-<hash>.js` / `.css`、`remoteEntry.js`），
改名/升版必须整套文件一起同步，部署后核对 served 的
`remoteEntry.js` 引用的 expose JS/CSS 真实存在且三处 md5 一致。

> 历史注记：早期版本曾无 `.vue` 源码、靠「产物即源码」手改构建产物维护，
> 该阶段已结束；旧文档中的 v221/v222 chunk、组件别名后缀（`ref$3` 等）
> 与 `scripts/deploy.sh` 流程均已过时，不要再按那套操作。

---

## 后端（Python）说明

插件后端由入口 `__init__.py` 与 9 个职责清晰的子包组成（`core/`、`db/`、`ledger/`、`wash/`、`scoring/`、`funnel/`、`gateway/`、`verifier/`、`notify/`）。
当前版本 `2.6.49`（与 `package.v3.json` 的 `version` 对碰，单测守卫）。**前端与后端分离**：
- 改界面 → 只动 `frontend/src/`，构建同步 dist 后不用重启 MP
- 改接口/数据 → 改 `__init__.py`，**必须重启 `moviepilot-v3` 容器**

后端本地副本：`__init__.py`（仓库根）

后端部署（**会重启 MP，请先确认没有人在看片**）：

```bash
python3 scripts/deploy_backend.py --stage upload    # 分块上传 + md5 校验
python3 scripts/deploy_backend.py --stage install   # 备份 + 三处同步（源码库/宿主/容器）+ 清 __pycache__
python3 scripts/deploy_backend.py --stage restart   # 重启 moviepilot-v3
```

---

## 回归测试（2026-12-09 新增）

项目此前**没有任何自动化测试**（`archive/TEST_PLAN.md` 是 v1.0.0 时代的手工步骤）。

```bash
cd tests && python3 -m unittest discover -s . -p 'test_*.py' -v
node tests/test_config_save_receipt.mjs
node tests/test_ttd_deeplink_host_2516.mjs
cd ttd-toolbox/tests && python3 -m unittest discover -s . -p 'test_*.py' -v
```

版本断言一律与 `package.v3.json`（MP 侧）/ `ttd-toolbox/plugin.json`
（TTD 侧）的 `version` 对碰，不硬编码版本号；升版只改源头两处。
v2.5.27 全量：MP 侧 198 条（FAIL 0 / ERROR 0 / SKIP 3，3 条为无
`__init__.py.orig` 的串行 A/B 比对）、ttd-toolbox 58 条全过、
`.mjs` 两文件全过。

| 文件 | 覆盖 |
| --- | --- |
| `test_static_invariants.py` | 无裸 except、无静默吞异常、无 print、接口全鉴权、无硬编码凭据、版本号一致、关键键严格读取、账本批量实现未被改回 |
| `test_pure_logic.py` | 纯函数：集数区间、理由简写、时间解析、媒体类型归一 |
| `test_concurrency.py` | 并发不丢更新：`_mutate_data` / `gapfill_set_choice` / `links` / `processed_keys`；读库失败不得当空数据 |
| `test_ledger_batching.py` | 账本读写次数与条目数脱钩（性能修复守卫） |
| `live_smoke.sh` | 线上只读接口冒烟（9 项），在 NAS 上执行 |

`live_smoke.sh` 用法：在 NAS 上 `sh live_smoke.sh`（令牌只在脚本内部取用，不打印）。

⚠️ 改后端有历史教训：**停 MP → 改库 → 启 MP**，否则运行时会把内存状态写回覆盖改动。

---

## 改动历史

见 `changes/` 目录，每个 `.patch` 是一次改动的完整 diff。

| 日期 | 补丁 | 内容 |
| --- | --- | --- |
| 2026-12-08 | `v221-filterbar-and-table.patch` | 筛选栏「来源」独立成第二行并按渠道精准对齐；剧名/原因列居中；来源列仅 Re0 保留金色 |
| 2026-12-08 v2.2.3-v2.2.6 | (后续改动未单独存档 patch) | 站点顺序API、码率标记、查看全部、115网盘渠道、扣积分归来源、过滤详情、两列对齐等 |

---

## 给下一个 agent 的建议

1. **改之前先备份**（源码库 `backup-<旧版>-pre<新版>-<时间戳>/`）。
2. **改界面改 `frontend/src` 的 Vue 源码**，构建后整套产物同步插件根
   `dist/` + 宿主 + 容器，核对 served `remoteEntry.js` / expose / CSS
   三处 md5 一致；不要手改构建产物。
3. **改后端跑全量测试**（MP 侧 + ttd-toolbox + `.mjs`），版本断言与
   `package.v3.json` 对碰，不要硬编码。
4. **不要声称"已生效"除非用户真机确认** —— 前端改动无法服务端验证。
5. 若有多台 NAS / 多套 TTD 不要混淆：本插件与 TTD 侧工具箱须部署在
   同一套 MP+TTD 环境，另一套环境与本项目无关。

---

## 🔴🔴 头号大坑：容器内外是两份独立文件（2026-12-08 实际踩过）

**MP 实际服务的是容器内 `/app/app/plugins/mpttdlink/`，不是宿主 `/config/local-plugins/`！**

```
宿主 <MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink/
容器 /app/app/plugins/mpttdlink/        ← MP 真正加载这个（必须 docker cp 写进去）
```

只改宿主那份 → **刷新完全没效果、版本号都不变**。
（踩坑现场：宿主 md5 已是新的 `0c78151d...`，容器内还是旧的 `c871a668...`，
用户反馈"刷新没效果，没看到版本号有变动"。）

### 正确部署（必须两处都写）

```bash
# 1. 先写宿主
cp <新文件> <MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink/dist/assets/<文件名>

# 2. 再 docker cp 推进容器
docker cp <新文件> moviepilot-v3:/app/app/plugins/mpttdlink/dist/assets/<文件名>
```

后端 `__init__.py` 同理，两处都要覆盖，然后 `docker restart moviepilot-v3`。

### 验证是否真生效（md5 必须与本地一致）

```bash
docker exec moviepilot-v3 md5sum /app/app/plugins/mpttdlink/dist/assets/AppPage.vue_vue_type_style_index_0_lang-v221.js
docker exec moviepilot-v3 md5sum /app/app/plugins/mpttdlink/__init__.py
# 后端还要看日志确认加载版本
docker logs moviepilot-v3 --since 90s 2>&1 | grep -i mpttdlink | head -5
```

### 版本号约定

页面标题栏的版本号来自**后端** `plugin_version`（`api_snapshot` 会写进 `snap["version"]`）。
所以**改了前端也建议升版本号**（如 2.2.1 → 2.2.2），这样用户刷新后能一眼确认是否生效，
避免"改了但看不出有没有生效"的困惑。

升级步骤：
1. 改本地 `__init__.py` 的 `plugin_version`
2. 改 `package.v3.json` 的 `"version"`
3. 覆盖宿主 + 容器两处 `__init__.py`
4. 清两处 `__pycache__`
5. `docker restart moviepilot-v3`，等约 55 秒
6. 查日志确认 `加载插件：MpTtdLink 版本：X.X.X`

---

## 🔴 三级缓存机制（改前端必读，2026-12-08 踩坑总结）

改前端后「刷新没效果 / 组件加载失败」，几乎都是缓存导致。MP 有**三层缓存**：

### 第 1 层：浏览器 HTTP 缓存
- 文件**内容变了但文件名不变** → 浏览器直接吃缓存
- ✅ 破法：改资源文件名后缀（`v221` → `v222`），并同步改 `remoteEntry.js` 和 expose 文件的 import 路径

### 第 2 层：MP 服务端 bundle_hash（App 端磁盘缓存失效用）
- `/api/v1/plugin/remotes` 接口返回 `bundle_hash = sha256(remoteEntry.js)[:12]`
- 源码在容器 `/app/app/runtime/extensions/plugin/projection.py:_remote_bundle_hash()`
- 服务端读的是**容器内** `/app/app/plugins/mpttdlink/dist/assets/remoteEntry.js`
- ✅ 破法：改 remoteEntry.js 内容即可（hash 会自动变）；接口 URL 还会带 `?v=<plugin_version>`

### 第 3 层：浏览器/App 端联邦模块缓存（最顽固）
- App 客户端按 bundle_hash 缓存了联邦模块清单，里面记着**旧的哈希文件名**
  （如 `__federation_expose_AppPage-DPuU6WOq.js`，服务器上根本不存在这个文件）
- 表现：日志里看到 `GET .../DPuU6WOq.js → 404 Not Found`，插件页显示「组件加载失败」
- ✅ 破法：**用无痕/隐私窗口打开**（全新缓存空间），或清站点数据
- ⚠️ 普通 Cmd+Shift+R **不一定能清掉这层**

### 排查命令

```bash
# 看服务端当前 hash 和版本（应与你改的一致）
curl -s 'http://127.0.0.1:3000/api/v1/plugin/remotes?token=<mp_token>' | python3 -m json.tool | grep -A6 mpttdlink

# 容器内 remoteEntry 的 hash（必须和上面对上）
docker exec moviepilot-v3 sha256sum /app/app/plugins/mpttdlink/dist/assets/remoteEntry.js | cut -c1-12

# 看客户端实际请求的文件名（是不是还在请求旧哈希文件）
docker logs moviepilot-v3 --since 5m 2>&1 | grep '<客户端IP>' | grep 'mpttdlink/dist/assets' | tail -20
```

### 本次采纳的方案

资源文件名从 `v221` 改为 `v222`（共 8 个文件：主 JS×2、CSS×2、expose×2、remoteEntry、index），
后端版本 `2.2.1` → `2.2.2`。两级 hash 都变了，第 3 层需用户无痕窗口绕开。

---

## 🔴 每次改动必须同步升版本号（2026-12-08 老大明确要求）

用户靠**标题栏版本号**判断改动是否生效。以前改前端不升版本，用户刷新后看不出变化、
反复怀疑"没生效"，浪费大量时间排查缓存。

### 硬性约定

**任何改动（前端或后端）都必须升版本号**，哪怕只改一行 CSS：
- `2.2.2` → `2.2.3` → `2.2.4` …
- 改 `__init__.py` 的 `plugin_version`
- 改 `package.v3.json` 的 `"version"`
- 覆盖宿主 + 容器两处 `__init__.py`、清 `__pycache__`
- `docker restart moviepilot-v3`
- 查日志确认 `加载插件：MpTtdLink 版本：X`

### 附带好处

`/api/v1/plugin/remotes` 返回的 URL 带 `?v=<版本号>`，版本号变了 → 缓存键变了 →
顺带破掉一部分浏览器缓存问题（但联邦模块缓存仍需无痕窗口或兼容别名，见上一节）。

## 备份与恢复（2026-12-13）

每日自动备份（约 04:51，Muse 定时任务 mpttdlink-daily-backup）：
脚本位于源码库同级 `mpttdlink-backups/backup-mpttdlink.sh`，
备份代码+配置+plugindata 到 `mpttdlink-backups/auto/`，保留最近 14 份。
误删插件恢复步骤见备份包内 RESTORE.md 与 frontend/REBUILD.md §66。
