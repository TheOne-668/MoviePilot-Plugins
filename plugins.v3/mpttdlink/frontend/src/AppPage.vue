<!-- AppPage —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:4929-6530）。
     联邦暴露 ./AppPage 与 ./Page 都指本组件。无 scopeId（样式为全局，见下方非 scoped <style>）。
     推断还原点（见 MAP.md）：
     1. “在追已播进度”KpiBox：备份 render 的动态 prop 清单含 "pct"，但 props 对象里实际没有传 pct
        （只传了 label/value/sub），故运行时该卡无进度条。2.4.26（U-S1）已补传 :pct="actPct"，与详情页同款卡一致。
     2. 联动规则 <details> 里的 <style>.flow-desk/.flow-mob
/* ===== 2.8.0 UI 玻璃态精修与窄屏响应式 ===== */
.plugin-card {
  border-radius: var(--mpt-radius-card, 15px) !important;
  box-shadow: var(--mpt-glass-shadow, none) !important;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.plugin-card:hover {
  border-color: var(--mpt-w-012) !important;
}
.qc-pill {
  border-radius: 999px !important;
  transition: all 0.16s ease !important;
}
.qc-pill--on {
  box-shadow: 0 2px 10px -2px rgba(56, 189, 248, 0.35);
}
@media (max-width: 768px) {
  .site-header { padding: 12px 14px !important; gap: 10px !important; }
  .plugin-card > .v-card-title { padding: 11px 14px !important; }
  .plugin-card > .v-card-text { padding: 12px 14px !important; }
  .qc-table, .qc-table tbody, .qc-table tr, .qc-table td { display: block !important; width: 100% !important; }
  .qc-table tr { padding: 8px 0; border-bottom: 1px solid var(--mpt-w-006); }
  .qc-td-name { padding: 0 0 4px 0 !important; font-weight: 600 !important; }
  .qc-td-opts { padding: 0 0 4px 0 !important; display: flex !important; flex-wrap: wrap; gap: 6px; }
  .qc-td-note { padding: 0 !important; font-size: 11.5px !important; opacity: 0.72; }
}

</style> 元素：备份 render 直接输出一个
        <style> 元素；SFC 模板内嵌 <style> 元素不可靠，此处把这两条规则移到下方全局 <style>，
        渲染效果相同（本就是全局规则）。
     3. richSpans / flowCard / flowStepCard / flowGridAligned 在备份里是 render 内用
        createElementVNode 写的渲染辅助函数；此处用 h()/createElementVNode 在 setup 内实现，
        经 VNodes 组件（props.nodes → 返回该数组）在模板里渲染，效果一致。
     4. RecordsCard 只收到 snapshot 与 on-show，不传 api（2.4.26 已删其 onMounted 拉取）。
     5. 备份里 _hoisted_25 不存在（编号跳号，编译器产物常态），无遗漏。 -->
<template>
  <div class="mpttd-page">
    <v-card class="mb-4 plugin-card">
      <div class="site-header">
        <div class="d-flex flex-wrap align-center ga-3">
          <div class="d-flex align-center justify-center rounded-lg site-logo">
            <v-icon size="20" style="color: var(--mpt-gold)">mdi-television-play</v-icon>
          </div>
          <div>
            <div class="d-flex flex-wrap align-center ga-2">
              <span style="font-size: 17px; font-weight: 700; color: var(--mpt-text-1); letter-spacing: 0.01em">MP-TTD联动控制台</span>
              <span v-if="pluginVersion" class="version-badge">v{{ pluginVersion }}</span>
            </div>
            <div class="d-flex flex-wrap align-center ga-2 mt-1">
              <span style="font-size: 12px; color: var(--mpt-text-3)">MpTtdLink 插件 × ttd-toolbox</span>
              <span v-if="snapshot" class="hdr-badge" :style="{ color: hdrDotColor }">
                <span class="hdr-dot" :style="{ background: hdrDotColor }"></span>
                {{ connVal }}
              </span>
              <span v-if="snapshot" style="font-size: 12px; color: var(--mpt-text-4)">截至 {{ genDateTime }}</span>
            </div>
          </div>
        </div>
        <div class="d-flex flex-wrap align-center" style="gap: 8px">
          <span class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-lan-connect" :loading="busy.test" @click="doTestConnection">测试连接</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">测一下到 MP、TTD、Emby、115 这些服务的连接通不通。</div></v-tooltip>
          </span>
          <template v-if="washConfirmPending">
            <v-btn size="small" variant="elevated" color="success" rounded="lg" class="text-no-wrap" prepend-icon="mdi-auto-fix" style="background: #16a34a; color: #fff; font-weight: 700" :loading="busy.wash" @click="doWash">确认洗版</v-btn>
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" @click="doCancelWashConfirm">取消</v-btn>
          </template>
          <span v-else class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-auto-fix" :loading="busy.wash" @click="doWash">一键洗版</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">扫描 Emby 全库已有资源，找出优先级明确更高的升级候选，逐剧确认后执行；洗版绝不花积分。</div></v-tooltip>
          </span>
          <template v-if="gapfillConfirmPending">
            <v-btn size="small" variant="elevated" color="warning" rounded="lg" class="text-no-wrap" prepend-icon="mdi-playlist-check" :loading="busy.gapfill" @click="doGapfillCollect">确认补全</v-btn>
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" @click="doCancelGapfill">取消</v-btn>
          </template>
          <span v-else class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-playlist-plus" :loading="busy.gapfill" @click="doGapfillCollect">一键补全</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">统计全部已播缺集，按剧搜 MP 与 TTD 各出一个最优方案，逐剧二选一确认后执行。</div></v-tooltip>
          </span>
          <span class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-scale-balance" :loading="busy.reconcile" @click="doReconcile">全量对账</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">补齐 MP 订阅与 TTD 的联动映射并回写一轮已入库记录；平时 24 小时自动跑一次，点这个手动立即跑一次。</div></v-tooltip>
          </span>
          <span class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-check-all" :loading="busy.confirm" @click="doConfirmTransferred">立即回写</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">双向回写已入库记录：MP 入库的告诉 TTD、TTD 入库的告诉 MP，避免重复下载/转存和主动订阅重复扣积分。</div></v-tooltip>
          </span>
          <span class="d-inline-flex">
            <v-btn size="small" variant="outlined" rounded="lg" class="text-no-wrap" prepend-icon="mdi-refresh" :loading="busy.refresh" @click="doRefreshSnapshot">刷新快照</v-btn>
            <v-tooltip activator="parent" location="top" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">重新算一遍显示快照（约 10–30 秒），让数字、状态、记录更新到最新。</div></v-tooltip>
          </span>
        </div>
      </div>
      <!-- 2.4.52（老板 22:56）：双作业状态栏，洗版与补全同时进行时上下两栏都显示。2.4.92：左右 20px 内边距与卡片内容对齐。 -->
      <div v-if="runningProgresses.length" style="padding: 12px 20px 0">
        <v-card v-for="rp in runningProgresses" :key="'901-' + rp.action" class="mb-3 pa-3" variant="outlined">
          <div class="d-flex justify-space-between align-center mb-2">
            <span :style="`font-size: 13px; font-weight: 700; color: ${rp.paused ? 'var(--mpt-orange)' : 'var(--mpt-green)'}`">{{ rp.title }}</span>
            <span class="d-flex align-center ga-2">
              <v-btn v-if="['一键洗版', '自动扫库', '一键补全缺集'].includes(rp.action)" size="small" variant="outlined" rounded="lg" :color="rp.paused ? 'success' : 'warning'" :prepend-icon="rp.paused ? 'mdi-play' : 'mdi-pause'" @click="togglePause(rp)">{{ rp.paused ? '继续' : '暂停' }}</v-btn>
              <span :style="`font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; color: ${rp.paused ? 'var(--mpt-orange)' : 'var(--mpt-green)'}`">{{ rp.total > 0 ? rp.current + '/' + rp.total + '（' + rp.pct + '%）' : '进行中' }}</span>
            </span>
          </div>
          <v-progress-linear :model-value="rp.pct" :indeterminate="rp.total <= 0" :color="rp.paused ? 'warning' : 'success'" height="8" rounded striped />
          <div class="text-caption text-medium-emphasis mt-2">{{ rp.msg }}</div>
        </v-card>
      </div>
      <!-- 2.4.70：无快照时操作失败提示也要可见（此前 notice 只在有快照时渲染）。 -->
      <div v-if="!snapshot && notice" style="padding: 16px 20px 0">
        <v-alert :type="notice.state === 'running' ? 'info' : (notice.state === 'warning' ? 'warning' : (notice.ok ? 'success' : 'error'))" variant="elevated" density="compact" closable class="mb-3" @click:close="notice = null">{{ notice.text }}</v-alert>
      </div>
      <div v-if="snapshot && !selectedSid" style="padding: 16px 20px">
        <v-alert v-if="notice" :type="notice.state === 'running' ? 'info' : (notice.state === 'warning' ? 'warning' : (notice.ok ? 'success' : 'error'))" variant="elevated" density="compact" closable class="mb-3" @click:close="notice = null">{{ notice.text }}<template v-if="notice.state === 'running'" #append><v-btn size="small" variant="text" :prepend-icon="candidatesExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click.stop="toggleCandidates">{{ candidatesExpanded ? '收起查看' : '展开查看' }}</v-btn></template></v-alert>
        <v-row>
          <v-col cols="6" sm="6" md="3">
            <KpiBox label="在追已播缺集（R 总体）" :value="`${actMissEps} 集`" :sub="missSub" :accent="actMissEps ? 'rgb(var(--v-theme-warning))' : null" :val-color="actMissEps ? 'var(--mpt-gold)' : 'var(--mpt-green)'" />
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <KpiBox label="在追已播进度（R 总体）" :value="`${actPct}%`" :sub="`在追已入库 ${actHaveEps} / 已播 ${actRangeEps} 集`" :pct="actPct" :accent="actPct >= 100 ? 'var(--mpt-green)' : 'rgb(var(--v-theme-primary))'" />
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <KpiBox label="订阅池与在途" :value="`${Math.max(0, monTot - unlN)}/${monTot} 已联`" :sub="`在途 ${v2InFlightN} · 验真告警 ${v2WarnN} · 未联 ${unlN} 部`" :accent="v2WarnN > 0 || overdueN > 0 ? 'rgb(var(--v-theme-warning))' : null">
              <template #value-tip>
                <v-tooltip activator="parent" location="top" :max-width="460">
                  <div style="padding: 4px 2px; min-width: 240px">
                    <div v-for="row in inFlightTipRows" :key="row.key" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                      <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                      <span :style="row.tone === 'warn' ? 'color: var(--mpt-orange);' : (row.tone === 'ok' ? 'color: var(--mpt-green);' : 'color: var(--mpt-text-1);')">{{ row.value }}</span>
                    </div>
                  </div>
                </v-tooltip>
              </template>
            </KpiBox>
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <KpiBox label="今日入库与整理" :value="`今日新入库 ${orgToday} 集`" :sub="`今日转存 ${trToday} 集 · 回写 ${wbRounds} 轮（${wbWritten} 集）`" />
          </v-col>
        </v-row>
        <v-row class="mt-2">
          <v-col cols="6" sm="6" md="3">
            <StatusTile icon="mdi-star-circle-outline" label="积分余额" :value="ptsVal" :value-html="ptsValHtml" :sub="`Re0 / 栖影余额 · 截至 ${genDateTime}`" accent="#22d3ee" val-color="var(--mpt-text-1)" />
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <StatusTile icon="mdi-fire" label="今日消耗积分" :value="`${todaySpent} 分`" :sub="todaySpentSub" :val-color="todaySpent >= (Number(quickCfg.daily_points_cap) || 100) * 0.8 ? 'var(--mpt-orange)' : 'var(--mpt-text-1)'" />
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <StatusTile :icon="chkIcon" label="今日赚取积分" :value="chkVal" :value-html="chkValHtml" :sub="chkSub" :accent="checkedIn === true ? null : 'var(--mpt-gold)'" :val-color="checkedIn === true ? 'var(--mpt-text-1)' : checkedIn === false ? 'var(--mpt-gold)' : 'var(--mpt-text-3)'" />
          </v-col>
          <v-col cols="6" sm="6" md="3">
            <StatusTile :icon="connIcon" label="连接状态" :value="connVal" :sub="connSub" :sub-html="connSubHtml" :sub-title="connSubFull" :accent="(ttdLiveOk && embyOk) ? null : connAccent" :val-color="connAccent" />
          </v-col>
        </v-row>
        <v-alert v-if="snapshotWarn" :type="snapshot.partial || snapshot.ok === true ? 'warning' : 'error'" variant="tonal" density="compact" class="mt-2">{{ snapshotWarn }}</v-alert>
        <div class="d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg last-status-row">
          <v-icon size="small" style="color: var(--mpt-text-3)">mdi-history</v-icon>
          <span class="text-body-2 text-medium-emphasis" style="line-height: 1.5">最近一次回写：{{ snapshot.last_status || '—' }}</span>
        </div>
        <v-alert v-for="err in (snapshot.errors || []).slice(0, 2)" :key="err" type="warning" variant="tonal" density="compact" class="mt-2"> 快照异常：{{ err }}</v-alert>
      </div>
    </v-card>

    <v-card v-if="!snapshot && !loading" class="mb-4 plugin-card">
      <v-card-text class="pa-6 text-center">
        <div class="text-h6 font-weight-bold mb-2">{{ snapshotMissing ? '快照生成中' : snapshotLoadFailed ? '快照加载失败' : '快照接口待后端补齐' }}</div>
        <div class="text-body-2 text-medium-emphasis mb-4">{{ snapshotMissing ? '显示快照尚未生成，点手动生成一次（约 10–30 秒），或稍后重新打开本页。' : snapshotLoadFailed ? '快照请求失败（网络超时或后端异常），点下方“刷新快照”重试，或稍后重新打开本页。' : 'Vue 前端需要后端提供 GET /snapshot 接口才能渲染页面主体（详见 BACKEND-CONTRACT.md）。' }}</div>
        <v-btn color="primary" variant="elevated" prepend-icon="mdi-refresh" :loading="busy.refresh" @click="doRefreshSnapshot">刷新快照</v-btn>
      </v-card-text>
    </v-card>

    <v-card v-if="loading" class="mb-4 plugin-card">
      <v-card-text class="pa-6 text-center">
        <v-progress-circular indeterminate color="primary" />
        <div class="text-body-2 text-medium-emphasis mt-3">正在加载联动数据…</div>
      </v-card-text>
    </v-card>

    <v-alert v-if="snapshot && selectedShow && notice" :type="notice.state === 'running' ? 'info' : (notice.state === 'warning' ? 'warning' : (notice.ok ? 'success' : 'error'))" variant="elevated" density="compact" closable class="mb-3" @click:close="notice = null">{{ notice.text }}<template v-if="notice.state === 'running'" #append><v-btn size="small" variant="text" :prepend-icon="candidatesExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click.stop="toggleCandidates">{{ candidatesExpanded ? '收起查看' : '展开查看' }}</v-btn></template></v-alert>

    <ShowDetail v-if="snapshot && selectedShow" :show="selectedShow" :snapshot="snapshot" :api="mptApi" :on-back="goOverview" :on-notice="showNotice" :on-action-start="showActionStart" :on-refresh="pollSnapshotUntilFresh" :on-protect-change="onProtectChange" />

    <template v-if="snapshot && !selectedSid">
      <GapfillCard ref="gapfillCardRef" :api="apiProp" :plugin-id="pluginId" :today-spent="todaySpent" :daily-cap="Number(quickCfg.daily_points_cap) || 100" :snapshot="snapshot" :on-show="goDetail" />
      <WashCard ref="washCardRef" :api="apiProp" :plugin-id="pluginId" :today-spent="todaySpent" :daily-cap="Number(quickCfg.daily_points_cap) || 100" :wash-excludes="{ iso: quickCfg.wash_exclude_iso !== false, bdmv: quickCfg.wash_exclude_bdmv !== false, strm_no_info: !!quickCfg.wash_exclude_strm_no_info, wash_protect: quickCfg.wash_exclude_protect !== false, sensitive: quickCfg.wash_exclude_sensitive !== false }" :snapshot="snapshot" :on-show="goDetail" />
      <PosterWall :snapshot="snapshot" :api="mptApi" :on-show="goDetail" :on-notice="showNotice" :on-refresh="pollSnapshotUntilFresh" />
      <RecordsCard :snapshot="snapshot" :on-show="goDetail" :api="mptApi" />
      <v-row class="mb-4">
        <v-col cols="12" lg="6" class="d-flex align-stretch">
          <v-card class="plugin-card" style="flex: 1 1 auto; width: 100%; margin-bottom: 0">
            <v-card-title class="d-flex align-center">
              <v-icon size="18" class="mr-2 card-title-icon">mdi-cog-outline</v-icon>
              <span class="card-title-text">快捷配置</span>
              <span class="text-caption text-medium-emphasis ml-2">点选即改 · 与插件配置联动 · 立即生效</span>
            </v-card-title>
            <v-card-text>
              <v-table class="qc-vtable" hover density="compact" style="width: 100%; table-layout: fixed">
                <thead>
                  <tr>
                    <th class="text-start text-no-wrap" style="width: 116px; padding: 0 8px 0 20px">配置项</th>
                    <th class="text-start text-no-wrap" style="padding: 0 6px">可选项</th>
                    <th class="text-end text-no-wrap" style="width: 168px; padding: 0 20px 0 6px">说明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">资源类型</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <span
                        v-for="pv in qcProviders"
                        :key="pv.key"
                        :class="pv.ok ? (pv.on ? 'qc-pill qc-pill--on' : 'qc-pill') : 'qc-pill qc-pill--off'"
                        :title="pv.ok ? (pv.on ? `已启用，点击弃用「${pv.label}」` : `未启用，点击启用「${pv.label}」`) : `TTD 未配置「${pv.label}」，无法启用`"
                        role="button"
                        :tabindex="pv.ok ? '0' : '-1'"
                        @click="toggleProvider(pv)"
                        @keydown="pv.ok && ($event.key === 'Enter' || $event.key === ' ') && ($event.preventDefault(), toggleProvider(pv))"
                      >{{ pv.ok ? pv.label : pv.label + '·未配置' }}</span>
                    </td>
                    <td class="qc-td-note"><span>未配置置灰<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">仅 TTD 已配置的网盘类型可选；未配置的置灰，网盘账号在 TTD 侧维护。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">单项积分上限</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn
                        v-for="v in [5, 10]"
                        :key="v"
                        size="x-small"
                        variant="outlined"
                        :class="Number(quickCfg.max_sel_points) === v ? 'qc-pill qc-pill--on' : 'qc-pill'"
                        :loading="qcSavingKey === 'max_sel_points'"
                        @click="saveQuickCfg({ max_sel_points: v }, `单项积分上限 ${v} 分`)"
                      >{{ v }} 分</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认 10 分 · 超限不转<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">默认 10 分。单集所需积分超过上限时不转存，避免单项扣分过高。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">Re0 每日上限</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn
                        v-for="v in [100, 200, 500]"
                        :key="v"
                        size="x-small"
                        variant="outlined"
                        :class="Number(quickCfg.daily_points_cap) === v ? 'qc-pill qc-pill--on' : 'qc-pill'"
                        :loading="qcSavingKey === 'daily_points_cap'"
                        @click="saveQuickCfg({ daily_points_cap: v }, `每日积分上限 ${v} 分`)"
                      >{{ v }} 分</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认 100 分 · 超限停付<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">默认 100 分。当日累计积分不超过此值；达到上限后不再解锁付费资源。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">栖影每日上限</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn v-for="v in [100, 200, 500]" :key="'haven-' + v" size="x-small" variant="outlined" :class="Number(quickCfg.hdhaven_daily_points_cap ?? 100) === v ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'hdhaven_daily_points_cap'" @click="saveQuickCfg({ hdhaven_daily_points_cap: v }, `栖影每日积分上限 ${v} 分`)">{{ v }} 分</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认 100 分 · 分开记账<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">栖影与 Re0 同等地位、同档付费优先栖影；每日上限分开记账，达到上限后不再解锁栖影付费资源。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">整包兜底</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.pack_text_fallback ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'pack_text_fallback'" @click="saveQuickCfg({ pack_text_fallback: true }, '整包兜底 开')">开</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="!quickCfg.pack_text_fallback ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'pack_text_fallback'" @click="saveQuickCfg({ pack_text_fallback: false }, '整包兜底 关')">关</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认开 · 文本匹配<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">默认开。资源没有明确集号时，按标题或备注文本匹配覆盖集数。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">洗版自动扫库</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.auto_wash_scan ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'auto_wash_scan'" @click="saveQuickCfg({ auto_wash_scan: true }, '洗版自动扫库 开')">开</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="!quickCfg.auto_wash_scan ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'auto_wash_scan'" @click="saveQuickCfg({ auto_wash_scan: false }, '洗版自动扫库 关')">关</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认开 · 静默月扫<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">默认开。静默时每月扫一轮，只生成洗版候选，不自动执行、不花积分。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">洗版排除</td>
                    <td class="qc-td-opts qc-td-opts--single" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.wash_exclude_iso !== false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_exclude_iso'" title="点亮=排除：现有文件为 ISO 的资源全部列表显示、默认跳过，候选表筛选 ISO 可见" @click="saveQuickCfg({ wash_exclude_iso: quickCfg.wash_exclude_iso === false }, quickCfg.wash_exclude_iso === false ? '洗版排除ISO 开' : '洗版排除ISO 关')">ISO</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.wash_exclude_bdmv !== false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_exclude_bdmv'" title="点亮=排除：原盘 BDMV 全部列表显示、默认跳过，候选表筛选原盘可见" @click="saveQuickCfg({ wash_exclude_bdmv: quickCfg.wash_exclude_bdmv === false }, quickCfg.wash_exclude_bdmv === false ? '洗版排除原盘 开' : '洗版排除原盘 关')">原盘</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.wash_exclude_sensitive !== false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_exclude_sensitive'" title="点亮=排除：情色纳入扫描产候选，全部列表显示、默认跳过，候选表筛选情色可见" @click="saveQuickCfg({ wash_exclude_sensitive: quickCfg.wash_exclude_sensitive === false }, quickCfg.wash_exclude_sensitive === false ? '洗版排除情色 开' : '洗版排除情色 关')">情色</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.wash_exclude_protect !== false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_exclude_protect'" title="点亮=排除：点了洗版保护的资源全部列表显示、默认跳过，候选表筛选洗版保护可查看/取消" @click="saveQuickCfg({ wash_exclude_protect: quickCfg.wash_exclude_protect === false }, quickCfg.wash_exclude_protect === false ? '洗版排除洗版保护 开' : '洗版排除洗版保护 关')">洗版保护</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.wash_exclude_strm_no_info ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_exclude_strm_no_info'" title="点亮=排除：信息缺失的 STRM 全部列表显示、默认跳过，候选表筛选无信息STRM可见" @click="saveQuickCfg({ wash_exclude_strm_no_info: !quickCfg.wash_exclude_strm_no_info }, quickCfg.wash_exclude_strm_no_info ? '洗版排除无信息STRM 关' : '洗版排除无信息STRM 开')">无信息STRM</v-btn>
                    </td>
                    <td class="qc-td-note"><span>已保护 {{ (snapshot && snapshot.wash_protected || []).length }} 部<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">点亮的类别默认隐藏且不执行洗版；候选表可按标签筛选查看。已保护 {{ (snapshot && snapshot.wash_protected || []).length }} 部。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">付费选片偏好</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="(quickCfg.paid_strategy || 'balanced') === 'save' ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'paid_strategy'" title="尽量买便宜的，省分优先" @click="saveQuickCfg({ paid_strategy: 'save' }, '付费选片偏好 省分优先')">省分优先</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="(quickCfg.paid_strategy || 'balanced') === 'balanced' ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'paid_strategy'" title="好画质和省分兼顾（推荐）" @click="saveQuickCfg({ paid_strategy: 'balanced' }, '付费选片偏好 均衡')">均衡（推荐）</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="(quickCfg.paid_strategy || 'balanced') === 'quality' ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'paid_strategy'" title="在单集积分上限内优先买高画质版本" @click="saveQuickCfg({ paid_strategy: 'quality' }, '付费选片偏好 画质优先')">画质优先</v-btn>
                    </td>
                    <td class="qc-td-note"><span>画质与省分平衡<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">Re0 与栖影同等地位，同档都需积分优先栖影；省分=尽量买便宜的；均衡=好画质和省分兼顾；画质=上限内直接买最好的</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">同规格洗版</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn v-for="pct in [15, 20, 30]" :key="'wmg-' + pct" size="x-small" variant="outlined" :class="Number(quickCfg.wash_min_size_gain_pct ?? 20) === pct ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 'wash_min_size_gain_pct'" @click="saveQuickCfg({ wash_min_size_gain_pct: pct }, '同规格洗版增幅 ' + pct + '%')">{{ pct }}%</v-btn>
                    </td>
                    <td class="qc-td-note"><span>默认 20% · 设置可改<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">同分辨率/片源/HDR/字幕换压制组须体积大出此比例；升分辨率/杜比视界/补中字不受限制；配置页可自定义任意数值</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">付费源积分未知</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.re0_unknown_points_as_free !== false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 're0_unknown_points_as_free'" title="按 0 分/免费尝试，并强制服务端 max_points=0 硬顶防误扣" @click="saveQuickCfg({ re0_unknown_points_as_free: true }, '付费源积分未知按免费尝试')">按 0 分尝试</v-btn>
                      <v-btn size="x-small" variant="outlined" :class="quickCfg.re0_unknown_points_as_free === false ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="qcSavingKey === 're0_unknown_points_as_free'" title="积分未知直接跳过不尝试" @click="saveQuickCfg({ re0_unknown_points_as_free: false }, '付费源积分未知直接跳过')">跳过</v-btn>
                    </td>
                    <td class="qc-td-note"><span>0 分硬顶 · 防误扣<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">栖影报价恒已知，本项实际只影响 Re0；默认按 0 分/免费尝试，服务端强制 0 分硬顶，真扣分会直接拦截、绝不误扣分</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">付费源积分阈值</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <span :class="quickCfg.re0_threshold == null ? 'qc-pill qc-pill--off' : 'qc-pill qc-pill--ro'" title="来源：TTD 设置「REO 频道积分阈值」（TTD 设置项原名，REO 为原名拼写），存为环境变量 HDHIVE_MAX_Points。
本项仅读展示，修改请到 TTD 设置页；ttd-toolbox 的 Re0 gate（解锁门控）每轮实时读取。">{{ 'Re0 ' + (quickCfg.re0_threshold == null ? '读取失败' : quickCfg.re0_threshold + ' 分') + ' · 栖影 ' + ((snapshot && snapshot.hdhaven_status && snapshot.hdhaven_status.forward_max_points) ?? quickCfg.max_sel_points ?? 10) + ' 分（TTD 侧）' }}</span>
                    </td>
                    <td class="qc-td-note"><span>超限不解锁<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">Re0 与栖影单条资源所需积分超过各自阈值时不解锁；阈值在 TTD 侧维护。</div></v-tooltip></span></td>
                  </tr>
                  <tr>
                    <td class="qc-td-name" style="width: 116px; padding: 0 8px 0 20px">分享STRM台账</td>
                    <td class="qc-td-opts" style="padding: 0 6px">
                      <v-btn size="x-small" variant="outlined" :class="shareLedgerOpen ? 'qc-pill qc-pill--on' : 'qc-pill'" :loading="shareLedgerLoading" @click="toggleShareLedger">{{ shareLedgerOpen ? '隐藏失败台账' : '显示失败台账' }}</v-btn>
                      <span v-if="shareLedger" class="text-caption ml-2"><span :style="{ color: (shareLedger.total || 0) > 0 ? 'var(--mpt-red)' : 'var(--mpt-text-3)', fontWeight: (shareLedger.total || 0) > 0 ? '700' : '400' }">真失败 {{ shareLedger.total || 0 }} 条</span><span :style="{ color: shareLedger.red ? 'var(--mpt-red)' : 'var(--mpt-text-3)', fontWeight: shareLedger.red ? '700' : '400' }"> · 红项 {{ shareLedger.red || 0 }}</span></span>
                    </td>
                    <td class="qc-td-note"><span>只显真失败<v-tooltip activator="parent" location="top" :open-delay="120" :max-width="320"><div style="padding: 2px; font-size: 10px; line-height: 1.7">ttd-toolbox share_ledger 台账：只显示违规/失效/未解释/未识别/提取失败，删新留旧不算失败；备注库里是否已有 STRM 版，违规且库里没有标红。</div></v-tooltip></span></td>
                  </tr>
                </tbody>
              </v-table>
              <div v-if="shareLedgerOpen" class="mt-2" style="max-height: 320px; overflow-y: auto">
                <div v-if="shareLedger && shareLedger.pending" class="text-caption text-medium-emphasis pa-2">台账尚未回传，等工具箱下轮同步（约 5 分钟）后刷新。</div>
                <div v-else-if="shareLedger && !(shareLedger.items || []).length" class="text-caption text-medium-emphasis pa-2">暂无真失败（删新留旧/洗版替换/清理性删除不计）。{{ shareLedger.at ? '台账时间 ' + shareLedger.at : '' }}</div>
                <div v-for="(it, idx) in (shareLedger && shareLedger.items) || []" :key="idx" class="pa-2 mb-1 rounded" :style="{ background: it.red ? 'rgba(255,60,60,0.10)' : 'var(--mpt-w-0025)', border: '1px solid ' + (it.red ? 'rgba(255,60,60,0.45)' : 'var(--mpt-w-007)') }">
                  <div style="display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap">
                    <span :style="{ color: it.red ? 'var(--mpt-red)' : 'var(--mpt-gold)', fontWeight: '700', fontSize: '12px' }">{{ it.red ? '🔴 ' : '' }}{{ it.category }}</span>
                    <span style="font-size: 12.5px; font-weight: 600">{{ it.title || it.name || it.rel_path }}</span>
                    <span v-if="it.season && it.episode" class="text-caption text-medium-emphasis">S{{ String(it.season).padStart(2, '0') }}E{{ it.episode }}</span>
                    <span class="text-caption" :style="{ color: it.library_has === 1 ? 'var(--mpt-green)' : (it.library_has === 0 ? 'var(--mpt-red)' : 'var(--mpt-text-3)') }">{{ it.library_has === 1 ? '库里已有STRM版' : (it.library_has === 0 ? '库里没有STRM版' : '库内未核对') }}</span>
                    <span class="text-caption text-medium-emphasis">{{ it.batch_at }}</span>
                  </div>
                  <div class="text-caption text-medium-emphasis" style="word-break: break-all">{{ it.rel_path || it.name }}</div>
                  <div v-if="it.message" class="text-caption" style="word-break: break-all">{{ it.message }}</div>
                  <div v-if="it.library_match" class="text-caption text-medium-emphasis" style="word-break: break-all">{{ it.library_match }}</div>
                </div>
              </div>
              <div class="qc-note">网盘账号与付费源积分阈值（Re0 / 栖影）在 TTD 侧维护；更多自定义参数（路径映射 / 夜间静默 / CD2 等）请在插件配置页调整。</div>
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" lg="6" class="d-flex align-stretch">
          <v-card class="plugin-card" style="flex: 1 1 auto; width: 100%; margin-bottom: 0">
            <v-card-title class="d-flex align-center">
              <v-icon size="18" class="mr-2 card-title-icon">mdi-clock-outline</v-icon>
              <span class="card-title-text">后台任务</span>
              <v-spacer />
              <v-chip size="small" variant="tonal">点 ▶ 立即触发</v-chip>
            </v-card-title>
            <v-card-text>
              <v-table v-if="progressLoaded" hover density="compact" style="width: 100%; table-layout: fixed">
                <thead>
                  <tr>
                    <th class="text-start text-no-wrap" style="width: 20%; padding: 0 6px 0 26px">任务</th>
                    <th class="text-center text-no-wrap" style="width: 12%; padding: 0 6px">周期</th>
                    <th class="text-center text-no-wrap" style="width: 12%; padding: 0 6px">状态</th>
                    <th class="text-center text-no-wrap" style="width: 16%; padding: 0 6px">上次运行</th>
                    <th class="text-center text-no-wrap" style="width: 16%; padding: 0 6px">下次运行</th>
                    <th class="text-center text-no-wrap" style="width: 24%; padding: 0 6px">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="t in bgTasks" :key="t.id">
                    <td class="font-weight-medium text-no-wrap" style="width: 20%; padding: 0 6px 0 26px">{{ t.name }}</td>
                    <td class="text-center text-no-wrap text-medium-emphasis" style="width: 12%; padding: 0 6px">{{ t.cycle }}</td>
                    <td :class="bgStatus(t.id).cls" :style="bgStatus(t.id).style" :title="bgStatus(t.id).err" style="width: 12%; padding: 0 6px">{{ bgStatus(t.id).text }}</td>
                    <td class="text-center text-no-wrap" style="width: 16%; padding: 0 6px">{{ bgLast(t) }}</td>
                    <td class="text-center text-no-wrap text-medium-emphasis" style="width: 16%; padding: 0 6px">{{ bgNext(t) }}</td>
                    <td class="text-center text-no-wrap" style="width: 24%; padding: 0 6px">
                      <v-btn size="small" density="compact" variant="outlined" color="primary" :loading="busy['bg_' + t.id]" :disabled="busy['bg_' + t.id]" @click="runBgTask(t)">▶ {{ t.btn }}</v-btn>
                    </td>
                  </tr>
                </tbody>
              </v-table>
              <v-alert v-else type="warning" variant="tonal" density="compact"> 后台任务状态加载失败，请刷新页面重试；仍可点 ▶ 立即触发，状态列暂不可用。 </v-alert>
              <div class="bg-runtime-grid mt-3">
                <div class="bg-runtime-cell">
                  <span class="bg-runtime-lab">认领网关</span>
                  <span class="bg-runtime-val" :style="{ color: runtimeSummary.gwColor }">{{ runtimeSummary.gwText }}</span>
                </div>
                <div class="bg-runtime-cell">
                  <span class="bg-runtime-lab">熔断器</span>
                  <span class="bg-runtime-val" :style="{ color: runtimeSummary.cbColor }">{{ runtimeSummary.cbText }}</span>
                </div>
                <div class="bg-runtime-cell">
                  <span class="bg-runtime-lab">在途认领</span>
                  <span class="bg-runtime-val" :style="{ color: runtimeSummary.inFlightColor }">
                    {{ runtimeSummary.inFlightText }}
                    <v-tooltip activator="parent" location="top" :max-width="460">
                      <div style="padding: 4px 2px; min-width: 240px">
                        <div v-for="row in inFlightTipRows" :key="row.key" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                          <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                          <span :style="row.tone === 'warn' ? 'color: var(--mpt-orange);' : (row.tone === 'ok' ? 'color: var(--mpt-green);' : 'color: var(--mpt-text-1);')">{{ row.value }}</span>
                        </div>
                      </div>
                    </v-tooltip>
                  </span>
                </div>
                <div class="bg-runtime-cell">
                  <span class="bg-runtime-lab">今日积分</span>
                  <span class="bg-runtime-val" :style="{ color: runtimeSummary.ptsColor }">{{ runtimeSummary.ptsText }}</span>
                </div>
              </div>
              <div class="text-caption text-medium-emphasis mt-3">点 ▶ 立即触发一次；状态、上下次运行来自最近一次自动或手动执行。</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
      <v-card class="mb-4 plugin-card" style="margin-bottom: 84px">
        <v-card-title class="d-flex align-center">
          <v-icon size="18" class="mr-2 card-title-icon">mdi-information-outline</v-icon>
          <span class="card-title-text">联动规则速览</span>
        </v-card-title>
        <v-card-text>
          <details class="fold-box" @toggle="onRulesToggle">
            <summary class="fold-summary" style="font-size: 13.5px">{{ (rulesOpen ? ' ▾ 点击收起联动规则（共 ' : ' ▸ 点击展开查看联动规则（共 ') + ruleTotal + ' 条） ' }}</summary>
            <div style="width: 100%; padding: 12px 14px; border-top: 1px solid var(--mpt-w-006)">
              <v-row class="mb-4">
                <div class="flow-desk" style="width: 100%"><VNodes :nodes="[flowGridAligned()]" /></div>
                <div class="flow-mob" style="width: 100%"><VNodes :nodes="flowDiagrams.concat(extraFlowDiagrams).map((f) => flowCard(f))" /></div>
              </v-row>
              <div class="flow-desk">
                <v-row class="mb-4">
                  <VNodes :nodes="extraFlowDiagrams.map((f) => flowCard(f))" />
                </v-row>
              </div>
              <v-row>
                <v-col v-for="r in ruleItems" :key="r.title" cols="12" md="6">
                  <div class="pa-4 rounded-lg" style="height: 100%; background: var(--mpt-w-0025); border: 1px solid var(--mpt-w-007)">
                    <div class="d-flex align-center mb-2">
                      <v-icon size="small" class="mr-2" :style="{ color: r.accent, opacity: 0.9 }">{{ r.icon }}</v-icon>
                      <span style="font-size: 15px; font-weight: 600; color: var(--mpt-text-1b); letter-spacing: 0.01em">{{ r.title }}</span>
                    </div>
                    <div v-for="(p, pi) in r.pts" :key="pi" style="display: flex; line-height: 1.65; margin-bottom: 6px">
                      <span :style="{ color: r.accent, 'margin-right': '6px', 'flex-shrink': '0' }">·</span>
                      <div style="flex: 1; min-width: 0; color: var(--mpt-text-2); font-size: 13.5px"><VNodes :nodes="richSpans(p, r.accent)" /></div>
                    </div>
                  </div>
                </v-col>
              </v-row>
              <!-- 2.6.26 联动规则同步优化：全链路架构流程图 + 记录标注终稿完整原图 -->
              <div style="margin-top: 20px; font-size: 16px; font-weight: 700; color: var(--mpt-text-1)">全链路联动架构流程图（完整原图）</div>
              <div style="font-size: 13px; color: var(--mpt-text-2); margin: 4px 0 12px">MoviePilot × MpTtdLink × TgtoDrive/TTD × ttd-toolbox × CloudDrive2 × Emby × SubscribeAssistantPlus 全链路协作、选片、认领、回写、洗版与门控流程，与 docs/architecture.md 同源。</div>
              <details v-for="f in architectureFlows" :key="f.title" class="fold-box" style="margin-bottom: 10px">
                <summary class="fold-summary" style="font-size: 13.5px">{{ f.title }}</summary>
                <div style="padding: 12px 14px; border-top: 1px solid var(--mpt-w-006)">
                  <div v-if="f.desc" style="font-size: 13px; color: var(--mpt-text-2); line-height: 1.65; margin-bottom: 10px">{{ f.desc }}</div>
                  <div class="mpt-flow-svg" v-html="f.svg" />
                </div>
              </details>
              <details v-if="architectureTable" class="fold-box" style="margin-bottom: 10px">
                <summary class="fold-summary" style="font-size: 13.5px">{{ architectureTable.title }}</summary>
                <div style="padding: 12px 14px; border-top: 1px solid var(--mpt-w-006); overflow-x: auto">
                  <v-table density="compact" class="rec-table">
                    <tbody>
                      <tr v-for="(row, ri) in architectureTable.rows" :key="ri">
                        <td v-for="(cell, ci) in row" :key="ci" :style="{ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' }">{{ cell }}</td>
                      </tr>
                    </tbody>
                  </v-table>
                </div>
              </details>
              <div style="margin-top: 20px; font-size: 16px; font-weight: 700; color: var(--mpt-text-1)">转存与下载记录标注判定规则（终极规格完整原图）</div>
              <div style="font-size: 13px; color: var(--mpt-text-2); margin: 4px 0 12px">端到端流水线总览、来源列与子阶段、状态词与颜色与悬停隔离、时间一致与集数压缩与今日快筛、多阶段折叠与 5 大视图五图，及全状态机矩阵与各区域显示规格（与 docs/records-rules.md、docs/records-labeling-rules.md 同源）。</div>
              <details v-for="f in labelingFlows" :key="f.title" class="fold-box" style="margin-bottom: 10px">
                <summary class="fold-summary" style="font-size: 13.5px">{{ f.title }}</summary>
                <div style="padding: 12px 14px; border-top: 1px solid var(--mpt-w-006)">
                  <div v-if="f.desc" style="font-size: 13px; color: var(--mpt-text-2); line-height: 1.65; margin-bottom: 10px">{{ f.desc }}</div>
                  <div class="mpt-flow-svg" v-html="f.svg" />
                </div>
              </details>
              <details v-if="labelingContract" class="fold-box" style="margin-bottom: 10px">
                <summary class="fold-summary" style="font-size: 13.5px">{{ labelingContract.title }}</summary>
                <div style="padding: 12px 14px; border-top: 1px solid var(--mpt-w-006); overflow-x: auto">
                  <v-table density="compact" class="rec-table">
                    <tbody>
                      <tr v-for="(row, ri) in labelingContract.rows" :key="ri">
                        <td v-for="(cell, ci) in row" :key="ci" :style="{ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' }">{{ cell }}</td>
                      </tr>
                    </tbody>
                  </v-table>
                </div>
              </details>
              <details v-if="labelingAreas" class="fold-box" style="margin-bottom: 10px">
                <summary class="fold-summary" style="font-size: 13.5px">{{ labelingAreas.title }}</summary>
                <div style="padding: 12px 14px; border-top: 1px solid var(--mpt-w-006); overflow-x: auto">
                  <v-table density="compact" class="rec-table">
                    <tbody>
                      <tr v-for="(row, ri) in labelingAreas.rows" :key="ri">
                        <td v-for="(cell, ci) in row" :key="ci" :style="{ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' }">{{ cell }}</td>
                      </tr>
                    </tbody>
                  </v-table>
                </div>
              </details>
            </div>
          </details>
        </v-card-text>
      </v-card>
      <LogCard :api="apiProp" :plugin-id="pluginId" />
    </template>
  </div>
</template>

<script>
import './styles/theme.css' // 设计令牌（--mpt-*，:root 定义）：必须由联邦入口 AppPage.vue 直接引入。
// main.js 只进调试入口 index-*.js，宿主加载 remote 时不走它，在 main.js 里 import 无用；
// 不引这里，重建的 AppPage CSS 只有 var(--mpt-*) 引用、没有 :root 定义，令牌全部失效。
import { computed, createElementVNode, createTextVNode, defineComponent, h, onMounted, onUnmounted, ref, resolveComponent, watch } from 'vue'
import { createApi } from './api/client.js'
import { todayCst, fmtCstDate, fmtCstHm } from './utils/helpers.js'
import KpiBox from './components/KpiBox.vue'
import StatusTile from './components/StatusTile.vue'
import PosterWall from './components/PosterWall.vue'
import RecordsCard from './components/RecordsCard.vue'
import ShowDetail from './components/ShowDetail.vue'
import GapfillCard from './components/GapfillCard.vue'
import WashCard from './components/WashCard.vue'
import LogCard from './components/LogCard.vue'
import VNodes from './components/VNodes.vue'
// 2.8.0 性能优化：286KB 的 rulesFlows.js 改为展开联动规则抽屉时动态按需加载，首屏 JS 直降 ~75%

// 承载 richSpans / flowCard / flowGridAligned 的 VNode 数组输出（VNodes 见 ./components/VNodes.vue）。
export default defineComponent({
  name: 'AppPage',
  components: { KpiBox, StatusTile, PosterWall, RecordsCard, ShowDetail, GapfillCard, WashCard, LogCard, VNodes },
  props: {
    api: { type: Object, default: () => ({}) },
    pluginId: { type: String, default: 'MpTtdLink' },
    sourcePluginId: { type: String, default: '' }
  },
  setup(props) {
    const mptApi = createApi(props.api, props.pluginId)
    const labelingFlows = ref([])
    const labelingContract = ref(null)
    const labelingAreas = ref(null)
    const architectureFlows = ref([])
    const architectureTable = ref(null)
    let _rulesFlowsLoaded = false
    async function ensureRulesFlowsLoaded() {
      if (_rulesFlowsLoaded) return
      _rulesFlowsLoaded = true
      try {
        const mod = await import('./rulesFlows.js')
        labelingFlows.value = mod.labelingFlows || []
        labelingContract.value = mod.labelingContract || null
        labelingAreas.value = mod.labelingAreas || null
        architectureFlows.value = mod.architectureFlows || []
        architectureTable.value = mod.architectureTable || null
      } catch (_) {
        _rulesFlowsLoaded = false
      }
    }
    const apiProp = computed(() => props.api)
    const loading = ref(true)
    const snapshot = ref(null)
    const snapshotMissing = ref(false)
    const snapshotLoadFailed = ref(false)
    const pluginVersion = computed(() => String(snapshot.value?.version || ''))
    const progressInfo = ref(null)
    // 2.4.51（老板 22:35）：暂停/继续乐观锁——点继续后后端要等下一批 tick 才翻
    // running，期间轮询拿到的旧 paused 会把界面打回「继续」。锁定期内（15 秒）
    // 轮询结果保留目标状态，后端对齐或到期自动释放；双向一致。
    let pauseOptimistic = null
    function mergeProgress(p) {
      // 2.4.52：乐观锁按作业匹配，双栏时只锁点过的那一栏。
      if (pauseOptimistic && p) {
        const list = Array.isArray(p.action_progresses) ? p.action_progresses : (p.action_progress ? [p.action_progress] : [])
        const hit = list.find(x => String(x?.action || '') === pauseOptimistic.action)
        if (!hit || hit.status === pauseOptimistic.status || Date.now() > pauseOptimistic.until) {
          pauseOptimistic = null
        } else if (['running', 'paused'].includes(hit.status)) {
          const fix = x => String(x?.action || '') === pauseOptimistic.action ? { ...x, status: pauseOptimistic.status } : x
          return { ...p, action_progress: p.action_progress ? fix(p.action_progress) : p.action_progress, action_progresses: list.map(fix) }
        }
      }
      return p
    }
    const progressLoaded = ref(false)
    const notice = ref(null)
    const selectedSid = ref(null)
    // 折叠指示符（P2-26）：联动规则 <details> 展开时 summary 文字同步变 ▾。
    const rulesOpen = ref(false)
    function onRulesToggle(e) {
      if (e?.target?.open) ensureRulesFlowsLoaded()
      rulesOpen.value = e.target.open
    }
    const gapfillConfirmUntil = ref(0)
    const washConfirmUntil = ref(0)
    const gapfillCardRef = ref(null)
    const washCardRef = ref(null)
    // 2.4.48（老板 20:58/20:59）：扫描/收集运行时提示条 X 左边「展开查看」，
    // 展开下方候选表看已累积候选（每批自动追加），扫描继续不受影响；
    // 收起只折叠。补全洗版一致（按当前作业选卡）。
    const candidatesExpanded = ref(false)
    async function toggleCandidates() {
      const action = String(runningProgress.value?.action || watchedAction.value || '')
      const card = action.includes('补全') ? gapfillCardRef.value : washCardRef.value
      candidatesExpanded.value = !candidatesExpanded.value
      if (card?.setCollapsed) card.setCollapsed(!candidatesExpanded.value)
      if (candidatesExpanded.value) {
        await card?.reload()
        const el = document.querySelector(
          action.includes('补全') ? '.plan-card-gapfill' : '.plan-card-wash')
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
    const busy = ref({})
    let noticeTimer = null
    let progressTimer = null
    let gapfillTimer = null
    let washTimer = null
    let actionWatchTimer = null
    let actionWatchTimeout = null
    let actionWatchInFlight = false
    const watchedAction = ref(null)
    // v2.3.20：状态栏三态——进行中（蓝色，不自动消失）/ 完成（绿色，8 秒后消失）/ 出错（红色，8 秒后消失）。
    // 进行中的动作用 action_progress 驱动：每 3 秒查一次 /progress，翻到 done/error 就把栏变绿/变红。
    function showNotice(message, ok, state) {
      const st = state || (ok ? 'success' : 'error')
      notice.value = { text: message, ok, state: st }
      if (noticeTimer) clearTimeout(noticeTimer)
      if (st !== 'running') {
        noticeTimer = setTimeout(() => {
          notice.value = null
        }, 8e3)
      }
    }
    function stopActionWatch() {
      if (actionWatchTimer) { clearInterval(actionWatchTimer); actionWatchTimer = null }
      if (actionWatchTimeout) { clearTimeout(actionWatchTimeout); actionWatchTimeout = null }
      watchedAction.value = null
    }
    async function watchActionProgress() {
      if (!watchedAction.value || actionWatchInFlight || document.hidden) return
      actionWatchInFlight = true
      try {
        const p = await mptApi.get('/progress')
        progressInfo.value = mergeProgress(p)
        const ap = (Array.isArray(p?.action_progresses) ? p.action_progresses : [p?.action_progress]).find(x => String(x?.action || '') === watchedAction.value)
        if (!ap) return
        if (ap.status === 'done') {
          stopActionWatch()
          showNotice(String(ap.message || '操作完成'), true, 'success')
        } else if (ap.status === 'error') {
          stopActionWatch()
          showNotice(String(ap.message || '操作出错'), false, 'error')
        }
      } catch { /* 下轮重试 */ } finally { actionWatchInFlight = false }
    }
    function showActionStart(action, message) {
      stopActionWatch()
      watchedAction.value = String(action || '')
      showNotice(message, true, 'running')
      actionWatchTimer = setInterval(() => { watchActionProgress() }, 3e3)
      actionWatchTimeout = setTimeout(() => {
        stopActionWatch()
        showNotice('操作状态未知（等待超时），请刷新页面确认结果', false)
      }, 10 * 60 * 1e3)
    }
    async function loadSnapshot() {
      try {
        const snap = await mptApi.get('/snapshot', { timeoutMs: 240000 })
        if (snap && typeof snap === 'object' && snap.totals) {
          // 2.6.18：同一份快照不重复赋值，避免定时拉取引发无谓重渲染。
          // 2.6.57：generated_at 相同但现读覆盖的订阅状态/手动暂停已变
          // （暂停/恢复后不等全量重建），也要赋值，否则新状态被丢弃。
          const liveSig = (s) => [...(s?.shows || []), ...(s?.unlinked || [])]
            .map((r) => `${r.sid}:${r.state || ''}`).join('|')
            + '#' + Object.keys(s?.manual_paused_sids || {}).sort().join(',')
            // 2.6.92：快捷配置现读值变化也要赋值（此前 generated_at 不变就丢弃
            // 新 quick_config，快捷改完/插件配置页改完都不回显，像没联动）。
            + '#' + JSON.stringify(s?.quick_config || {})
            // 2.6.108：Re0/栖影分数增减也要赋值（此前 liveSig 不含
            // 积分，generated_at 不变时新余额被丢弃，卡片永不刷新）。
            + '#' + [s?.re0_status?.points, s?.re0_status?.checked_in_today,
                     s?.re0_status?.today_earned_points,
                     s?.hdhaven_status?.points,
                     s?.hdhaven_status?.checked_in_today,
                     s?.hdhaven_status?.today_earned_points].join(':')
          if (!snapshot.value || snapshot.value.generated_at !== snap.generated_at
              || liveSig(snapshot.value) !== liveSig(snap)) snapshot.value = snap
          snapshotMissing.value = false
          snapshotLoadFailed.value = false
          return true
        }
        snapshotMissing.value = true
        snapshotLoadFailed.value = false
        return false
      } catch {
        snapshotMissing.value = false
        snapshotLoadFailed.value = true
        return false
      }
    }
    async function loadProgress() {
      try {
        const p = await mptApi.get('/progress')
        progressInfo.value = mergeProgress(p)
        progressLoaded.value = true
      } catch {
        // 已有进度数据时保留旧表，不因一次失败整表消失。
        if (!progressInfo.value) progressLoaded.value = false
      }
    }
    async function loadAll() {
      loading.value = true
      await Promise.all([loadSnapshot(), loadProgress()])
      loading.value = false
    }
    let snapTimer = null
    let snapPollDead = false
    let snapPolling = false
    async function pollSnapshotUntilFresh() {
      if (snapPolling) return
      snapPolling = true
      try {
        const before = snapshot.value?.generated_at || ''
        const deadline = Date.now() + 3e5 // 2.5.9：快照后端预算240秒，轮询60秒必误报超时
        while (!snapPollDead && Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 5e3))
          if (snapPollDead) return
          const ok = await loadSnapshot()
          if (snapPollDead) return
          if (ok && snapshot.value && snapshot.value.generated_at !== before) return
          await loadProgress()
        }
        if (!snapPollDead) showNotice('快照生成超时，请稍后点重试', false)
      } finally {
        snapPolling = false
      }
    }
    onMounted(() => {
      loadAll()
      document.addEventListener('visibilitychange', onVisChange)
      // 2.4.90（老板 14:40）：切页回来进度条恢复——定时查进度不再以
      // 已有 running 为前提，首次加载失败/执行后返回都能补上进度栏。
      progressTimer = setInterval(() => {
        if (!document.hidden) loadProgress()
      }, 1e4)
      // 2.6.18：页面开着也定时拉新快照（回写后记录即时更新），
      // 只在 generated_at 变化时替换，避免无谓重渲染。
      snapTimer = setInterval(async () => {
        if (document.hidden || loading.value || snapPolling) return
        const before = snapshot.value?.generated_at || ''
        const ok = await loadSnapshot()
        if (!ok || !snapshot.value || snapshot.value.generated_at === before) return
      }, 15e3)
    })
    onUnmounted(() => {
      snapPollDead = true
      document.removeEventListener('visibilitychange', onVisChange)
      if (progressTimer) clearInterval(progressTimer)
      if (snapTimer) clearInterval(snapTimer)
      if (noticeTimer) clearTimeout(noticeTimer)
      if (gapfillTimer) clearTimeout(gapfillTimer)
      if (washTimer) clearTimeout(washTimer)
      stopActionWatch()
    })
    // v2.2.84：快捷配置（前端渲染——插件是 Vue 联邦模式，get_page() 的 JSON 不显示）。
    // v2.2.94：乐观更新。点击后立即翻转药丸，不等接口返回；
    // 成功后清除覆盖层并刷新快照，失败则回滚。
    // 修复前必须等 POST + GET /snapshot 全部完成才有视觉反应，中间任一步慢就表现为「点了没反应」。
    const qcLocal = ref({})
    const quickCfg = computed(() => ({
      auto_wash_scan: true,
      ...((snapshot.value && snapshot.value.quick_config) || {}),
      ...qcLocal.value
    }))
    const qcSavingKey = ref('')
    function _qcApplyOptimistic(payload) {
      const next = { ...qcLocal.value }
      if ('max_sel_points' in payload) next.max_sel_points = Number(payload.max_sel_points)
      if ('daily_points_cap' in payload) next.daily_points_cap = Number(payload.daily_points_cap)
      if ('hdhaven_daily_points_cap' in payload) next.hdhaven_daily_points_cap = Number(payload.hdhaven_daily_points_cap)
      if ('pack_text_fallback' in payload) next.pack_text_fallback = !!payload.pack_text_fallback
      if ('auto_wash_scan' in payload) next.auto_wash_scan = !!payload.auto_wash_scan
      if ('wash_exclude_iso' in payload) next.wash_exclude_iso = !!payload.wash_exclude_iso
      if ('wash_exclude_bdmv' in payload) next.wash_exclude_bdmv = !!payload.wash_exclude_bdmv
      if ('wash_exclude_strm_no_info' in payload) next.wash_exclude_strm_no_info = !!payload.wash_exclude_strm_no_info
      if ('wash_exclude_sensitive' in payload) next.wash_exclude_sensitive = !!payload.wash_exclude_sensitive
      if ('wash_exclude_protect' in payload) next.wash_exclude_protect = !!payload.wash_exclude_protect
      // 2.6.53：补三键乐观更新（付费选片偏好/同规格洗版/Re0积分未知），
      // 此前漏键，点击后药丸不立即翻转、像没反应，要等快照刷新才变。
      if ('paid_strategy' in payload) next.paid_strategy = String(payload.paid_strategy || 'balanced')
      if ('wash_min_size_gain_pct' in payload) next.wash_min_size_gain_pct = Number(payload.wash_min_size_gain_pct)
      if ('re0_unknown_points_as_free' in payload) next.re0_unknown_points_as_free = !!payload.re0_unknown_points_as_free
      const base = String(next.allowed_providers != null ? next.allowed_providers : ((snapshot.value && snapshot.value.quick_config) || {}).allowed_providers || '115,offline')
      let touched = false
      const cur = new Set(base.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean))
      for (const k of ['use_115', 'use_123', 'use_guangya', 'use_offline']) {
        if (k in payload) {
          touched = true
          const prov = k.replace('use_', '')
          if (payload[k]) cur.add(prov); else cur.delete(prov)
        }
      }
      if (touched) next.allowed_providers = Array.from(cur).sort().join(',')
      qcLocal.value = next
    }
    const qcProviders = computed(() => {
      const allow = String(quickCfg.value.allowed_providers || '115,offline').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)
      const conf = (quickCfg.value.ttd_configured || []).map((x) => String(x).toLowerCase())
      return [
        { key: '115', label: '115', on: allow.includes('115'), ok: conf.includes('115') },
        { key: '123', label: '123', on: allow.includes('123'), ok: conf.includes('123') },
        { key: 'guangya', label: '光鸭', on: allow.includes('guangya'), ok: conf.includes('guangya') },
        { key: 'offline', label: '磁力', on: allow.includes('offline'), ok: true }
      ]
    })
    async function saveQuickCfg(payload, label) {
      const prevLocal = { ...qcLocal.value }
      _qcApplyOptimistic(payload)
      const touchedKeys = Object.keys(payload || {})
      const hasProv = touchedKeys.some((k) => ['use_115', 'use_123', 'use_guangya', 'use_offline'].includes(k))
      const saveKey = touchedKeys[0] || ''
      qcSavingKey.value = saveKey
      try {
        const res = await mptApi.post('/save_config', payload)
        // 2.6.92：校验后端回执 saved 与提交一致才报已保存（联动插件配置）。
        const saved = (res && res.saved) || {}
        const expectKeys = hasProv ? ['allowed_providers'] : touchedKeys
        const missing = expectKeys.filter((k) => !(k in saved))
        if (missing.length) throw new Error('保存回执缺字段：' + missing.join('、') + '，未确认生效')
        await loadSnapshot()
        // 成功后清除乐观覆盖层，显示以后端快照（插件配置现读值）为准；
        // 此前从不清除，插件配置页改了快捷页仍被旧覆盖层盖住。
        const cleared = { ...qcLocal.value }
        for (const k of touchedKeys) delete cleared[k]
        if (hasProv) delete cleared.allowed_providers
        qcLocal.value = cleared
        showNotice(`已保存：${label}（已联动插件配置，即时生效）`, true)
      } catch (e) {
        const next = { ...qcLocal.value }
        for (const k of touchedKeys) {
          if (k in prevLocal) next[k] = prevLocal[k]
          else delete next[k]
        }
        if (hasProv) {
          if ('allowed_providers' in prevLocal) next.allowed_providers = prevLocal.allowed_providers
          else delete next.allowed_providers
        }
        qcLocal.value = next
        showNotice(e instanceof Error ? e.message : '保存失败', false)
      } finally {
        qcSavingKey.value = ''
      }
    }
    // 2.6.20 分享 STRM 失败台账切换（快捷配置内展开，只显真失败）
    const shareLedgerOpen = ref(false)
    const shareLedgerLoading = ref(false)
    const shareLedger = ref(null)
    async function loadShareLedger(notifyErr) {
      shareLedgerLoading.value = true
      try {
        shareLedger.value = await mptApi.get('/share_ledger_failures')
      } catch (e) {
        if (notifyErr) showNotice(e instanceof Error ? e.message : '台账读取失败', false)
      } finally {
        shareLedgerLoading.value = false
      }
    }
    async function toggleShareLedger() {
      shareLedgerOpen.value = !shareLedgerOpen.value
      if (!shareLedgerOpen.value) return
      await loadShareLedger(true)
    }
    // 2.6.40（哥哥定）：页面加载即读台账条数，有真失败时条数标红
    // 显示，不必先点开台账才看得见；失败静默不打扰。
    onMounted(() => { loadShareLedger(false) })
    function toggleProvider(p) {
      if (!p.ok) return
      saveQuickCfg({ ['use_' + p.key]: !p.on }, `${p.label} ${p.on ? '弃用' : '启用'}`)
    }
    // v2.2.86：四行统一为同一套药丸样式。
    // 选中 = 有框 + 主色 + 加粗；未选中 = 白字无框；未配置 = 置灰禁点。
    async function doReconcile() {
      busy.value.reconcile = true
      try {
        await mptApi.post('/reconcile', {})
        showActionStart('全量对账', '已开始全量对账（后台执行），完成后发通知')
        loadProgress()
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '全量对账失败', false)
      } finally {
        busy.value.reconcile = false
      }
    }
    async function doConfirmTransferred() {
      busy.value.confirm = true
      try {
        await mptApi.post('/confirm_transferred', { subscribe_id: '' })
        showActionStart('确认回写', '已开始确认回写（后台执行），完成后发通知')
        loadProgress()
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '确认回写失败', false)
      } finally {
        busy.value.confirm = false
      }
    }
    const washConfirmPending = computed(() => washConfirmUntil.value > Date.now())
    async function doCancelWashConfirm() {
      try {
        await mptApi.post('/cancel_wash_confirm', {})
        washConfirmUntil.value = 0
        showNotice('已取消一键洗版确认', true)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '取消失败', false)
      }
    }
    async function waitWashDoneAndReload(watchAction) {
      const deadline = Date.now() + 15 * 60 * 1e3
      while (!snapPollDead && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 5e3))
        if (snapPollDead) return
        try {
          const p = await mptApi.get('/progress')
          if (snapPollDead) return
          const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
            ? p.action_progresses : [p?.action_progress]
          const ap = list.find((x) => x && String(x.action || '') === watchAction)
          if (!ap || ap.status !== 'running') break
        } catch { break }
      }
      if (snapPollDead) return
      await washCardRef.value?.reload()
      await loadProgress()
    }
    async function doWash() {
      busy.value.wash = true
      try {
        const data = await mptApi.post('/wash_collect', {})
        if (data.confirm_pending) {
          washConfirmUntil.value = Date.now() + 6e4
          if (washTimer) clearTimeout(washTimer)
          washTimer = setTimeout(() => { washConfirmUntil.value = 0 }, 6e4)
          showNotice(data.message || '一键洗版将扫描 Emby 全库已有资源、找出优先级明确更高的升级候选（只读收集，暂不下载/扣分），请在 60 秒内再次点击确认', true)
          return
        }
        washConfirmUntil.value = 0
        const watchAction = data.resumed ? '自动扫库' : '一键洗版'
        showActionStart(watchAction, data.resumed ? '已从断点继续一键洗版扫描（候选保留，只读收集，暂不下载/扣分），完成后发通知' : '已开始一键洗版扫描（只读收集，暂不下载/扣分），完成后发通知')
        loadProgress()
        void waitWashDoneAndReload(watchAction)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '一键洗版失败', false)
      } finally {
        busy.value.wash = false
      }
    }
    async function doTestConnection() {
      busy.value.test = true
      try {
        await mptApi.post('/test_connection', {})
        showNotice('连接测试完成', true)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '连接测试失败', false)
      } finally {
        busy.value.test = false
      }
    }
    const gapfillConfirmPending = computed(() => gapfillConfirmUntil.value > Date.now())
    async function waitGapfillDoneAndReload() {
      const deadline = Date.now() + 10 * 60 * 1e3
      while (!snapPollDead && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 5e3))
        if (snapPollDead) return
        try {
          const p = await mptApi.get('/progress')
          if (snapPollDead) return
          const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
            ? p.action_progresses : [p?.action_progress]
          const stillRunning = list.some((ap) => ap && ap.status === 'running'
            && String(ap.action || '').includes('补全'))
          if (!stillRunning) break
        } catch {
          break
        }
      }
      if (snapPollDead) return
      await gapfillCardRef.value?.reload()
      await loadProgress()
    }
    async function doGapfillCollect() {
      busy.value.gapfill = true
      try {
        const data = await mptApi.post('/gapfill_collect', {})
        if (data.confirm_pending) {
          gapfillConfirmUntil.value = Date.now() + 6e4
          if (gapfillTimer) clearTimeout(gapfillTimer)
          gapfillTimer = setTimeout(() => {
            gapfillConfirmUntil.value = 0
          }, 6e4)
          showNotice('一键补全将统计全部已播缺集、按剧并行搜索 MP 与 TTD 并各出一个最优方案（只读收集，暂不下载/扣分），请在 60 秒内再次点击确认', true)
        } else if (data.started) {
          gapfillConfirmUntil.value = 0
          showNotice('已开始收集一键补全双方案候选表（后台按剧搜索 MP 与 TTD），完成后在页面提示', true)
          loadProgress()
          void waitGapfillDoneAndReload()
        }
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '一键补全失败', false)
      } finally {
        busy.value.gapfill = false
      }
    }
    async function doCancelGapfill() {
      try {
        await mptApi.post('/cancel_gapfill', {})
        gapfillConfirmUntil.value = 0
        showNotice('已取消一键补全确认', true)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '取消失败', false)
      }
    }
    async function doRefreshSnapshot() {
      busy.value.refresh = true
      try {
        await mptApi.post('/refresh_snapshot', {}, { timeoutMs: 120000 })
        showActionStart('刷新快照', '已开始刷新显示快照（后台聚合，约 40–60 秒完成），稍后自动更新')
        await pollSnapshotUntilFresh()
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '刷新快照失败', false)
      } finally {
        busy.value.refresh = false
      }
    }
    const selectedShow = computed(() => {
      if (selectedSid.value === null || !snapshot.value) return null
      return (snapshot.value.shows || []).find((s) => String(s.sid) === String(selectedSid.value)) || null
    })
    // 2.4.47（老板 19:28/19:29）：详情返回回到点击前位置（全局所有入口一致，
    // 含订阅中心海报墙/候选表/记录卡片），不再回订阅中心顶部。
    // 进详情前记滚动位置（window 与实际滚动容器都记），返回时恢复；
    // 列表重渲染高度变化时多次重试对齐。
    let savedScroll = null
    function captureScroll() {
      const els = []
      document.querySelectorAll('*').forEach((el) => {
        if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight + 4) els.push(el)
      })
      savedScroll = { y: window.scrollY || 0, els: els.map((el) => ({ el, top: el.scrollTop })) }
    }
    function restoreScroll() {
      if (!savedScroll) return
      const { y, els } = savedScroll
      const apply = () => {
        window.scrollTo({ top: y })
        els.forEach(({ el, top }) => { if (el.isConnected) el.scrollTop = top })
      }
      apply()
      ;[50, 150, 350, 700].forEach((ms) => setTimeout(apply, ms))
    }
    async function goDetail(sid) {
      captureScroll()
      selectedSid.value = sid
      try {
        await mptApi.post('/select_show', { subscribe_id: String(sid) })
      } catch {
      }
      window.scrollTo({ top: 0 })
    }
    async function goOverview() {
      selectedSid.value = null
      try {
        await mptApi.post('/select_show', { subscribe_id: '' })
      } catch {
      }
      setTimeout(restoreScroll, 80)
    }
    function onProtectChange(list) {
      if (snapshot.value && Array.isArray(list)) {
        snapshot.value = { ...snapshot.value, wash_protected: list }
      }
    }
    const totals = computed(() => snapshot.value?.totals || {})
    const shows = computed(() => snapshot.value?.shows || [])
    const activeShows = computed(() => shows.value.filter((b) => b.state === 'R'))
    const pausedShows = computed(() => shows.value.filter((b) => b.state !== 'R'))
    const actRangeEps = computed(() => Number(totals.value.active_range_eps ?? activeShows.value.reduce((s, b) => s + Number(b.range_eps || 0), 0)))
    const actHaveEps = computed(() => Number(totals.value.active_have_eps ?? activeShows.value.reduce((s, b) => s + Number(b.have_eps || 0), 0)))
    const actMissEps = computed(() => Number(totals.value.active_missing_eps ?? activeShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0)))
    const actMissSubs = computed(() => Number(totals.value.active_missing_subs ?? activeShows.value.filter((b) => Number(b.missing_eps || 0) > 0).length))
    const actUnairedEps = computed(() => Number(totals.value.active_unaired_eps ?? activeShows.value.reduce((s, b) => s + Number(b.unaired_eps || 0), 0)))
    const pausedMissEps = computed(() => Number(totals.value.paused_missing_eps ?? pausedShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0)))
    const actPct = computed(
      () => actRangeEps.value > 0 ? Math.max(0, Math.min(actMissEps.value > 0 ? 99 : 100, Math.floor(actHaveEps.value * 100 / actRangeEps.value))) : 100
    )
    const missSub = computed(() => {
      let s = actMissEps.value ? `${actMissSubs.value} 部有已播缺集` : `${activeShows.value.length} 部已播全部追齐`
      if (actUnairedEps.value) s += ` · 待播 ${actUnairedEps.value} 集`
      if (pausedMissEps.value) s += ` · 非在追缺 ${pausedMissEps.value} 集`
      return s
    })
    const monEn = computed(() => Number(totals.value.monitor_enabled || 0))
    const monTot = computed(() => Number(totals.value.mp_total || totals.value.monitor_total || 0))
    const overdueN = computed(() => Number(totals.value.monitor_overdue || 0))
    const unlN = computed(() => Number(totals.value.unlinked || 0))
    const inFlightTipRows = computed(() => {
      const s = snapshot.value || {}
      const v2 = s.v2_summary || {}
      const bySid = v2.by_sid || {}
      const showBySid = new Map((s.shows || []).map((sh) => [String(sh.sid), sh]))
      const stMap = {
        CLAIMED: '已认领待提交',
        SUBMITTED: '已提交下载/转存',
        DOWNLOADING: '下载中',
        TRANSFERRED: '转存待整理',
        ORGANIZED: '已整理待 Emby 验真',
        VERIFY_WARN: 'Emby 验真超时告警'
      }
      const rows = [
        { key: 'pool', label: '订阅联动', value: `已联 ${Math.max(0, monTot.value - unlN.value)} / ${monTot.value} 部（纯搜索池模式）`, tone: 'ok' }
      ]
      let idx = 0
      for (const [sidKey, list] of Object.entries(bySid)) {
        if (!Array.isArray(list)) continue
        const sh = showBySid.get(String(sidKey)) || {}
        const title = sh.title || `订阅 #${sidKey}`
        for (const c of list) {
          if (!c) continue
          const epTxt = c.season && c.episode ? `S${String(c.season).padStart(2, '0')}E${String(c.episode).padStart(2, '0')}` : (sh.kind === 'movie' ? '电影' : '整部')
          const stTxt = stMap[String(c.state || '')] || String(c.state || '处理中')
          const chTxt = c.channel ? ` · ${c.channel}` : ''
          rows.push({
            key: `if-${idx++}`,
            label: `《${title}》${epTxt}`,
            value: `${stTxt}${chTxt}`,
            tone: String(c.state || '') === 'VERIFY_WARN' ? 'warn' : ''
          })
          if (idx >= 12) break
        }
        if (idx >= 12) break
      }
      if (idx === 0) {
        rows.push({ key: 'empty', label: '在途任务', value: '当前无在途下载或待验真任务' })
      }
      return rows
    })
    const orgToday = computed(() => Number(totals.value.organized_today_eps || 0))
    const trToday = computed(() => Number(totals.value.transferred_today_eps || 0))
    const wbRounds = computed(() => Number(snapshot.value?.writeback_daily?.rounds || 0))
    const wbWritten = computed(() => Number(snapshot.value?.writeback_daily?.written || 0))
    const re0 = computed(() => snapshot.value?.re0_status || {})
    const haven = computed(() => snapshot.value?.hdhaven_status || {})
    const ptsVal = computed(() => {
      const p = re0.value.points
      const h = haven.value.points
      const re0Txt = p !== null && p !== void 0 ? `Re0 ${p}` : 'Re0 未知'
      const havenTxt = h !== null && h !== void 0 ? `栖影 ${h}` : '栖影 未知'
      return `${re0Txt} · ${havenTxt} 分`
    })
    // 2.6.90：积分卡名称暗色、数字提亮（Re0/栖影标签 dim，积分数字 bright）
    const ptsValHtml = computed(() => {
      const p = re0.value.points
      const h = haven.value.points
      const dim = 'color: var(--mpt-text-3); font-size: 15px; font-weight: 600'
      const bright = 'color: var(--mpt-text-1); font-weight: 800'
      const re0Num = p !== null && p !== void 0 ? String(p) : '未知'
      const havenNum = h !== null && h !== void 0 ? String(h) : '未知'
      return `<span style="${dim}">Re0</span> <span style="${bright}">${re0Num}</span> <span style="${dim}">· 栖影</span> <span style="${bright}">${havenNum}</span> <span style="${dim}">分</span>`
    })
    const todaySpent = computed(() => Number(totals.value.today_points_spent || 0))
    const todaySpentSub = computed(() => {
      const by = totals.value.today_points_by_source || {}
      const re0Cap = Number(quickCfg.value.daily_points_cap) || 100
      const havenCap = Number(quickCfg.value.hdhaven_daily_points_cap) || 100
      return `Re0 ${Number(by.re0 || 0)}/${re0Cap} · 栖影 ${Number(by.hdhaven || 0)}/${havenCap} 分（分开记账）`
    })
    const checkedIn = computed(() => re0.value.checked_in_today)
    const signinDays = computed(() => re0.value.signin_days_total)
    // 2.6.90：签到积分按 Re0 / 栖影分开显示（栖影接口暂无签到获分字段，显 — 不编造）
    const chkEarnedTxt = (st) => {
      const earned = st ? st.today_earned_points : null
      if (earned !== null && earned !== void 0) return `+${earned}`
      if (st && st.checked_in_today === true) return '已签到'
      if (st && st.checked_in_today === false) return '未签到'
      return '—'
    }
    const chkVal = computed(() => `Re0 ${chkEarnedTxt(re0.value)} · 栖影 ${chkEarnedTxt(haven.value)}${haven.value && haven.value.today_earned_points !== null && haven.value.today_earned_points !== void 0 ? ' 分' : ''}`)
    const chkValHtml = computed(() => {
      const dim = 'color: var(--mpt-text-3); font-size: 15px; font-weight: 600'
      const bright = 'color: var(--mpt-text-1); font-weight: 800'
      return `<span style="${dim}">Re0</span> <span style="${bright}">${chkEarnedTxt(re0.value)}</span> <span style="${dim}">· 栖影</span> <span style="${bright}">${chkEarnedTxt(haven.value)}</span>${haven.value && haven.value.today_earned_points !== null && haven.value.today_earned_points !== void 0 ? ` <span style="${dim}">分</span>` : ''}`
    })
    const chkIcon = computed(
      () => checkedIn.value === true ? 'mdi-calendar-check-outline' : checkedIn.value === false ? 'mdi-calendar-alert' : 'mdi-calendar-question'
    )
    // 2.6.91：签到副行 Re0/栖影累计天数并排（栖影接口暂无累计天数显 - 不编造）
    const havenSigninDays = computed(() => haven.value.signin_days_total)
    const chkSub = computed(() => `${checkedIn.value === true ? '已签到' : checkedIn.value === false ? '未签到' : '签到状态未知'} · Re0/栖影 累计签到 ${signinDays.value !== null && signinDays.value !== void 0 ? String(signinDays.value) : '-'}/${havenSigninDays.value !== null && havenSigninDays.value !== void 0 ? String(havenSigninDays.value) : '-'} 天`)
    const ttdLiveOk = computed(() => !!re0.value.ok)
    const embyOk = computed(() => !!snapshot.value?.emby_ok)
    const connVal = computed(() => ttdLiveOk.value && embyOk.value ? '连接正常' : ttdLiveOk.value || embyOk.value ? '部分异常' : '连接异常')
    const connIcon = computed(
      () => ttdLiveOk.value && embyOk.value ? 'mdi-lan-connect' : ttdLiveOk.value || embyOk.value ? 'mdi-lan-pending' : 'mdi-lan-disconnect'
    )
    const connAccent = computed(
      () => ttdLiveOk.value && embyOk.value ? 'var(--mpt-green)' : ttdLiveOk.value || embyOk.value ? 'var(--mpt-orange)' : 'var(--mpt-red)'
    )
    const embyReason = computed(() => String(snapshot.value?.emby_error || ''))
    const ttdReason = computed(() => String(snapshot.value?.re0_status?.error || ''))
    const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const connSub = computed(() => {
      const t = ttdLiveOk.value ? '正常' : `异常：${(ttdReason.value || '原因未知').slice(0, 18)}`
      const e = embyOk.value ? '正常' : `异常：${(embyReason.value || '原因未知').slice(0, 18)}`
      return `TTD ${t} · Emby ${e}`
    })
    const connSubHtml = computed(() => {
      const ttdWord = ttdLiveOk.value ? `<span style="color:var(--mpt-green)">正常</span>` : `<span style="color:var(--mpt-red)">异常：${escHtml((ttdReason.value || '原因未知').slice(0, 18))}</span>`
      const embyWord = embyOk.value ? `<span style="color:var(--mpt-green)">正常</span>` : `<span style="color:var(--mpt-red)">异常：${escHtml((embyReason.value || '原因未知').slice(0, 18))}</span>`
      return `TTD ${ttdWord} · Emby ${embyWord}`
    })
    const connSubFull = computed(() => {
      const ttdDetail = ttdLiveOk.value ? 'TTD 正常（HTTP 200）' : `TTD 异常：${ttdReason.value || '原因未知'}`
      const embyDetail = embyOk.value ? 'Emby 正常' : `Emby 异常：${embyReason.value || '原因未知'}`
      return `${ttdDetail} · ${embyDetail}`
    })
    const hdrDotColor = computed(() => connAccent.value)
    const genHhmm = computed(() => {
      const g = snapshot.value?.generated_at || ''
      const m = g.match(/T(\d{2}):(\d{2})/)
      return m ? `${m[1]}:${m[2]}` : ''
    })
    const genDateTime = computed(() => {
      const g = snapshot.value?.generated_at || ''
      const m = g.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
      return m ? `${m[2]}-${m[3]} ${m[4]}:${m[5]}` : '时间未知'
    })
    const snapshotAgeMin = computed(() => {
      const g = snapshot.value?.generated_at || ''
      if (!g) return null
      const t = new Date(g).getTime()
      if (Number.isNaN(t)) return null
      return (Date.now() - t) / 6e4
    })
    const snapshotWarn = computed(() => {
      if (!snapshot.value) return ''
      const parts = []
      if (snapshot.value.ok !== true) parts.push(snapshot.value.partial ? '快照部分失败' : '快照生成失败')
      if (snapshotAgeMin.value !== null && snapshotAgeMin.value > 60) parts.push(`快照已过期 ${Math.floor(snapshotAgeMin.value)} 分钟`)
      return parts.join(' · ')
    })
    // P1-11（a）：切回页面时，若快照已过期（generated_at 超过 SNAP_STALE_MIN 分钟）
    // 才重新加载快照；不轮询、不新增指纹接口。只调 GET /snapshot（读已建好的快照，
    // 不触发后端重建）。loading / snapVisRefreshing / snapPolling 三重 guard 防止
    // 与初始加载、手动刷新重建、重复触发互相干扰；visibilitychange 只在可见切换时
    // 触发一次，重载本身不产生新的 visibility 事件，不会形成刷新循环。
    const SNAP_STALE_MIN = 5
    let snapVisRefreshing = false
    async function onVisChange() {
      if (document.hidden) return
      void loadProgress() // 2.4.90：切回页面立即恢复进度条，不等定时器
      if (loading.value || snapVisRefreshing || snapPolling) return
      const age = snapshotAgeMin.value
      if (snapshot.value && age === null) return
      if (snapshot.value && age !== null && age <= SNAP_STALE_MIN) return
      snapVisRefreshing = true
      try {
        await loadSnapshot()
      } finally {
        snapVisRefreshing = false
      }
    }
    // 2.4.52（老板 22:56）：双作业状态栏——洗版/补全各一栏，标题/进度/暂停继续/副文各自独立。
    const runningProgresses = computed(() => {
      const raw = progressInfo.value?.action_progresses
      const list = Array.isArray(raw) && raw.length ? raw : (progressInfo.value?.action_progress ? [progressInfo.value.action_progress] : [])
      return list
        .filter(p => p && typeof p === 'object' && (p.status === 'running' || p.status === 'paused'))
        .map(p => {
          const action = String(p.action || '操作')
          const current = Number(p.current || 0)
          const total = Number(p.total || 0)
          const message = String(p.message || '')
          const paused = p.status === 'paused'
          const pct = total > 0 ? Math.round(current * 100 / total) : 0
          // 2.4.52（老板 22:54）：自动扫库标题「一键洗版·自动扫库中」，暂停态同口径。
          const title = action === '自动扫库'
            ? (paused ? '一键洗版·自动扫库暂停中' : '一键洗版·自动扫库中')
            : action + (paused ? '暂停中' : '进行中…')
          // 2.4.49（老板 21:57）：暂停后副文改暂停中口径，不再显示「正在扫描」。
          let msg = message || '正在处理，点更新进度'
          if (paused) {
            const t = (message.match(/《([^》]+)》/) || [])[1]
            msg = `${t ? `已暂停在《${t}》` : '已暂停'}（${current}/${total}，${pct}%）· 断点与候选保留`
          }
          return { action, current, total, message, paused, pct, title, msg }
        })
    })
    const runningProgress = computed(() => runningProgresses.value[0] || null)
    // 2.4.48（老板 21:41）：进度区暂停/继续，断点保留候选不丢，补全洗版一致。
    async function togglePause(p) {
      if (!p) p = runningProgress.value
      if (!p) return
      const base = p.action.includes('补全') ? '/gapfill' : '/wash'
      // 2.4.50（老板 22:23）：点击立即乐观更新（按钮/标题/副文即时切换），
      // 后端确认后 loadProgress 对齐，失败回滚并提示。补全洗版一致。
      const prev = progressInfo.value
      pauseOptimistic = { action: p.action, status: p.paused ? 'running' : 'paused', until: Date.now() + 15000 }
      if (prev) {
        const fix = x => String(x?.action || '') === p.action ? { ...x, status: p.paused ? 'running' : 'paused' } : x
        progressInfo.value = {
          ...prev,
          action_progress: prev.action_progress ? fix(prev.action_progress) : prev.action_progress,
          action_progresses: Array.isArray(prev.action_progresses) ? prev.action_progresses.map(fix) : prev.action_progresses
        }
      }
      showNotice(p.paused ? '已继续（从断点续扫）' : '已暂停（断点与候选保留）', p.paused, p.paused ? 'success' : 'warning')
      try {
        await mptApi.post(base + (p.paused ? '_resume' : '_pause'), {})
        await loadProgress()
      } catch (e) {
        pauseOptimistic = null
        progressInfo.value = prev
        showNotice(e instanceof Error ? e.message : '暂停/继续失败', false)
      }
    }
    const bgTaskDefs = [
      { id: 'wash', name: '一键洗版', cycle: '手动', interval: null, api: '/wash_collect', btn: '立即洗版', params: {} },
      { id: 'wash_auto', name: '洗版自动扫库', cycle: '每月', interval: null, api: '/wash_auto_trigger', btn: '立即扫库', params: {} },
      { id: 'gapfill', name: '一键补全', cycle: '手动', interval: null, api: '/gapfill_collect', btn: '立即补全', params: {} },
      { id: 'writeback_now', name: '立即回写', cycle: '手动', interval: null, api: '/confirm_transferred', btn: '立即回写', params: {} },
      { id: 'writeback', name: '回写轮询', cycle: '1 小时', interval: 3600, api: '/confirm_transferred', btn: '立即回写', params: {} },
      { id: 'reconcile', name: '全量对账', cycle: '24 小时', interval: 86400, api: '/reconcile', btn: '立即对账', params: {} },
      { id: 'verify_refresh', name: 'Emby 验真刷新', cycle: '手动', interval: null, api: '/verify_refresh', btn: '立即验真', params: {} },
      { id: 'snapshot', name: '刷新', cycle: '每轮回写', interval: 3600, api: '/refresh_snapshot', btn: '立即刷新', params: {} }
    ]
    const bgTasks = computed(() => bgTaskDefs)
    const runtimeSummary = computed(() => {
      const s = snapshot.value || {}
      const v2 = s.v2_summary || {}
      const totals = s.totals || {}
      const mode = String(v2.gateway_mode || (s.quick_config && s.quick_config.v2_gateway_mode) || 'active')
      const gwMap = { active: ['拦截生效中 (active)', 'var(--mpt-green)'], shadow: ['影子观察 (shadow)', 'var(--mpt-gold)'], off: ['已关闭 (off)', 'var(--mpt-text-3)'] }
      const [gwText, gwColor] = gwMap[mode] || [mode, 'var(--mpt-text-1)']
      const ch = v2.circuit_health || {}
      const openSvcs = Object.entries(ch).filter(([, st]) => st && String(st.state || '').toUpperCase() !== 'CLOSED').map(([k]) => k)
      const cbText = openSvcs.length ? `熔断: ${openSvcs.join(', ')}` : '全部正常 (CLOSED)'
      const cbColor = openSvcs.length ? 'var(--mpt-red)' : 'var(--mpt-green)'
      const inFlight = Number(v2.in_flight_count || 0)
      const warnCnt = Number(v2.verify_warn_count || 0)
      const inFlightText = warnCnt > 0 ? `${inFlight} 条（${warnCnt} 条验真告警）` : `${inFlight} 条`
      const inFlightColor = warnCnt > 0 ? 'var(--mpt-orange)' : (inFlight > 0 ? 'var(--mpt-blue-sub)' : 'var(--mpt-text-1)')
      const spent = Number(totals.today_points_spent || 0)
      const cap = Number(v2.daily_points_cap || (s.quick_config && s.quick_config.daily_points_cap) || 100)
      const ptsText = `${spent} / ${cap} 分`
      const ptsColor = spent >= cap ? 'var(--mpt-red)' : (spent > 0 ? 'var(--mpt-gold)' : 'var(--mpt-text-1)')
      return { gwText, gwColor, cbText, cbColor, inFlightText, inFlightColor, ptsText, ptsColor }
    })
    const runningTaskIds = computed(() => {
      const ids = new Set()
      const map = {
        确认回写: ['writeback', 'writeback_now'],
        全量对账: ['reconcile'],
        一键洗版: ['wash'],
        一键补全缺集: ['gapfill'],
        自动扫库: ['wash_auto'],
        'Emby 验真刷新': ['verify_refresh'],
        刷新快照: ['snapshot']
      }
      for (const p of runningProgresses.value) {
        const list = map[p.action] || []
        for (const id of list) ids.add(id)
      }
      return ids
    })
    let prevRunningMap = new Map()
    watch(
      () => progressInfo.value,
      (val) => {
        if (!val || typeof val !== 'object') return
        const curList = Array.isArray(val.action_progresses) && val.action_progresses.length
          ? val.action_progresses
          : (val.action_progress ? [val.action_progress] : [])
        const nextRunning = new Map()
        for (const p of curList) {
          if (!p || !p.action) continue
          const act = String(p.action)
          const st = String(p.status || '')
          if (st === 'running' || st === 'paused') {
            nextRunning.set(act, p)
          } else if (prevRunningMap.has(act) && (st === 'done' || st === 'error')) {
            const msg = String(p.message || '').trim() || (st === 'done' ? `${act}已完成` : `${act}执行失败`)
            showNotice(msg, st === 'done', st === 'done' ? 'success' : 'error')
            if (st === 'done') loadSnapshot(false)
          }
        }
        prevRunningMap = nextRunning
      }
    )
    // 2.4.26（F-S7）：上海日期/时间走 helpers fmtCstDate/fmtCstHm（与 RecordsCard isTodayRec 同一入口）。
    function fmtBgTime(ts) {
      if (!ts) return '—'
      try {
        const d = new Date(ts * 1e3)
        const today = todayCst()
        const ds = fmtCstDate(d)
        const hm = fmtCstHm(d)
        if (ds === today) return hm
        return `${ds.slice(5, 7)}-${ds.slice(8, 10)} ${hm}`
      } catch {
        return '—'
      }
    }
    function bgRec(id) {
      if (id === 'writeback_now') id = 'writeback'
      const ts = progressInfo.value?.task_status
      if (ts && typeof ts === 'object') {
        const rec = ts[id]
        if (rec && typeof rec === 'object') return rec
      }
      return null
    }
    function bgStatus(id) {
      if (id === 'wash_auto') {
        const aw = progressInfo.value?.wash_auto
        if (aw && aw.enabled === false) return { text: '已关闭', cls: 'text-center text-no-wrap', style: 'color: var(--mpt-text-3);', err: '' }
        if (aw && aw.status === 'running') return { text: '运行中', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-blue);', err: '' }
        if (aw && aw.status === 'paused') return { text: '让路暂停', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-gold);', err: String(aw.pause_reason || '') }
        if (aw && aw.status === 'waiting') return { text: '待下轮', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-blue-sub);', err: '' }
      }
      const rec = bgRec(id)
      const lastResult = rec?.result ? String(rec.result) : ''
      const lastErr = rec?.error ? String(rec.error) : ''
      if (runningTaskIds.value.has(id)) return { text: '运行中', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-blue);', err: '' }
      if (lastResult === 'ok') return { text: '正常', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-green);', err: lastErr }
      if (lastResult === 'error') return { text: '异常', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-red);', err: lastErr }
      return { text: '未运行', cls: 'text-center text-no-wrap', style: 'color: var(--mpt-text-3);', err: '' }
    }
    function bgLast(t) {
      const rec = bgRec(t.id)
      const last = rec?.last_at ? Number(rec.last_at) : null
      return fmtBgTime(last)
    }
    function bgNext(t) {
      if (t.id === 'wash_auto') {
        const aw = progressInfo.value?.wash_auto
        if (aw && aw.next_due_at) return fmtBgTime(Number(aw.next_due_at))
        return '静默时推进'
      }
      const rec = bgRec(t.id)
      const last = rec?.last_at ? Number(rec.last_at) : null
      if (t.interval && last) return fmtBgTime(last + t.interval)
      if (t.id === 'gapfill' || t.id === 'wash' || t.id === 'writeback_now' || t.id === 'verify_refresh') return '手动触发'
      return '—'
    }
    async function runBgTask(t) {
      if (busy.value['bg_' + t.id]) return
      // 2.4.87：立即洗版/补全走主按钮同一入口，处理 confirm_pending
      // 二次确认，不再把「待确认」误报成「已开始」。
      if (t.id === 'wash') return doWash()
      if (t.id === 'gapfill') return doGapfillCollect()
      busy.value['bg_' + t.id] = true
      try {
        const data = await mptApi.post(t.api, t.params)
        if (data?.confirm_pending) {
          showNotice(data.message || `${t.name}需要再次点击确认`, true)
          return
        }
        showNotice(`已开始${t.name}（后台执行），完成后发通知`, true)
        loadProgress()
      } catch (e) {
        showNotice(e instanceof Error ? e.message : `${t.name}失败`, false)
      } finally {
        busy.value['bg_' + t.id] = false
      }
    }
    const v2InFlightN = computed(() => Number(snapshot.value?.v2_summary?.in_flight_count || 0))
    const v2WarnN = computed(() => Number(snapshot.value?.v2_summary?.verify_warn_count || 0))
    const ruleItems = [
      { title: '1. 唯一指挥与防重账本', pts: ['**MpTtdLink** 是统一认领与裁决大脑；TTD 订阅降级为纯搜索发现池（默认停用自动转存），**ttd-toolbox** 负责 Re0 监控并接入 MP 统一认领账本。', '无论免费还是付费、MP 还是网盘，提交前都先经过统一认领账本，从源头杜绝跨渠道重复下载与重复扣分。'], icon: 'mdi-shield-lock-outline', accent: 'var(--mpt-purple)' },
      { title: '2. 免费秒转先行，站点后台洗版', pts: ['缺集时先看网盘 **0 分免费 / 已解锁** 最优源，立即秒转先看；同时 MP 设为待入库(P)不撞车；**整理成功即解除 P 恢复在追(R)**、回写画质并转洗版（不等 Emby 扫到），MP 若有更好免费资源再后台静默升级。', '不设 **1080p** 死门槛，480p/720p 珍稀老片同样自动入库；仅当 MP 存在显著跨档健康热种时才直接走站点。'], icon: 'mdi-flash-outline', accent: 'var(--mpt-blue)' },
      { title: '3. 积分未知按 0 分尝试（硬顶防误扣）', pts: ['Re0 积分字段未知时，默认按 **0 分/免费** 正常尝试选片和洗版，并在转存时强制向 TTD 传 **`max_points=0`** 硬顶。', '真免费直接转存成功；若服务端核对实际需扣分则直接硬拦截，**0 积分误扣**（也可在配置页切回直接跳过）。'], icon: 'mdi-shield-check-outline', accent: 'var(--mpt-green)' },
      { title: '4. 付费兜底与预算硬顶', pts: ['花积分只为解决「有没有」：仅在真正缺集、无免费网盘且 MP 无源（或下载超时失败）时触发。', '单集上限默认 **10 分**、全系统共享日上限默认 **100 分**（均可自定义）；新播 2 小时内剧集默认先观望 **35 分钟** 等免费源，付费选片支持 **省分优先 / 均衡 / 画质优先** 三档。'], icon: 'mdi-coins', accent: 'var(--mpt-gold)' },
      { title: '5. 洗版铁律：零积分 + 三尺合一', pts: ['任何已有资源的升级/洗版 **强制 0 积分**，绝不花积分买升级；自动扫库只产候选，绝不未经确认自动执行。', '唯一主尺用 MP 规则组顺序（去除站内促销假象），副尺按 **片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小** 严格比对（来源只比到 WEB-DL，未识别等同 WEB-DL）。'], icon: 'mdi-swap-horizontal-bold', accent: 'var(--mpt-pink)' },
      { title: '6. 只升不降 · 同规格体积门槛可自定', pts: ['升分辨率、升片源、升杜比视界/HDR、补中字/特效字幕 **不卡体积差**，绝不误杀补字幕或升画质。', '分辨率/片源/HDR/中字全一致的同规格换压制组，须体积大出 **≥ 自定义阈值（默认 20%）** 才允许洗版，拒绝微弱差异来回折腾。'], icon: 'mdi-scale-balance', accent: 'var(--mpt-purple)' },
      { title: '7. Emby 实查才算真入库', pts: ['下载/转存成功 ≠ 整理成功 ≠ 真入库；一律以 **Emby 实时 MediaSource 识别结果** 为唯一真入库标准。', '整理成功即解除待定(P)恢复在追(R)并回写进洗版，不等 Emby 扫到；115 实文件整理后自动先刷 **CD2 目录缓存**，再延迟 60 秒 / 900 秒精准通知 Emby 扫单库，Emby 未扫到时 **20 分钟内标待 Emby 验真**，超 20 分钟仍未入库挂出 **入库告警** 并支持一键重刷验真。'], icon: 'mdi-check-decagram-outline', accent: 'var(--mpt-green)' },
      { title: '8. 最初来源 + 最终状态 · 中间阶段按需展开', pts: ['同一文件默认只显示 **1 行：最初来源 + 最终状态**（已入库·本地/115/STRM），不是每条必经的固定流水线；115 整理、分享 STRM 等中间阶段默认隐藏，查看全部/筛选展开/详情页才显示。', '最初来源（如 MP 某站点或 115/Re0）永久锁定，绝不被午夜上云或分享 STRM 覆盖；**双源须验两个不同版本实文件同时真实存在**，同文件演进（实文件→分享 STRM、源已删）不标双源。'], icon: 'mdi-timeline-clock-outline', accent: 'var(--mpt-blue)' },
      { title: '9. 手动暂停最高权 · 不再互相覆盖', pts: ['支持在 MP 订阅页或本控制台剧集详情页一键 **手动暂停(S)**；手动暂停后所有插件与 Re0 全部停手（免费与付费一律阻断），绝不会自动恢复。', '只有 **订阅助手（自用版）** 因全集待播自动触发的 **系统暂停(S)**，才会在开播日自动恢复为 **在追(R)**。'], icon: 'mdi-pause-circle-outline', accent: 'var(--mpt-gold)' },
      { title: '10. 删种冷却与下载耐心兜底', pts: ['手动删种记为 **主动删除**（不算红色失败），并自动对同指纹进入 **7 天冷却期**（可自定义）防反复重下。', 'MP 站点下载享动态耐心监控：**3 小时死种** 自动切换兜底，**活种慢速** 最多宽限 **48 小时** 不误杀。', '转存 **失败 3 次或 2 小时超时**（含未识别）解除待定(P)恢复在追(R)；**SAP 3 小时孤儿待定**兜底防永久卡 P；近 **48 小时整理失败**且 Emby 确认未入库才回收释放重补。'], icon: 'mdi-timer-sand', accent: 'var(--mpt-green)' },
      { title: '11. 渠道与来源划分（2.6.44 定稿）', pts: ['渠道只认最初获取证据：**MP搜索 / MP-RSS / TTD搜索 / 频道监控 / 手动链接 / 115网盘**，后续传 115 与分享整理只是阶段、不覆盖渠道；来源简化「渠道 · 详情」（MP-RSS · 观众/TTD搜索 · Re0/频道监控 · Re0，渠道看触发行为不看归属），MP 无触发证据只显 MP-PT/站点。', '状态筛选无「扣分」，扣分经 TTD搜索 来源末位「扣积分」查找；验真 20 分钟展示、60 分钟 VERIFY_WARN 告警。'], icon: 'mdi-source-branch', accent: 'var(--mpt-blue)' }
    ]
    const richSpans = (text, accent) => {
      const out = []
      text.split('**').forEach((seg, i) => {
        if (!seg) return
        if (i % 2 === 1) {
          out.push(createElementVNode('span', { style: { 'font-weight': '700', color: accent } }, seg))
        } else {
          out.push(createTextVNode(seg))
        }
      })
      return out
    }
    const flowDiagrams = [
      { title: '新订阅创建与首次入库（三层漏斗）', sub: '电影 / 剧集通用', desc: '从新建订阅到 Emby 真入库的全自动闭环', icon: 'mdi-rocket-launch-outline', accent: 'var(--mpt-blue)', steps: [
        { t: 'MP 创建订阅 & 同步白名单', d: 'MP 是唯一订阅源；**同步挂 45 秒首轮探源锁**（MP 首轮命中 PT 最多等 25 秒，超时暂缓 PT、补全结束交回重搜，防 MP 抢跑撞车）；立即单向同步至 TTD 纯搜索发现池（默认停用自动转存），电影/剧集分键隔离。', time: '⏱ **立即**', tag: 'MP 源头' },
        { t: 'Emby 实查缺集 & 统一认领', d: '以 Emby 在库为唯一基准算出真实已播缺集；提交前原子写入统一认领账本防重。', time: '⏱ 先验库再选片', tag: '防重账本' },
        { t: '第 1 层：网盘 0 分免费最优秒转', d: '含 115 免费 / Re0 免费 / 已解锁 0 分（积分未知默认按 0 分尝试并服务端 max_points=0 硬顶）；秒转期间 MP 置 **待入库(P)** 防撞车；**整理成功即解除 P 恢复在追(R)** 并回写转洗版（不等 Emby 扫到），由 MP 免费升级。', time: '⏱ 秒级转存先看', tag: '0 分优先' },
        { t: '第 2 层：MP 免费站点下载', d: '无网盘免费源（或 MP 有跨档快热种）时走 MP 免费站点；动态耐心监控：**3 小时死种**切兜底，**活种慢速**宽限至 **48 小时**。', time: '⏱ 免费高画质', tag: 'MP 站点' },
        { t: '第 3 层：Re0 付费性价比兜底', d: '仅在真缺 + 无免费 + MP 无源/超时时触发；新播集先观望 **35 分钟**；按 **省分/均衡/画质** 三档与单集/日上限原子预留预算。', time: '⏱ 单集 ≤10 分', tag: '付费兜底' },
        { t: 'CD2 刷新 + Emby 验真', d: '整理成功已解除待定并回写；再刷 CD2 目录缓存，延迟 60s/900s 精准通知 Emby 扫库；Emby 未扫到时 20 分钟内标 **待 Emby 验真**（展示窗）、整理超 60 分钟转 **VERIFY_WARN** 告警，实查识别后发 **真入库** 通知。', time: '⏱ 20 分钟未扫到自动告警', tag: 'Emby 验真' }
      ] },
      { title: '日常追更与多渠道防重', sub: '实时推送 + 定时补漏', desc: '新集播出后 MP、Re0 频道与定时补搜协同不撞车', icon: 'mdi-sync', accent: 'var(--mpt-green)', steps: [
        { t: '新集开播进入追更范围', d: '系统暂停(S) 的待播剧由 **订阅助手（自用版）** 到开播日自动恢复 **在追(R)**；手动暂停(S) 绝不自动恢复。', time: '⏱ 开播自动唤醒', tag: '状态控制' },
        { t: '多渠道发现资源，统一过认领门控', d: '', cols: [
          { label: 'MP 站点监控', text: '进入 ResourceDownload 链式网关校验认领锁与删种冷却。', color: '#c084fc' },
          { label: 'Re0 频道 gate', text: '每 5 分钟拉帖，电影+剧集都认；免费直转（先过统一认领），付费须四条件全满（无已有/无下载/无转存/最先到达）+单集/日预算，待定(P)/暂停(S) 不付费。', color: '#fbbf24' }
        ], note: '谁先抢到统一认领锁谁执行，其余渠道自动避让，零重复扣分。', time: '⏱ 原子互斥', tag: '统一网关' },
        { t: '转存待入库(P) → 整理成功回写', d: '网盘先拿到时 MP 暂置待入库(P)；**整理成功进媒体库即解除 P 恢复在追(R)**、回写画质优先级进洗版，不等 Emby 扫到（未扫到 20 分钟内标待 Emby 验真）。', time: '⏱ 实时同步', tag: '闭环回写' },
        { t: '超时自愈与手动删种冷却', d: '转存失败 3 次或 2 小时超时解除待定释放重选；SAP 3 小时孤儿待定兜底；近 48 小时整理失败且 Emby 未入库才回收；手动删种记为 **主动删除** 并进入 7 天冷却不重复拉取。', time: '⏱ 异常可恢复', tag: '异常自愈' }
      ] }
    ]
    const extraFlowDiagrams = [
      { title: '零分洗版与三尺合一', sub: '自动扫库 + 手动确认', desc: '只升不降、严禁花积分、同规格体积增幅可自定', icon: 'mdi-auto-fix', accent: 'var(--mpt-purple)', steps: [
        { t: '全库静默扫库 / 手动一键洗版', d: '每月一轮静默扫库（忙时自动让路 MP/Emby），新入库插队小扫；只产候选入 PG 表，绝不自动执行。', time: '⏱ 断点持久化', tag: '扫描发现' },
        { t: '三尺合一严格比对', d: '主尺用 MP 规则组（去站内免费促销假象），副尺比片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小。', time: '⏱ 旧实文件 vs 新候选', tag: '统一标尺' },
        { t: '双层升级守卫', d: '升分辨率/片源/杜比视界/补中字不卡体积差；同规格换压制组须体积大出 **≥ 自定义阈值（默认 20%）**，绝不降档、绝不花积分。', time: '⏱ 配置页可自定 %', tag: '硬守卫' },
        { t: '人工筛选与确认执行', d: '候选表支持按跨分辨率 / 杜比视界 / 补中字筛选，确认后走统一认领执行并对照洗版前基线完成 Emby 验真。', time: '⏱ 可单条或批量执行', tag: '人工确认' }
      ] },
      { title: '最初来源 + 最终状态与暂停控制', sub: '中间阶段按需展开', desc: '默认 1 行初源+终态，展开看全阶段，来源永不丢失', icon: 'mdi-timeline-check-outline', accent: 'var(--mpt-gold)', steps: [
        { t: '锁定最初来源（Origin）', d: '认领成功即永久锁定最初来源（MP 站点 / 115 Re0 等），后续上云或生成 STRM 绝不覆盖。', time: '⏱ 永久留痕', tag: '溯源锁定' },
        { t: '默认合并 1 行，展开看阶段', d: '同一文件默认显示 **最初来源 + 最终状态**（已入库·本地/115/STRM），不是固定流水线；115 整理/分享 STRM 中间阶段查看全部/筛选展开/详情页才显示。**双源须验两个不同版本实文件同时真实存在**，同文件演进不标。', time: '⏱ 悬浮看全时间线', tag: '初源+终态' },
        { t: '通用路径前缀自动识别', d: '`.strm` 扩展名全平台自动识别，本地/网盘/STRM 路径前缀均可在插件配置页自由定制，零硬编码。', time: '⏱ 开箱即用', tag: '开源通用' },
        { t: '手动暂停(S) 最高优先级', d: 'MP 订阅页或本页详情顶栏均可一键 **暂停/恢复订阅**；手动暂停同时阻断免费与付费，且系统绝不自动恢复。', time: '⏱ 边界清晰', tag: '控制权' }
      ] }
    ]
    // 联动规则条数（2.4.45 用户定图片计入）：文字规则 + 流程图（电影/电视剧 2 张
    // + 新增 4 张）。2.4.48 新增自动扫库文字条目：15 + 6 = 21 条。
    // 后端 JSON 备份 render 同步同一口径（len(rule_items) + 6）。
    const ruleTotal = computed(() => ruleItems.length + flowDiagrams.length + extraFlowDiagrams.length + (architectureFlows.value.length || 3) + (labelingFlows.value.length || 3)) + 3
    // 备份里 flowCard / flowStepCard / flowGridAligned 定义在 render 函数内；
    // 此处移到 setup 内，用 h()/createElementVNode 实现，经 VNodes 组件在模板里渲染。
    const flowPalette = [
      { bg: 'rgba(167,139,250,0.12)', border: 'rgba(167,139,250,0.45)', solid: '#a78bfa' },
      { bg: 'rgba(251,191,36,0.10)', border: 'rgba(251,191,36,0.45)', solid: '#fbbf24' },
      { bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.45)', solid: '#60a5fa' },
      { bg: 'rgba(244,114,182,0.12)', border: 'rgba(244,114,182,0.45)', solid: '#f472b6' }
    ]
    function flowStepCard(s, i) {
      const c = flowPalette[i % 4]
      const kids = [
        createElementVNode('div', { style: { display: 'flex', 'align-items': 'center', 'justify-content': 'space-between' } }, [
          createElementVNode('div', { style: { display: 'flex', 'align-items': 'center', 'min-width': '0' } }, [
            createElementVNode('span', { style: { width: '24px', height: '24px', 'border-radius': '50%', background: c.solid, color: '#1c1c1e', 'font-size': '13px', 'font-weight': '700', display: 'flex', 'align-items': 'center', 'justify-content': 'center', 'flex-shrink': '0', 'margin-right': '8px' } }, String(i + 1)),
            createElementVNode('span', { style: { 'font-size': '15px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, s.t)
          ]),
          createElementVNode('span', { style: { 'font-size': '12px', color: c.solid, border: '1px solid ' + c.solid, 'border-radius': '999px', padding: '2px 8px', 'flex-shrink': '0', 'margin-left': '8px' } }, s.tag)
        ])
      ]
      if (s.d) kids.push(createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '6px' } }, richSpans(s.d, c.solid)))
      // 双/多渠道并列子框（2.4.45）：一行排开等宽，框间可选优先箭头（三档选源）。
      if (s.cols && s.cols.length) {
        const boxes = []
        s.cols.forEach((col, ci) => {
          if (ci > 0 && s.colsArrow) boxes.push(createElementVNode('div', { style: { 'align-self': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'flex-shrink': '0' } }, '→'))
          boxes.push(createElementVNode('div', { style: { flex: '1', 'min-width': '0', background: 'var(--mpt-w-0045)', border: '1px solid ' + col.color, 'border-radius': '10px', padding: '10px 12px' } }, [
            createElementVNode('div', { style: { 'font-size': '13px', 'font-weight': '700', color: col.color } }, col.label),
            createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '4px' } }, richSpans(col.text, col.color))
          ]))
        })
        kids.push(createElementVNode('div', { style: { display: 'flex', gap: '10px', 'margin-top': '8px', 'align-items': 'stretch' } }, boxes))
      }
      if (s.note) kids.push(createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '8px' } }, richSpans(s.note, c.solid)))
      kids.push(createElementVNode('div', { style: { 'font-size': '12px', color: c.solid, 'line-height': '1.6', 'margin-top': '4px' } }, richSpans(s.time, c.solid)))
      return createElementVNode('div', { style: { background: c.bg, border: '1px solid ' + c.border, 'border-radius': '12px', padding: '12px 14px', flex: '1' } }, kids)
    }
    function flowCard(f) {
      const kids = [
        createElementVNode('div', { style: { 'font-size': '16px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, f.title + ' · ' + f.sub),
        createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'margin-top': '2px', 'margin-bottom': '12px' } }, f.desc)
      ]
      f.steps.forEach((s, i) => {
        kids.push(flowStepCard(s, i))
        if (i < f.steps.length - 1) kids.push(createElementVNode('div', { style: { 'text-align': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'line-height': '1.6' } }, '↓'))
      })
      // 步骤卡片复用 flowStepCard（外层多一个 flex:1，在块级上下堆叠布局中无视觉差异，用户 2.4.15 已确认视觉）。
      // 2.4.45：内层卡片改纵向 flex，并列等高时多余高度由步骤框均分（与确认图一致）；
      // 窄屏上下堆叠时卡片高度随内容，flex 分布无视觉差异。
      return h(resolveComponent('v-col'), { key: f.title, class: 'd-flex', cols: '12', md: '6', style: { 'box-sizing': 'border-box' } }, {
        default: () => [
          createElementVNode('div', { class: 'pa-4 rounded-lg', style: { height: '100%', width: '100%', 'box-sizing': 'border-box', display: 'flex', 'flex-direction': 'column', background: 'var(--mpt-w-0025)', border: '1px solid var(--mpt-w-007)' } }, kids)
        ]
      })
    }
    // 桌面端左右对齐版流程图（v2.3.13）：电影/电视剧第 i 步同行等高、箭头对齐；
    // 窄屏（<=960px）仍用 flowCard 上下堆叠（.flow-desk/.flow-mob 切换）。
    function flowGridAligned() {
      const maxSteps = Math.max.apply(null, flowDiagrams.map((f) => f.steps.length))
      const cells = []
      flowDiagrams.forEach((f) => {
        cells.push(createElementVNode('div', { style: { 'padding-bottom': '12px' } }, [
          createElementVNode('div', { style: { 'font-size': '16px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, f.title + ' · ' + f.sub),
          createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'margin-top': '2px' } }, f.desc)
        ]))
      })
      for (let i = 0; i < maxSteps; i++) {
        flowDiagrams.forEach((f) => {
          const s = f.steps[i]
          if (!s) { cells.push(createElementVNode('div', null, null)); return }
          const hasNext = i < f.steps.length - 1
          cells.push(createElementVNode('div', { style: { display: 'flex', 'flex-direction': 'column' } }, [
            flowStepCard(s, i),
            createElementVNode('div', { style: { 'text-align': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'line-height': '1.6', visibility: hasNext ? 'visible' : 'hidden' } }, '↓')
          ]))
        })
      }
      return createElementVNode('div', { class: 'pa-4 rounded-lg', style: { display: 'grid', 'grid-template-columns': '1fr 1fr', gap: '0 12px', background: 'var(--mpt-w-0025)', border: '1px solid var(--mpt-w-007)' } }, cells)
    }

    return {
      mptApi, apiProp, loading, snapshot, snapshotMissing, snapshotLoadFailed, pluginVersion,
      progressLoaded, notice, selectedSid, selectedShow,
      rulesOpen, onRulesToggle, gapfillConfirmPending, washConfirmPending, doCancelWashConfirm, gapfillCardRef, washCardRef, busy, candidatesExpanded, toggleCandidates,
      showNotice, showActionStart, pollSnapshotUntilFresh,
      quickCfg, qcSavingKey, qcProviders, saveQuickCfg, toggleProvider, shareLedgerOpen, shareLedgerLoading, shareLedger, toggleShareLedger,
      doReconcile, doConfirmTransferred, doWash, doTestConnection, doGapfillCollect, doCancelGapfill, doRefreshSnapshot,
      goDetail, goOverview, onProtectChange,
      actRangeEps, actHaveEps, actMissEps, actPct, missSub,
      monEn, monTot, overdueN, unlN, v2InFlightN, v2WarnN, orgToday, trToday, wbRounds, wbWritten, ptsVal, ptsValHtml,
      todaySpent, todaySpentSub, haven, checkedIn, chkVal, chkValHtml, chkIcon, chkSub,
      ttdLiveOk, embyOk, connVal, connIcon, connAccent,
      connSub, connSubHtml, connSubFull, hdrDotColor, genHhmm, genDateTime, snapshotWarn,
      runningProgress, runningProgresses, togglePause,
      bgTasks, runtimeSummary, inFlightTipRows, bgStatus, bgLast, bgNext, runBgTask,
      ruleItems, richSpans, flowDiagrams, extraFlowDiagrams, ruleTotal, flowCard, flowGridAligned, labelingFlows, labelingContract, labelingAreas, architectureFlows, architectureTable
    }
  }
})
</script>

<style>
/* AppPage 全局样式 —— 逐字取自备份 AppPage-v252.css 中未带 scope 的部分
   （css-fragments/global.css：第 1–71 行页面/卡片/标题栏，第 422–650 行日志区与快捷配置；
   设计令牌 :root/dark/light 块已在 styles/theme.css，此处不重复；
   PosterWall / ShowDetail / RecordsCard 各自的全局规则已在各自 .vue 里，此处不重复；
   .rec-reason-full / .mpt-latest-t2 的桌面默认态已在 RecordsCard.vue，此处不重复；
   480px 媒体查询整块取自 data-v-95330a85 片段（原带 [data-v-95330a85] 的 .gapfill-header
   已去 scope 后缀——新构建的 scope 哈希不会复现，写成普通 .gapfill-header 仍只匹配
   GapfillCard 的唯一头部；其余规则本来就是全局的）；
   .flow-desk/.flow-mob 原是联动规则 <details> 里一个 <style> 元素的内容，此处移到全局样式，
   渲染效果相同（本就是全局规则）。 */
/* 一键补全缺集候选表卡片 */
/* 全局共享样式（AppPage & Page 通用） */
.mpttd-page {
  width: 100%;
}
.mpttd-page .v-table td {
  font-variant-numeric: tabular-nums;
}
.plugin-card {
  width: 100%;
  max-width: 100%;
  flex: 1 1 100%;
  border-radius: 14px !important;
  overflow: hidden;
  background: var(--mpt-w-0016) !important;
  border: 1px solid var(--mpt-w-008) !important;
}
.plugin-card > .v-card-title {
  padding: 13px 20px !important;
  min-height: 52px;
  background: var(--mpt-w-0022);
  border-bottom: 1px solid var(--mpt-w-006);
}
.plugin-card > .v-card-text {
  padding: 16px 20px !important;
}
.card-title-icon {
  color: var(--mpt-text-3) !important;
}
.card-title-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--mpt-text-1);
  letter-spacing: 0.01em;
}
.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 20px;
  background: linear-gradient(90deg, rgba(251, 191, 36, 0.08) 0%, var(--mpt-w-002) 55%, rgba(192, 132, 252, 0.05) 100%);
  border-bottom: 1px solid var(--mpt-w-008);
}
.site-logo {
  width: 38px;
  height: 38px;
  background: rgba(251, 191, 36, 0.14);
  border: 1px solid rgba(251, 191, 36, 0.28);
}
.version-badge {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--mpt-w-008);
  color: var(--mpt-text-2c);
  font-weight: 500;
}
.hdr-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
}
.hdr-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.last-status-row {
  background: var(--mpt-w-0024);
  border: 1px solid var(--mpt-w-007);
}
/* 2.4.26（F-S8）：“共 N 集”统一样式（RecordsCard 卡片与 ShowDetail 表格共用），透明度 0.65。 */
.mpt-ep-total {
  opacity: 0.65;
}

/* ---- 运行日志筛选栏（v2.2.75 重排：筛选组在左、操作组在右，不再挤在一起） ---- */
.log-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  padding: 14px 16px;
  border: 1px solid var(--mpt-w-008);
  border-radius: 12px;
  background: var(--mpt-w-0025);
}
.log-filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  flex: 1 1 520px;
  min-width: 0;
}
.log-filter-item { flex: 0 0 auto; }
.log-filter-group .log-filter-select { flex: 3 1 0; min-width: 0; }
.log-filter-group .log-filter-keyword { flex: 4 1 0; min-width: 0; }
.log-filter-actions {
  display: flex;
  align-items: center;
  gap: 18px;
  flex: 0 0 auto;
  margin-left: auto;
}
.log-refresh-btn { min-width: 104px; letter-spacing: 0.02em; }

@media (max-width: 900px) {
  .log-filter-bar { padding: 12px; gap: 12px; }
  .log-filter-group { flex: 1 1 100%; gap: 10px; }
  .log-filter-group .log-filter-select { flex: 1 1 105px; width: auto; max-width: none; }
  .log-filter-group .log-filter-keyword { flex: 1 1 100%; max-width: none; }
  .log-filter-actions { flex: 1 1 100%; justify-content: space-between; margin-left: 0; }
}

/* ---- 运行日志列表（v2.3.19 学 TTD 日志中心：时间 / 来源徽标 / 级别药丸 / 消息） ---- */
.log-list {
  /* 贴底：按视口高度自适应，保证日志卡片一直延伸到页面底部，不留空白 */
  height: calc(100vh - 360px);
  min-height: 660px;
  overflow-y: auto;
  overflow-x: hidden;
  border: 1px solid var(--mpt-w-008);
  border-radius: 10px;
  background: var(--mpt-w-0016);
}
.log-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--mpt-w-006);
  font-size: 13px;
  line-height: 1.6;
}
.log-row:hover { background: var(--mpt-w-005); }

/* 级别标签：描边药丸（学 TTD 日志中心），细边框 + 淡底 */
/* 2.4.15：宽度 60px→68px，WARNING 七个字母左右留白宽松些（全部级别共用，列对齐不变）。 */
.log-lv {
  flex: 0 0 auto;
  width: 68px;
  text-align: center;
  padding: 1px 0;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.7;
  white-space: nowrap;
}
.log-lv-info    { color: #38bdf8; border-color: rgba(56, 189, 248, 0.45); background: rgba(56, 189, 248, 0.07); }
.log-lv-warning { color: #fbbf24; border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.07); }
.log-lv-error,
.log-lv-critical { color: #f87171; border-color: rgba(248, 113, 113, 0.5); background: rgba(248, 113, 113, 0.08); }
.log-lv-debug   { color: #94a3b8; border-color: rgba(148, 163, 184, 0.45); background: rgba(148, 163, 184, 0.07); }
.log-lv-unknown { color: var(--mpt-text-3); border-color: var(--mpt-w-008); background: var(--mpt-w-006); }
/* 浅色模式：级别标签改用深色字，否则浅色字压浅底对比不足 */
html[data-glass-color-scheme="light"] .log-lv-info { color: #0369a1; border-color: rgba(3, 105, 161, 0.4); background: rgba(3, 105, 161, 0.06); }
html[data-glass-color-scheme="light"] .log-lv-warning { color: #92400e; border-color: rgba(180, 83, 9, 0.4); background: rgba(180, 83, 9, 0.06); }
html[data-glass-color-scheme="light"] .log-lv-error,
html[data-glass-color-scheme="light"] .log-lv-critical { color: #b91c1c; border-color: rgba(185, 28, 28, 0.4); background: rgba(185, 28, 28, 0.06); }
html[data-glass-color-scheme="light"] .log-lv-debug { color: #475569; border-color: rgba(71, 85, 105, 0.4); background: rgba(71, 85, 105, 0.06); }

.log-ts  { flex: 0 0 auto; width: 76px; color: var(--mpt-text-3); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
/* 2.4.26（U-S3）：点时间展开完整时间戳时取消 76px 定宽。 */
.log-ts-open { width: auto; }
/* 来源徽标：按模块名哈希取色（学 TTD 日志中心），同名同色 */
/* v2.3.20：来源列定宽 150px（用户 2026-12-10 反馈：徽标宽窄不一，级别和消息对不齐），文字居中，超长省略 */
.log-src { flex: 0 0 150px; width: 150px; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; line-height: 1.7; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.log-src-c0 { color: #c4b5fd; background: rgba(167, 139, 250, 0.15); }
.log-src-c1 { color: #93c5fd; background: rgba(96, 165, 250, 0.15); }
.log-src-c2 { color: #67e8f9; background: rgba(34, 211, 238, 0.13); }
.log-src-c3 { color: #86efac; background: rgba(74, 222, 128, 0.13); }
.log-src-c4 { color: #fcd34d; background: rgba(251, 191, 36, 0.13); }
.log-src-c5 { color: #f9a8d4; background: rgba(244, 114, 182, 0.14); }
.log-src-cx { color: var(--mpt-text-3); background: var(--mpt-w-006); }
html[data-glass-color-scheme="light"] .log-src-c0 { color: #6d28d9; background: rgba(109, 40, 217, 0.1); }
html[data-glass-color-scheme="light"] .log-src-c1 { color: #1d4ed8; background: rgba(29, 78, 216, 0.1); }
html[data-glass-color-scheme="light"] .log-src-c2 { color: #0e7490; background: rgba(14, 116, 144, 0.1); }
html[data-glass-color-scheme="light"] .log-src-c3 { color: #15803d; background: rgba(21, 128, 61, 0.1); }
html[data-glass-color-scheme="light"] .log-src-c4 { color: #a16207; background: rgba(161, 98, 7, 0.1); }
html[data-glass-color-scheme="light"] .log-src-c5 { color: #be185d; background: rgba(190, 24, 93, 0.1); }
/* 消息完整显示：自动换行，不再截断成一行 */
.log-msg { flex: 1 1 auto; min-width: 0; color: var(--mpt-text-1);
           white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; }

@media (max-width: 900px) {
  .log-list { height: auto; min-height: 520px; max-height: 70vh; }
  .log-row { flex-wrap: wrap; gap: 6px 10px; }
  .log-ts { width: auto; }
  .log-src { flex-basis: 120px; width: 120px; }
  .log-msg { flex: 1 1 100%; }
}

/* ---- 快捷配置药丸（v2.2.96 统一四行样式）---- */
.qc-pill {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  font-size: 12.5px !important;
  line-height: 1 !important;
  letter-spacing: 0.02em;
  padding: 7px 15px !important;
  min-width: 0 !important;
  height: auto !important;
  border-radius: 999px !important;
  /* 未选中态 = outlined：透明底、有淡描边、muted 文字，保持低调 */
  border: 1px solid rgba(var(--v-theme-on-surface), 0.28) !important;
  background: transparent !important;
  color: var(--mpt-text-1b) !important;
  font-weight: 400 !important;
  text-transform: none !important;
  cursor: pointer;
  user-select: none;
  opacity: 0.5;
  transition: background-color .16s ease, border-color .16s ease,
              color .16s ease, box-shadow .16s ease, opacity .16s ease;
}
.qc-pill:hover {
  background: rgba(var(--v-theme-on-surface), 0.07) !important;
  opacity: 1;
}
.qc-pill:active {
  transform: scale(0.97);
}
/* v-btn 的 outlined variant 未选中态强制压回浅色（开/关与上限按钮是 v-btn） */
.qc-pill:not(.qc-pill--on) .v-btn__content {
  color: var(--mpt-text-1b) !important;
}
/* 选中态 = outlined：透明底、primary 紫描边、primary 紫字、字重 600（2.4.13，用户要求快捷配置改空心） */
.qc-pill--on {
  border-color: rgb(var(--v-theme-primary)) !important;
  background: transparent !important;
  color: rgb(var(--v-theme-primary)) !important;
  font-weight: 600 !important;
  opacity: 1;
  box-shadow: none;
}
.qc-pill--on:hover {
  background: rgba(var(--v-theme-primary), 0.08) !important;
  opacity: 1;
}
.qc-pill--on .v-btn__content {
  color: rgb(var(--v-theme-primary)) !important;
}
.qc-pill--off {
  opacity: 0.3;
  cursor: not-allowed;
}
.qc-pill--off:hover {
  background: transparent !important;
  opacity: 0.3;
}
.qc-note {
  font-size: 12px;
  line-height: 1.6;
  color: rgb(var(--v-theme-on-surface));
  opacity: 0.55;
  margin-top: 12px;
}

/* 只读药丸（TTD 侧值，不可点）：底色/描边与 outlined 未选中态对齐 */
.qc-pill--ro {
  border-color: rgba(var(--v-theme-on-surface), 0.28) !important;
  background: transparent !important;
  color: rgb(var(--v-theme-on-surface)) !important;
  font-weight: 600 !important;
  cursor: default !important;
}
.qc-pill--ro:hover {
  background: transparent !important;
}

/* ---- 快捷配置表格（v2.2.99：改用与右侧后台任务完全相同的 Vuetify v-table；行高/底色/表头/分隔线由框架统一，旧原生表格规则已删除）---- */
/* 左表 v-table 单元格内容样式（字号/颜色/不换行）；行高、内边距、底色、表头样式由 v-table（density="compact"）提供，与右侧一致 */
/* 2.4.63（老板 01:19-01:21）：快捷配置表不横滚；说明短句右对齐、悬浮看详情，
   可选项在列内换行，右边不再参差或截断。 */
.qc-vtable .v-table__wrapper { overflow-x: hidden !important; }
.qc-vtable table { width: 100%; min-width: 0; table-layout: fixed; }
.qc-td-name { font-weight: 400; white-space: nowrap; color: var(--mpt-text-1b); }
.qc-td-opts { white-space: normal; }
.qc-td-opts--single { white-space: nowrap; }
.qc-td-opts--single > * { margin: 2px 4px 2px 0; }
.qc-td-opts--single .qc-pill { padding: 4px 8px !important; font-size: 12.5px !important; }
.qc-td-opts > * { margin: 2px 6px 2px 0; vertical-align: middle; }
.qc-td-opts > *:last-child { margin-right: 0; }
.qc-vtable th:nth-child(3), .qc-vtable td:nth-child(3) { width: 168px; }
.qc-td-note { width: 168px; max-width: 168px; box-sizing: border-box; overflow: hidden; padding: 0 20px 0 6px !important; text-align: right !important; font-size: 12px; opacity: 0.58; white-space: nowrap; }
.qc-td-note > span { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
.bg-runtime-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.bg-runtime-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--mpt-w-0025);
  border: 1px solid var(--mpt-w-007);
  font-size: 12.5px;
}
.bg-runtime-lab { color: var(--mpt-text-3); white-space: nowrap; }
.bg-runtime-val { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* 2.4.26（U-S6）：浅色下说明文字透明度提到 0.65（对比度约 3.4:1 → 达标）；深色下 0.5 白字等效已够，不动。 */
html[data-glass-color-scheme="light"] .qc-note,
html[data-glass-color-scheme="light"] .qc-td-note {
  opacity: 0.65;
}
/* 表格内药丸：字号与单元格一致 14px */
.qc-vtable .qc-pill {
  font-size: 13.5px !important;
  padding: 5px 11px !important;
  min-height: 28px;
}
.qc-vtable .qc-pill--ro { font-size: 14px !important; }

/* ---- 窄屏双标签默认态（桌面）：原因只显示短版，「最新记录（续）」不变 ---- */

@media (max-width: 480px) {
  /* --- 卡片留白收窄，给表格多留一点宽度 --- */
  .plugin-card > .v-card-text { padding: 12px 14px !important; }
  .site-header { padding: 12px 16px; gap: 10px; }
  .gapfill-header { padding: 12px 14px !important; }

  /* --- 触点尺寸：small 提到 36px、x-small 提到 32px（HIG 方向） --- */
  .mpttd-page .v-btn--size-small { min-height: 36px; }
  /* 2.4.26（U-S8）：顶栏主按钮手机端提到 40px（后出规则，同特异度覆盖上一条的 36px）。 */
  .site-header .v-btn--size-small { min-height: 40px; }
  .mpttd-page .v-btn--size-x-small { min-height: 32px; height: auto !important; }
  .gapfill-table td button:not(.v-btn) { display: inline-flex; align-items: center; min-height: 32px; padding: 4px 10px !important; }
  .qc-pill { min-height: 36px; }
  .qc-vtable .qc-pill { min-height: 36px; }
  .qc-td-opts--single { white-space: normal; }
  .bg-runtime-grid { grid-template-columns: 1fr; }

  /* --- 转存记录总表：表定宽 640px 横向滚动，时间列定宽 96px（MM-DD HH:mm 不截断） --- */
  .rec-table table { min-width: 640px; }
  .rec-table:not(.rec-table-main) th:nth-child(2),
  .rec-table-main th:nth-child(1) { width: 96px !important; }
  /* --- 总表另：无 ID 列，表放宽到 680px，原因列至少 160px（全文约 4 行读完） --- */
  .rec-table-main table { min-width: 680px; }
  .rec-table-main th:nth-child(7) { min-width: 160px; }

  /* --- 候选表（fixed 布局）：表定宽 600px 横向滚动，96px 选择按钮不再被夹 --- */
  .gapfill-table table { min-width: 600px; }
  /* --- 候选表汇总：改 2 列堆叠 --- */
  .gapfill-summary { grid-template-columns: 1fr 1fr !important; gap: 4px 12px; }
  .gapfill-summary > div { font-size: 13px !important; }

  /* --- 未联动清单：表定宽 600px 横向滚动 --- */
  .unlinked-table { overflow-x: auto; }
  .unlinked-table table { min-width: 600px; }

  /* --- 后台任务表：实测自然宽度已够用（476px，周期/操作列均完整），不设 min-width 避免多滚 --- */

  /* --- 快捷配置表：隐藏说明列，可选项药丸允许换行 --- */
  .qc-vtable th:nth-child(3), .qc-vtable td:nth-child(3) { display: none; }
  .qc-vtable .qc-td-opts { white-space: normal; }

  /* --- 原因全文：窄屏显示完整原因（短版隐藏），居中换行 --- */
  .rec-reason-short { display: none; }
  .rec-reason-full { display: inline; white-space: pre-line; overflow-wrap: break-word; }
  .rec-table td.rec-reason-td { text-align: center; }

  /* --- 「最新记录（续）」窄屏改「最新记录 2/2」 --- */
  .mpt-latest-t1 { display: none; }
  .mpt-latest-t2 { display: inline; }
}

.flow-desk { display: block; }
.mpt-flow-svg { width: 100%; overflow-x: auto; }
.mpt-flow-svg svg { width: 100%; height: auto; display: block; }
.flow-mob { display: none; }
@media (max-width: 960px) {
  .flow-desk { display: none; }
  .flow-mob { display: block; }
}
</style>
