# MpTtdLink 全链路联动架构与详细流程图（完整通用版）

> **覆盖组件**：MoviePilot v3（唯一订阅主源） × MpTtdLink（统一决策与联动中心） × TgtoDrive / TTD（纯搜索发现池） × ttd-toolbox（Re0 门控 / 分享台账 / 看门狗） × CloudDrive2（挂载缓存刷新） × Emby（在库真相源与 Webhook 事件源） × SubscribeAssistantPlus（订阅生命周期守卫）
>
> **统一色标规范（按系统角色与业务语义）**：
> - 🟦 **深蓝**：MoviePilot（MP 订阅、PT 下载与整理、下载历史、回写落库）
> - 🟪 **紫罗兰**：MpTtdLink（探源锁、选片、统一认领、回写调度、对账与展示）
> - 🟩 **青色**：TgtoDrive / 115 网盘 / CloudDrive2 / ttd-toolbox（搜索池、直转整理、挂载刷新、门控与台账）
> - 🌿 **翠绿**：Emby 验真、Webhook 真入库整合通知与完结归档
> - 🟧 **琥珀金**：判断关口、从严过滤、积分预算与 SubscribeAssistantPlus 守卫
> - 🟥 **玫瑰红**：阻断拦截、超时/失败自动回收与真失败告警

---

## 图 1｜系统全景协作架构图

```mermaid
flowchart TB
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px

    MP["MoviePilot v3\n唯一订阅主源 / PT 兜底下载与整理\n下载历史与订阅状态落库"]:::mp
    SAP["SubscribeAssistantPlus (SAP)\n生命周期守卫：\n总集数同步 / 播出窗口自动暂停(S)\n多来源 P 态仲裁 / 完结否决 / 顶档 3 天保护期"]:::guard
    LINK["MpTtdLink\n统一决策大脑：\n探源锁 / 从严选片 / 双方案候选表\n统一认领账本 / 积分预算 / 双向回写 / 失败回收"]:::link
    TTD["TgtoDrive (TTD)\n纯搜索发现池\n默认只搜不转 + 白名单过滤"]:::cloud
    TB["ttd-toolbox\nRe0 门控 / 115 分享 STRM 台账\n配置单向同步 / Re0 看门狗 / 深链自检"]:::cloud
    CD2["CloudDrive2 (CD2)\n115 网盘挂载层\ngRPC-Web 强制缓存刷新"]:::cloud
    EMBY["Emby 媒体库\n实文件在库真相源\nWebhook 真入库回调 (library.new / ItemAdded)"]:::emby

    MP <-->|"订阅增删改完结 / 下载与整理事件\n状态回写 / 补写下载历史"| LINK
    MP <-->|"总集数同步 / 暂停 / 待定 / 完结仲裁"| SAP
    LINK <-->|"转存待定 transfer_pending 登记与解除"| SAP
    LINK -->|"按 (类型, TMDB) 单向同步\n只搜不转订阅 + 白名单"| TTD
    TTD -->|"返回网盘候选资源列表"| LINK
    LINK -->|"选优直转 115（0 分优先 + 预算硬顶）"| TTD
    TTD <-->|"115 整理 / 分享 STRM / Re0 频道"| TB
    TB <-->|"配置同步 / 统一认领 /claim / 失败台账回传"| LINK
    LINK -->|"115 整理后强制刷新挂载目录"| CD2
    CD2 -->|"挂载实文件就绪"| EMBY
    LINK -->|"60s 首刷 + 900s 兜底精准刷新"| EMBY
    EMBY -->|"实文件画质验真 + Webhook 真入库通知"| LINK
```

---

## 图 2｜新增订阅 → 探源防抢跑 → 自动补全与人工双方案候选表

> **核心规则**：MP 新增订阅立即挂载 45 秒首轮探源锁，让 TTD/115 先完成首轮选片；无达标资源则无缝交回 MP 走 PT 兜底，剩余缺集同步进入双方案候选表支持人工确认执行。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px
    classDef warn fill:#be123c,stroke:#fda4af,color:#ffffff,stroke-width:2px

    A["MP 新增订阅\n触发 SubscribeAdded"]:::mp --> B["同步挂 45 秒首轮探源锁\n（MP 首轮搜站命中 PT 时最多等待 25s，\n超时暂缓 PT，待补全结束再交回重搜）"]:::link
    B --> C["后台按 (媒体类型, TMDB) 联动\n建 TTD「只搜不转」订阅 + 同步白名单\n在播剧自动设 start_episode = 最新已播 - 3"]:::cloud
    C --> D{"订阅状态守卫\n是否暂停 (S) 或已删除？"}:::guard

    D -->|"是"| STOP["立即阻断\n不搜索、不转存、不扣分"]:::warn
    D -->|"否（R / N 态）"| E["建立画质基线 existing_best\n查询 Emby 实文件 + 已有转存版\n（防止重复提交同档/低档）"]:::emby

    E --> F["拉取 TTD 搜索池候选\n启动自动补全（最多 10 轮降级重试）"]:::cloud
    F --> G{"从严过滤校验\n1. 年份 & 标题/TMDB 别名匹配\n2. 季数匹配（单季剧集智能放行）\n3. 不设 1080p 硬门槛（480p/720p 老片可入库）\n4. 严格优于 Emby 已有版？\n（选片维度：片源→动态范围→分辨率→高码→单集大小）"}:::guard

    G -->|"无达标候选"| PT["释放探源锁 → 若曾暂缓则唤醒 MP 重搜 PT\n【转 图 4：PT 并行下载链路】"]:::mp
    G -->|"有达标候选"| H{"积分与预算关口\n1. 优先 0 分免费源\n2. 未知积分按 0 分 + max_points=0 硬顶\n3. 付费 <= 单条上限 且 日累计 <= 日预算？"}:::guard

    H -->|"超预算 / 拒绝付费"| PT
    H -->|"预算通过"| NEXT["进入直转提交（同渠道失败 2 次整组降级）\n【转 图 3：统一认领与 115 直转】"]:::link

    PT -.->|"自动补全仍有未补缺集\n或用户手动点击「扫描缺集」"| CAND["生成双方案候选表 (PlanCard)\n对比：免费 0 分方案 vs 付费高质方案\n展示覆盖集数、画质与预计扣分"]:::link
    CAND --> MAN{"用户人工确认选定方案\n点击「执行补全」"}:::guard
    MAN -->|"执行提交"| NEXT
    MAN -->|"部分失败"| CAND_RE["失败集自动重采降级\n保留未完成项待确认"]:::warn
```

---

## 图 3｜统一认领直转 → 转存待定（P 态）→ 115 整理 + CD2 刷新 + 分享 STRM 台账

> **核心规则**：提交前先经 `/claim` 原子认领防重；115 整理完成后按 `解除待定 → CD2 强制刷新缓存 → Emby 精准刷新（60s/900s）→ 唤醒即时回写` 顺序推进，避免 Emby 扫不到刚落盘的网盘文件；分享 STRM 真失败自动落入 90 天失败台账。待定(P) 在整理成功时即解除恢复在追(R)、不等 Emby 扫到；Emby 未扫到时 20 分钟内标待 Emby 验真，超 20 分钟告警。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px
    classDef warn fill:#be123c,stroke:#fda4af,color:#ffffff,stroke-width:2px

    S["【接 图 2 / 图 6 / 图 7】\n候选通过过滤与预算，准备直转 115"]:::link --> A["向统一认领账本 /claim 申请原子锁\n阻断 MP-PT / 自动补全 / Re0 重复下同集"]:::guard
    A --> B{"认领结果"}:::guard
    B -->|"已被其他通道认领"| B_NO["拦截取消，避免双边重复下载/扣分"]:::warn
    B -->|"认领成功"| C{"调用 TTD 接口\n直转至 115 网盘"}:::cloud

    C -->|"提交失败（失效/400）"| C_FAIL["释放认领锁 + 退回预留积分\n标记失效资源键 → 回选片降级下一档"]:::warn
    C -->|"提交成功"| D["同步落盘防重与记账：\n1. 写 MP note 与优先级基线\n2. 登记 transfer_pending → 通知 SAP 置 P 态\n3. 实扣积分写入 90 天积分账本\n4. 快照真实渠道来源 + 推送「已提交」通知"]:::link

    D --> E{"115 整理监视器 (_organize_watch_loop)\n30s/2min 增量巡检 + 2 小时超时兜底"}:::guard

    E -->|"整理明确失败 / 2h 无结果"| FAIL_OUT["【转 图 4：异常自愈与失败回收闭环】\n解除待定 + 释放标记 + 推送失败/超时告警"]:::warn
    E -->|"整理成功落盘"| OK1["解除 transfer_pending\n通知 SAP 多来源仲裁恢复 R 态"]:::link

    OK1 --> CD2["调用 CloudDrive2 (gRPC-Web)\n强制刷新目标目录挂载缓存（失败不阻塞后续）"]:::cloud
    CD2 --> EMBY_R["提交 Emby 路径精准刷新（HTTP 204）\n排程：60 秒首刷 + 900 秒兜底重刷"]:::emby
    EMBY_R --> NEXT["异步即时唤醒确认回写 + 等待 Emby Webhook\n【转 图 5：Emby 验真、整合通知与双线回写】"]:::emby

    OK1 -.->|"若走 115 分享 STRM 路径"| STRM["ttd-toolbox 分享台账 (share_ledger)\n触发前快照源目录 + 识别违规/失效/未识别真失败\n（删新留旧不算失败）90 天留档 + 日报\n回传 MpTtdLink 快捷配置（违规且库里缺失标红）"]:::cloud
```

---

## 图 4｜MP 原生 PT 并行链路、双源真伪判定 & 异常自愈回收闭环

> **核心规则**：PT 与 115 两条通道双向互通（PT 入库反向防重阻止 Re0 付费重转）；任何环节发生下载中断、整理失败、失败 3 次或 2h 待定超时（SAP 3h 孤儿兜底、48h 整理失败回收），都有自动化回收机制把集数安全释放回缺集池，绝不永久卡死。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px
    classDef warn fill:#be123c,stroke:#fda4af,color:#ffffff,stroke-width:2px

    subgraph PT_FLOW["分支 A：MP 原生 PT 并行链路与双向防重"]
        P0["【接 图 2】MP 站点搜索命中 PT 种子"]:::mp --> P1{"统一网关拦截\nResourceDownload (priority=100)\n检查探源锁 / 认领账本 / 暂停态(S)"}:::guard
        P1 -->|"冲突或已暂停"| P_NO["拦截取消 PT 下载\n防止与 115 撞车"]:::warn
        P1 -->|"放行"| P2["DownloadAdded 事件\n实时刷新快照显示「下载中」\n+ 每 30s 核对 qB 下载中种子"]:::mp
        P2 --> P3{"下载与 MP 本地整理结果"}:::guard
        P3 -->|"整理完成\nTransferComplete"| P4["立即写入账本 mp_download 事实\n反向防重：后续自动补全与 Re0 门控\n现查 MP 已有画质，不优于则不付费解锁"]:::emby
        P4 --> DUAL{"真双源核验\n115 与本地是否同时存在\n两个不同版本的实文件？"}:::guard
        DUAL -->|"实文件已删或同文件演进"| D_NO["不标双源，按单一最终版本展示"]:::link
        DUAL -->|"两实文件确实并存"| D_YES["转存记录中性标注「·双源」"]:::link
        P3 -->|"TransferFailed /\nDownloadDeleted / qB 删种"| P_FAIL["实时刷新快照重算状态\n标记「下载失败 / 整理失败」"]:::warn
    end

    subgraph HEAL["分支 B：异常回收与防死锁自愈闭环"]
        H1["【接 图 3】转存待定超时\n2 小时无整理成功记录"]:::warn --> H1A["解除 transfer_pending\n释放已写 note 与优先级基线\n回退缺集池重补 + 推超时告警"]:::link
        H2["【接 图 3】近 48h 115 整理失败\n_reclaim_failed_episodes"]:::warn --> H2A{"双重安全核验：\n不在 _ttd_organized\n且 Emby 台账 in_emby=False？"}:::guard
        H2A -->|"已入库（误报失败）"| H2_SAFE["保护不回收，跳过"]:::emby
        H2A -->|"确认未入库"| H2_DO["清零台账 transferred\n释放 MP note / episode_priority\n幂等去重记录，重回缺集池补缺"]:::link
        H3["SAP 3 小时孤儿待定兜底\n（防 MpTtdLink 崩溃丢事件）"]:::guard --> H3A["强制清理过期 transfer_pending\n自动恢复订阅状态，防永久卡 P 态"]:::emby
    end
```

---

## 图 5｜Emby Webhook 真入库通知 → 电影/剧集双线回写 → 完结与 SAP 守卫仲裁

> **核心规则**：以 Emby 真正扫到并回调 Webhook 作为「真入库整合通知」出口；确认回写覆盖电影/剧集全路径（首次直转、老连载剧新集、洗版电影、频道监控），按实文件画质定档，最后结合 SAP 守卫完成完结或洗版仲裁。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px

    subgraph WEBHOOK["通道 A：Emby 真入库整合通知"]
        W0["【接 图 3】Emby 扫到新实文件\n回调 Webhook (library.new / ItemAdded)"]:::emby --> W1["结合 30 天来源快照与洗版证据\n识别真实来源（观影/SeedHub/115频道/Re0/MP）\n区分「新入库」vs「洗版完成」"]:::link
        W1 --> W2["推送整合通知（Telegram / AppPush）\n含片名、画质、大小、评分、来源与剧情"]:::emby
    end

    subgraph WRITEBACK["通道 B：电影 / 剧集双线确认回写与完结仲裁"]
        S["【接 图 3】整理成功即时唤醒\n或定时确认回写 _confirm_transferred"]:::link --> K{"区分媒体类型"}:::guard

        K -->|"电影订阅"| M1["比对 TTD 候选与整理/Emby 实文件\n无候选走直转兜底；有旧候选且实文件更高自动覆盖"]:::emby
        M1 --> M2["回写 MP：note=[1] + last_update + current_priority\n补写 MP 原生下载历史 (downloader=TTD)"]:::mp

        K -->|"电视剧订阅"| T1["查询 Emby 在库集数（容错初始化防离线异常）\n按整理记录/实文件名画质定档\n分档位仅向目标范围 start..total 执行 backfill"]:::emby
        T1 --> T2["逐集求差集合并直转入库集与候选表\n写 note、有新集刷新 last_update\n补写 MP 原生下载历史 (downloader=TTD)"]:::mp

        M2 --> C1["重读最新 MP 订阅状态\n解除待定视作恢复 R，按最新逐集档位事实判定"]:::link
        T2 --> C1

        C1 --> C2{"MP 站点比对\n有无严格更高画质且有做种资源？"}:::guard
        C2 -->|"有更好且开启洗版"| WASH["保持 R 态\n触发 MP 重搜或等待洗版\n【转 图 6：智能洗版流程】"]:::mp
        C2 -->|"无更好 / 已达顶档"| C3{"SubscribeAssistantPlus (SAP)\n完结与洗版守卫仲裁"}:::guard

        C3 -->|"剧集仍在连载未播完"| VETO["SAP 完结否决 (guard_veto)\n阻止提前完结，继续追更"]:::guard
        C3 -->|"未开洗版且已播完"| DONE1["标记 MP 订阅完成 → 移入订阅历史\n【转 图 7：完结逆向清理】"]:::emby
        C3 -->|"已开洗版且已达顶档"| DONE2["进入 SAP 顶档 3 天洗版保护期\n保护期满自动完结归档【转 图 7】"]:::guard
    end
```

---

## 图 6｜智能洗版专项流程（自动扫库 / 排除规则 / 严格升级 / 顶档保护）

> **核心规则**：自动扫库遇大任务自动让路暂停，**只产候选、人工确认后才执行**（绝不自动执行）；严格校验 5 项洗版排除规则与实文件画质（杜绝平级或降级洗版），洗版记录分开留档并明确标注洗版集数。选片维度：片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小；来源只比到 WEB-DL，未识别等同 WEB-DL。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px
    classDef warn fill:#be123c,stroke:#fda4af,color:#ffffff,stroke-width:2px

    W0["触发：自动扫库定时任务（遇大任务自动让路暂停）\n只产候选入候选表，不自动执行"]:::link --> W1{"洗版资格与排除检查\n1. best_version=1 且非暂停 (S)\n2. 未命中 5 项洗版排除规则？"}:::guard

    W1 -->|"不满足或命中排除"| S1["跳过洗版，保留当前版本"]:::warn
    W1 -->|"允许洗版"| W2["解析 Emby 实文件画质档位\n（整理重命名丢片源标签时按 WEB-DL 垫底防同文件重洗）\n与 TTD 候选画质逐维对比"]:::emby

    W2 --> W3{"候选画质是否\n严格高于 Emby 已有版本？"}:::guard
    W3 -->|"同级或更低"| S2["跳过，绝不平级/降级洗版"]:::warn
    W3 -->|"严格更高"| W4{"积分预算关口\n0 分免费优先；付费 <= 单条上限\n且当日累计 <= 日总预算？"}:::guard

    W4 -->|"预算不足"| S3["跳过并记录原因，等次日签到补分"]:::warn
    W4 -->|"预算通过"| WM{"人工确认执行？\n（自动扫库候选须人工确认；\n手动一键洗版即确认）"}:::guard
    WM -->|"未确认"| S3
    WM -->|"已确认"| W5["【转 图 3】统一认领加锁 → 直转 115 洗版\n写入 90 天积分账本 + 留存洗版证据\n转存记录标注「已洗版」及具体洗版集数"]:::cloud

    W5 --> W6["115 整理替换 + CD2/Emby 刷新\n【转 图 5】发「洗版完成」通知 + 回写高档优先级\n不同版本洗版在转存记录中分开留档"]:::emby
    W6 --> W7["达顶档 → 进 SAP 顶档 3 天保护期自动完结\n未达顶档 → 保持 R 态继续等待更高画质"]:::mp
```

---

## 图 7｜Re0 门控追更、生命周期逆向联动 & 全量防漂移看门狗运维

> **核心规则**：Re0 门控独占监控（电影 + 剧集）且接入统一认领；MP 侧任何暂停/扩集/删除/完结实时同步 TTD；底层通过配置单向同步、Re0 看门狗与每日/7 天三源账本对账确保系统长期运行零漂移。

```mermaid
flowchart TD
    classDef mp fill:#1d4ed8,stroke:#60a5fa,color:#ffffff,stroke-width:2px
    classDef link fill:#6d28d9,stroke:#c084fc,color:#ffffff,stroke-width:2px
    classDef cloud fill:#0f766e,stroke:#2dd4bf,color:#ffffff,stroke-width:2px
    classDef emby fill:#15803d,stroke:#4ade80,color:#ffffff,stroke-width:2px
    classDef guard fill:#b45309,stroke:#fbbf24,color:#ffffff,stroke-width:2px
    classDef warn fill:#be123c,stroke:#fda4af,color:#ffffff,stroke-width:2px

    subgraph RE0["通道 A：Re0 频道门控追更（ttd-toolbox re0_gate，电影 + 剧集）"]
        R0["Re0 频道发布新帖"]:::cloud --> R1["解析 TMDB / 片名 / 季集\n匹配 MP 活跃订阅（电影按 season=0）"]:::cloud
        R1 --> R2{"命中订阅且非暂停 (S)？\n（待定 P / 暂停 S 不付费）"}:::guard
        R2 -->|"未订阅或暂停 (S)"| R_NO["直接跳过（免费与付费同时阻断）"]:::warn
        R2 -->|"活跃订阅"| R3{"查积分定免费 / 付费\n（未知积分按 0 分 + max_points=0 硬顶）"}:::guard
        R3 -->|"免费 0 分"| R4["【转 图 3】向 MP /claim 申请统一认领锁\n通过后直转 115 + 记账"]:::link
        R3 -->|"付费资源"| R5{"付费四条件全满：\n无已有 / 无下载 / 无转存 / 最先到达\n+ 单条上限 / 日预算 / 积压封顶？"}:::guard
        R5 -->|"全满"| R4
        R5 -->|"任一不满足"| R_NO
    end

    subgraph LIFE["通道 B：MP / SAP → TTD 生命周期逆向联动"]
        L0["SAP 同步 TMDB 连载总集数扩集"]:::guard --> L0A["释放新缺集进入补全与追更"]:::mp
        L1["MP 手动暂停 / SAP 播出窗口自动暂停 (S)"]:::mp --> L1A["同步停用 TTD 订阅 (enabled=False)\n同时阻断自动补全、洗版与 Re0 门控"]:::link
        L2["MP 删除订阅 (Deleted)"]:::mp --> L2A["先存 30 天台账快照防迟到入库失联\n同 TMDB 无他季时删 TTD 订阅 + 移出白名单"]:::link
        L3["【接 图 5】MP 自然完结 (Complete)"]:::mp --> L3A["静默温和收尾（不发扰民通知）\n保留同剧其他季，立即清理 TTD 订阅与白名单"]:::emby
    end

    subgraph OPS["通道 C：长期防漂移运维与看门狗"]
        O1["配置单向同步 (sync_config)\nMP 改地址/令牌/网盘/源 → toolbox 自动只读拉取"]:::cloud
        O2["Re0 看门狗 (sync_guard) + 深链自检 (deeplink_guard)\n防误开 TTD 内置 Re0 监控（误开自动关回）+ 校验跳转深链"]:::guard
        O3["三源对账与审计\n启动全量对账 + 每日轻量核对 + 每 7 天全量账本对账\n（MP × TTD × Emby 纠偏 / 白名单同步 / 转存浪费审计）"]:::link
        O4["展示层记录分层规范\n精确标注真实渠道来源；同文件多阶段（MP→115→STRM）\n默认折叠为初源+终态，展开/筛选/详情页看全阶段"]:::emby
    end
```

---

## 表 8｜全链路交互规则速查表

| 阶段 | 触发事件 / 定时任务 | 主导组件 | 核心判断条件 | 执行动作 | 异常与防呆兜底 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 新增联动** | `SubscribeAdded` | MpTtdLink | 有 TMDB 身份且非 `S` 态 | 挂 45s 探源锁；按 `(类型, TMDB)` 建只搜不转 TTD 订阅 + 白名单 | 探源期暂缓 MP 抢跑 PT；无源主动唤醒 MP 重搜兜底 |
| **2. 选片与候选** | 自动补全 / 手动扫描 | MpTtdLink | 年份/别名/单季/优于 Emby/积分预算（不设 1080p 硬门槛；维度片源→动态范围→分辨率→高码→单集大小） | 0 分优先最多 10 轮降级直转；未补缺集入双方案候选表人工确认 | 同渠道连续失败 2 次整组降级；失败集自动重采 |
| **3. 认领与直转** | 任意通道提交前 | 统一认领账本 + SAP | 同集无在途认领、非 `S` 态 | `/claim` 加锁、写 `note/priority`、登记 `transfer_pending` 置 `P` 态 + 提交时刻写 `submit_time_ledger`（解除待定不删，整理行继承真实 transfer_at） | 提交失败即释放锁并退预算；记 90 天积分账本 |
| **4. 整理与刷新** | 115 整理监视（30s/2m） | ttd-toolbox + CD2 + MpTtdLink | 整理落盘成功 / 走分享 STRM | 解除待定恢复 `R` → CD2 强制刷新缓存 → Emby 60s/900s 精准刷新 → 唤醒回写 | 分享 STRM 违规/失效/未识别进 90 天失败台账，缺库标红 |
| **5. PT 与自愈** | `Download*` / `Transfer*` / 巡检 | MP + MpTtdLink + SAP | 实文件双源核验 / 48h 整理失败且 Emby 无此集 | PT 提交时刻写 `submit_time_ledger`（DownloadAdded 落盘、下载历史回填），PT 入库写 `mp_download` 反向防重；整理失败自动回收释 `note` 重补 | 2h 待定超时回退缺集池；SAP 3h 孤儿待定自动恢复 |
| **6. 通知与回写** | Emby Webhook / 即时回写 | Emby + MpTtdLink + SAP | 实文件在库、目标范围 `start..total` | Emby Webhook 发整合通知；电影/剧集按实文件定档回写、补下载历史与 `last_update` | Emby 异常安全降级；SAP 完结否决防连载剧提前归档 |
| **7. 智能洗版** | 自动扫库 / 一键洗版 | MpTtdLink + SAP | `best_version=1`、未命中 5 项排除、严格更高画质、预算通过 | 自动扫库只产候选、人工确认后 0 分优先直转洗版、标注洗版集数、顶档进 SAP 3 天保护期满自动完结 | 大任务自动让路暂停；未知片源按 WEB-DL 垫底防同版重洗 |
| **8. 门控与运维** | Re0 巡检 / 完结删除 / 每日对账 | ttd-toolbox + MpTtdLink | 暂停阻断全渠道 / 付费四条件 / 每日与 7 天周期 | Re0 电影+剧集门控；完结/删除清理白名单留 30 天台账；配置同步 + Re0 看门狗 + 三源对账 | 误开内置 Re0 开关自动关回；同剧他季保留不误删 |


---

## 发布前核对清单（每次发布必查，2026-12-21 哥哥定）

流程图卡片（插件联动规则页）、本架构图、README 三处口径必须与现行逻辑一致，发布前逐项核对：

1. 新订阅 45 秒探源锁、MP 最多等 25 秒、超时暂缓交回重搜已写明。
2. 待定(P) 整理成功即解除恢复在追(R)、不等 Emby 扫到；未扫到 20 分钟内标待 Emby 验真（展示窗）、整理超 60 分钟转 VERIFY_WARN 告警（15 分钟死口径已清）。
3. 不设 1080p 硬门槛，480p/720p 老片可入库。
4. 洗版自动扫库只产候选、人工确认才执行；零积分、只升不降。
5. 双源须验两个不同版本实文件同时真实存在，同文件演进不标双源。
6. Re0 电影+剧集都认；免费直转，付费四条件全满，待定(P)/暂停(S) 不付费。
7. 超时回收：失败 3 次或 2 小时解除待定、SAP 3 小时孤儿兜底、48 小时整理失败且 Emby 未入库才回收。
8. 选片维度：片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小；来源只比到 WEB-DL，未识别等同 WEB-DL。
9. 记录默认最初来源 + 最终状态合并 1 行，中间阶段查看全部/筛选展开/详情页才显示，不是固定流水线；最新记录同资源原地演进不重复新增、与总表共用 display_at 倒序双排序（最新固定 20 条左右各 10、今日优先补满），口径见 docs/records-rules.md「最新记录」节。
10. 版本号三处一致（后端 plugin_version / package.v3.json / README 现行口径），served 前端整套同步并核对 remoteEntry 引用的 expose/CSS 存在。


---

## 框架冻结与 5 条红线（定稿归档，2026-12-21 哥哥定）

大框架正式冻结：今后严禁突破以下 5 条红线，只优化内部细节，不再大动架构。框架无论什么时候都不要被修改；除非有重大问题，并经过哥哥再三确认再修改。

**验收口径**：v2.6.36 为阶段性验收通过（静态、单测、三端一致性和历史案例回归通过）；等下一轮真实新订阅/追更在 `mpttd_v2_claims` 跑完 `CLAIMED → SUBMITTED → ORGANIZED → VERIFIED_IN_EMBY` 实证后，再正式封板。`scoring/` 仍被 funnel/gateway/notify/verifier 引用，保留不删。

1. **组件职责边界不变**（以本文件图 1–图 7 为准）：MP 唯一订阅主源、TTD 只搜不转、Emby 实文件真相源与真入库通知触发源、SAP 生命周期守卫、MpTtdLink 统一决策与联动。
2. **核心任务事实层不变**：以 `mpttd_v2_*`（PG/SQLite 同构）为核心任务事实层；有 claim 记录的最初来源由 ClaimLedger 终身锁定，下游优先只读消费、不被后阶段或同剧他集覆盖；无 claim 的历史存量/外部入库走独立只读兜底且不反向覆盖已有 claim；无确凿 TTD 转存证据不误补 `downloader='TTD'` 历史。
3. **时间轴与终态铁律不变**：正常新入库链路满足 `submitted/transferred ≤ organized ≤ emby_at`，缺失阶段留空不跨阶段借用；洗版导致 Emby 原建档早于新整理时按「已刷新（原建档）」展示、不算倒挂和负耗时；失败/删除/未识别等非成功终态不绑定 `emby_at` 与总耗时。
4. **前端展示 5 视图规则不变**（以 `docs/records-rules.md` 为准）：最新记录固定 20 条（左右各 10）、主表默认折叠为「最初来源 + 最终状态」、展开/筛选/详情看全阶段、主表多集仅显共 N 集。
5. **发版门禁不变**：改前端必递增 `plugin_version`，每次发版必过「全量单测 + 回归集 + 三端 MD5 强校验」。

## 渠道与来源划分定稿（v2.6.44，哥哥 2026-12-21 拍板）

渠道与来源只认最初获取证据；后续传 115、分享整理、转 STRM 只是
阶段推进（整理方式 `115/网盘整理`、`115/分享整理`），绝不覆盖
最初渠道。结构化字段复用 `mpttd_v2_claims.version_snapshot_json`
（`origin_channel`/`trigger_type`/`trigger_detail`/`origin_detail`，
不新建表；`mpttd_v2_*` 四表闭环 = claims / claim_events /
points_ledger / wash_candidates，schema_meta 只记版本）。

| 序 | 按钮（紧凑） | 悬浮/TG 来源 | 来源 | 触发 |
|---|---|---|---|---|
| 1 | MP搜索 | MP搜索 | PT 站点/多站/多来源 | 首次订阅、手动/定期搜索、缺集补全、洗版搜索、插件直提、Manual |
| 2 | MP-RSS | MP-RSS | PT 站点/多站 | RSS 推送（subscription_activity refresh） |
| 3 | TTD搜索 | TTD搜索 | 观影/Re0/SeedHub/多来源/扣积分（恒末位） | TTD 定时/手动检查、自动转存 |
| 4 | 频道监控 | 频道监控 | 频道名（message_url 映射）/频道未知 | 频道新帖命中 |
| 5 | 手动链接 | 手动链接 | 机器人/手动链接/链接平台 | 手动/机器人提交 |
| 6 | 115网盘 | 115网盘 | 115存量/自分享/手动上传 | 非联动存量整理 |

判定顺序（命中即锁定）：① claim 锁定终身只读；② 手动提交证据；
③ 频道监控命中（落盘 115 不归 115网盘）；④ TTD 搜索转存；
⑤ MP 下载（插件直提/Manual/activity search=MP搜索，activity
refresh=MP-RSS，无证据=记录列 `MP-PT/站点`、悬浮「触发方式：
未知」，不猜）；⑥ 115 存量/自分享。

防污染四防线：有真实 MP 下载历史严禁误补 `downloader='TTD'`
历史（防误补）；MP/qB 记录与 TG 严禁 TTD/旧称冒充来源；
115 整理只是整理方式不是渠道；同目录 <20MB 附属 ignored/deleted
小文件继承主片最初来源并默认隐藏（小文件继承）。

状态筛选：全部|已入库|待验真|进行中|洗版|已删除|失败（删「扣分」；
扣分记录经 TTD搜索 来源末位「扣积分」、积分列、悬浮查找）。
多站=同渠道多 PT 站，多来源=跨平台/跨渠道，悬浮按集区间列构成、
无证据集数明说，存量旧称构成映射「TTD搜索/」。
TG 同口径来源简化「渠道 · 详情」：`MP-RSS · 观众`/`MP搜索 · 馒头`/
`TTD搜索 · Re0`/`频道监控 · Re0`，首次订阅保留
「新增订阅/首次订阅自动补全」。

验真口径统一：20 分钟=记录表「待 Emby 验真」展示窗，60 分钟=
ClaimLedger 转 `VERIFY_WARN` 告警窗；15 分钟死口径已清（代码/
docs/rulesFlows/README 一致）。双排序不变：默认按首次获取
`first_at` 倒序原地演进，可切按最终入库 `final_at` 倒序展开阶段
明细；90 天分页、包均体积（分母 max(覆盖集数,包内集数)）、
无做种停滞（进度<5% 且 0 做种/stalledDL ≥2 小时告警）口径不变。
框架冻结：首次订阅流程图大框架不改，5 条红线与 `scoring/` 保留。

> 2026-12-22 批次1口径（哥哥批准）：渠道看触发行为不看归属——
> Re0 频道帖推来显「频道监控 · Re0」，TTD 主动搜到才「TTD搜索 · Re0」；
> MP 同理 MP搜索 vs MP-RSS（下载阶段也认 RSS 触发）。来源简化为
> 「渠道 · 详情」（如「MP-RSS · 观众」），去掉三层。存量旧 claim
> （re0_gate 误标 ttd_search）展示层重分类、claims 事实层只读不改写，
> 实际存量重分类等部署批执行并记录前后计数。动态范围
> 杜比 > HDR10+ > HDR10 = HDR Vivid > HDR > SDR，不为 Vivid 单独
> 洗版；解析认 HDR.Vivid/HDR_Vivid/HDR Vivid/HDR-Vivid/HDRVivid/菁彩，
> 通知如实双标（如 HDR Vivid HQ）。已在库（STRM）集数实文件整理
> 标题标「实体化入库」区分真新集，整包防抖合并一条不刷屏。

> 2026-12-22 批次2口径（哥哥批准提前修复第1/3/4项，框架不变）：
> 一键补全方案E——MP/TTD 同池混搭按集分配（mixed 方案与 MP/TTD
> 双方案并列，覆盖更多或同覆盖画质/积分/健康不劣时推荐混搭）；
> 健康门控做种 0-2 且无促销同档降级（1 做种整包不压多做种单集），
> H&R 同档降级；每集替补链（执行失败自动切≤2轮、停滞≥2h 回滚
> 未入库集 note/优先级并自动换源≤2次，付费涨分停下确认，原停滞种
> 不自动删）；claims TIMED_OUT 同步回滚未验真集，在途/去重判定看
> 种子状态与超时（释放集登记+claims 只读+ qB 停滞），note 残留不锁死。
> 新增订阅自动判断全开：探源锁内同名异版体检（同名不同 ID 年份差>1
> 高风险，未播占比≥50% 升级），仅高风险自动追加异版英文原名 exclude
> （只追加、通知明示可撤销）+候选标题/副标题年份校验（±1/无年份放行）；
> 整包总集数>订阅总集数全剧集硬拦截；查不到不动作。
> PT 原站选站高置信启用：同版优先官组首发原站、其次馒头、再其他转载；
> 原站做种<20 且馒头≥1.5倍或多≥5（任一）换馒头，原站≥20 不换；
> 官组 ADWeb→观众/HHWEB→憨憨/UBWEB→UBits/MWeb→馒头/CHDWEB→彩虹岛/
> PTerWEB→猫站/HDSWEB→天空/CMCTV→春天/OurTV→我堡，QHstudIo/ZmWeb/
> AilMWeb 未知不猜；只同档同版裁决，不压画质/免费/积分/H&R。
