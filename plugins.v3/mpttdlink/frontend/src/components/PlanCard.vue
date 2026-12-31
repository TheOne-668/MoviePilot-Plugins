<!-- PlanCard 2.4.43：逐剧双方案候选表（计划一键补全 / 一键洗版共用）。
     一部剧一行，缺少的资源列剧名+共N集徽标（悬浮只挂徽标），MP/TTD 列方案摘要
     可展开资源明细，选 MP 方案/TTD 方案/跳过整剧一个决定，推荐方案高亮。 -->
<template>
  <v-card v-if="loading || loadFailed || plans.length > 0 || notice || autoActive || (mode === 'wash' && protectedList.length > 0)" class="mb-4 gapfill-card" :class="`plan-card-${mode}`">
    <v-card-title class="d-flex align-center ga-2 gapfill-header"
      :style="{ 'border-bottom': !collapsed ? '1px solid var(--mpt-w-006)' : undefined }"
      :title="collapsed ? '点击展开候选表' : '点击合上候选表'" @click="collapsed = !collapsed">
      <v-icon size="18" color="var(--mpt-green)">{{ mode === 'wash' ? 'mdi-auto-fix' : 'mdi-playlist-check' }}</v-icon>
      <span style="color: var(--mpt-green); font-size: 14px">{{ collapsed ? '▸' : '▾' }}</span>
      <span class="gapfill-title">{{ mode === 'wash' ? '一键洗版候选表' : '一键补全缺集候选表' }}</span>
      <span v-if="plans.length > 0" style="font-size: 13px; color: var(--mpt-text-3); font-weight: 400; font-variant-numeric: tabular-nums">（共 {{ plans.length }} 部）</span>
      <v-chip v-if="mode === 'gapfill' && plans.length > 0" size="x-small" variant="tonal" color="success" class="ml-1">免费可补 {{ gapfillFreeCount }} 部</v-chip>
      <v-chip v-if="mode === 'gapfill' && gapfillPaidCount > 0" size="x-small" variant="tonal" color="warning">需付费 {{ gapfillPaidCount }} 部</v-chip>
      <v-chip v-if="mode === 'wash' && plans.length > 0" size="x-small" variant="tonal" color="primary" class="ml-1">可洗版 {{ washableCount }} 部</v-chip>
      <v-spacer />
      <v-chip v-if="mode === 'wash' && protectedList.length" size="small" variant="tonal" color="success" prepend-icon="mdi-shield-check" title="已开启洗版保护的资源数，展开候选表可查看/取消">洗版保护 {{ protectedList.length }} 部</v-chip>
      <!-- Phase 2C：补全表与洗版表标题行统一提供搜索框 -->
      <v-text-field v-if="plans.length > 0" v-model="searchQuery" class="plan-search" density="compact" variant="outlined" hide-details clearable prepend-inner-icon="mdi-magnify" placeholder="搜索剧名" @click.stop @keydown.stop @update:model-value="visibleCount = 30" />
    </v-card-title>
    <div v-if="execProgress.running" style="padding: 10px 20px 0">
      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--mpt-text-2); margin-bottom: 6px">
        <span>{{ execProgress.message || '正在执行…' }}</span>
        <span style="color: var(--mpt-text-3)">{{ execProgress.current }} / {{ execProgress.total }} 部</span>
      </div>
      <v-progress-linear :model-value="execProgress.total > 0 ? Math.round(execProgress.current * 100 / execProgress.total) : 0" color="var(--mpt-green)" :height="6" rounded />
    </div>
    <div v-else-if="execProgress.doneText" style="padding: 10px 20px 0; font-size: 13px; color: var(--mpt-green)">{{ execProgress.doneText }}</div>
    <template v-if="!collapsed">
      <v-card-text style="padding: 16px 20px 0">
        <v-alert v-if="notice" :type="notice.type" variant="tonal" density="compact" closable class="mb-3" @click:close="notice = null">{{ notice.text }}</v-alert>
        <v-alert v-if="mode === 'wash' && metaText" type="info" variant="tonal" density="compact" class="mb-3">{{ metaText }}</v-alert>
        <template v-if="loading && plans.length === 0 && !loadedOnce">
          <v-progress-linear indeterminate color="primary" class="mb-3" />
          <div class="text-caption text-medium-emphasis">正在加载候选表…</div>
        </template>
        <template v-else-if="loadFailed">
          <v-alert type="warning" variant="tonal" density="compact" class="mb-3">候选表加载失败，请点“重新加载”重试。</v-alert>
          <v-btn color="primary" variant="outlined" size="small" @click="load">重新加载</v-btn>
        </template>
        <template v-else>
          <!-- 2.4.79（老板 06:48）：筛选胶囊颜色随洗版排除开关：快捷设置对应标签未选择=白框白字，选择了=紫色；当前筛选选中仍实心紫。 -->
          <!-- 2.4.64（老板 01:22）：筛选与批量选择排一排；删已排除说明。
               全部含已排除类别、默认跳过，各标签可单独筛选查看。 -->
          <div v-if="mode === 'wash' || plans.length > 0" class="plan-toolbar">
            <template v-if="mode === 'wash'">
              <span class="plan-toolbar-label" style="flex-shrink: 0; width: 52px">筛选：</span>
              <!-- 2.4.90（老板 14:35）：切换为全部可洗版后胶囊绿色，区分全部候选紫色。 -->
              <v-btn size="x-small" rounded="lg" :variant="(washFilter === 'all' || washFilter === 'washable') ? 'elevated' : 'outlined'" :color="washFilter === 'washable' ? 'success' : (washFilter === 'all' ? 'primary' : undefined)" :style="washFilter === 'washable' ? 'background: #16a34a; color: #fff' : ''" @click.stop="toggleAllWashFilter" :title="washFilter === 'washable' ? '全部可洗版：已隐藏洗版排除项；再点切回全部候选' : '全部候选含已开启洗版排除的 ISO/原盘/情色/洗版保护/无信息STRM，排除项默认选择跳过、不直接参与洗版，手动改选 MP/TTD 后才参与；再点切换为全部可洗版（隐藏排除项）'">{{ washFilter === 'washable' ? `全部可洗版（${washableCount} 部）` : `全部候选（${plans.length} 部）` }}</v-btn>
              <v-btn size="x-small" rounded="lg" :class="['filter-pill', washFilter === 'iso' ? '' : (washExcludes.iso ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]" :variant="washFilter === 'iso' ? 'elevated' : 'outlined'" :color="washFilter === 'iso' ? 'primary' : undefined" title="现有文件为 ISO 的资源" @click.stop="setWashFilter('iso')">ISO（{{ tagCount('iso') }} 部）</v-btn>
              <v-btn size="x-small" rounded="lg" :class="['filter-pill', washFilter === 'bdmv' ? '' : (washExcludes.bdmv ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]" :variant="washFilter === 'bdmv' ? 'elevated' : 'outlined'" :color="washFilter === 'bdmv' ? 'primary' : undefined" title="原盘 BDMV 资源" @click.stop="setWashFilter('bdmv')">原盘（{{ tagCount('bdmv') }} 部）</v-btn>
              <v-btn size="x-small" rounded="lg" :class="['filter-pill', washFilter === 'sensitive' ? '' : (washExcludes.sensitive ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]" :variant="washFilter === 'sensitive' ? 'elevated' : 'outlined'" :color="washFilter === 'sensitive' ? 'primary' : undefined" title="情色资源（按 tmdb_id 查 TMDB 类型判定：adult/softcore/关键词/成人分级，不按库名）（纳入扫描产候选，全部列表显示、默认跳过）" @click.stop="setWashFilter('sensitive')">情色（{{ tagCount('sensitive') }} 部）</v-btn>
              <v-btn size="x-small" rounded="lg" :class="['filter-pill', washFilter === 'wash_protect' ? '' : (washExcludes.wash_protect ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]" :variant="washFilter === 'wash_protect' ? 'elevated' : 'outlined'" :color="washFilter === 'wash_protect' ? 'primary' : undefined" prepend-icon="mdi-shield-outline" title="点了洗版保护的资源，可在此查看/取消" @click.stop="setWashFilter('wash_protect')">洗版保护（{{ tagCount('wash_protect') }} 部）</v-btn>
              <v-btn size="x-small" rounded="lg" :class="['filter-pill', washFilter === 'strm_no_info' ? '' : (washExcludes.strm_no_info ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]" :variant="washFilter === 'strm_no_info' ? 'elevated' : 'outlined'" :color="washFilter === 'strm_no_info' ? 'primary' : undefined" title="信息缺失的 STRM 资源" @click.stop="setWashFilter('strm_no_info')">无信息STRM（{{ tagCount('strm_no_info') }} 部）</v-btn>
            </template>
            <template v-else-if="plans.length > 0">
              <span class="plan-toolbar-label" style="flex-shrink: 0; width: 52px">快筛：</span>
              <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === '' ? 'elevated' : 'outlined'" :color="quickFilter === '' ? 'primary' : undefined" @click.stop="setQuickFilter('')">全部（{{ plans.length }}）</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'free' ? 'elevated' : 'outlined'" :color="quickFilter === 'free' ? 'success' : undefined" @click.stop="setQuickFilter('free')">免费可补（{{ gapfillFreeCount }}）</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'paid' ? 'elevated' : 'outlined'" :color="quickFilter === 'paid' ? 'warning' : undefined" @click.stop="setQuickFilter('paid')">需付费补缺（{{ gapfillPaidCount }}）</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'none' ? 'elevated' : 'outlined'" :color="quickFilter === 'none' ? 'secondary' : undefined" @click.stop="setQuickFilter('none')">暂无匹配（{{ gapfillNoneCount }}）</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'running' ? 'elevated' : 'outlined'" :color="quickFilter === 'running' ? 'info' : undefined" @click.stop="setQuickFilter('running')">仅在追(R)（{{ runningSubCount }}）</v-btn>
            </template>
            <span v-if="plans.length > 0" class="plan-toolbar-divider"></span>
            <template v-if="plans.length > 0">
              <span class="plan-toolbar-label">批量选择（{{ filterActive ? '当前筛选' : '全部' }} {{ filteredPlans.length }} 部）：</span>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('mp')" :disabled="bulkBusy" @click.stop="bulkChoice('mp')">全选 MP</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('ttd')" :disabled="bulkBusy" @click.stop="bulkChoice('ttd')">全选 TTD</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('free')" :disabled="bulkBusy" @click.stop="bulkChoice('free')" title="TTD 免费的选 TTD，其余有 MP 选 MP、没有跳过">只选免费</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('fit')" :disabled="bulkBusy" @click.stop="bulkChoice('fit')" title="所选 TTD 积分控制在剩余每日额度内，超出的改选 MP、没有 MP 跳过">超额度改 MP</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('skip')" :disabled="bulkBusy" @click.stop="bulkChoice('skip')">全跳过</v-btn>
              <v-btn size="x-small" rounded="lg" class="filter-pill" v-bind="bulkBtnProps('recommended')" :disabled="bulkBusy" @click.stop="bulkChoice('recommended')">恢复推荐</v-btn>
              <span v-if="bulkBusy" style="font-size: 12px; color: var(--mpt-text-3)">保存中…</span>
            </template>
          </div>
          <!-- 2.4.72（老板 04:10）：筛选/批量行下面再加一行按媒体库筛选，
               胶囊未选择白色、选中高亮；补全/洗版共用本组件同口径。 -->
          <!-- 2.4.78（老板 06:35）：媒体库行一个库也显示，取消单库隐藏。 -->
          <!-- 2.4.74（老板 04:49）：媒体库两行参考来源行对齐：标签列固定，
               胶囊在 flex-wrap 容器内换行，第二行与首个胶囊左对齐。 -->
          <div v-if="loadedOnce && plans.length === 0 && !loading" class="text-caption text-medium-emphasis py-2">{{ mode === 'wash' ? '暂无洗版候选（自动扫库/手动扫描发现可升级资源后出现在这里）' : '暂无补全候选（收集缺集后出现在这里）' }}</div>
          <div v-if="mode === 'wash' && plans.length > 0" class="plan-toolbar" style="margin-top: -4px">
            <span class="plan-toolbar-label" style="flex-shrink: 0; width: 52px">幅度：</span>
            <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === '' ? 'elevated' : 'outlined'" :color="quickFilter === '' ? 'primary' : undefined" @click.stop="setQuickFilter('')">不限</v-btn>
            <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'up_res' ? 'elevated' : 'outlined'" :color="quickFilter === 'up_res' ? 'success' : undefined" @click.stop="setQuickFilter('up_res')">跨分辨率（{{ washMagCounts.res }}）</v-btn>
            <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'up_dv' ? 'elevated' : 'outlined'" :color="quickFilter === 'up_dv' ? 'purple' : undefined" @click.stop="setQuickFilter('up_dv')">升杜比视界/HDR（{{ washMagCounts.dv }}）</v-btn>
            <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'up_sub' ? 'elevated' : 'outlined'" :color="quickFilter === 'up_sub' ? 'info' : undefined" @click.stop="setQuickFilter('up_sub')">补中字/特效（{{ washMagCounts.sub }}）</v-btn>
            <v-btn size="x-small" rounded="lg" class="filter-pill" :variant="quickFilter === 'running' ? 'elevated' : 'outlined'" :color="quickFilter === 'running' ? 'warning' : undefined" @click.stop="setQuickFilter('running')">仅在追(R)（{{ runningSubCount }}）</v-btn>
          </div>
          <div v-if="plans.length > 0 && libraryOptions.length > 0" class="plan-toolbar lib-toolbar" style="margin-top: -4px">
            <span class="plan-toolbar-label" style="flex-shrink: 0; width: 52px; height: 24px; line-height: 24px">媒体库：</span>
            <!-- 2.4.82（老板 10:23）：全部库移出换行容器，库胶囊第二行左缘对齐第一行首个库胶囊（电视剧(NEW)）位置。 -->
            <v-btn size="x-small" rounded="lg" :variant="libFilter === '' ? 'elevated' : 'outlined'" :color="libFilter === '' ? 'primary' : undefined" :class="libFilter === '' ? 'lib-pill lib-pill--on' : 'lib-pill'" @click.stop="setLibFilter('')">全部库（{{ baseFilteredPlans.length }} 部）</v-btn>
            <div class="d-flex flex-wrap align-center" style="flex: 1 1 auto; min-width: 0; gap: 4px">
              <v-btn v-for="lib in libraryOptions" :key="lib.name" size="x-small" rounded="lg" :variant="libFilter === lib.name ? 'elevated' : 'outlined'" :color="libFilter === lib.name ? 'primary' : undefined" :class="libFilter === lib.name ? 'lib-pill lib-pill--on' : 'lib-pill'" @click.stop="setLibFilter(libFilter === lib.name ? '' : lib.name)">{{ lib.name }}（{{ lib.count }} 部）</v-btn>
            </div>
          </div>
          <div v-if="plans.length > 0" class="gapfill-table-wrap" style="max-height: 600px; overflow-y: auto">
            <v-table density="compact" class="gapfill-table">
              <colgroup><col style="width: 28%" /><col style="width: 25%" /><col style="width: 23%" /><col style="width: 24%" /></colgroup>
              <thead><tr>
                <th class="text-start">{{ mode === 'wash' ? '可洗版的资源' : '缺少的资源' }}</th>
                <th class="text-start">MP 资源</th>
                <th class="text-start">TTD 资源</th>
                <th class="text-center">推荐方式</th>
              </tr></thead>
              <tbody>
                <tr v-if="filteredPlans.length === 0"><td colspan="4" class="text-center text-medium-emphasis py-4">{{ emptyText }}</td></tr>
                <template v-for="plan in visiblePlans" :key="plan.key">
                  <tr>
                    <td>
                      <div style="display: flex; gap: 10px; align-items: flex-start">
                        <!-- 2.4.47（老板 19:28）：只有点击海报才跳详情，标题/整行点击不跳。 -->
                        <img v-if="posterFor(plan)" :src="posterFor(plan)" alt="" loading="lazy" decoding="async" title="点击海报看详情" style="width: 42px; height: 63px; object-fit: cover; border-radius: 6px; flex-shrink: 0; cursor: pointer" @click.stop="openDetail(plan)" @error="$event.target.style.display = 'none'" />
                        <div v-else title="暂无海报，重新扫描后有；点击看详情" style="width: 42px; height: 63px; border-radius: 6px; flex-shrink: 0; background: var(--mpt-w-008); color: var(--mpt-text-3); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; cursor: pointer" @click.stop="openDetail(plan)">{{ String(plan.title || '?').charAt(0) }}</div>
                        <div style="min-width: 0; flex: 1">
                          <div class="gapfill-name-row">
                            <!-- 2.4.47（老板 19:09）：名称完整带年份，长名换行不截断，悬浮标题同样完整。 -->
                            <span class="gapfill-name-text">《{{ fullTitle(plan) }}》<v-tooltip activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 260px"><VNodes :nodes="leftTipNodes(plan)" /></div></v-tooltip></span>
                            <v-chip v-if="plan.kind !== 'movie'" size="x-small" variant="tonal" color="info" class="gapfill-pack-chip" style="margin-right: 20px">共 {{ plan.missing_count }} 集</v-chip>
                            <v-chip v-else size="x-small" variant="tonal" color="secondary" class="gapfill-pack-chip" style="margin-right: 20px">电影</v-chip>
                          </div>
                          <!-- 2.4.47（老板 19:02）：左侧信息恢复旧版样式与密度——旧版左列为
                               海报/剧名/集数行/状态行（状态彩字 · 最新 E{max_aired} · 播出日期）；
                               电影行旧版为「电影 · 未入库」，不再只有「电影」二字。 -->
                          <!-- 2.4.47（老板 19:08/19:09）：现有完整信息悬浮挂在现有画质/对比行，滑到即显。 -->
                          <!-- 2.4.47（老板 19:32）：多季按季分组每季一行（S05 · S05E208-E210 / S06 · S06E01-E03），单季一行。 -->
                          <!-- 2.4.50（老板 22:20）：左侧集数清单过长自动折叠（约3行），展开全部亮色开关，补全洗版一致。 -->
                          <div class="text-caption text-medium-emphasis mt-1" style="word-break: break-word; line-height: 1.6"><span>{{ leftEpsDisplay(plan) }}</span><button v-if="leftEpsLong(plan)" style="background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-left: 6px; cursor: pointer" @click.stop="toggleExpand(plan.key + ':eps')">{{ expanded.has(plan.key + ':eps') ? '收起' : '展开全部' }}</button></div>
                          <div v-if="metaParts(plan)" class="text-caption text-medium-emphasis text-truncate" style="font-size: 12px"><span v-if="metaParts(plan).st" :style="{ color: metaParts(plan).stColor || 'inherit', fontWeight: 600 }">{{ metaParts(plan).st }}</span>{{ metaParts(plan).rest ? (metaParts(plan).st ? ' · ' : '') + metaParts(plan).rest : '' }}</div>
                          <!-- 2.4.47：洗版理由按渠道标明不混拼；悬浮同样挂理由行看现有完整信息。 -->
                          <!-- 2.4.51（老板 22:36）：洗版理由每渠道一行、渠道名着色（MP 紫/TTD 蓝，同渠道色口径），同类理由去重合并，行距分明。 -->
                          <div v-if="mode === 'wash' && washReasonLines(plan).length" style="margin-top: 2px">
                            <!-- 2.4.54（老板 23:36）：理由长集数清单折叠（约3行），展开全部亮色开关，与左侧集数清单同口径。 -->
                            <div v-for="ln in washReasonLines(plan)" :key="ln.ch" class="text-caption text-medium-emphasis" style="font-size: 12px; line-height: 1.7; word-break: break-word"><span :style="{ color: ln.color, fontWeight: 700 }">{{ ln.ch }}：</span>{{ reasonDisplay(plan, ln) }}<button v-if="ln.text.length > 180" style="background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-left: 6px; cursor: pointer" @click.stop="toggleExpand(plan.key + ':reason')">{{ expanded.has(plan.key + ':reason') ? '收起' : '展开全部' }}</button></div>
                          </div>
                          <!-- 2.4.56（老板 00:22）：已整理未入库警示——网盘/PT 已整理好但 Emby 没登记，大概率 Emby 入库故障；默认跳过该剧，老板核查后手动改选。 -->
                          <div v-if="plan.organized_not_in_emby_count" style="margin-top: 4px; padding: 4px 8px; border-radius: 6px; background: rgba(245,158,11,0.14); border: 1px solid rgba(245,158,11,0.45); color: var(--mpt-warn, #f59e0b); font-size: 12px; font-weight: 600; line-height: 1.6; word-break: break-word; display: flex; flex-wrap: wrap; align-items: center; gap: 6px">
                            <span>已整理未入库 · 疑似 Emby 入库故障：已整理 {{ plan.organized_not_in_emby_count }} 集{{ organizedRangesText(plan) }}，Emby 还没登记。已默认跳过。</span>
                            <v-btn size="x-small" variant="outlined" color="warning" rounded="lg" prepend-icon="mdi-refresh" @click.stop="onPlanVerifyRefresh(plan)">再刷 CD2+Emby 验真</v-btn>
                          </div>
                          <div v-if="(plan.notes || []).length" style="margin-top: 2px">
                            <!-- 2.4.68（老板 02:39）：洗版保护药丸放在媒体库那一行，右缘与「共N集」药丸对齐（同 margin-right:20px）。 -->
                            <div v-for="(nt, ni) in plan.notes" :key="ni" class="text-caption text-medium-emphasis" style="font-size: 12px; line-height: 1.7; word-break: break-word; display: flex; align-items: center; gap: 8px"><span style="min-width: 0">{{ nt }}</span><v-btn v-if="mode === 'wash' && isLibraryNote(nt)" size="x-small" rounded="lg" :variant="isProtectedPlan(plan) ? 'elevated' : 'outlined'" :color="isProtectedPlan(plan) ? 'success' : undefined" :prepend-icon="isProtectedPlan(plan) ? 'mdi-shield-check' : 'mdi-shield-outline'" :loading="protectBusyKey === plan.key" :style="`margin-left: auto; margin-right: 20px; flex-shrink: 0; height: 20px; min-height: 20px; font-size: 11px; padding: 0 8px; ${isProtectedPlan(plan) ? '' : 'color: var(--mpt-text-3); border-color: rgba(var(--v-theme-on-surface), 0.28)'}`" :title="isProtectedPlan(plan) ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类（同剧多季一并），全部列表显示、默认跳过'" @click.stop="toggleProtectPlan(plan)">洗版保护</v-btn></div>
                          </div>
                          <!-- 洗版排除标签（老板 2026-12-13 00:47）：ISO 为现有文件标签；
                               洗版保护药丸点一下归入洗版保护类（同剧多季一并），再点取消。
                               排除类默认隐藏不执行，筛选对应标签可见。 -->
                          <div v-if="mode === 'wash' && ((plan.exclude_tags || []).length || !hasLibraryNote(plan))" style="margin-top: 6px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center">
                            <v-chip v-if="(plan.exclude_tags || []).includes('iso')" size="x-small" variant="tonal" color="warning" title="现有文件为 ISO，已归入洗版排除·ISO 类">ISO</v-chip>
                            <v-chip v-if="(plan.exclude_tags || []).includes('bdmv')" size="x-small" variant="tonal" color="warning" title="原盘 BDMV，已归入洗版排除·原盘类">原盘</v-chip>
                            <v-chip v-if="(plan.exclude_tags || []).includes('strm_no_info')" size="x-small" variant="tonal" color="warning" title="信息缺失的 STRM，已归入洗版排除·无信息STRM类">无信息STRM</v-chip>
                            <!-- 无媒体库行时兜底：药丸仍在标签行，不丢入口。 -->
                            <v-btn v-if="!hasLibraryNote(plan)" size="x-small" rounded="lg" :variant="isProtectedPlan(plan) ? 'elevated' : 'outlined'" :color="isProtectedPlan(plan) ? 'success' : undefined" :style="`height: 20px; min-height: 20px; font-size: 11px; padding: 0 8px; ${isProtectedPlan(plan) ? '' : 'color: var(--mpt-text-3); border-color: rgba(var(--v-theme-on-surface), 0.28)'}`" :prepend-icon="isProtectedPlan(plan) ? 'mdi-shield-check' : 'mdi-shield-outline'" :loading="protectBusyKey === plan.key" :title="isProtectedPlan(plan) ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类（同剧多季一并），全部列表显示、默认跳过'" @click.stop="toggleProtectPlan(plan)">洗版保护</v-btn>
                          </div>
                        </div>
                      </div>
                    </td>
                    <!-- 2.4.46（老板 18:30）：MP/TTD 列无底色；推荐即右侧默认选中，不再挂推荐徽标（老板 18:43）。2.4.48（老板 20:29）：展开/收起明细亮色加粗下划线，补全洗版一致。 -->
                    <td>
                      <template v-if="plan.mp_plan && plan.mp_plan.covered_count > 0">
                        <!-- 2.4.48（老板 20:30）：摘要分行——第一行覆盖/资源数，第二行大小双口径+画质，括号口径合并简写；悬浮只补覆盖清单/未覆盖。 -->
                        <!-- 2.4.68（老板 02:42）：MP 列第一行点击跳 MP 搜索结果。 -->
                        <div class="text-body-2"><span><a :href="mpResUrl(plan, (plan.mp_plan.resources || [])[0] || {})" target="_blank" rel="noopener noreferrer" title="点击跳 MP 搜索结果" style="color: inherit; text-decoration: none; cursor: pointer" @click.stop>{{ sideKindLabel(plan, plan.mp_plan, 'MP') }} · {{ plan.kind === 'movie' ? '整部' : `覆盖 ${plan.mp_plan.covered_count} 集` }} · {{ plan.mp_plan.resource_count }} 个资源</a><v-tooltip activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 260px"><VNodes :nodes="planSideTipNodes(plan, plan.mp_plan, 'MP')" /></div></v-tooltip></span></div>
                        <div class="text-caption text-medium-emphasis">{{ sizeLineText(plan.mp_plan) }}{{ stripWebDl(plan.mp_plan.quality_summary) ? ` · ${stripWebDl(plan.mp_plan.quality_summary)}` : '' }}</div>
                        <button :style="expanded.has(plan.key + ':mp') ? 'background: transparent; border: none; color: var(--mpt-gold, #fbbf24); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer' : 'background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer'" @click.stop="toggleExpand(plan.key + ':mp')">{{ expanded.has(plan.key + ':mp') ? '收起明细' : '展开明细' }}</button>
                        <div v-if="expanded.has(plan.key + ':mp')" style="margin-top: 4px">
                          <div v-for="(res, i) in sortedResources(plan, plan.mp_plan)" :key="i" class="text-caption" style="color: var(--mpt-text-2); margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px dashed var(--mpt-w-008); line-height: 1.7">
                            <!-- 2.4.46（老板 18:31）：明细显示完整资源标题，可点开核对（MP 跳搜索结果）。
                                 2.4.47（老板 19:04）：每条资源前标序号，主题强调色与标题蓝区分。 -->
                            <span style="color: var(--mpt-gold); font-weight: 700">{{ i + 1 }}. </span><span style="font-weight: 600">{{ resKindLabel(plan, res, 'MP') }} · </span><span><a v-if="res.title && mpTorrentUrl(res)" :href="mpTorrentUrl(res)" title="点击跳种子页面" target="_blank" rel="noopener noreferrer" style="color: var(--mpt-blue); text-decoration: none; word-break: break-all" @click.stop>{{ res.title }}</a><span v-else-if="res.title" style="word-break: break-all">{{ res.title }}</span><v-tooltip activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 260px"><VNodes :nodes="mpTipNodes(plan, res)" /></div></v-tooltip></span>
                            <!-- 2.4.47（老板 19:22）：明细结构化分行——第二行站点/画质/大小/平均/做种/优先级/优惠同行，第三行覆盖与整包说明。 -->
                            <div style="color: var(--mpt-text-3)">{{ res.site_name || '未知站点' }}<v-chip v-if="promoText(res)" size="x-small" variant="tonal" color="success" class="ml-1">{{ promoText(res) }}</v-chip> · {{ stripWebDl(qualityWithTags(res)) || '画质未知' }} · {{ res.size_str || fmtSize(res.size_bytes) }}{{ packLabel(plan, res) ? '（整包大小）' : '' }}{{ avgPerEpText(res) ? ` · 平均 ${avgPerEpText(res)}/集` : '' }} · 做种 {{ res.seeders ?? '—' }} · {{ priText(res.pri, res.priority) }}</div>
                            <div style="color: var(--mpt-text-3)">覆盖 <span style="color: var(--mpt-text-1); font-weight: 600">{{ coversLabel(plan, res) }}<template v-if="plan.kind !== 'movie'">（共 {{ coversCount(res) }} 集）</template></span><template v-if="packParts(plan, res)"> · {{ packParts(plan, res).head }}，本次只{{ packParts(plan, res).verb }} <span style="color: var(--mpt-text-1); font-weight: 600">{{ packParts(plan, res).eps }}（共 {{ packParts(plan, res).count }} 集）</span></template></div>
                            <v-chip v-if="res.season_status === 'unknown' && plan.kind !== 'movie'" size="x-small" variant="tonal" color="warning" class="ml-1" title="季号未知：标题没写季号，无法确认是不是这一季">季数待判断</v-chip>
                            <v-chip v-if="res.year_status === 'unknown' && plan.kind === 'movie'" size="x-small" variant="tonal" color="warning" class="ml-1" title="年份待判断：标题未写年份，无法确认是不是这部片">年份待判断</v-chip>
                          </div>
                        </div>
                      </template>
                      <div v-else><div style="color: var(--mpt-text-3); font-size: 13px">暂无 MP 资源</div><div style="color: var(--mpt-text-4); font-size: 12px; margin-top: 2px">未找到匹配的 PT 资源</div></div>
                    </td>
                    <td>
                      <template v-if="plan.ttd_plan && plan.ttd_plan.covered_count > 0">
                        <!-- 2.4.68/2.4.69（老板 02:42/02:55）：TTD 列第一行点击跳 TTD 搜索结果页（同详情页 TTD 搜索，不是分享链接）。 -->
                        <div class="text-body-2"><span><a v-if="ttdSideUrl(plan)" :href="ttdSideUrl(plan)" target="_blank" rel="noopener noreferrer" title="点击跳 TTD 搜索结果" style="color: inherit; text-decoration: none; cursor: pointer" @click.stop>{{ sideKindLabel(plan, plan.ttd_plan, 'TTD') }} · 覆盖 {{ plan.ttd_plan.covered_count }} 集 · {{ plan.ttd_plan.resource_count }} 个资源</a><template v-else>{{ sideKindLabel(plan, plan.ttd_plan, 'TTD') }} · 覆盖 {{ plan.ttd_plan.covered_count }} 集 · {{ plan.ttd_plan.resource_count }} 个资源</template><v-tooltip activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 260px"><VNodes :nodes="planSideTipNodes(plan, plan.ttd_plan, 'TTD')" /></div></v-tooltip></span></div>
                        <div class="text-caption text-medium-emphasis">{{ sizeLineText(plan.ttd_plan) }}{{ stripWebDl(plan.ttd_plan.quality_summary) ? ` · ${stripWebDl(plan.ttd_plan.quality_summary)}` : '' }} · <span :style="plan.ttd_plan.total_points > 0 ? 'color: var(--mpt-gold); font-weight: 600;' : ''" :title="planPointsUnknown(plan) ? 'TTD 未提供积分信息，此处按 0 分预估。实际是否扣分以转存时 TTD 响应为准。' : ''">{{ plan.ttd_plan.total_points }} 分</span><span v-if="planPointsUnknown(plan)" style="color: var(--mpt-warn, #f59e0b); font-weight: 600">（积分未知，按 0 分预估）</span></div>
                        <button :style="expanded.has(plan.key + ':ttd') ? 'background: transparent; border: none; color: var(--mpt-gold, #fbbf24); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer' : 'background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer'" @click.stop="toggleExpand(plan.key + ':ttd')">{{ expanded.has(plan.key + ':ttd') ? '收起明细' : '展开明细' }}</button>
                        <div v-if="expanded.has(plan.key + ':ttd')" style="margin-top: 4px">
                          <div v-for="(res, i) in sortedResources(plan, plan.ttd_plan)" :key="i" class="text-caption" style="color: var(--mpt-text-2); margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px dashed var(--mpt-w-008); line-height: 1.7">
                            <!-- 2.4.46（老板 18:31）：明细显示完整资源标题，有 share_url 可点开核对。
                                 2.4.47（老板 19:04）：每条资源前标序号，主题强调色与标题蓝区分。 -->
                            <span style="color: var(--mpt-gold); font-weight: 700">{{ i + 1 }}. </span><span style="font-weight: 600">{{ resKindLabel(plan, res, 'TTD') }} · </span><span><span v-if="res.source_title" style="word-break: break-all">{{ res.source_title }}</span><v-tooltip v-if="ttdTipNodes(res).length" activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 260px"><VNodes :nodes="ttdTipNodes(res)" /></div></v-tooltip></span>
                            <div style="color: var(--mpt-text-3)"><span :style="isRe0Points(res) ? 'color: var(--mpt-gold); font-weight: 600;' : ''">{{ sourceText(res.source) }}</span><v-chip v-if="promoText(res)" size="x-small" variant="tonal" color="success" class="ml-1">{{ promoText(res) }}</v-chip> · {{ stripWebDl(qualityWithTags(res)) || '画质未知' }} · {{ res.size || fmtSize(res.size_bytes) }}{{ packLabel(plan, res) ? '（整包大小）' : '' }}{{ avgPerEpText(res) ? ` · 平均 ${avgPerEpText(res)}/集` : '' }} · {{ priText(res.mp_pri, res.priority) }}<template v-if="isRe0Points(res)"> · <span :style="res.points_known === false ? 'color: var(--mpt-warn, #f59e0b); font-weight: 600;' : (effectivePoints(res) > 0 ? 'color: var(--mpt-gold); font-weight: 600;' : '')" :title="res.points_known === false ? 'TTD 未提供积分信息，此处按 0 分预估。实际是否扣分以转存时 TTD 响应为准。' : ''">{{ pointsText(res) }}</span><span v-if="res.points_known === false">（积分未知，按 0 分预估）</span></template></div>
                            <div style="color: var(--mpt-text-3)">覆盖 <span style="color: var(--mpt-text-1); font-weight: 600">{{ coversLabel(plan, res) }}<template v-if="plan.kind !== 'movie'">（共 {{ coversCount(res) }} 集）</template></span><template v-if="packParts(plan, res)"> · {{ packParts(plan, res).head }}，本次只{{ packParts(plan, res).verb }} <span style="color: var(--mpt-text-1); font-weight: 600">{{ packParts(plan, res).eps }}（共 {{ packParts(plan, res).count }} 集）</span></template></div>
                            <v-chip v-if="res.year_status === 'unknown'" size="x-small" variant="tonal" color="warning" class="ml-1" title="年份待判断：标题未写年份，无法确认是不是这部片，可能是其他年份的同名资源">年份待判断</v-chip>
                            <v-chip v-if="res.season_status === 'unknown' && plan.kind !== 'movie'" size="x-small" variant="tonal" color="warning" class="ml-1" title="季号未知：标题/备注没写季号，无法确认是不是这一季">季数待判断</v-chip>
                            <div v-if="res.source_msg" style="color: var(--mpt-text-3); max-width: 340px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap" :title="res.source_msg">{{ res.source_msg }}</div>
                          </div>
                        </div>
                      </template>
                      <div v-else><div style="color: var(--mpt-text-3); font-size: 13px">暂无 TTD 资源</div><div style="color: var(--mpt-text-4); font-size: 12px; margin-top: 2px">未找到匹配的网盘资源</div></div>
                    </td>
                    <td>
                      <div class="d-flex justify-center flex-wrap ga-1">
                        <v-btn size="small" v-bind="choiceBtnProps(choiceOf(plan), 'mp', '68px')" :disabled="!(plan.mp_plan && plan.mp_plan.covered_count > 0) || pendingKey === plan.key" @click.stop="setChoice(plan, 'mp')"> MP </v-btn>
                        <v-btn size="small" v-bind="choiceBtnProps(choiceOf(plan), 'ttd', '68px')" :title="ttdChoiceTip(plan)" :disabled="!(plan.ttd_plan && plan.ttd_plan.covered_count > 0) || pendingKey === plan.key" @click.stop="setChoice(plan, 'ttd')"> TTD </v-btn>
                        <v-btn v-if="mode !== 'wash' && plan.mixed_plan && plan.mixed_plan.is_mixed" size="small" v-bind="choiceBtnProps(choiceOf(plan), 'mixed', '68px')" :title="`同池混搭：MP+TTD 按集分配，覆盖 ${plan.mixed_plan.covered_count} 集 · ${plan.mixed_plan.total_points} 分${plan.mixed_plan.low_health ? ' · 含低做种风险' : ''}`" :disabled="pendingKey === plan.key" @click.stop="setChoice(plan, 'mixed')"> 混搭 </v-btn>
                        <v-btn size="small" v-bind="choiceBtnProps(choiceOf(plan), 'skip', '60px')" :disabled="pendingKey === plan.key" @click.stop="setChoice(plan, 'skip')"> 跳过 </v-btn>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </v-table>
          </div>
          <div v-if="filteredPlans.length > visibleCount" style="display: flex; align-items: center; justify-content: center; gap: 10px; padding: 10px 0 2px">
            <span style="font-size: 12.5px; color: var(--mpt-text-3)">已显示 {{ visiblePlans.length }} / {{ filteredPlans.length }} 部（分页渲染防卡死，批量选择对当前筛选全部生效）</span>
            <v-btn size="small" rounded="lg" variant="outlined" @click.stop="visibleCount += 30">加载更多 30 部</v-btn>
            <v-btn size="small" rounded="lg" variant="outlined" @click.stop="visibleCount = filteredPlans.length">全部显示</v-btn>
          </div>
          <!-- 2.4.47（老板 19:37）：页脚合计与表格列同宽同左内边距，PT/TTD 合计与 MP/TTD 列左边缘对齐。 -->
          <div v-if="plans.length > 0" class="gapfill-summary" style="display: grid; grid-template-columns: 28% 25% 23% 24%; border-top: 1px solid var(--mpt-w-008); padding: 7px 0">
            <div style="font-size: 15px; color: var(--mpt-text-2); padding-left: 12px">{{ mode === 'wash' ? 'MP洗' : 'MP补' }} {{ selMpEps }} 集 · {{ mode === 'wash' ? 'TTD洗' : 'TTD补' }} {{ selTtdEps }} 集</div>
            <div style="font-size: 15px; color: var(--mpt-text-2); padding-left: 12px">{{ sumMpRes }} 个PT资源 · 已选合计 {{ dualSizeText(selMpResources) }}{{ sumMpBytes > 0 ? ' · 整包' : '' }}</div>
            <div style="font-size: 15px; color: var(--mpt-text-2); padding-left: 12px">{{ sumTtdRes }} 个网盘资源 · 已选合计 {{ dualSizeText(selTtdResources) }}{{ sumTtdBytes > 0 ? ' · 整包' : '' }} · {{ needPts }} 分</div>
            <div></div>
          </div>
          <v-alert v-if="overLimit && plans.length > 0" type="warning" variant="tonal" density="compact" class="mt-3">
            所选 TTD 方案需 {{ needPts }} 分，超出今日剩余额度 {{ remain }} 分；超出上限的将在执行时自动跳过，可先改选 MP 或跳过。
          </v-alert>
        </template>
      </v-card-text>
      <div v-if="execArmed" :style="`display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 20px; border-top: 1px solid var(--mpt-w-007); border-left: 3px solid ${mode === 'wash' ? '#22c55e' : 'rgb(var(--v-theme-primary))'}; background: ${mode === 'wash' ? 'rgba(22, 163, 74, 0.10)' : 'rgba(var(--v-theme-primary), 0.10)'}`">
        <span style="font-size: 13.5px; color: var(--mpt-text-1)">确认{{ mode === 'wash' ? '洗版' : '补全' }}：MP {{ selMp }} 部 {{ selMpEps }} 集 · TTD {{ selTtd }} 部 {{ selTtdEps }} 集 · 共 {{ execEps }} 集 · 需积分 {{ needPts }} 分 · 已选合计 {{ dualSizeText([...selMpResources, ...selTtdResources]) }}{{ (sumMpBytes + sumTtdBytes) > 0 ? ' · 整包' : '' }}</span>
        <v-btn size="small" rounded="lg" variant="elevated" prepend-icon="mdi-check-circle-outline" :color="mode === 'wash' ? 'success' : 'primary'" :style="mode === 'wash' ? 'background: #16a34a; color: #fff; font-weight: 700' : ''" :loading="executing" @click="execute">确认{{ mode === 'wash' ? '洗版' : '补全' }}</v-btn>
        <v-btn size="small" rounded="lg" variant="outlined" @click="execArmed = false">取消</v-btn>
      </div>
      <div v-if="!loadFailed && plans.length > 0" class="gapfill-footer">
        <div class="d-flex flex-wrap align-center ga-2">
          <v-chip size="small" variant="tonal">总{{ mode === 'wash' ? '可洗版' : '缺集' }} {{ totalEps }} 集</v-chip>
          <v-chip size="small" variant="tonal" color="primary">已选 MP {{ selMp }} 部 · TTD {{ selTtd }} 部 · 跳过 {{ selSkip }} 部</v-chip>
          <v-chip size="small" variant="tonal" :color="needPtsColor">需积分 {{ needPts }} 分</v-chip>
        </div>
        <div class="d-flex flex-wrap align-center ga-2">
          <!-- 2.4.73（老板 04:24）：重新开始扫描换到清空候选表左侧（页脚行），大小与清空一致。 -->
          <template v-if="mode === 'wash' && autoActive && !clearArmed">
            <template v-if="restartArmed">
              <span style="font-size: 13px; color: var(--mpt-text-1)">确认重新开始？断点归零、候选清空。</span>
              <v-btn size="small" rounded="lg" variant="elevated" color="warning" prepend-icon="mdi-restart" :loading="clearing" @click="clearAll(true)">确认重新开始</v-btn>
              <v-btn size="small" rounded="lg" variant="outlined" @click="restartArmed = false">取消</v-btn>
            </template>
            <v-btn v-else size="small" rounded="lg" variant="outlined" prepend-icon="mdi-restart" title="断点归零、清空候选，从头扫全库；不点则从断点续扫" @click="restartArmed = true">重新开始扫描</v-btn>
          </template>
          <!-- 2.4.62（老板 01:11）：清空时明确二选一，重新开始断点归零从头扫。 -->
          <template v-if="mode === 'wash' && clearArmed">
            <v-btn size="small" rounded="lg" variant="elevated" color="warning" prepend-icon="mdi-restart" :loading="clearing" title="清空候选、断点归零，从头扫全库" @click="clearAll(true)">清空并重新开始扫描</v-btn>
            <v-btn size="small" rounded="lg" variant="outlined" prepend-icon="mdi-delete-sweep-outline" :loading="clearing" title="只清空候选，断点保留续扫剩余" @click="clearAll(false)">仅清空保留断点</v-btn>
            <v-btn size="small" rounded="lg" variant="outlined" @click="clearArmed = false">取消</v-btn>
          </template>
          <v-btn v-else size="small" rounded="lg" variant="outlined" prepend-icon="mdi-delete-sweep-outline" :color="clearArmed ? 'warning' : undefined" :loading="clearing" @click="clearAll()">{{ clearArmed ? '确认清空' : '清空候选表' }}</v-btn>
          <v-btn size="small" rounded="lg" color="primary" variant="elevated" prepend-icon="mdi-play-circle-outline" :disabled="execEps === 0 || jobRunning" :title="jobRunning ? '扫描/收集未完成，完成后再执行' : ''" :loading="executing" @click="execArmed = true">{{ jobRunning ? (mode === 'wash' ? '扫描中…' : '收集中…') : (mode === 'wash' ? '执行洗版' : '执行补全') }}（{{ execEps }} 集）</v-btn>
        </div>
      </div>
    </template>
  </v-card>
</template>

<script setup>
import { computed, h, onMounted, onUnmounted, ref } from 'vue'
import { createApi } from '../api/client.js'
import VNodes from './VNodes.vue'
import { SEL_ON_STYLE, mergeRanges, mpSearchUrl, ttdSearchUrl, qualityWithTags, stripWebDl } from '../utils/helpers.js'

const props = defineProps({
  api: { type: Object, required: true },
  pluginId: { type: String, required: true },
  todaySpent: { type: Number, default: 0 },
  dailyCap: { type: Number, default: 0 },
  washExcludes: { type: Object, default: null },
  snapshot: { type: Object, default: () => ({}) },
  onShow: { type: Function },
  mode: { type: String, default: 'gapfill' }
})
const api = createApi(props.api, props.pluginId)
const base = props.mode === 'wash' ? '/wash' : '/gapfill'
const plans = ref([])
const choices = ref({})
const meta = ref({})
const loading = ref(false)
const loadedOnce = ref(false)
const loadFailed = ref(false)
const pendingKey = ref('')
const notice = ref(null)
const executing = ref(false)
const execArmed = ref(false)
const jobRunning = ref(false)
const execProgress = ref({ running: false, current: 0, total: 0, message: '', doneText: '' })
let execPolling = false // 2.4.90：执行进度轮询单例，切页回来恢复时不重复开
let execPollDead = false
const clearing = ref(false)
const clearArmed = ref(false)
const restartArmed = ref(false)
const collapsed = ref(true)
const visibleCount = ref(30)
const protectedList = ref([])
const protectBusyKey = ref('')
const washFilter = ref('all')
const quickFilter = ref('')
const libFilter = ref('') // 2.4.72（老板 04:10）：按媒体库筛选，空=全部库
const searchQuery = ref('') // 2.4.80（老板 07:04）：标题行中间搜索框，按剧名筛选
const washExcludesData = ref(null)
const bulkBusy = ref(false)
const manualChoices = ref(new Set()) // 2.4.81：手动改选 key，排除项默认跳过、手动改选才参与
const bulkMode = ref('') // 2.4.64：批量胶囊选中态，补全/洗版共用（老板 01:25/01:37）
const visiblePlans = computed(() => filteredPlans.value.slice(0, visibleCount.value))
const expanded = ref(new Set())
let clearArmTimer = null

const posterByTitle = computed(() => {
  const m = new Map()
  for (const sh of props.snapshot?.shows || []) if (sh.title) m.set(String(sh.title), String(sh.poster || ''))
  return m
})
const posterByTmdb = computed(() => {
  const m = new Map()
  for (const sh of props.snapshot?.shows || []) if (sh.tmdb_id) m.set(String(sh.tmdb_id), String(sh.poster || ''))
  return m
})
// 2.4.48（老板 20:39）：海报优先用候选自带（订阅/TMDB，洗版全库无订阅也带），
// 再按 TMDB/剧名匹配快照；补全洗版一致。
function posterFor(plan) {
  return String(plan?.poster || '')
    || posterByTmdb.value.get(String(plan?.tmdb_id || '')) || ''
    || posterByTitle.value.get(String(plan?.title || '')) || ''
}
// 2.4.47（老板 19:02）：左侧恢复旧版信息密度。旧版 GapfillCard 左列：
// 剧名（+共N集徽标）/ 集数行（电影为「电影 · 未入库」）/ 状态行
// （状态彩字 · 最新 E{max_aired} · {latest_air_date}，showMetaParts）。
// 数据取快照 shows（按 sid 优先、剧名兜底）；洗版无订阅剧查不到则不显示状态行。
const showBySid = computed(() => {
  const m = new Map()
  for (const sh of props.snapshot?.shows || []) if (sh.sid !== null && sh.sid !== undefined) m.set(String(sh.sid), sh)
  return m
})
const showByTitle = computed(() => {
  const m = new Map()
  for (const sh of props.snapshot?.shows || []) if (sh.title) m.set(String(sh.title), sh)
  return m
})
function showFor(plan) {
  if (plan?.sid !== null && plan?.sid !== undefined && showBySid.value.has(String(plan.sid))) return showBySid.value.get(String(plan.sid))
  return showByTitle.value.get(String(plan?.title || '')) || null
}
function existingSizeText(plan) {
  // 2.4.73（老板 04:28）：单集含电影，现有画质后加体积。
  const eps = plan.missing_eps || plan.eps || []
  if (plan.kind !== 'movie' && eps.length !== 1) return ''
  const det = Object.values(plan.existing_detail || {})
  const sz = det.map((d) => Number(d?.size_bytes || 0)).filter(Boolean)
  return sz.length ? ` · ${fmtSize(Math.max(...sz))}` : ''
}
function leftSubLine(plan) {
  const year = plan.year ? ` · ${plan.year}` : ''
  if (plan.kind === 'movie') {
    return props.mode === 'wash'
      ? `电影${year}${plan.current_quality ? ` · 现有 ${stripWebDl(plan.current_quality)}${existingSizeText(plan)}` : ''}`
      : `电影 · 未入库${year}`
  }
  // 2.4.47（老板 19:31）：集数范围并到季数那一行（S01 · S01E394-E431），省一行高度。
  const eps = missingLabel(plan)
  return `S${String(plan.season || 1).padStart(2, '0')}${eps ? ` · ${eps}` : ''}${props.mode === 'wash' && plan.current_quality ? ` · 现有 ${stripWebDl(plan.current_quality)}${existingSizeText(plan)}` : ''}`
}
function leftSeasonLines(plan) {
  if (plan.kind === 'movie') return [leftSubLine(plan)]
  // 多季数据：plan.seasons=[{season,eps,current_quality}] 或 plan.season_eps={5:[...],6:[...]}
  let groups = []
  if (Array.isArray(plan.seasons) && plan.seasons.length) {
    groups = plan.seasons.map((g) => ({ season: Number(g.season || 1), eps: g.eps || g.missing_eps || [], quality: g.current_quality || '' }))
  } else if (plan.season_eps && typeof plan.season_eps === 'object' && Object.keys(plan.season_eps).length > 1) {
    groups = Object.entries(plan.season_eps).map(([sn, eps]) => ({ season: Number(sn), eps: eps || [], quality: '' }))
  }
  if (groups.length <= 1) return [leftSubLine(plan)]
  return groups.sort((a, b) => a.season - b.season).map((g) => {
    const sn = `S${String(g.season).padStart(2, '0')}`
    const eps = epRangesLabel(g.eps || [], g.season)
    const q = props.mode === 'wash' && (g.quality || plan.current_quality) ? ` · 现有 ${stripWebDl(g.quality || plan.current_quality)}` : ''
    return `${sn}${eps ? ` · ${eps}` : ''}${q}`
  })
}
function leftEpsLong(plan) {
  return leftSeasonLines(plan).join('；').length > 180
}
function leftEpsDisplay(plan) {
  const text = leftSeasonLines(plan).join('；')
  if (!leftEpsLong(plan) || expanded.value.has(plan.key + ':eps')) return text
  return text.slice(0, 180) + '…'
}
function metaParts(plan) {
  const sh = showFor(plan)
  if (!sh) return null
  const stMap = { R: '进行中', S: '已暂停', P: '待定', N: '未开始' }
  const st = stMap[String(sh.state || '')] || String(sh.state || '')
  const stColorMap = { R: 'var(--mpt-green)', S: 'var(--mpt-text-1)', P: 'var(--mpt-blue)' }
  const stColor = stColorMap[String(sh.state || '')] || ''
  const parts = []
  if (plan.kind !== 'movie') {
    const maxAired = Number(sh.max_aired || 0)
    // 2.4.48（老板 20:32）：状态行不带播出日期，补全洗版一致。
    if (maxAired > 0) parts.push(`最新 E${maxAired}`)
    const have = Number(sh.emby_have_total ?? sh.have_eps ?? 0)
    if (maxAired > 0 && have > 0) parts.push(`已播 ${maxAired} · 在库 ${have}`)
  }
  const rest = parts.join(' · ')
  if (!st && !rest) return null
  return { st, stColor, rest }
}
function openDetail(plan) {
  if (plan?.sid === null || plan?.sid === undefined || typeof props.onShow !== 'function') return
  props.onShow(plan.sid)
}
function toggleExpand(k) {
  const s = new Set(expanded.value)
  if (s.has(k)) s.delete(k); else s.add(k)
  expanded.value = s
}
function organizedRangesText(plan) {
  const rs = plan.organized_not_in_emby_ranges || []
  if (!rs.length) return ''
  const txt = rs.map(r => (r[0] === r[1] ? `E${r[0]}` : `E${r[0]}-E${r[1]}`)).join('、')
  return `（${txt.length > 60 ? txt.slice(0, 60) + '…' : txt}）`
}
function choiceOf(plan) {
  if (props.mode === 'wash' && planExcluded(plan) && !manualChoices.value.has(String(plan.key))) return 'skip'
  return choices.value[String(plan.key)] || plan.recommended || 'skip'
}
function choiceBtnProps(current, target, width) {
  const on = current === target
  return { color: on ? 'primary' : 'var(--mpt-text-1b)', variant: on ? 'elevated' : 'outlined', style: on ? { ...SEL_ON_STYLE, width } : { width } }
}
function fmtSize(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(1)} GB`
}
function sourceText(source) {
  const s = String(source ?? '').trim(); const lower = s.toLowerCase()
  if (lower.includes('hdhaven') || s.includes('栖影')) return '栖影'
  if (lower === 'hdhive' || lower === 're0') return 'Re0'
  if (lower === 'guanying') return '观影'
  if (lower === 'seedhub') return 'SeedHub'
  return s || '—'
}
function isHavenPoints(ttd) { const s = String(ttd?.source || '').trim().toLowerCase(); return s.includes('hdhaven') || String(ttd?.source || '').includes('栖影') }
function isRe0Points(ttd) { const s = String(ttd?.source || '').trim().toLowerCase(); return s === 're0' || s === 'hdhive' || isHavenPoints(ttd) }
function effectivePoints(ttd) {
  if (!ttd) return 0
  if (ttd.is_unlocked) return 0
  if (ttd.points_known === false) return 0
  return Number(ttd.effective_points ?? ttd.points ?? 0) || 0
}
function pointsText(ttd) {
  const p = effectivePoints(ttd)
  if (ttd?.is_unlocked) return '0 分（已解锁）'
  return p === 0 ? '0 分（免费）' : `${p} 分`
}
function priText(mpPri, priority) {
  const v = mpPri ?? priority
  return v === null || v === undefined ? '优先级 —' : `优先级 ${v}`
}
function epRangesLabel(eps, season) {
  const nums = [...new Set((eps || []).map(Number))].sort((a, b) => a - b)
  const ss = String(season || 1).padStart(2, '0')
  return mergeRanges(nums).map(([a, b]) => a === b ? `S${ss}E${String(a).padStart(2, '0')}` : `S${ss}E${String(a).padStart(2, '0')}-E${String(b).padStart(2, '0')}`).join('、') || '—'
}
function missingLabel(plan) {
  if (plan.kind === 'movie') return '电影未入库'
  return epRangesLabel(plan.missing_eps || [], plan.season || 1)
}
function coversCount(res) {
  return new Set((res.covers || []).map(Number)).size
}
function packParts(plan, res) {
  const label = packLabel(plan, res)
  if (!label) return null
  const m = label.match(/^(.*)，本次只(补|洗) (.+?)（共 \d+ 集）$/)
  if (!m) return null
  return { head: m[1], verb: m[2], eps: m[3], count: coversCount(res) }
}
function coversLabel(plan, res) {
  if (plan.kind === 'movie') return '整部'
  return epRangesLabel(res.covers || [], plan.season || 1)
}
// 2.4.46：包资源明示整包范围与本次覆盖（大小是整包大小，不是单集）。
function packLabel(plan, res) {
  if (plan.kind === 'movie') return ''
  const covers = (res.covers || []).length
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0)
  if (b > 0 && e >= b && (e - b + 1) > covers) {
    return `整包 ${epRangesLabel(Array.from({ length: e - b + 1 }, (_, i) => b + i), plan.season || 1)}（共 ${e - b + 1} 集），本次只${props.mode === 'wash' ? '洗' : '补'} ${coversLabel(plan, res)}（共 ${coversCount(res)} 集）`
  }
  const ec = Number(res.ep_count || 0)
  if (ec > covers && covers > 0) {
    return `整包共 ${ec} 集，本次只${props.mode === 'wash' ? '洗' : '补'} ${coversLabel(plan, res)}（共 ${coversCount(res)} 集）`
  }
  return ''
}
function planHasPack(planSide) {
  return (planSide?.resources || []).some((r) => {
    const covers = (r.covers || []).length
    const b = Number(r.pack_begin || 0); const e = Number(r.pack_end || 0)
    return (b > 0 && e >= b && (e - b + 1) > covers) || Number(r.ep_count || 0) > covers
  })
}
// 2.4.46（老板 18:43）：资源标识——单集只写 MP/TTD，包资源加括号备注合集与包集数，一眼分清。
function resIsPack(res) {
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0)
  return Number(res.ep_count || 0) > 1 || (b > 0 && e > b) || (res.covers || []).length > 1
}
function resKindLabel(plan, res, label) {
  if (plan.kind === 'movie' || !resIsPack(res)) return label
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0)
  const ec = Number(res.ep_count || 0) || (b > 0 && e >= b ? e - b + 1 : (res.covers || []).length)
  const range = b > 0 && e > b ? `${epRangesLabel(Array.from({ length: e - b + 1 }, (_, i) => b + i), plan.season || 1)} ` : ''
  return `${label}（合集·${range}共 ${ec} 集）`
}
function sideKindLabel(plan, side, label) {
  if (plan.kind === 'movie') return label
  const ress = side?.resources || []
  const packs = ress.filter(resIsPack).length
  if (!packs) return label
  return packs === ress.length ? `${label}（合集）` : `${label}（合集+单集）`
}
function mpResUrl(plan, res) {
  // 既有口径：MP 资源跳 MP 搜索结果核对。
  return mpSearchUrl(plan.title, plan.kind === 'movie',
    (typeof window !== 'undefined' && window.location && window.location.origin) || '')
}
function mpTorrentUrl(res) {
  // 2.4.68（老板 02:46）：MP 明细标题跳种子页面（page_url），不是 MP 搜索结果页；TTD 明细标题不跳。
  const u = String(res.page_url || '').trim()
  return /^https?:\/\//i.test(u) ? u : ''
}
function ttdSideUrl(plan) {
  // 2.4.69（老板 02:55/02:56）：TTD 列首行对应到该资源 TTD 搜索结果页，
  // 和详情页 TTD 搜索同款构造（ttdSearchUrl：tmdb_id+标题，ttd_base 容器地址换浏览器当前 hostname）。
  // 不是分享链接——存量候选 share_url 全为空（洗版16/16、补全5/5），2.4.68 无链接不跳等于没生效。
  return ttdSearchUrl({ title: plan.title, tmdbId: plan.tmdb_id || '',
    isMovie: plan.kind === 'movie',
    ttdBase: props.snapshot?.quick_config?.ttd_base || '' })
}
// ---- 2.4.46 对照旧版候选表恢复悬浮（老板 18:36）：剧名/方案/资源明细都给悬浮，
// 只挂目标元素本身。内容口径照旧版 mpTipNodes/ttdTipNodes（有啥写啥、空字段跳过）。
// 2.4.47（老板 19:18）：明细按覆盖起始集升序，序号随排序编号；
// 电影按优先级/画质序。只改呈现顺序，不改方案选择与执行。
function sortedResources(plan, side) {
  const ress = [...(side?.resources || [])]
  const pri = (r) => Number(r.pri ?? r.mp_pri ?? r.priority ?? -1)
  if (plan.kind === 'movie') return ress.sort((a, b) => pri(b) - pri(a) || Number(b.rank || 0) - Number(a.rank || 0))
  const start = (r) => Math.min(...(r.covers || [Number.MAX_SAFE_INTEGER]).map(Number))
  const end = (r) => Math.max(...(r.covers || [0]).map(Number))
  return ress.sort((a, b) => start(a) - start(b) || end(a) - end(b) || pri(b) - pri(a))
}
// 2.4.47（老板 19:21）：大小双口径——体积大小（整包实际体积）与优惠后大小
// （按促销下载折扣算下载量：免费=0、50%=一半）。无优惠只显示一个并注明无优惠；
// 有促销但折扣数据取不到（存量候选）标优惠后未知，不臆测。
function dualSizeText(resources) {
  const ress = resources || []
  const total = ress.reduce((a, r) => a + (Number(r.size_bytes) || 0), 0)
  if (!total) return '—'
  let discounted = 0
  let hasPromo = false
  let unknown = false
  for (const r of ress) {
    const size = Number(r.size_bytes) || 0
    const f = r.download_factor
    if (f === null || f === undefined) {
      if (r.promotion) unknown = true
      discounted += size
    } else {
      if (Number(f) < 1) hasPromo = true
      discounted += size * Number(f)
    }
  }
  // 2.4.48（老板 20:30）：括号口径合并简写，不再括号堆叠。
  if (unknown) return `${fmtSize(total)} · 优惠后未知`
  if (!hasPromo || Math.round(discounted) === total) return `${fmtSize(total)} · 无优惠`
  return `${fmtSize(total)} · 优惠后 ${fmtSize(discounted)}`
}
function sizeLineText(side) {
  const base = dualSizeText(side?.resources)
  return planHasPack(side) && base !== '—' ? `${base} · 整包` : base
}
function promoText(res) {
  const parts = []
  if (res.promotion) parts.push(String(res.promotion))
  if (res.hit_and_run || res.hr) parts.push('HR')
  return parts.join(' · ')
}
function fullTitle(plan) {
  const t = String(plan.title || '').trim()
  const y = plan.year ? String(plan.year) : ''
  return y && !t.includes(y) ? `${t} (${y})` : t
}
function washReasonLines(plan) {
  const byCh = plan.wash_reasons_by_channel || {}
  const lines = []
  const dedup = (arr) => [...new Set((arr || []).map((x) => String(x).trim()).filter(Boolean))].join('；')
  if ((byCh.mp || []).length) lines.push({ ch: 'MP', color: 'var(--mpt-purple-2)', text: dedup(byCh.mp) })
  if ((byCh.ttd || []).length) lines.push({ ch: 'TTD', color: 'var(--mpt-blue)', text: dedup(byCh.ttd) })
  if (!lines.length && (plan.wash_reasons || []).length) lines.push({ ch: '洗版', color: 'var(--mpt-gold)', text: dedup(plan.wash_reasons) })
  return lines
}
function reasonDisplay(plan, ln) {
  // expanded 是 ref(Set)，脚本里须 .value（模板里自动解包）；写成 expanded.has 会让有洗版理由的行整表渲染崩掉（候选不显示根因）。
  if (expanded.value.has(plan.key + ':reason') || ln.text.length <= 180) return ln.text
  return ln.text.slice(0, 180) + '…'
}
function washReasonText(plan) {
  const byCh = plan.wash_reasons_by_channel || {}
  const parts = []
  if ((byCh.mp || []).length) parts.push(`MP：${byCh.mp.join('；')}`)
  if ((byCh.ttd || []).length) parts.push(`TTD：${byCh.ttd.join('；')}`)
  if (parts.length) return parts.join('；')
  return (plan.wash_reasons || []).join('；')
}
// 2.4.47（老板 19:08）：现有资源完整信息悬浮——Emby 文件信息读得到的都写。
// 2.4.68（老板 02:40）：未知项整行隐藏，只显示已知信息，不再标未知。
// 存量候选无 existing_detail 时回退 current_quality 一行。
function existingTipLines(plan) {
  const detail = plan.existing_detail || {}
  const eps = Object.keys(detail).sort((a, b) => Number(a) - Number(b))
  if (!eps.length) {
    return plan.current_quality
      ? [{ label: '现有画质', value: plan.current_quality },
         { label: '说明', value: '完整文件信息需重新扫描后显示', tone: 'wrap' }]
      : []
  }
  const lines = []
  const seen = new Set()
  for (const ep of eps) {
    const d = detail[ep] || {}
    const sig = [d.quality_text, d.size_bytes, d.video_codec, d.width, d.height].join('|')
    if (seen.has(sig) && eps.length > 1) continue
    seen.add(sig)
    const push = (label, value, tone) => { const v = String(value ?? '').trim(); if (v && v !== '未知' && v !== '画质未知') lines.push({ label, value: v, tone: tone || 'value' }) }
    if (plan.kind !== 'movie' && eps.length > 1) push('集数', epRangesLabel([Number(ep)], plan.season || 1))
    push('画质', d.quality_text)
    push('分辨率', d.width && d.height ? `${d.width}×${d.height}` : (d.rank ? `${d.rank}p` : ''))
    push('片源', d.quality)
    push('动态范围', d.dolby_vision ? '杜比视界' : (d.video_range || (Number(d.dyn_tier || 0) >= 2 ? 'HDR' : '')))
    push('编码', d.video_codec)
    if (d.high_bitrate) push('高码', 'HQ')
    push('大小', d.size_bytes ? fmtSize(d.size_bytes) : '')
    if (plan.kind !== 'movie' && d.size_bytes) push('单集平均', fmtSize(d.size_bytes) + '/集')
    if (d.video_bitrate) push('视频码率', `${(Number(d.video_bitrate) / 1e6).toFixed(1)} Mbps`)
    push('音频', (d.audio || []).join(' / '))
    push('容器', d.container)
    if (d.file_name) push('文件名', d.file_name, 'wrap')
  }
  return lines
}
// 2.4.47（老板 19:35）：左侧只留一个悬浮窗，滑到名称处显示，分行详细——
// 完整名称/集数/现有完整信息/洗版理由按渠道/媒体库/状态已播在库，补全洗版同口径。
function leftTipNodes(plan) {
  const lines = [{ label: '', value: `《${fullTitle(plan)}》`, tone: 'title' }]
  const push = (label, value, tone) => { const v = String(value ?? '').trim(); if (v) lines.push({ label, value: v, tone: tone || 'value' }) }
  if (plan.kind === 'movie') push('类型', props.mode === 'wash' ? '电影' : '电影 · 未入库')
  else leftSeasonLines(plan).forEach((line) => push('集数', line))
  push('共', `${plan.missing_count} 集`)
  const meta = metaParts(plan)
  if (meta) push('状态', [meta.st, meta.rest].filter(Boolean).join(' · '))
  if (props.mode === 'wash') {
    existingTipLines(plan).forEach((l) => lines.push(l))
    const byCh = plan.wash_reasons_by_channel || {}
    // 2.4.72（老板 04:08）：悬浮洗版理由亮色突出，MP 紫/TTD 蓝与渠道色一致。
    if ((byCh.mp || []).length) push('洗版理由 MP', byCh.mp.join('；'), 'reason-mp')
    if ((byCh.ttd || []).length) push('洗版理由 TTD', byCh.ttd.join('；'), 'reason-ttd')
    if (!(byCh.mp || []).length && !(byCh.ttd || []).length && washReasonText(plan)) push('洗版理由', washReasonText(plan), 'reason')
  }
  push('媒体库', (plan.libraries || []).join('、') || plan.library || '')
  if ((plan.notes || []).length) push('备注', plan.notes.join('；'), 'wrap')
  return tipNodes(lines)
}
function planSideTipNodes(plan, side, label) {
  // 2.4.71（老板 03:54）：覆盖悬浮层级优化——标题/覆盖清单白色集数+共多少集/
  // 未覆盖橙黄/积分金色，与明细本次只补白色共多少集同口径。
  const rows = []
  const row = (lab, value, color, count) => rows.push(h('div', { style: 'font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word' }, [
    h('span', { style: 'color: rgba(255,255,255,0.55)' }, lab + '：'),
    h('span', { style: `color: ${color}; font-weight: 600` }, value),
    count ? h('span', { style: 'color: rgba(255,255,255,0.55)' }, `（共 ${count} 集）`) : null
  ]))
  rows.push(h('div', { style: 'font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.95); margin-bottom: 4px' },
    `${label} 覆盖情况`))
  const covered = [...new Set((side.covered_eps || []).map(Number))]
  const uncovered = [...new Set((side.uncovered_eps || []).map(Number))]
  if (covered.length && plan.kind !== 'movie') {
    row('覆盖清单', epRangesLabel(covered, plan.season || 1), 'rgba(255,255,255,0.95)', covered.length)
  }
  if (uncovered.length) {
    row('未覆盖', epRangesLabel(uncovered, plan.season || 1), '#fb923c', uncovered.length)
  }
  if (label === 'TTD') {
    row('积分', `${side.total_points} 分${planPointsUnknown(plan) ? '（积分未知，按 0 分预估）' : ''}`,
      Number(side.total_points) > 0 ? '#fbbf24' : 'rgba(255,255,255,0.95)')
  }
  if (rows.length === 1) {
    rows.push(h('div', { style: 'font-size: 10px; line-height: 1.7; color: #34d399; font-weight: 600' },
      plan.kind === 'movie' ? '整部覆盖' : '全部覆盖，无未覆盖集'))
  }
  return rows
}
function planPointsUnknown(plan) {
  return (plan.ttd_plan?.resources || []).some((r) => isRe0Points(r) && r.points_known === false)
}
function avgPerEpText(res) {
  const per = Number(res.size_per_episode_bytes || 0)
  if (per > 0) return fmtSize(per)
  const bytes = Number(res.size_bytes || 0); const ec = Number(res.ep_count || 0)
  return bytes > 0 && ec > 1 ? fmtSize(bytes / ec) : ''
}
function ttdChoiceTip(plan) {
  const ress = plan.ttd_plan?.resources || []
  if (!ress.length) return '无 TTD 候选，无法选择'
  const skip = ress.filter((r) => r.decision === 'skip')
  if (!skip.length) return ''
  return `系统建议不选 TTD（${skip.length}/${ress.length} 个资源判定为不值得转存）\n仍可手动选择，后端会按你的选择执行。`
}
function tipNodes(lines) {
  return lines.map((it) => {
    if (it.tone === 'title') return h('div', { style: 'font-size: 10px; font-weight: 600; color: rgba(255,255,255,0.95); margin-bottom: 5px; line-height: 1.5; white-space: normal; word-break: break-word' }, it.value)
    if (it.tone === 'badges') return h('div', { style: 'font-size: 10px; color: rgba(255,255,255,0.85); margin-bottom: 6px; line-height: 1.5' }, it.value)
    const wrap = it.tone === 'wrap' || String(it.tone || '').startsWith('reason')
    const reasonColor = it.tone === 'reason-mp' ? '#c084fc' : it.tone === 'reason-ttd' ? '#60a5fa' : it.tone === 'reason' ? '#fbbf24' : ''
    return h('div', { style: `font-size: 10px; line-height: 1.7; ${wrap ? 'white-space: normal; word-break: break-word' : 'white-space: nowrap'}` }, [
      h('span', { style: reasonColor ? `color: ${reasonColor}; font-weight: 700` : 'color: rgba(255,255,255,0.55)' }, it.label + '：'),
      h('span', { style: 'color: rgba(255,255,255,0.95); font-weight: 600' }, it.value) // 2.4.73 老板04:26：只小标题着色，理由保持原色
    ])
  })
}
function mpTipNodes(plan, res) {
  const lines = []
  const push = (label, value, tone) => { const s = String(value ?? '').trim(); if (s) lines.push({ label, value: s, tone: tone || 'value' }) }
  push('', res.title, 'title')
  push('站点', res.site_name)
  push('画质', qualityWithTags(res))
  push('音频编码', res.audio_encode)  // 2.5.13：原始数据有值就显示，空值 push 自动跳过
  push('大小', (res.size_str || fmtSize(res.size_bytes)) + (packLabel(plan, res) ? '（整包大小）' : ''))
  if (avgPerEpText(res)) push('单集平均', avgPerEpText(res) + '/集')
  if (res.seeders !== undefined && res.seeders !== null) push('做种', String(res.seeders) + ' 人')
  push('优先级', priText(res.pri, res.priority))
  push('促销', res.promotion)
  const grp = String(res.title || '').match(/-([A-Za-z0-9][A-Za-z0-9\-_]{1,20})\s*$/)
  if (grp && !/^(2160p|1080p|720p|4K|WEB|DL|HDR|DV|HEVC|AAC|DDP)$/i.test(grp[1])) push('发布组', grp[1])
  push('覆盖', coversLabel(plan, res))
  if (packLabel(plan, res)) push('整包', packLabel(plan, res), 'wrap')
  push('详情页', res.page_url, 'wrap')
  return tipNodes(lines)
}
function ttdTipNodes(res) {
  const st = String(res.validate_status || '').toLowerCase()
  if (st === 'invalid' || st === 'fail' || st === 'failed') return []
  if (String(res.validation_label || '').includes('无效')) return []
  const lines = []
  const push = (label, value, tone) => { const s = String(value ?? '').trim(); if (s) lines.push({ label, value: s, tone: tone || 'value' }) }
  const joinList = (v) => Array.isArray(v) ? v.filter(Boolean).join(' / ') : String(v || '')
  push('', res.source_title, 'title')
  push('发布者', res.sharer)
  const pts = isRe0Points(res) ? (res.is_unlocked ? '已解锁' : (effectivePoints(res) > 0 ? effectivePoints(res) + ' 积分' : '0 分')) : ''
  const badges = [sourceText(res.source), res.provider, pts, res.size || fmtSize(res.size_bytes)].filter(Boolean)
  if (badges.length) push('', badges.join(' · '), 'badges')
  if (res.unlocked_users_count !== undefined && res.unlocked_users_count !== null) push('已解锁', res.unlocked_users_count + ' 人')
  const specTags = Array.isArray(res.resource_spec_tags) ? res.resource_spec_tags.filter(Boolean) : []
  push('规格', specTags.length ? specTags.join(' · ') : res.resource_specification)
  push('音频编码', res.audio_encode)  // 2.5.13：同上
  if (res.dolby_vision) push('杜比视界', '是')
  push('字幕语言', joinList(res.subtitle_languages))
  push('字幕类型', joinList(res.subtitle_types))
  push('校验', res.validation_label)
  if (res.is_official) push('是否官方', '是')
  push('分享链接', res.share_url, 'wrap')
  push('备注', res.source_msg, 'wrap')
  push('发布时间', res.published_at)
  push('频道标题', res.channel_title)
  return tipNodes(lines)
}
const autoActive = computed(() => {
  const aw = meta.value?.auto
  return props.mode === 'wash' && !!aw && aw.enabled !== false
    && (aw.status === 'running' || aw.status === 'paused')
})
const metaText = computed(() => {
  if (props.mode !== 'wash') return ''
  const aw = meta.value?.auto
  let autoLine = ''
  if (aw) {
    if (aw.enabled === false) autoLine = '自动扫库：已关闭（快捷配置可打开）'
    else if (aw.status === 'running' || aw.status === 'paused') {
      autoLine = `自动扫库${aw.status === 'paused' ? '让路暂停' : '进行中'}：已扫 ${aw.scanned ?? 0}/${aw.total ?? 0} 部（${aw.pct ?? 0}%）`
      if (aw.current_title) autoLine += ` · 当前《${aw.current_title}》`
      if (aw.batches) autoLine += ` · 第 ${aw.batch_no ?? 0}/${aw.batches} 批（每批 ${aw.batch_size ?? 10} 部，批间休息 ${aw.rest_seconds ?? 15} 秒）`
      if (aw.status === 'paused' && aw.pause_reason) autoLine += ` · ${aw.pause_reason}，静默后自动续扫`
      if (aw.failed_pending) autoLine += ` · 失败待重扫 ${aw.failed_pending} 部`
      if (aw.new_pending) autoLine += ` · 新入库待小扫 ${aw.new_pending} 部`
    } else if (aw.status === 'waiting' && aw.next_due_at) {
      const d = new Date(Number(aw.next_due_at) * 1000)
      autoLine = `自动扫库：本轮已完成（扫 ${aw.scanned ?? 0}/${aw.total ?? 0} 部，候选 ${aw.candidates ?? 0} 部），下一轮 ${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    }
  }
  if (!meta.value?.libraries) return autoLine
  let t = `纳入媒体库：${(meta.value.libraries || []).join('、') || '无'}；全库共 ${meta.value.found ?? 0} 部，已扫 ${meta.value.scanned ?? 0} 部`
  if (meta.value.batches) t += `（分 ${meta.value.batches} 批、每批 ${meta.value.batch_size ?? 10} 部、批间休息 ${meta.value.rest_seconds ?? 15} 秒）`
  if (meta.value.partial) t += '；扫描进行中，候选分批累积呈现'
  if ((meta.value.excluded || []).length) t += `；未纳入：${meta.value.excluded.join('、')}`
  return autoLine ? `${autoLine}；${t}` : t
})
// 2.4.58（老板 00:38）：每日积分上限以快捷配置当前值（乐观层）为准，快照是旧值会显示 100 不变。
const dailyCap = computed(() => Number(props.dailyCap) || Number(props.snapshot?.quick_config?.daily_points_cap) || 100)
const remain = computed(() => Math.max(0, dailyCap.value - (props.todaySpent || 0)))
// 洗版排除（2.4.81 老板 07:40）：全部列表含排除项，默认跳过、手动改选才参与。
const washExcludes = computed(() => {
  const src = props.washExcludes || washExcludesData.value || {}
  return { iso: src.iso !== false, bdmv: src.bdmv !== false, strm_no_info: !!src.strm_no_info, wash_protect: src.wash_protect !== false, sensitive: src.sensitive !== false }
})
function planExcluded(plan) {
  if (props.mode !== 'wash') return false
  return (plan.exclude_tags || []).some((t) => washExcludes.value[t])
}
const washableCount = computed(() => plans.value.filter((p) => !planExcluded(p)).length)
const baseFilteredPlans = computed(() => {
  if (props.mode !== 'wash' || washFilter.value === 'all') return plans.value
  // 2.4.89（老板 13:52）：全部候选胶囊再点切换全部可洗版，隐藏排除项。
  if (washFilter.value === 'washable') return plans.value.filter((p) => !planExcluded(p))
  return plans.value.filter((p) => (p.exclude_tags || []).includes(washFilter.value))
})
function planLibraries(plan) {
  const libs = []
  for (const x of plan.libraries || []) if (String(x || '').trim()) libs.push(String(x).trim())
  if (plan.library && String(plan.library).trim()) libs.push(String(plan.library).trim())
  for (const nt of plan.notes || []) {
    const m = String(nt).match(/^媒体库：\s*(.+)$/)
    if (m) m[1].split(/[、,，]/).forEach((x) => { if (x.trim()) libs.push(x.trim()) })
  }
  return [...new Set(libs)]
}
const libraryOptions = computed(() => {
  const counts = new Map()
  for (const p of baseFilteredPlans.value) for (const lib of planLibraries(p)) counts.set(lib, (counts.get(lib) || 0) + 1)
  // 2.4.73（老板 04:22）：按 Emby 库排序（meta.libraries 为 Emby 媒体库顺序），不是部数。
  const order = new Map((meta.value.libraries || []).map((n, i) => [String(n), i]))
  return [...counts.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => (order.get(a.name) ?? 999) - (order.get(b.name) ?? 999) || a.name.localeCompare(b.name, 'zh'))
})
function setQuickFilter(v) {
  quickFilter.value = quickFilter.value === v ? '' : v
  visibleCount.value = 30
}
function planHasFreeOption(p) {
  const mpCov = Number(p?.mp_plan?.covered_count || 0) > 0
  const ttdCov = Number(p?.ttd_plan?.covered_count || 0) > 0 && Number(p?.ttd_plan?.total_points || 0) === 0
  return mpCov || ttdCov
}
function planNeedsPaidOnly(p) {
  return !planHasFreeOption(p) && Number(p?.ttd_plan?.covered_count || 0) > 0 && Number(p?.ttd_plan?.total_points || 0) > 0
}
function planHasNoMatch(p) {
  return Number(p?.mp_plan?.covered_count || 0) <= 0 && Number(p?.ttd_plan?.covered_count || 0) <= 0
}
function planIsRunningSub(p) {
  const sh = showFor(p)
  return !!sh && String(sh.state || '').toUpperCase() === 'R'
}
function planReasonAllText(p) {
  const byCh = p?.wash_reasons_by_channel || {}
  return [...(byCh.mp || []), ...(byCh.ttd || []), ...(p?.notes || [])].join(' ')
}
const gapfillFreeCount = computed(() => plans.value.filter(planHasFreeOption).length)
const gapfillPaidCount = computed(() => plans.value.filter(planNeedsPaidOnly).length)
const gapfillNoneCount = computed(() => plans.value.filter(planHasNoMatch).length)
const runningSubCount = computed(() => plans.value.filter(planIsRunningSub).length)
const washMagCounts = computed(() => {
  let res = 0; let dv = 0; let sub = 0
  for (const p of plans.value) {
    const txt = planReasonAllText(p)
    if (/分辨率|1080p→2160p|720p→|→4K|→2160p/i.test(txt)) res++
    if (/动态范围|杜比视界|\bDV\b|HDR/i.test(txt)) dv++
    if (/中字|字幕|特效|国语|国配/.test(txt)) sub++
  }
  return { res, dv, sub }
})
async function onPlanVerifyRefresh(plan) {
  try {
    const data = await api.post('/verify_refresh', { tmdb_id: plan?.tmdb_id || '' })
    notice.value = { type: 'info', text: data?.message || `已为《${plan?.title || ''}》触发 CD2 + Emby 精准刷新验真` }
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '触发验真刷新失败' }
  }
}
const filteredPlans = computed(() => {
  let list = baseFilteredPlans.value
  if (quickFilter.value) {
    if (quickFilter.value === 'free') list = list.filter(planHasFreeOption)
    else if (quickFilter.value === 'paid') list = list.filter(planNeedsPaidOnly)
    else if (quickFilter.value === 'none') list = list.filter(planHasNoMatch)
    else if (quickFilter.value === 'running') list = list.filter(planIsRunningSub)
    else if (quickFilter.value === 'up_res') list = list.filter((p) => /分辨率|1080p→2160p|720p→|→4K|→2160p/i.test(planReasonAllText(p)))
    else if (quickFilter.value === 'up_dv') list = list.filter((p) => /动态范围|杜比视界|\bDV\b|HDR/i.test(planReasonAllText(p)))
    else if (quickFilter.value === 'up_sub') list = list.filter((p) => /中字|字幕|特效|国语|国配/.test(planReasonAllText(p)))
  }
  if (libFilter.value) list = list.filter((p) => planLibraries(p).includes(libFilter.value))
  const q = String(searchQuery.value || '').trim().toLowerCase()
  if (q) list = list.filter((p) => String(p.title || '').toLowerCase().includes(q))
  return list
})
const filterActive = computed(() =>
  (props.mode === 'wash' && washFilter.value !== 'all')
  || !!quickFilter.value
  || !!libFilter.value
  || !!String(searchQuery.value || '').trim())
const emptyText = computed(() => {
  const q = String(searchQuery.value || '').trim()
  if (q) return `没有匹配「${q}」的候选，换个关键词或清空搜索`
  if (props.mode === 'wash' && washFilter.value === 'washable') return '全部可洗版下暂无候选（排除项已隐藏，再点全部可洗版切回全部候选）'
  if (props.mode === 'wash' && washFilter.value !== 'all') return '该排除标签下暂无候选'
  if (libFilter.value) return `「${libFilter.value}」库下暂无候选`
  return '暂无候选'
})
function tagCount(tag) {
  return plans.value.filter((p) => (p.exclude_tags || []).includes(tag)).length
}
const totalEps = computed(() => filteredPlans.value.filter((p) => choiceOf(p) !== 'skip' || !planExcluded(p)).reduce((a, p) => a + (Number(p.missing_count) || 0), 0))
const selMp = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').length)
const selTtd = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').length)
const selSkip = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'skip').length)
const selMpEps = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.covered_count || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.resources || []).filter((r) => r.channel === 'mp').reduce((x, r) => x + (r.covers?.length || 0), 0), 0))
const selTtdEps = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.covered_count || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.resources || []).filter((r) => r.channel === 'ttd').reduce((x, r) => x + (r.covers?.length || 0), 0), 0))
const execEps = computed(() => selMpEps.value + selTtdEps.value)
const sumMpRes = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.resource_count || 0), 0))
const selMpResources = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').flatMap((p) => p.mp_plan?.resources || []))
const selTtdResources = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').flatMap((p) => p.ttd_plan?.resources || []))
const sumMpBytes = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.total_size_bytes || 0), 0))
const sumTtdRes = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.resource_count || 0), 0))
const sumTtdBytes = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.total_size_bytes || 0), 0))
const needPts = computed(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.total_points || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.total_points || 0), 0))
const overLimit = computed(() => needPts.value > remain.value)
const needPtsColor = computed(() => (overLimit.value ? 'warning' : undefined))

// 2.4.87：双定时器合并单定时器 + load in-flight 合并，
// 自动扫库刷新与作业轮询不再各开一路重复打接口。
let reloadTimer = null
let loadSeq = 0
let loadPromise = null
function scheduleReload() {
  if (reloadTimer) { clearTimeout(reloadTimer); reloadTimer = null }
  const aw = meta.value?.auto
  const autoBusy = props.mode === 'wash' && aw
    && (aw.status === 'running' || aw.status === 'paused')
  const jobBusy = jobRunning.value && !collapsed.value
  if (autoBusy || jobBusy) reloadTimer = setTimeout(() => load(true), 15000)
}
function load(silent = false) {
  if (loadPromise) return loadPromise
  loadPromise = loadInner(silent).finally(() => { loadPromise = null })
  return loadPromise
}
async function loadInner(silent = false) {
  const seq = ++loadSeq
  // 2.4.49（老板 22:05）：刷新/轮询保留旧列表原地更新，不闪加载态；
  // 只有首次无数据才显示正在加载（2.4.87：silent 首次也要有加载态，
  // 不再空白装已加载）。补全洗版一致（共用本组件）。
  if (plans.value.length === 0 && !loadedOnce.value) loading.value = true
  if (plans.value.length === 0 && !loadedOnce.value) loadFailed.value = false
  try {
    const data = await api.get(base)
    if (seq !== loadSeq) return
    loadedOnce.value = true
    if (!silent) visibleCount.value = 30
    loadFailed.value = false
    plans.value = Array.isArray(data?.plans) ? data.plans : []
    choices.value = data?.choices && typeof data.choices === 'object' ? data.choices : {}
    meta.value = data?.meta && typeof data.meta === 'object' ? data.meta : {}
    if (props.mode === 'wash') {
      protectedList.value = Array.isArray(data?.protected) ? data.protected : []
      washExcludesData.value = data?.wash_excludes && typeof data.wash_excludes === 'object' ? data.wash_excludes : null
      manualChoices.value = new Set((data?.manual_choices || []).map(String))
    }
    // 2.4.50（老板 22:17）：候选表默认收起，老板点展开查看才展开；
    // 刷新/轮询/扫描推进不改变展开状态。补全洗版一致。
  } catch {
    if (seq !== loadSeq) return
    if (!silent && plans.value.length === 0) loadFailed.value = true
    else if (!silent) notice.value = { type: 'error', text: '候选表刷新失败，已保留当前列表' }
  } finally { if (seq === loadSeq) loading.value = false }
  void pollJobRunning()
  // 2.4.48：自动扫库进行/暂停时每 15 秒刷新洗版区进度与累积候选。
  scheduleReload()
}
onUnmounted(() => { execPollDead = true; if (reloadTimer) clearTimeout(reloadTimer); if (clearArmTimer) clearTimeout(clearArmTimer) })
// 2.4.48（老板 20:58/20:59）：扫描/收集运行时可展开查看已累积候选，
// 每批自动追加不用刷新；已选方案保留（选择即存服务端），作业未完不执行，
// 收起只折叠不影响作业与已选。补全洗版一致。
async function pollJobRunning() {
  try {
    const p = await api.get('/progress')
    const actionName = props.mode === 'wash' ? '一键洗版' : '一键补全'
    const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
      ? p.action_progresses : [p?.action_progress]
    const running = list.some((ap) => ap && ap.status === 'running'
      && String(ap.action || '').includes(actionName))
    const was = jobRunning.value
    jobRunning.value = running
    // 2.4.90（老板 14:40）：切其他页面再回来，执行进度条恢复显示。
    // execProgress 是组件本地状态、重挂载即丢；这里凭后端 phase=execute
    // （旧后端按执行文案兜底）把正在执行的进度恢复并续上轮询。
    const execName = props.mode === 'wash' ? '一键洗版' : '一键补全缺集'
    const ap = list.find((x) => x && String(x.action || '') === execName)
    const isExec = ap && (ap.phase === 'execute'
      || /^(正在准备执行|正在洗版《|正在执行《|洗版执行完成|补全执行完成)/.test(String(ap.message || '')))
    if (isExec && ap.status === 'running' && !execProgress.value.running) {
      execProgress.value = { running: true, current: Number(ap.current || 0), total: Number(ap.total || 0), message: String(ap.message || '正在执行…'), doneText: '' }
      void pollExecProgress()
    } else if (isExec && ap.status === 'done' && !execProgress.value.running && !execProgress.value.doneText) {
      execProgress.value = { running: false, current: Number(ap.current || 0), total: Number(ap.total || 0), message: '', doneText: String(ap.message || '执行完成') }
    }
    if (running && !collapsed.value) {
      scheduleReload()
    } else if (was && !running) {
      // 等当前 load 收尾再刷一次终态（in-flight 合并会吞掉紧贴的调用）
      setTimeout(() => load(true), 60)
    }
  } catch { /* 进度查不到不打扰 */ }
}
function setCollapsed(v) {
  collapsed.value = !!v
  if (!collapsed.value) void load(true)
  return collapsed.value
}
async function setChoice(plan, choice) {
  bulkMode.value = ''
  const key = String(plan.key)
  const prev = choices.value[key]
  const prevManual = new Set(manualChoices.value)
  choices.value = { ...choices.value, [key]: choice }
  const nextManual = new Set(manualChoices.value)
  if (choice === 'skip') nextManual.delete(key)
  else nextManual.add(key)
  manualChoices.value = nextManual
  pendingKey.value = key
  try {
    await api.post(base + '_set_choice', { key, choice })
  } catch (e) {
    const next = { ...choices.value }
    if (prev === undefined) delete next[key]
    else next[key] = prev
    choices.value = next
    manualChoices.value = prevManual
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '保存选择失败' }
  } finally { if (pendingKey.value === key) pendingKey.value = '' }
}
function sameProtectedTarget(plan, entry) {
  if (plan.tmdb_id && entry.tmdb_id) return String(plan.tmdb_id) === String(entry.tmdb_id) && (plan.kind || 'tv') === (entry.kind || 'tv')
  return String(plan.title || '').trim().toLowerCase() === String(entry.title || '').trim().toLowerCase()
    && String(plan.year || '') === String(entry.year || '') && (plan.kind || 'tv') === (entry.kind || 'tv')
}
function isLibraryNote(nt) { return String(nt || '').startsWith('媒体库') }
function hasLibraryNote(plan) { return (plan.notes || []).some((nt) => isLibraryNote(nt)) }
function isProtectedPlan(plan) {
  return (plan.exclude_tags || []).includes('wash_protect')
    || protectedList.value.some((entry) => sameProtectedTarget(plan, entry))
}
async function toggleProtectPlan(plan) {
  if (protectBusyKey.value) return
  const target = !isProtectedPlan(plan)
  protectBusyKey.value = plan.key
  try {
    const data = await api.post('/wash_protect', { tmdb_id: plan.tmdb_id || null, kind: plan.kind || 'tv', title: plan.title || '', year: plan.year || null, protected: target })
    protectedList.value = Array.isArray(data?.protected_list) ? data.protected_list : protectedList.value
    // 同剧多季一并归类：本地同步全部匹配行的标签，不等轮询刷新。
    const entry = { tmdb_id: plan.tmdb_id, kind: plan.kind, title: plan.title, year: plan.year }
    plans.value = plans.value.map((pl) => {
      if (!sameProtectedTarget(pl, entry)) return pl
      const tags = new Set(pl.exclude_tags || [])
      if (target) tags.add('wash_protect'); else tags.delete('wash_protect')
      return { ...pl, exclude_tags: [...tags] }
    })
    notice.value = { type: 'success', text: data?.message || (target ? `已开启洗版保护：《${plan.title}》归入洗版排除类` : `已取消洗版保护：《${plan.title}》`) }
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '洗版保护切换失败' }
  } finally { protectBusyKey.value = '' }
}
function setWashFilter(v) {
  washFilter.value = v
  bulkMode.value = ''
  visibleCount.value = 30
}
function toggleAllWashFilter() {
  setWashFilter(washFilter.value === 'all' ? 'washable' : 'all')
}
function setLibFilter(v) {
  libFilter.value = v
  bulkMode.value = ''
  visibleCount.value = 30
}
function bulkBtnProps(mode) {
  const on = bulkMode.value === mode
  return on
    ? { variant: 'elevated', color: 'primary', prependIcon: 'mdi-check' }
    : { variant: 'outlined' }
}
function bulkTarget(plan, mode, fitState) {
  if (props.mode === 'wash' && (washFilter.value === 'all' || washFilter.value === 'washable') && planExcluded(plan)) return 'skip'
  const hasMp = !!(plan.mp_plan && plan.mp_plan.covered_count > 0)
  const hasTtd = !!(plan.ttd_plan && plan.ttd_plan.covered_count > 0)
  if (mode === 'mp') return hasMp ? 'mp' : 'skip'
  if (mode === 'ttd') return hasTtd ? 'ttd' : 'skip'
  if (mode === 'skip') return 'skip'
  if (mode === 'recommended') return plan.recommended || 'skip'
  if (mode === 'free') {
    if (plan.mixed_plan?.is_mixed && !(plan.mixed_plan.total_points > 0)) return 'mixed'
    if (hasTtd && !(plan.ttd_plan.total_points > 0)) return 'ttd'
    return hasMp ? 'mp' : 'skip'
  }
  if (mode === 'fit') {
    const cur = choiceOf(plan)
    if (cur !== 'ttd') return cur
    const pts = plan.ttd_plan?.total_points || 0
    if (fitState.used + pts <= remain.value) { fitState.used += pts; return 'ttd' }
    return hasMp ? 'mp' : 'skip'
  }
  return choiceOf(plan)
}
async function bulkChoice(mode) {
  if (bulkBusy.value || !filteredPlans.value.length) return
  const fitState = { used: 0 }
  const next = {}
  for (const plan of filteredPlans.value) next[String(plan.key)] = bulkTarget(plan, mode, fitState)
  const prev = choices.value
  const prevManual = new Set(manualChoices.value)
  const prevBulkMode = bulkMode.value
  choices.value = { ...choices.value, ...next }
  const nextManual = new Set(manualChoices.value)
  for (const [k, v] of Object.entries(next)) {
    if (v === 'skip') nextManual.delete(k)
    else nextManual.add(k)
  }
  manualChoices.value = nextManual
  bulkMode.value = mode
  bulkBusy.value = true
  try {
    await api.post(base + '_set_choices', { choices: next })
    notice.value = { type: 'success', text: `批量选择已保存（${filteredPlans.value.length} 部）` }
  } catch (e) {
    choices.value = prev
    manualChoices.value = prevManual
    bulkMode.value = prevBulkMode
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '批量保存选择失败' }
  } finally { bulkBusy.value = false }
}
async function pollExecProgress() {
  if (execPolling) return
  execPolling = true
  const actionName = props.mode === 'wash' ? '一键洗版' : '一键补全缺集'
  const deadline = Date.now() + 15 * 60 * 1e3
  let finished = false
  let failCount = 0
  while (Date.now() < deadline && !execPollDead) {
    await new Promise((r) => setTimeout(r, 5e3))
    if (execPollDead) break
    try {
      const p = await api.get('/progress')
      const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
        ? p.action_progresses : [p?.action_progress]
      const ap = list.find((x) => x && String(x.action || '') === actionName)
      if (!ap) continue
      failCount = 0
      execProgress.value = { running: ap.status === 'running', current: Number(ap.current || 0), total: Number(ap.total || 0), message: String(ap.message || ''), doneText: ap.status === 'done' ? String(ap.message || '执行完成') : '' }
      if (ap.status === 'error') notice.value = { type: 'error', text: String(ap.message || '执行出错') }
      if (ap.status !== 'running') { finished = true; break }
    } catch {
      if (++failCount >= 3) { notice.value = { type: 'error', text: '执行进度查询失败，请刷新页面确认结果' }; finished = true; break }
    }
  }
  execPolling = false
  if (execPollDead) return
  if (!finished) notice.value = { type: 'error', text: '执行状态未知（等待超时），请刷新页面确认结果' }
  execProgress.value.running = false
  await load()
}
async function execute() {
  // 2.4.48（老板 20:41）：执行二次确认（照补全口径），确认条汇总集数/积分/双口径大小。
  if (executing.value || execProgress.value.running) return
  execArmed.value = false
  executing.value = true
  try {
    // 2.4.75（老板 05:03）：筛选时执行只执行当前筛选的候选，计数同口径。
    const data = await api.post(base + '_execute', filterActive.value ? { keys: filteredPlans.value.map((p) => String(p.key)) } : {})
    notice.value = { type: 'success', text: data?.message || '已开始执行' }
    const initTotal = Number(data?.count) || (selMp.value + selTtd.value) || filteredPlans.value.length
    execProgress.value = { running: true, current: 0, total: initTotal, message: '正在执行…', doneText: '' }
    void pollExecProgress()
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '执行失败' }
  } finally { executing.value = false }
}
async function clearAll(restart) {
  // 2.4.62（老板 01:11）：洗版清空二选一，restart=true 断点归零从头扫，
  // restart=false 仅清空保留断点；补全仍单确认清空。
  if (restart === undefined && !clearArmed.value) {
    clearArmed.value = true
    if (clearArmTimer) clearTimeout(clearArmTimer)
    clearArmTimer = setTimeout(() => { clearArmed.value = false }, props.mode === 'wash' ? 15e3 : 5e3)
    return
  }
  clearArmed.value = false; restartArmed.value = false; clearing.value = true
  try {
    const data = await api.post(base + '_clear', restart ? { restart: true } : {})
    if (data?.message) notice.value = { type: 'success', text: data.message }
    await load()
  } catch (e) { notice.value = { type: 'error', text: e instanceof Error ? e.message : '清空失败' } }
  finally { clearing.value = false }
}
onMounted(load)
defineExpose({ reload: load, setCollapsed, isCollapsed: () => collapsed.value })
</script>

<style scoped>
.gapfill-card { border-radius: 14px !important; overflow: hidden; background: var(--mpt-w-0016) !important; border: 1px solid var(--mpt-w-008) !important; }
.gapfill-header { padding: 13px 20px !important; min-height: 52px; cursor: pointer; user-select: none; background: var(--mpt-w-0022); transition: background 0.16s ease; }
.gapfill-header:hover { background: var(--mpt-w-0045); }
.gapfill-title { font-size: 16px; font-weight: 600; color: var(--mpt-text-1); letter-spacing: 0.01em; }
.gapfill-table-wrap { max-height: 560px; overflow-y: auto; border: 1px solid var(--mpt-w-007); border-radius: 10px; background: var(--mpt-w-001); }
.gapfill-table { background: transparent !important; font-variant-numeric: tabular-nums; }
.gapfill-summary { font-variant-numeric: tabular-nums; }
.gapfill-table table { table-layout: fixed; width: 100%; border-collapse: collapse; }
.gapfill-table thead th { height: 40px !important; padding: 0 12px !important; font-size: 12.5px !important; font-weight: 600 !important; color: var(--mpt-text-3) !important; background: #1b1e27 !important; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32); position: sticky; top: 0; z-index: 2; border-bottom: 1px solid var(--mpt-w-008) !important; }
:global(html[data-glass-color-scheme="light"]) .gapfill-table thead th { background: #f5f6f8 !important; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08); }
.gapfill-table tbody td { vertical-align: middle; overflow: hidden; padding: 10px 12px !important; height: auto !important; border-bottom: 1px solid var(--mpt-w-005) !important; }
.gapfill-table tbody tr:last-child td { border-bottom: none !important; }
.gapfill-table tbody tr:hover { background: var(--mpt-w-0025); }
.gapfill-name-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-width: 0; }
.gapfill-name-text { font-size: 13px; font-weight: 600; color: var(--mpt-text-1); white-space: normal; word-break: break-word; min-width: 0; }
.gapfill-pack-chip { flex-shrink: 0; margin-left: auto; }
.filter-pill { padding: 0 6px !important; min-width: 0 !important; letter-spacing: 0 !important; }
/* 2.4.79（老板 06:48）：筛选胶囊随洗版排除开关变色。未开启排除=白框白字，
   已开启=紫框紫字；同 lib-pill 口径用 !important 压 MP 主题 .v-btn__content。
   2.4.81（老板 07:37）：开启态不写自定义紫，与后面批量胶囊同走 MP 主题
   primary 紫，筛选与批量紫色统一。 */
.wash-filter-pill--off { color: var(--mpt-text-1b) !important; border-color: rgba(var(--v-theme-on-surface), 0.32) !important; }
.wash-filter-pill--off :deep(.v-btn__content), .wash-filter-pill--off :deep(.v-icon) { color: var(--mpt-text-1b) !important; }
/* 2.4.96（老板 01:08）：搜索框统一 32px（原 26px 太扁），与海报墙/转存记录同款。 */
.plan-search { flex: 0 1 200px; max-width: 200px; }
.plan-search :deep(.v-field) { height: 32px; min-height: 32px; font-size: 13px; border-radius: 999px; background: transparent; }
.plan-search :deep(.v-field__input) { min-height: 32px; padding-top: 0; padding-bottom: 0; font-size: 13px; }
.plan-search :deep(.v-field__outline) { color: var(--mpt-w-016); }
.plan-search :deep(.v-field--focused .v-field__outline) { color: rgb(var(--v-theme-primary)); }
.plan-search :deep(.v-field__prepend-inner .v-icon), .plan-search :deep(.v-field__clearable .v-icon) { font-size: 16px; }
.plan-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 10px; }
/* 2.4.73（老板 04:20）：媒体库胶囊未选白色。内联 color 压不住 MP 主题给
   .v-btn__content 的紫色，须同 qc-pill 口径用类 + !important 压内容层。 */
.lib-pill:not(.lib-pill--on) { color: var(--mpt-text-1b) !important; border-color: rgba(var(--v-theme-on-surface), 0.32) !important; }
.lib-pill:not(.lib-pill--on) :deep(.v-btn__content) { color: var(--mpt-text-1b) !important; }
/* 2.4.73（老板 04:21）：媒体库胶囊紧凑，一行显示完整不换行。 */
/* 2.4.74（老板 04:47）：胶囊一行显示不了，取消紧凑一行，允许第二行。 */
.lib-toolbar { flex-wrap: nowrap !important; align-items: flex-start !important; gap: 6px !important; }
/* 2.4.74（老板 04:39）：媒体库胶囊左右内边距收紧，边框和字距离小一点。 */
.lib-pill { flex-shrink: 0; min-width: 0 !important; min-height: 24px !important; height: 24px !important; padding: 0 5px !important; font-size: 11.5px !important; letter-spacing: 0 !important; }
.plan-toolbar-label { font-size: 12.5px; color: var(--mpt-text-3); margin-right: 2px; white-space: nowrap; }
.plan-toolbar-divider { width: 1px; height: 20px; margin: 0 4px; background: var(--mpt-w-014); }
.gapfill-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 20px; border-top: 1px solid var(--mpt-w-007); background: var(--mpt-w-0015); }

@media (max-width: 768px) { .plan-table-wrap, .v-table { overflow-x: auto !important; -webkit-overflow-scrolling: touch; } }
</style>
