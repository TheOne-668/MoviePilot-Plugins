<!-- Config —— 反推自备份 v252（dist/assets/__federation_expose_Config-96iMKgL1.js，全 509 行）。
     联邦暴露 ./Config。还原完整度：完整（脚本逐字还原，模板由 render 函数还原）。
     注意：备份的 Config 暴露文件里没有 <style> 与 scopeId；emits 声明曾含 "switch"
     但模板/脚本里从未 emit("switch")；第二阶段优化已从声明里去掉（组件从不 emit 它，
     去声明不改变任何行为），见 OPTIMIZATION.md 第 3 项。 -->
<template>
  <div class="mpt-cfg-wrap">
    <div class="mpt-cfg-top">
      <div class="mpt-cfg-head-row">
        <div>
          <div class="mpt-cfg-title">MP-TTD 联动 · 系统设置</div>
          <div class="mpt-cfg-sub">按业务域分组管理 63 项配置；各项均已标注默认/推荐值，修改后点击右下角「保存配置」即时回执校验</div>
        </div>
        <v-btn icon="mdi-close" size="small" variant="text" class="mpt-close-btn" @click="emit('close')" />
      </div>
      <div class="mpt-cfg-tabs">
        <button type="button" v-for="t in cfgTabs" :key="t.k" class="mpt-ctab" :class="{ 'is-on': activeCfgTab === t.k }" @click="activeCfgTab = t.k">
          {{ t.label }}
        </button>
      </div>
    </div>

    <!-- Tab 1: 基础与通知 -->
    <div v-show="activeCfgTab === 'basic'" class="mpt-cfg-sec">
      <div class="mpt-tip-bar">
        <span><b>推荐组合：</b>开启插件、发送通知、新订阅立即检查与最新集起追；通知按需只开「联动失败 / 缺集 / 入库汇总」，避免消息过密。</span>
      </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">基本</div>
    <v-row dense>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.enabled" label="启用插件（默认关）" color="primary" hide-details density="compact" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.notify" label="发送通知（总开关，默认开）" color="primary" hide-details density="compact" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.auto_run" label="新建订阅后立即检查（默认开）" color="primary" hide-details density="compact" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.start_ep_auto" label="新剧默认从最新集往前开始（默认开）" color="primary" hide-details density="compact" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model.number="config.start_ep_back"
          label="往前集数（默认 3）"
          type="number"
          min="0"
          max="10"
          hint="0–10，默认 3 集"
          persistent-hint
          density="compact"
          @change="clampStartEpBack"
          @blur="clampStartEpBack"
        />
      </v-col>
    </v-row>
    </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">通知设置</div>
    <div class="text-caption text-medium-emphasis mb-2">总开关「发送通知」关则全部不发；总开关开时，关掉哪类就只停哪类。各开关括号内为默认值，已有配置不被覆盖。</div>
    <v-row dense>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_linked" label="已联动（默认关）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_link_failed" label="联动失败（默认开）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_unlinked" label="已取消联动（默认关）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_ingest" label="入库（含洗版入库、整理失败，默认开）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_auto_gapfill" label="新增订阅补全（默认开）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_alert" label="验真告警与异常（默认开）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_wash" label="一键洗版汇总（默认关）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="3">
        <v-switch v-model="config.notify_movie_oneshot" label="电影一次性搜索（默认关）" color="primary" hide-details density="compact" :disabled="!config.notify" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.notify_quiet_enabled" label="夜间通知静默汇总（默认关）" color="primary" hide-details density="compact" :disabled="!config.notify" />
        <div class="text-caption text-medium-emphasis">开启后静默时段内普通入库/洗版通知合并至早报推送，紧急告警照常即时发送。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field v-model="config.notify_quiet_start" label="静默开始时间（默认 00:00）" hint="24 小时制，如 00:00 或 23:30" persistent-hint density="compact" :disabled="!config.notify || !config.notify_quiet_enabled" />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field v-model="config.notify_quiet_end" label="静默结束时间（默认 07:30）" hint="到点自动汇总推送早报" persistent-hint density="compact" :disabled="!config.notify || !config.notify_quiet_enabled" />
      </v-col>
      <v-col cols="12">
        <v-switch v-model="config.integrated_notify" label="整合通知（下载/转存/真入库，默认开）" color="primary" hide-details density="compact" :disabled="!config.notify" />
        <div class="text-caption text-medium-emphasis mt-1">开启后由本插件统一发整合通知，共三类：①下载（MP 开始下载，含洗版下载对比）；②转存（TTD 新转存，含 115 频道监控/主动转存/Re0）；③真入库（MP 主动订阅/手动下载本地入库、115 网盘整理实文件入库、午夜转移入库、洗版入库带旧版对比）。分享整理（另一 bot 发）与 MP 传 115 的第二份跳过，同一集多版本只发第一条。未识别/整理失败自动智能整理，仍失败发带按钮通知。需配合关闭 MediaServerMsg 新入库与 MP 整理入库通知，避免重复。关闭时保持旧行为（各通知照旧）。</div>
        <div class="d-flex align-center ga-3 mt-3">
          <v-btn size="small" variant="outlined" rounded="lg" prepend-icon="mdi-bell-ring-outline" :loading="testingNotify" :disabled="!config.notify" @click="onTestIntegratedNotify">发送整合通知测试</v-btn>
          <span v-if="testNotifyMsg" class="text-caption" :class="testNotifyOk ? 'text-success' : 'text-error'">{{ testNotifyMsg }}</span>
        </div>
        <div class="text-caption text-medium-emphasis mt-2">点一次发五条标记【测试】的样例（下载 / 转存 / 新入库 / 洗版入库 / 整理失败带按钮，均带海报）到通知渠道，先看效果再决定是否开启整合通知；不写台账、不触发整理。</div>
      </v-col>
      <v-col cols="12">
        <v-switch v-model="config.emby_refresh_115" label="115整理后刷新Emby（默认开）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis mt-1">TTD 115网盘整理（实文件）完成后，本插件按实际落点路径通知 Emby 精准刷新该路径，Emby 立即扫入库并触发真入库通知，不用等定时扫描（TTD 本身只对分享 STRM 整理通知 Emby）。Emby 地址与 Key 直接读 MP 已配置的媒体服务器，路径自动推导，不用额外设置；MP 没配 Emby 时自动不生效、不报错。关闭后恢复等 Emby 定时扫描。</div>
      </v-col>
    </v-row>
    </div>
    </div>

    <!-- Tab 2: 回写与选片 -->
    <div v-show="activeCfgTab === 'select'" class="mpt-cfg-sec">
      <div class="mpt-tip-bar">
        <span><b>推荐组合：</b>开启「转存后即时触发 115 整理」与「源目录小广告清理」可显著提速入库并防垃圾文件；「洗版排除洗版保护」建议保持开启。</span>
      </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">回写与选片</div>
    <v-row dense>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.writeback" label="回写集数优先级 episode_priority（默认开）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">开启后每 1 小时检查：已转存且已入库的集按画质定档回写集数优先级 episode_priority；只对分集洗版订阅生效。入库时另有立即回写（主路），轮询只做兜底。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.auto_gapfill" label="首次订阅自动补全（默认开）" color="primary" hide-details density="compact" />
        <v-switch v-model="config.wash_exclude_iso" label="洗版排除 ISO（默认开，逐集排除）" color="primary" hide-details density="compact" />
        <v-switch v-model="config.wash_exclude_bdmv" label="洗版排除原盘 BDMV（默认开，逐集排除）" color="primary" hide-details density="compact" />
        <v-switch v-model="config.wash_exclude_sensitive" label="洗版排除情色（默认开，纳入扫描、全部列表显示默认跳过）" color="primary" hide-details density="compact" />
        <v-switch v-model="config.wash_exclude_protect" label="洗版排除洗版保护（默认开）" color="primary" hide-details density="compact" />
        <v-switch v-model="config.wash_exclude_strm_no_info" label="洗版排除无信息 STRM（默认关，逐集排除）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">与控制台快捷配置「洗版排除」同字段同步，改哪边都生效。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.selection_driver" label="选片执行器（默认关）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">开启后按三层漏斗自动执行选片与缺集转存（单集积分受上限保护）；关闭时仅做评估记录，不主动转存扣分。</div>
        <v-switch v-model="config.organize_immediate_115" label="转存后即时触发 115 整理（默认开）" color="primary" hide-details density="compact" class="mt-2" />
        <v-switch v-model="config.ad_video_clean" label="源目录小广告视频清理（默认开）" color="primary" hide-details density="compact" />
      </v-col>
    </v-row>
    </div>
    </div>

    <!-- Tab 3: 智能洗版与策略 -->
    <div v-show="activeCfgTab === 'strategy'" class="mpt-cfg-sec">
      <div class="mpt-tip-bar">
        <span><b>推荐组合：</b>保持「Re0 积分未知按免费尝试 = 开」、清晰度/画质偏好按主力播放器能力选择，避免盲目洗版浪费积分与流量。</span>
      </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">智能选片、洗版与防重策略（通用可自定义）</div>
    <div class="text-caption text-medium-emphasis mb-2">所有规则均支持按自身环境自由调整，默认参数开箱即用。</div>
    <v-row dense>
      <v-col cols="12" sm="4">
        <v-select
          v-model="config.paid_strategy"
          :items="paidStrategyOptions"
          item-title="title"
          item-value="value"
          label="付费选片偏好（默认均衡）"
          hint="省分=尽量买便宜的；均衡=好画质和省分兼顾；画质=单集上限内直接买最好的"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model.number="config.wash_min_size_gain_pct"
          label="同规格洗版最低体积增幅 %（默认 20）"
          type="number"
          min="0"
          max="200"
          hint="仅约束同分辨率/片源/HDR/字幕下的换压制组；升分辨率/杜比视界/补中字不受限制"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-select
          v-model="config.v2_gateway_mode"
          :items="gatewayModeOptions"
          item-title="title"
          item-value="value"
          label="统一认领防重网关（默认正常生效）"
          hint="跨 MP/TTD/Re0 原子防重；可切影子观察排查或关闭"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.re0_unknown_points_as_free" label="Re0 积分未知按 0 分/免费尝试（默认开）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">开启时按 0 分尝试并强制服务端 0 分硬顶，真免费直接转存、真扣分由服务端硬拦截（0 误扣）；关闭则直接跳过。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.fast_hot_torrent_skip_free" label="MP 有高画质快热种时跳过低清网盘免费版（默认关）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">默认关闭：优先网盘免费秒转先看，再由 MP 后台免费洗版；开启后遇高做种快热种直接走站点下载。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model.number="config.new_ep_grace_min"
          label="新播集付费观望窗 分钟（默认 35）"
          type="number"
          min="0"
          max="120"
          hint="刚播出 2 小时内的新集暂缓花积分，先等免费源（0 表示不等待）"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model.number="config.manual_delete_cooldown_days"
          label="主动删除防重下冷却天数（默认 7）"
          type="number"
          min="0"
          max="90"
          hint="手动删种/拒收后同指纹冷却期内不再重复下载（0 表示不冷却）"
          persistent-hint
          density="compact"
        />
      </v-col>
    </v-row>
    </div>
    </div>

    <!-- Tab 4: 连接与路径映射 -->
    <div v-show="activeCfgTab === 'conn'" class="mpt-cfg-sec">
      <div class="mpt-tip-bar">
        <span><b>推荐配置：</b>TTD 地址填写局域网/Docker 内网直连地址以获最低延迟；下方 Emby 本地/网盘/STRM 路径前缀需与 Emby 媒体库实际挂载一致，确保 5 阶段追踪准确。</span>
      </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">连接与 CloudDrive2（可选）</div>
    <v-row dense>
      <v-col cols="12" sm="6">
        <v-text-field
          v-model="config.ttd_base"
          label="TgtoDrive 地址"
          placeholder="http://172.17.0.1:12366"
          hint="MP 容器内请填 Docker 网关地址或宿主机可达地址，127.0.0.1 在容器内不通"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field
          v-model="config.ttd_token"
          label="TgtoDrive 访问令牌"
          type="password"
          hint="令牌只存配置，不会出现在日志与通知中"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model="config.cd2_base"
          label="CloudDrive2 地址（可选，留空跳过）"
          placeholder="http://172.17.0.1:19798"
          hint="115 整理后先通知 CD2 强制刷新目录缓存再扫 Emby；直读本地留空即可"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model="config.cd2_token"
          label="CloudDrive2 令牌（可选）"
          type="password"
          hint="Bearer 令牌只存配置，不回显不打日志"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="4">
        <v-text-field
          v-model="config.cd2_mount_prefix"
          label="CD2 挂载根前缀（默认 /115open）"
          hint="CD2 内部网盘根路径前缀，不同云盘/命名可按需修改"
          persistent-hint
          density="compact"
        />
      </v-col>
    </v-row>
    </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">媒体库路径映射（5 阶段追踪·通用自定义）</div>
    <div class="text-caption text-medium-emphasis mb-2">用于自动识别 Emby 中文件的存储位置（本地盘 / 网盘挂载 / 分享 STRM）；`.strm` 扩展名会自动识别，以下路径支持英文逗号分隔多个前缀。</div>
    <v-row dense>
      <v-col cols="12" sm="6">
        <v-text-field v-model="config.emby_local_prefixes" label="Emby 本地盘路径前缀（默认 /media）" hint="如 /media,/data/media" persistent-hint density="compact" />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field v-model="config.emby_cloud_prefixes" label="Emby 网盘挂载路径前缀（默认 /media-115-CD2,/CloudNAS）" hint="115/CD2 挂载给 Emby 的目录前缀" persistent-hint density="compact" />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field v-model="config.emby_strm_prefixes" label="Emby 分享 STRM 路径前缀（默认 /media-115-strm）" hint="所有 .strm 文件也会自动识别为分享 STRM" persistent-hint density="compact" />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field v-model="config.emby_midnight_prefixes" label="午夜归档目录前缀（可选，默认留空）" hint="如有本地定时上传网盘的备份目录，可填路径关键词便于归类" persistent-hint density="compact" />
      </v-col>
      <v-col cols="12">
        <v-text-field v-model="config.ad_video_bases" label="115 转存源目录路径（可选，供小广告视频清理使用，留空跳过）" hint="MP 容器内可见的转存源目录绝对路径，多个用逗号分隔；不开启广告清理留空即可" persistent-hint density="compact" />
      </v-col>
    </v-row>
    </div>
    </div>

    <!-- Tab 5: 账本与高级参数 -->
    <div v-show="activeCfgTab === 'adv'" class="mpt-cfg-sec">
      <div class="mpt-tip-bar">
        <span><b>推荐参数：</b>去重与 Emby 账本快速通道均保持开启；单项积分上限推荐 10、Re0/栖影每日上限各 100（分开记账）、搜索超时 120s、单集体积上限 25GB。</span>
      </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">账本与去重</div>
    <div class="text-body-2 text-medium-emphasis mb-3">账本与去重：Emby 账本是第一道缺集判断（Emby 里有没有）的快速通道，账本一行就是一集的“已转存一次”去重记录。以下改动保存即生效。</div>
    <v-row dense>
      <v-col cols="12" sm="4">
        <v-select
          v-model="config.emby_server"
          :items="embyOptions"
          item-title="title"
          item-value="value"
          label="认哪个 Emby（默认自动选第一个）"
          hint="所有缺集判断与账本都认该 Emby；留空自动选择 MP 中配置的第一个 Emby 服务器。"
          persistent-hint
          density="compact"
        />
        <div v-if="embyLoadFailed" class="text-caption text-warning" style="margin-top: 4px">
          Emby 列表加载失败，<v-btn variant="outlined" size="small" density="compact" @click="loadEmbyOptions">点重试</v-btn>
        </div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.dedup_enabled" label="同一集只转存一次（去重，默认开）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">关 → 同一集多帖/多版本各自评估，可能重复花积分。</div>
      </v-col>
      <v-col cols="12" sm="4">
        <v-switch v-model="config.ledger_enabled" label="Emby 账本（快速通道，默认开）" color="primary" hide-details density="compact" />
        <div class="text-caption text-medium-emphasis">关 → 不查账本、每次现查 Emby（更慢）。</div>
      </v-col>
      <v-col cols="12" sm="6">
        <v-select
          v-model="config.ledger_reconcile_interval"
          :items="reconcileOptions"
          item-title="title"
          item-value="value"
          label="账本与 Emby 对账周期（默认每 7 天全量）"
          hint="全量对账更勤 → 账本更准、Emby 读负担更大；更疏 → 账本更可能过期。轻量核对固定每天 1 次。"
          persistent-hint
          density="compact"
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-select
          v-model="config.ledger_fallback"
          :items="fallbackOptions"
          item-title="title"
          item-value="value"
          label="账本不确定时回退策略（默认回退现查）"
          hint="账本说没有/不确定时：回退现查最稳；按缺处理可能花冤枉积分；按不缺处理可能漏集。"
          persistent-hint
          density="compact"
        />
      </v-col>
    </v-row>
    </div>
      <div class="mpt-cfg-card"><div class="text-subtitle-1 mb-2">高级参数（保存即生效）</div>
    <div class="text-caption text-medium-emphasis mb-2">以下参数控制积分风控与筛选阈值，范围外非法值自动回退默认；控制台「快捷配置」也能改其中常用值。另含洗版自动扫库、配置同步与 Emby 浏览器地址。</div>
    <v-row dense>
      <v-col cols="12" sm="4"><v-switch v-model="config.auto_wash_scan" label="洗版自动扫库（默认开，每月一轮静默扫）" color="primary" hide-details density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-switch v-model="config.sync_toolbox" label="同步配置到 TTD 工具箱（默认开）" color="primary" hide-details density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-switch v-model="config.pack_text_fallback" label="整包无集号时按文本兜底（默认开）" color="primary" hide-details density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.max_sel_points" label="单项积分上限（默认 10）" type="number" min="1" max="10" hint="单集转存最多花多少分，上限 10" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.daily_points_cap" label="Re0 每日积分上限（默认 100）" type="number" min="1" hint="Re0 当日总分上限，与栖影分开记账" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.hdhaven_daily_points_cap" label="栖影每日积分上限（默认 100）" type="number" min="1" hint="栖影当日上限（单项 10，同档优先栖影，价格未知不执行，转发识别单次 10/每日 100）" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model="config.allowed_providers" label="资源类型（默认 115,offline）" hint="逗号分隔：115/123/guangya/offline，未配置网盘自动排除" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model="config.emby_public_host" label="Emby 浏览器地址（可选，默认留空）" hint="留空自动跟随浏览器当前地址（推荐）" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.log_display_limit" label="日志显示条数（默认 1000）" type="number" min="50" max="2000" hint="候选表日志区最多显示条数（50–2000）" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.ttd_search_timeout" label="TTD 搜索超时秒（默认 120）" type="number" min="10" max="600" hint="网络慢时可调大（10–600 秒）" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.ledger_transferred_ttl_days" label="账本转存态保留天数 TTL（默认 7）" type="number" min="1" max="365" hint="已转存未入库超过该天数视为过期" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.single_ep_max_gb" label="单集体积上限 GB（默认 20）" type="number" min="1" max="200" hint="超过该值的单集按集平均视为不可信" persistent-hint density="compact" /></v-col>
      <v-col cols="12" sm="4"><v-text-field v-model.number="config.max_pack_episodes" label="整包集数上限（默认 2000）" type="number" min="100" max="10000" hint="整包展开/统计的集数上限" persistent-hint density="compact" /></v-col>
    </v-row></div>
    </div>

    <div class="mpt-cfg-footer">
      <v-btn variant="text" color="warning" size="small" prepend-icon="mdi-restore" @click="applyRecommended">恢复推荐安全默认值</v-btn>
      <div class="mpt-cfg-footer-right">
        
    <div class="d-flex align-center ga-3">
      <v-btn color="primary" :disabled="saving" @click="onSave">保存配置</v-btn>
      <v-btn variant="outlined" @click="emit('close')">关闭</v-btn>
      <span v-if="saved" class="text-caption text-medium-emphasis">配置已提交保存，插件将自动重载（如未生效请手动重启插件）</span>
      <span v-if="formError" class="text-caption text-error">{{ formError }}</span>
    </div>
  </div>

      </div>
    </div>
  
</template>

<script setup>
import { ref as _mptCfgRef } from 'vue'
const activeCfgTab = _mptCfgRef('basic')
const cfgTabs = [
  { k: 'basic', label: '基础与通知' },
  { k: 'select', label: '回写与选片' },
  { k: 'strategy', label: '洗版与策略' },
  { k: 'conn', label: '连接与路径' },
  { k: 'adv', label: '账本与高级' },
]
function applyRecommended() {
  const target = (config && typeof config === 'object' && 'value' in config) ? config.value : config
  if (!target || typeof target !== 'object') return
  Object.assign(target, {
    notify: true,
    auto_run: true,
    start_ep_auto: true,
    organize_immediate_115: true,
    ad_video_clean: true,
    wash_exclude_protect: true,
    re0_unknown_points_as_free: true,
    dedup_enabled: true,
    ledger_enabled: true,
    auto_wash_scan: true,
    sync_toolbox: true,
    pack_text_fallback: true,
    max_sel_points: 10,
    daily_points_cap: 100,
    hdhaven_daily_points_cap: 100,
    log_display_limit: 1000,
    ttd_search_timeout: 120,
    single_ep_max_gb: 25,
    max_pack_episodes: 2000,
  })
}
import { onMounted, ref, watch } from 'vue'

const props = defineProps({
  initialConfig: { type: Object, default: () => ({}) },
  api: { type: Object, default: () => ({}) },
  pluginId: { type: String, default: '' },
  sourcePluginId: { type: String, default: '' }
})
const emit = defineEmits(['save', 'close', 'layout'])
emit('layout', { maxWidth: '64rem' })

const DEFAULTS = {
  enabled: false,
  notify: true,
  notify_linked: false,
  notify_link_failed: true,
  notify_unlinked: false,
  notify_ingest: true,
  notify_auto_gapfill: true,
  notify_alert: true,
  notify_wash: false,
  notify_movie_oneshot: false,
  notify_quiet_enabled: false,
  notify_quiet_start: '00:00',
  notify_quiet_end: '07:30',
  integrated_notify: true,
  emby_refresh_115: true,
  cd2_base: '',
  cd2_token: '',
  cd2_mount_prefix: '/115open',
  organize_immediate_115: true,
  ad_video_clean: true,
  ad_video_bases: '',
  v2_gateway_mode: 'active',
  paid_strategy: 'balanced',
  wash_min_size_gain_pct: 20,
  re0_unknown_points_as_free: true,
  fast_hot_torrent_skip_free: false,
  new_ep_grace_min: 35,
  manual_delete_cooldown_days: 7,
  emby_local_prefixes: '/media',
  emby_cloud_prefixes: '/media-115-CD2,/CloudNAS',
  emby_strm_prefixes: '/media-115-strm',
  emby_midnight_prefixes: '',
  auto_run: true,
  start_ep_auto: true,
  start_ep_back: 3,
  writeback: true,
  auto_gapfill: true,
  wash_exclude_iso: true,
  wash_exclude_bdmv: true,
  wash_exclude_strm_no_info: false,
  wash_exclude_sensitive: true,
  wash_exclude_protect: true,
  selection_driver: false,
  ttd_base: '',
  ttd_token: '',
  emby_server: '',
  dedup_enabled: true,
  ledger_enabled: true,
  ledger_reconcile_interval: '1/7',
  ledger_fallback: 'emby',
  auto_wash_scan: true,
  sync_toolbox: true,
  emby_public_host: '',
  max_sel_points: 10,
  daily_points_cap: 100,
  hdhaven_daily_points_cap: 100,
  pack_text_fallback: true,
  log_display_limit: 1000,
  ttd_search_timeout: 120,
  ledger_transferred_ttl_days: 7,
  single_ep_max_gb: 20,
  max_pack_episodes: 2000,
  allowed_providers: '115,offline'
}
const config = ref({ ...DEFAULTS, ...(props.initialConfig || {}) })
const clampStartEpBack = () => {
  const n = Number(config.value.start_ep_back)
  config.value.start_ep_back = Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : 3
}
clampStartEpBack()
// 高级参数数值钳制（与后端 _cfg_int 范围一致，非法回退默认，保存不冲默认）
const NUM_RANGES = {
  max_sel_points: [1, 10, 10], daily_points_cap: [1, 10000, 100],
  hdhaven_daily_points_cap: [1, 10000, 100],
  log_display_limit: [50, 2000, 1000], ttd_search_timeout: [10, 600, 120],
  ledger_transferred_ttl_days: [1, 365, 7], single_ep_max_gb: [1, 200, 20],
  max_pack_episodes: [100, 10000, 2000],
  wash_min_size_gain_pct: [0, 200, 20],
  new_ep_grace_min: [0, 120, 35],
  manual_delete_cooldown_days: [0, 90, 7]
}
const paidStrategyOptions = [
  { title: '省分优先（尽量买便宜的）', value: 'save' },
  { title: '均衡（推荐 · 画质与省分兼顾）', value: 'balanced' },
  { title: '画质优先（上限内直接买最好的）', value: 'quality' }
]
const gatewayModeOptions = [
  { title: '正常生效（推荐 · 原子防重拦截）', value: 'active' },
  { title: '影子观察（只记日志不拦截）', value: 'shadow' },
  { title: '关闭', value: 'off' }
]
const clampAdvanced = () => {
  for (const [k, [lo, hi, dflt]] of Object.entries(NUM_RANGES)) {
    const n = Number(config.value[k])
    config.value[k] = Number.isFinite(n) && config.value[k] !== '' && config.value[k] != null
      ? Math.max(lo, Math.min(hi, Math.round(n))) : dflt
  }
  if (!String(config.value.allowed_providers || '').trim()) config.value.allowed_providers = '115,offline'
}
clampAdvanced()
const embyOptions = ref([
  config.value.emby_server
    ? { title: String(config.value.emby_server), value: String(config.value.emby_server) }
    : { title: '自动选择第一个 Emby 服务器', value: '' }
])
const reconcileOptions = [
  { title: '每天轻量 + 每 3 天全量', value: '1/3' },
  { title: '每天轻量 + 每 7 天全量（默认）', value: '1/7' },
  { title: '每天轻量 + 每 14 天全量', value: '1/14' }
]
const fallbackOptions = [
  { title: '回退现查 Emby（默认）', value: 'emby' },
  { title: '按缺处理', value: 'missing' },
  { title: '按不缺处理', value: 'present' }
]
const saved = ref(false)
const saving = ref(false)
const embyLoadFailed = ref(false)
const formError = ref('')
const testingNotify = ref(false)
const testNotifyMsg = ref('')
const testNotifyOk = ref(false)
watch(config, () => {
  saved.value = false
  formError.value = ''
}, { deep: true })

function findEmbyItems(node) {
  if (!node || typeof node !== 'object') return null
  if (node.props && node.props.model === 'emby_server' && Array.isArray(node.props.items)) {
    return node.props.items
  }
  const children = Array.isArray(node) ? node : node.children ?? node.content ?? []
  if (Array.isArray(children)) {
    for (const child of children) {
      const found = findEmbyItems(child)
      if (found) return found
    }
  }
  if (node.props && typeof node.props === 'object') {
    for (const v of Object.values(node.props)) {
      const found = findEmbyItems(v)
      if (found) return found
    }
  }
  return null
}
// Emby 下拉选项加载（P1-19）：失败时显示“加载失败，点重试”，不静默空下拉。
const loadEmbyOptions = async () => {
  if (!props.api || typeof props.api.get !== 'function' || !props.pluginId) return
  embyLoadFailed.value = false
  try {
    const raw = await props.api.get('plugin/form/' + props.pluginId)
    const res = raw && raw.data && typeof raw.data === 'object' && ('conf' in raw.data || 'model' in raw.data) ? raw.data : raw
    const items = findEmbyItems(res && res.conf)
    if (items && items.length) {
      embyOptions.value = items.map(
        (it) => typeof it === 'string' ? { title: it, value: it } : { title: String(it.title ?? it.value), value: String(it.value ?? it.title) }
      )
    } else if (!res) {
      // 接口无返回才算加载失败；有返回但无 Emby 选项，可能是确实没配 Emby，不报错。
      embyLoadFailed.value = true
    }
  } catch {
    embyLoadFailed.value = true
  }
}
onMounted(loadEmbyOptions)

// 保存回执校验（P1-19）：emit("save") 只是发给宿主的异步保存请求，不等回执
// 就显示“已保存”不可信。保存后立即用同一通道（plugin/form）读回已保存的配置：
// 该接口返回的 model 是“默认值 + 已保存配置”合并后的值，可直接与提交值比对。
// 宿主保存是异步的，轮询等它落库（最多约 5 秒）；比对一致才置 saved，
// 不一致或读回失败时明确报错，绝不显示“已保存”。
function sameConfigValue(a, b, key) {
  if (a === b) return true
  // 令牌若被宿主打码回显（全 *），无法逐字比对，按“已保存”处理，不误报。
  if ((key === 'ttd_token' || key === 'cd2_token') && typeof a === 'string' && typeof b === 'string' && b && /^\*+$/.test(a)) return true
  return String(a) === String(b)
}
async function verifySavedConfig(submitted) {
  const keys = Object.keys(submitted)
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const raw = await props.api.get('plugin/form/' + props.pluginId)
      const res = raw && raw.data && typeof raw.data === 'object' && ('conf' in raw.data || 'model' in raw.data) ? raw.data : raw
      const model = res && res.model && typeof res.model === 'object' ? res.model : null
      if (model) {
        const mismatched = keys.filter((k) => !sameConfigValue(model[k], submitted[k], k))
        if (mismatched.length === 0) return { ok: true }
        if (attempt === 9) return { ok: false, mismatched }
      }
    } catch (e) {
      if (attempt === 9) return { ok: false, readError: true }
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  return { ok: false, readError: true }
}
async function onTestIntegratedNotify() {
  testNotifyMsg.value = ''
  if (!props.api || typeof props.api.post !== 'function' || !props.pluginId) {
    testNotifyOk.value = false
    testNotifyMsg.value = '宿主未提供接口，无法发送测试通知'
    return
  }
  testingNotify.value = true
  try {
    const raw = await props.api.post('plugin/' + props.pluginId + '/test_integrated_notify', {})
    const res = raw && raw.data && typeof raw.data === 'object' && ('success' in raw.data || 'message' in raw.data) ? raw.data : raw
    testNotifyOk.value = !!(res && res.success)
    testNotifyMsg.value = String((res && res.message) || (testNotifyOk.value ? '测试通知已发送' : '测试通知发送失败'))
  } catch (e) {
    testNotifyOk.value = false
    testNotifyMsg.value = '测试通知发送失败：' + (e && e.message ? e.message : e)
  } finally {
    testingNotify.value = false
  }
}
async function onSave() {
  clampStartEpBack()
  clampAdvanced()
  const base = String(config.value.ttd_base || '').trim()
  if (base && !/^https?:\/\//i.test(base)) {
    formError.value = 'TgtoDrive 地址格式不对，请以 http:// 或 https:// 开头。'
    return
  }
  formError.value = ''
  const submitted = { ...(props.initialConfig || {}), ...config.value }
  emit('save', submitted)
  if (!props.api || typeof props.api.get !== 'function' || !props.pluginId) {
    // 没有回读通道时不谎报成功：宿主未提供 api，无法校验。
    formError.value = '已提交保存，但无法回读校验（宿主未提供配置读取接口），请到插件列表确认是否生效。'
    return
  }
  saving.value = true
  const result = await verifySavedConfig(submitted)
  saving.value = false
  if (result.ok) {
    saved.value = true
  } else if (result.readError) {
    formError.value = '保存后回读配置失败，请检查网络后重试；不要以“已保存”为准。'
  } else {
    formError.value = '保存校验不一致（' + (result.mismatched || []).join('、') + ' 与提交值不符），配置可能未保存成功，请重试。'
  }
}
</script>

<style scoped>
.mpt-cfg-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px 24px 22px;
  box-sizing: border-box;
}
.mpt-cfg-top {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.16);
}
.mpt-cfg-head-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.mpt-close-btn {
  opacity: 0.72;
  flex-shrink: 0;
}
.mpt-close-btn:hover {
  opacity: 1;
}
.mpt-cfg-title {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
.mpt-cfg-sub {
  font-size: 12.5px;
  opacity: 0.72;
  margin-top: 4px;
  line-height: 1.5;
}
.mpt-cfg-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.mpt-ctab {
  appearance: none;
  border: 1px solid rgba(var(--v-border-color), 0.22);
  background: rgba(var(--v-theme-surface-variant), 0.14);
  color: inherit;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
  transition: all 0.16s ease;
}
.mpt-ctab:hover {
  border-color: rgba(var(--v-theme-primary), 0.55);
  background: rgba(var(--v-theme-primary), 0.12);
}
.mpt-ctab.is-on {
  background: rgb(var(--v-theme-primary));
  color: #ffffff;
  border-color: transparent;
  font-weight: 600;
  box-shadow: 0 3px 12px -3px rgba(var(--v-theme-primary), 0.55);
}
.mpt-cfg-sec {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.mpt-tip-bar {
  padding: 10px 14px;
  border-radius: 11px;
  font-size: 12.5px;
  line-height: 1.55;
  background: rgba(56, 189, 248, 0.11);
  border: 1px solid rgba(56, 189, 248, 0.28);
}
.mpt-cfg-card {
  padding: 16px 18px;
  border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.12);
  border: 1px solid rgba(var(--v-border-color), 0.14);
}
.mpt-cfg-card :deep(.text-subtitle-1) {
  font-size: 14px !important;
  font-weight: 700 !important;
  margin-bottom: 10px !important;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
}
.mpt-cfg-card :deep(.v-row) {
  row-gap: 6px;
}
.mpt-cfg-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 14px;
  margin-top: 4px;
  border-top: 1px solid rgba(var(--v-border-color), 0.16);
}
.mpt-cfg-footer-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
@media (max-width: 720px) {
  .mpt-cfg-wrap { padding: 14px 14px 18px; }
  .mpt-cfg-card { padding: 12px 14px; }
}
</style>
