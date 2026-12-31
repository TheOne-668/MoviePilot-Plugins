<!-- RecordsCard —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:1075-2029）。
     无 scopeId（.rec-* 样式为全局，见下方非 scoped <style>）。还原完整度：完整。
     注意：
     - 内嵌 RecItemCard 在备份里就是 setup 内用 defineComponent + h() 写的渲染函数组件，
       此处照原样保留（未改写成 <template>）。
     - props 只声明 snapshot/onShow（AppPage 不传 api）；2.4.26（F-M4）删掉了 onMounted 里
       props.api.post('/site_order') 的拉取（永远走不到），来源排序只用快照 site_order。
     - filterPoints 只有筛选逻辑、没有对应的筛选 UI（备份如此），照原样保留。
     - _hoisted_5$3 在备份里定义了但 render 未使用，属编译产物死节点，还原时不引入。 -->
<template>
  <v-card class="mb-4 plugin-card">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <v-icon size="18" class="mr-2 card-title-icon">mdi-swap-horizontal-bold</v-icon>
      <span class="card-title-text">转存与下载记录</span>
      <v-spacer />
      <!-- 2.6.39 切换移位（哥哥定）：双排序切换放原「115 网盘 N 条 ·
           MP 下载 N 条」计数徽章位置（卡片标题行右侧）；计数徽章
           移到下方「转存记录（显示近 7 日…）查看全部」行右侧。 -->
      <div class="rec-sort-toggle" role="group" aria-label="最新记录排序口径">
              <button type="button" :class="{ active: sortMode === 'first' }" :aria-pressed="sortMode === 'first'" title="按第一次下载提交 / 网盘转存时间倒序，时间线稳定不乱跳" @click="sortMode = 'first'">按首次获取</button>
              <button type="button" :class="{ active: sortMode === 'final' }" :aria-pressed="sortMode === 'final'" title="按最终入库 / 最新整理完成时间倒序，盯刚入库或刚转完 STRM 的记录" @click="sortMode = 'final'">按最终入库</button>
            </div>
    </v-card-title>
    <v-card-text>
      <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-3 pb-2" style="border-bottom: 1px solid var(--mpt-w-005)">
        <span class="text-caption text-medium-emphasis">今日动态快筛（点击即筛选明细）：</span>
        <div class="d-flex flex-wrap align-center ga-2">
          <v-chip
            v-for="c in topChips"
            :key="c.text"
            size="small"
            variant="outlined"
            :color="c.color"
            style="cursor: pointer"
            :title="`点此筛选：${c.text}`"
            @click="applyChipFilter(c.preset)"
          >{{ c.text }}</v-chip>
        </div>
      </div>
      <v-row v-if="preview.length">
        <v-col cols="12" :md="rightItems.length ? 6 : 12">
          <div class="d-flex align-center justify-space-between mb-2 px-1">
            <div class="d-flex align-center ga-1">
              <v-icon size="small" style="color: var(--mpt-blue)">mdi-history</v-icon>
              <span style="font-size: 14px; font-weight: 700">最新记录</span>
            </div>
            <v-chip size="x-small" variant="tonal">{{ latestAll.length >= 20 ? `今日 ${latestAll.length} 条` : `今日 ${latestAll.length} 条 · 共展 ${preview.length} 条` }}</v-chip>
          </div>
          <div v-for="r in leftItems" :key="recKey(r)">
          <RecItemCard
            :rec="r"
            :movie-sids="movieSids"
            :movie-titles="movieTitles"
            :on-show="onShow"
            :sort-mode="sortMode"
          />
          </div>
        </v-col>
        <v-col v-if="rightItems.length" cols="12" md="6">
          <div class="d-flex align-center justify-space-between mb-2 px-1">
            <div class="d-flex align-center ga-1">
              <v-icon size="small" style="color: var(--mpt-purple)">mdi-history</v-icon>
              <span style="font-size: 14px; font-weight: 700"><span class="mpt-latest-t1">最新记录（续）</span><span class="mpt-latest-t2">最新记录 2/2</span></span>
            </div>
            <v-chip size="x-small" variant="tonal">最新记录第 {{ splitIdx + 1 }}–{{ preview.length }} 条</v-chip>
          </div>
          <div v-for="r in rightItems" :key="recKey(r)">
          <RecItemCard
            :rec="r"
            :movie-sids="movieSids"
            :movie-titles="movieTitles"
            :on-show="onShow"
            :sort-mode="sortMode"
          />
          </div>
        </v-col>
      </v-row>
      <div v-if="latestAll.length > 20" class="d-flex justify-center mt-1 mb-2">
        <v-btn size="small" variant="tonal" color="primary" @click="latestExpanded = !latestExpanded">{{ latestExpanded ? '收起当日记录' : `展开当日剩余 ${latestAll.length - 20} 条` }}</v-btn>
      </div>
      <v-alert v-if="!preview.length" type="info" variant="tonal" density="compact">暂无转存或下载记录（快照范围内无最新记录）。</v-alert>
      <div ref="recBoxRef" class="rec-table-box">
        <div class="rec-table-summary" role="button" tabindex="0" :style="showFullTable ? { 'border-bottom': '1px solid var(--mpt-w-007)' } : undefined" @click="showFullTable = !showFullTable" @keydown="onRecSummaryKeydown">
          <div class="d-flex align-center flex-wrap">
            <span style="color: var(--mpt-gold)">{{ showFullTable ? '▾ 转存记录' : '▸ 转存记录' }}</span>
            <span style="color: var(--mpt-text-0); font-weight: 400">{{ isFiltered ? `（已筛 ${filtered.length} 条，显示 ${displayRows.length} 条 / 共 ${mergedTotal} 条）` : (showAllRows ? `（显示 ${displayRows.length} / 共 ${mergedTotal} 条）` : (recentRows.fallback ? `（近 7 日无记录，显示最近 ${displayRows.length} 条 / 共 ${filtered.length} 条）` : `（显示近 7 日 ${displayRows.length} 条 / 共 ${filtered.length} 条）`)) }}</span>
            <v-btn
              v-if="!isFiltered && !showAllRows && merged.length > displayRows.length"
              size="x-small"
              variant="text"
              color="primary"
              style="margin-left: 8px; min-height: 32px; padding: 0 10px"
              @click.stop="showAllRows = true; allLimit = 200"
            >查看全部</v-btn>
            <v-btn
              v-if="showAllRows"
              size="x-small"
              variant="text"
              style="margin-left: 8px; min-height: 32px; padding: 0 10px"
              @click.stop="showAllRows = false; allLimit = 200"
            >仅近7日</v-btn>
            <v-btn
              v-if="isFiltered && !showAllRows && displayRows.length < filtered.length"
              size="x-small"
              variant="text"
              color="primary"
              style="margin-left: 8px; min-height: 32px; padding: 0 10px"
              @click.stop="filteredLimit += 120"
            >加载更多</v-btn>
            <v-btn
              v-if="showAllRows && displayRows.length < filtered.length"
              size="x-small"
              variant="text"
              color="primary"
              style="margin-left: 8px; min-height: 32px; padding: 0 10px"
              @click.stop="allLimit += 200"
            >加载更多</v-btn>
          </div>
          <!-- 2.6.47 哥哥定：搜索框与 115/MP 计数徽章对掉，
               搜索框在左、计数徽章在右（「转存记录」行右侧成组），
               重置仍在状态筛选行最右侧；
               点搜索/计数不触发展开/收起，输入回车自动展开表格。 -->
          <div class="d-flex align-center" style="flex: 0 0 auto; margin-left: auto; gap: 10px; cursor: default" @click.stop @keydown.stop>
            <v-text-field
                  v-model="keywordInput"
                  class="rec-search"
                  placeholder="搜索剧名/原因(回车)"
                  density="compact"
                  variant="outlined"
                  clearable
                  hide-details
                  prepend-inner-icon="mdi-magnify"
                  @keyup.enter="applyKeyword"
                  @change="applyKeyword"
                  @click:clear="clearKeyword"
                />
            <v-chip size="small" variant="tonal" style="flex: 0 0 auto">{{ hint }}</v-chip>
          </div>
        </div>
        <template v-if="showFullTable">
          <div :key="'fbar-' + filterChannel" style="width: 100%">
            <!-- 2.6.47 搜索框在「转存记录」行右侧（计数徽章在其右侧，哥哥定对掉），
                 重置回本状态筛选行最右侧（哥哥定）；
                 大小不变：与一键洗版/补全 .plan-search、订阅中心
                 .poster-search 同宽 200px、同高 32px、同圆角 999、
                 同字号 13px（见 .rec-search 样式）。 -->
            <div class="d-flex flex-wrap align-center" style="width: 100%; padding: 8px 14px 4px; gap: 10px">
              <span class="text-caption text-medium-emphasis">状态：</span>
              <v-btn
                v-for="o in statusOptions"
                :key="o.value"
                size="small"
                :class="'rec-filter-btn' + (o.value === 'all' ? ' rec-filter-all' : '')"
                :variant="filterStatus === o.value ? 'elevated' : 'outlined'"
                :color="filterStatus === o.value ? 'primary' : undefined"
                :style="filterStatus === o.value ? SEL_ON_STYLE : undefined"
                @click="filterStatus = o.value"
              >{{ o.label }}</v-btn>
              <span class="text-caption text-medium-emphasis ml-2">渠道：</span>
              <v-btn
                v-for="o in channelOptions"
                :key="o.value"
                size="small"
                :class="'rec-filter-btn' + (o.value === 'all' ? ' rec-filter-all' : '')"
                :variant="filterChannel === o.value ? 'elevated' : 'outlined'"
                :color="filterChannel === o.value ? 'primary' : undefined"
                :style="filterChannel === o.value ? SEL_ON_STYLE : undefined"
                @click="setChannel(o.value)"
              >{{ o.label }}</v-btn>
              <v-btn v-if="filterToday" size="small" class="rec-filter-btn" variant="outlined" color="primary" @click="filterToday = false">今天 ×</v-btn>
              <!-- 2.6.46 哥哥定：重置回状态筛选行最右侧。 -->
              <v-btn size="small" class="rec-filter-btn rec-filter-reset" variant="outlined" style="flex: 0 0 auto; margin-left: auto" @click="resetFilter">重置</v-btn>
              <!-- 2.6.39 哥哥改定：去掉「显示各阶段明细」开关，明细
                   显隐完全由双排序口径控制（按最终入库=显示各阶段
                   明细，按首次获取=只显示最初来源主行），无手动开关。 -->
            </div>
            <!-- 2.6.49 哥哥定：渠道「全部」隐藏来源行，选具体渠道才显示 -->
            <div v-if="filterChannel !== 'all' && channelSubOptions.length > 1" class="d-flex align-center" style="width: 100%; padding: 0 14px 10px; gap: 10px">
              <span class="text-caption text-medium-emphasis" style="flex-shrink: 0">来源：</span>
              <v-btn
                size="small"
                class="rec-filter-btn rec-filter-all"
                :variant="filterChannelSub === 'all' ? 'elevated' : 'outlined'"
                :color="filterChannelSub === 'all' ? 'primary' : undefined"
                :style="filterChannelSub === 'all' ? SEL_ON_STYLE : undefined"
                @click="filterChannelSub = 'all'"
              >全部</v-btn>
              <div class="d-flex flex-wrap align-center" style="flex: 1 1 auto; min-width: 0; gap: 10px">
                <v-btn
                  v-for="o in channelSubOptions.slice(1)"
                  :key="o.value"
                  size="small"
                  class="rec-filter-btn"
                  :variant="filterChannelSub === o.value ? 'elevated' : 'outlined'"
                  :color="filterChannelSub === o.value ? 'primary' : (o.value === 'all' ? undefined : '')"
                  :style="filterChannelSub === o.value ? SEL_ON_STYLE : (o.value === 'all' ? undefined : { color: 'var(--mpt-text-2b)', fontWeight: '400', outline: 'none', boxShadow: 'none', background: 'transparent' })"
                  @click="filterChannelSub = o.value"
                >{{ o.label }}</v-btn>
              </div>
            </div>
          </div>
          <div style="width: 100%; padding: 4px 0 8px">
            <div style="width: 100%; max-height: 680px; overflow: auto; padding: 0 8px">
              <v-table v-if="displayRows.length" density="compact" class="rec-table rec-table-main">
                <thead>
                  <tr style="height: 38px; border-bottom: 1px solid var(--mpt-w-01)">
                    <th class="text-center text-no-wrap" style="width: 10%; padding: 0 8px; font-weight: 600; font-size: 13px">{{ sortMode === 'final' ? '入库时间' : '首次时间' }}</th>
                    <th class="text-center text-no-wrap" style="width: 15%; padding: 0 8px; font-weight: 600; font-size: 13px">剧名</th>
                    <th class="text-center text-no-wrap" style="width: 13%; padding: 0 8px; font-weight: 600; font-size: 13px">渠道 / 来源</th>
                    <th class="text-center text-no-wrap" style="width: 13%; padding: 0 22px 0 8px; font-weight: 600; font-size: 13px">集数</th>
                    <th class="text-center text-no-wrap" style="width: 18%; padding: 0 22px; font-weight: 600; font-size: 13px">画质 / 体积 / 积分</th>
                    <th class="text-center text-no-wrap" style="width: 12%; padding: 0 6px; font-weight: 600; font-size: 13px">状态</th>
                    <th class="text-center text-no-wrap" style="width: 19%; padding: 0 8px 0 4px; font-weight: 600; font-size: 13px">原因</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in tableRows" :key="recKey(r)" style="height: 38px; border-bottom: 1px solid var(--mpt-w-005)">
                    <td class="text-center text-no-wrap" style="width: 10%; padding: 0 8px">{{ recModeText(r, sortMode) }}</td>
                    <td class="text-center font-weight-medium" style="width: 15%; padding: 0 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">
                      <span>
                        《{{ r.title || '—' }}》
                        <v-tooltip v-if="r.error_msg || r.torrent_name || r.size || r.source" activator="parent" location="top" :open-delay="120" :max-width="480">
                          <div style="padding: 4px 2px; min-width: 200px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere; overflow-wrap: anywhere">{{ String(r.error_msg || r.torrent_name || r.size || r.source || '') }}</div>
                        </v-tooltip>
                      </span>
                    </td>
                    <td class="text-center text-no-wrap font-weight-medium" style="width: 13%; padding: 0 8px">
                      <!-- 2.5.18（哥哥定）：来源仍写 115/分享整理，悬停来源字体显示最初来源与时间 -->
                      <span><span :style="{ color: r._catColor }">{{ dispRecordCat(r) || '—' }}</span><span v-if="dispRecordSub(r)" :style="{ color: r._subColor, fontWeight: dispRecordSub(r).includes('Re0') ? '600' : '400' }">{{ dispRecordSub(r).startsWith('→') ? ' ' + dispRecordSub(r) : '/' + dispRecordSub(r) }}</span><v-tooltip v-if="originTip(r)" activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 240px; font-size: 10px; line-height: 1.7; white-space: pre-line; word-break: break-word; overflow-wrap: anywhere">{{ originTip(r) }}</div></v-tooltip></span>
                    </td>
                    <td class="text-center text-no-wrap" style="width: 13%; padding: 0 22px 0 8px">
                      <span>
                        <!-- 2.6.28 补充：转存表集数列多集只显共N集，悬停看完整集数；单集/电影直显 -->
                        <span v-if="r._epsCount > 1" style="font-weight: 600; color: var(--mpt-text-2c); white-space: nowrap">共{{ r._epsCount }}集</span><span v-else :style="{ color: r._epsCount >= 1 ? 'var(--mpt-text-3)' : 'inherit' }">{{ r._epsDetail }}</span>
                        <v-tooltip v-if="r._epsTitle" activator="parent" location="top" :open-delay="120" :max-width="480">
                          <div style="padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere">{{ r._epsTitle }}</div>
                        </v-tooltip>
                      </span>
                    </td>
                    <td class="text-center text-no-wrap" style="width: 18%; padding: 0 22px">
                      <!-- 2.6.40：有积分行画质·体积·积分三段齐显（原模板漏体积）；2.4.22：悬浮窗只在滑到画质/体积/积分文字本身时触发——activator
                           挂在裹住文字的 span 上，不挂整个 td；滑到格子空白处不触发。 -->
                      <span>
                      <template v-if="r._qual.pts !== null">
                        <span v-if="r._qual.q">{{ r._qual.q }} · </span><span v-if="r._qual.size">{{ r._qual.size }} · </span>
                        <span :style="{ color: r._qual.isPaid ? 'var(--mpt-gold)' : 'var(--mpt-text-3)', fontWeight: r._qual.isPaid ? '600' : '400' }">{{ r._qual.pts }}</span>
                      </template>
                      <template v-else>{{ r._qual.text }}</template>
                      <v-tooltip activator="parent" location="top" :max-width="480">
                        <div style="padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere">
                          <div v-for="row in r._qualTip" :key="row.label" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                            <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                            <span :style="(row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;'">{{ row.value }}</span>
                          </div>
                        </div>
                      </v-tooltip>
                      </span>
                    </td>
                    <td :class="['text-center text-no-wrap', r.status_dim ? 'font-weight-medium' : (r._statusStyle[1] ? 'font-weight-bold' : 'font-weight-medium')]" :style="{ width: '12%', padding: '0 6px', color: r.status_dim ? 'var(--mpt-text-3)' : r._statusStyle[0] }">
                      <span>
                        {{ r._statusText }}
                        <v-tooltip activator="parent" location="top" :max-width="480">
                          <div style="padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere">
                            <div v-for="row in r._timeTip" :key="row.label" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                              <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                              <span :style="(row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;'">{{ row.value }}</span>
                            </div>
                          </div>
                        </v-tooltip>
                      </span>
                    </td>
                    <!-- 2.4.46（用户 2026-12-12 18:13 定）：已入库理由不再直写，滑到「已入库」状态文字悬浮显示；
                         其余状态理由直写不变。warn 警示与整包洗版摘要仍直写。 -->
                    <td class="text-center text-medium-emphasis rec-reason-td" style="width: 19%; padding: 0 8px 0 4px; white-space: pre-line">
                      <span>
                        <span v-if="r.warn" :style="{ color: 'var(--mpt-gold)', fontWeight: '600' }">{{ r.warn }}</span><template v-if="String(r._statusText || '').startsWith('已入库')"><span v-if="r.pack_note" :style="{ color: 'var(--mpt-purple-2)' }">{{ r.warn ? ' · ' : '' }}{{ r.pack_note }}</span></template><template v-else><span v-if="r.warn && r._reasonDisp"> · </span><span class="rec-reason-short">{{ shortReason(r._reasonDisp) }}</span><span class="rec-reason-full">{{ r._reasonDisp }}</span></template>
                        <v-tooltip v-if="(String(r._statusText || '').startsWith('已入库') ? String(r.warn || r.pack_note || '') : String(r.warn || r._reasonDisp || '')).trim()" activator="parent" location="top" :open-delay="120" :max-width="480">
                          <div style="padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere">{{ String(r._statusText || '').startsWith('已入库') ? String(r.warn || r.pack_note || '') : String(r.warn || r._reasonDisp || '') }}</div>
                        </v-tooltip>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </v-table>
              <v-alert v-else type="info" variant="tonal" density="compact" class="ma-2">{{ isFiltered ? '没有符合筛选条件的记录。' : '暂无转存或下载记录。' }}</v-alert>
            </div>
          </div>
        </template>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { computed, defineComponent, h, ref, nextTick, resolveComponent, watch } from 'vue'
import {
  SEL_ON_STYLE, countEps, shortEps, shortReason,
  parseRecTime, groupPackRecords, movieSets, todayCst, cstDateOffset, fmtCstDate,
  qualityWithTags, qualAndTip, stripWebDl, sourceColors,
  normStatusText, statusBadgeStyle, splitSource, dispSourceCat, dispRecordCat, dispRecordSub, channelCodeOf, normRecEps, epsTitleWithCount, normalizeRecord, originTip, recTimeTip,
  originLabel, stageLabel, compactStageSub, recSortTs, recSortTsMode, stageDetailForSortMode, sortStageDetailRows, recDisplayAt, recModeText
} from '../utils/helpers.js'

const props = defineProps({
  snapshot: {},
  onShow: { type: Function },
  api: { type: Object, default: null }
})

// 2.6.38 双排序一键切换（哥哥定稿）：默认按首次获取（first_at
// 倒序、时间线稳定），可切按最终入库（final_at 倒序）；
// 选择 localStorage 记忆。最新记录与总表同口径排序，
// 原地演进同一行不重复新增、只随所选口径时间排位。
const sortMode = ref((() => {
  try { return localStorage.getItem('mpttdlink-rec-sort') === 'final' ? 'final' : 'first' } catch (e) { return 'first' }
})())
watch(sortMode, (v) => {
  try { localStorage.setItem('mpttdlink-rec-sort', v) } catch (e) {}
})
function sortRecs(arr) {
  const mode = sortMode.value
  return arr.sort((a, b) => recSortTsMode(b, mode) - recSortTsMode(a, mode))
}
const posterByTitle = computed(() => {
  const m = new Map()
  for (const s of props.snapshot.shows || []) {
    if (s.title) m.set(String(s.title), { sid: s.sid, poster: s.poster })
  }
  return m
})
const movieSids = computed(() => movieSets(props.snapshot.shows).sids)
const movieTitles = computed(() => movieSets(props.snapshot.shows).titles)
// 2.4.26（F-S2/F-S9）：记录归一化已抽 helpers.js normalizeRecord（以本文件版为准，含 source_cat/sub 预拆）；
// 此处只传 posterByTitle 回退（ShowDetail 传 title/sid/poster 回退，共用同一入口）。
function normCloudRec(r) {
  return normalizeRecord(r, 'cloud', { posterByTitle: posterByTitle.value })
}
function normPtRec(r) {
  return normalizeRecord(r, 'pt', { posterByTitle: posterByTitle.value })
}
const cloudItems = computed(
  () => sortRecs((props.snapshot.recent_transfers || []).filter((x) => x && typeof x === 'object').map(normCloudRec))
)
const ptItems = computed(
  () => sortRecs((props.snapshot.recent_downloads || []).filter((x) => x && typeof x === 'object').map(normPtRec))
)
const merged = computed(
  () => sortRecs(groupPackRecords(
    sortRecs([...cloudItems.value, ...ptItems.value])
  ))
)
// 2.6.35 阶段2：快照只留近 7 天 ≤300 条；查看全部/筛选时走
// /records_page 90 天索引分页拉全量历史（claims PG + 收集缓存），
// 拉到后 filtered 数据源切历史行，首屏/芯片仍用快照近 7 天。
const historyRows = ref(null)
const historyLoading = ref(false)
let historyReloadQueued = false
async function loadHistoryRows() {
  if (!props.api) return
  if (historyLoading.value) { historyReloadQueued = true; return }
  // 2.6.37：partial（90 天缓存未就绪）不锁死缓存——同 gen
  // 再次进入查看全部/筛选或快照刷新时允许重拉；非 partial
  // 才按 gen 命中缓存。
  if (historyRows.value && !historyRows.value.partial
      && historyRows.value.gen === props.snapshot.generated_at) return
  historyLoading.value = true
  const gen = props.snapshot.generated_at
  try {
    const rows = []
    let partial = false
    // 2.6.37：去掉 6 页硬上限，拉到 has_more=false 为止；
    // 200 页（10 万条）高安全上限 + 空页即停防死循环。
    // groupPackRecords 跨页合包口径不变（拉全量再合包）。
    for (let page = 1; page <= 200; page++) {
      const data = await props.api.post('/records_page', { page, page_size: 500, days: 90 })
      const batch = (data && data.rows) || []
      rows.push(...batch)
      if (data && data.partial) partial = true
      if (!data || !data.has_more || !batch.length) break
    }
    historyRows.value = { gen, rows, partial }
  } catch (e) {
    // 拉取失败保留快照近 7 天，不白屏
  } finally {
    historyLoading.value = false
    if (historyReloadQueued) {
      historyReloadQueued = false
      loadHistoryRows()
    }
  }
}
const historyMerged = computed(() => {
  if (!historyRows.value) return null
  const norm = historyRows.value.rows
    .filter((x) => x && typeof x === 'object')
    .map((r) => (r.channel === 'pt' ? normPtRec(r) : normCloudRec(r)))
  return sortRecs(groupPackRecords(sortRecs(norm)))
})
// 2.5.17：后端 api_snapshot 将 recent_transfers/recent_downloads 各截最近 200 条，
// 并下发 recent_*_total（存储总数）；标题计数改读 total，缺失/非法回退已下发列表长度，
// 避免截断后计数掉到 ≤200。total 小于已下发长度时以已下发为准（防不一致）。
function recentTotal(total, delivered) {
  const n = Number(total)
  return Number.isFinite(n) && n >= 0 ? Math.max(n, delivered) : delivered
}
const cloudTotal = computed(() => recentTotal(props.snapshot.recent_transfers_total, cloudItems.value.length))
const ptTotal = computed(() => recentTotal(props.snapshot.recent_downloads_total, ptItems.value.length))
// merged 是 groupPackRecords 分组后条数，截断外记录的分组结果前端无从得知；
// 「共 N 条」= 已下发分组数 + 截断外原始条数：未截断时与原 merged.length 完全一致，
// 截断时仅多算截断外本会被分组合并的条数，量级恢复。
const mergedTotal = computed(
  () => merged.value.length + (cloudTotal.value - cloudItems.value.length) + (ptTotal.value - ptItems.value.length)
)
// 2.6.17：带订阅 sid 且已入库/洗版入库的 115 整理记录是用户订阅成果，
 // 默认「全部」必须可见；无 sid 的批量整理/分享整理仍按原口径隐藏降噪。
// 同文件已有最初来源行（带 final_status）时，重复中间整理行默认也隐藏
function finalStageKeys(rows) {
  const keys = new Set()
  for (const x of rows || []) {
    if (x.final_status) keys.add(`${x.sid ?? x.title}|${x.eps}`)
  }
  return keys
}
function isDuplicateIntermediate(x, keys) {
  return isOrganizeRow(x) && !x.final_status && keys.has(`${x.sid ?? x.title}|${x.eps}`)
}
function isOrganizeRow(x) {
  return String(x.source_cat || '') === '115' || ['115/分享整理', '115/网盘整理'].includes(String(x.organize_method || ''))
}
function isSubscribedLibraryRecord(x) {
  return Boolean(x && x.sid) && ['已入库', '洗版入库', '已洗版'].includes(String(x.status || ''))
}
// 2.6.26 最新记录终稿：当日 00:00 起全部真实记录（同文件多阶段合并 1 行、
 // 洗版分开、历史补录不进）；首屏 20 条两列各 10，超出展开剩余；
 // 当日 0 条回退最近 6 条并标注「今日暂无，展示最近记录」。
const latestExpanded = ref(false)
const latestBase = computed(() => {
  const fKeys = finalStageKeys(merged.value)
  // 2.6.28（终极规格#7）：最新记录过滤主动删除/已删除/过滤/补录/中间行。
  return merged.value.filter((x) => !x.is_backfill && !x.stage_hidden_default && !isDuplicateIntermediate(x, fKeys) && (!isOrganizeRow(x) || isSubscribedLibraryRecord(x)) && String(x.status || '') !== '过滤' && !['已删除', '主动删除', '下载失败', '整理失败', '分享失败', 'ignored', 'unrecognized'].includes(String(x.final_status || x.status || '')) && normStatusText(x.final_status || x.status, x) !== '主动删除')
    .map((x) => x.final_status ? { ...x, status: x.final_status, storage_stage: x.final_storage_stage || x.storage_stage } : x)
})
const latestAll = computed(() => latestBase.value.filter((x) => isTodayRec(x)))
const latestFallback = computed(() => latestAll.value.length === 0)
const preview = computed(() => {
  // 2.6.28（#7）：固定首屏 20 条（左右各 10）；今日不足顺延历史补满，
  // 今日超 20 条展开当日剩余。
  if (latestAll.value.length >= 20) {
    return latestExpanded.value ? latestAll.value : latestAll.value.slice(0, 20)
  }
  const todaySet = new Set(latestAll.value)
  const fill = latestBase.value.filter((x) => !todaySet.has(x))
  return [...latestAll.value, ...fill].slice(0, 20)
})
// 2.5.26（哥哥定）：双列固定一列 10 个（共 20 个），不再按实测高度
// 分列偏离 10/10；不足 20 条时左右按条数对半均衡，右列为空时模板隐藏。
const splitIdx = computed(() => latestExpanded.value && latestAll.value.length > 20
  ? Math.ceil(preview.value.length / 2)
  : Math.min(10, Math.ceil(preview.value.length / 2)))
const leftItems = computed(() => preview.value.slice(0, splitIdx.value))
const rightItems = computed(() => preview.value.slice(splitIdx.value))
const hint = computed(
  () => `115 网盘 ${cloudTotal.value} 条 · MP 下载 ${ptTotal.value} 条`
)
// 2.6.26 今日网盘转存谓词：快筛数字与点击明细严格同一口径（含电影、按条、补录不计）。
function isTransferTodayRow(r) {
  if (!r || r.is_backfill || r.channel !== 'cloud') return false
  if (r.stage_hidden_default) return false
  const s = String(r.status || '')
  if (s === '过滤' || r.is_failed) return false
  const raw = String(r.transfer_at || '').trim()
  if (raw) return isTodayRaw(raw)
  if (String(r.origin_at_raw || '').trim()) return isTodayRaw(String(r.origin_at_raw))
  // 2.6.28（#9）：transfer_at 为空的主动订阅/频道监控今日入库
  // （含电影）同样计入今日网盘转存，不再漏算成 0。
  const cat = dispCat(r)
  if (['TTD搜索', '频道监控'].includes(cat)
      && ['已入库', '洗版入库', '已洗版', '已整理', '待Emby验真', '已整理·待确认'].includes(String(r.final_status || s))
      && String(r.organize_at || '').trim()) {
    return isTodayRaw(String(r.organize_at))
  }
  return (s === '已转存' || s === '转存待整理') && isTodayRec(r)
}
function isTodayRaw(raw) {
  const todayStr = todayCst()
  if (/T|\+|Z$/.test(raw)) {
    const d = new Date(raw)
    return !Number.isNaN(d.getTime()) && fmtCstDate(d) === todayStr
  }
  return raw.slice(0, 10) === todayStr
}
// 2.6.28（终极规格#9）：5 枚快筛芯片与点击明细共用同一谓词
// chipPredicate，数字与明细条数严格相等（含电影、补录不计）。
function chipPredicate(preset, r, fKeys) {
  if (!r || r.is_backfill) return false
  const s = String(r.status || '')
  if (preset === 'organize_today') {
    // 今日 115 整理：整理阶段行（含默认隐藏中间行）今日整理完成。
    if (r.channel !== 'cloud') return false
    if (!isOrganizeRow(r) && !stageLabel(r)) return false
    const orgAt = String(r.organize_at || '').trim()
    return orgAt ? isTodayRaw(orgAt) : (isTodayRec(r) && ['已入库', '洗版入库', '已洗版', '已删除'].includes(s))
  }
  if (r.stage_hidden_default || isDuplicateIntermediate(r, fKeys)) return false
  if (preset === 'pt_today') {
    return ['MP搜索', 'MP-RSS', 'MP-PT'].includes(dispCat(r)) && !r.is_ttd_history && isTodayRec(r)
  }
  if (preset === 'monitor_today') {
    return dispCat(r) === '频道监控' && isTodayRec(r)
  }
  if (preset === 'transfer_today') {
    return isTransferTodayRow(r)
  }
  if (preset === 'failed') {
    // 近 7 日失败（口径标清）：is_failed 且主时间在近 7 日内。
    if (!r.is_failed) return false
    const d = String(recDisplayAt(r) || '').slice(0, 10)
    return !!d && d >= cstDateOffset(-6)
  }
  return false
}
function chipRows(preset) {
  const fKeys = finalStageKeys(merged.value)
  return merged.value.filter((r) => chipPredicate(preset, r, fKeys))
}
const transferTodayRows = computed(() => chipRows('transfer_today'))
const topChips = computed(() => {
  const ptN = chipRows('pt_today').length
  const monRows = chipRows('monitor_today')
  const monFiltered = monRows.filter((r) => String(r.status || '') === '过滤').length
  const trToday = transferTodayRows.value.length
  const orgToday = chipRows('organize_today').length
  const failN = chipRows('failed').length
  return [
    { text: `今日 MP-PT ${ptN} 条`, preset: 'pt_today' },
    { text: monFiltered ? `今日频道监控 ${monRows.length} 条(含过滤 ${monFiltered})` : `今日频道监控 ${monRows.length} 条`, preset: 'monitor_today' },
    { text: `今日网盘转存 ${trToday} 条`, preset: 'transfer_today' },
    { text: `今日 115 整理 ${orgToday} 条`, preset: 'organize_today' },
    // 失败标口径，>0 柔和红显。
    { text: `近7日失败 ${failN} 条`, preset: 'failed', color: failN > 0 ? 'error' : undefined }
  ]
})
const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '已入库', value: '入库' },
  { label: '待验真', value: '待验真' },
  { label: '进行中', value: '已下载' },
  { label: '洗版', value: '洗版' },
  { label: '已删除', value: '已删除' },
  { label: '失败', value: '失败' }
]
// 2.6.41 哥哥定：渠道筛选「主动订阅」改名「TTD搜索」（与首次订阅
// 的主动订阅概念区分，实为 TTD 搜索转存渠道），排 MP-PT 后面；
// value 仍用「主动订阅」内部口径，筛选谓词/快筛预设不变。
// 2.6.44 哥哥拍板：紧凑按钮序 全部|MP搜索|MP-RSS|TTD搜索|
// 频道监控|手动链接|115网盘（手动链接在频道监控后、115 前）；
// MP 历史无触发证据行 display_cat=MP-PT，归 MP搜索/MP-RSS 之外
// 单列匹配（见 filtered catHit），不猜触发方式。
const channelOptions = [
  { label: '全部', value: 'all' },
  { label: 'MP搜索', value: 'MP搜索' },
  { label: 'MP-RSS', value: 'MP-RSS' },
  { label: 'TTD搜索', value: 'TTD搜索' },
  { label: '频道监控', value: '频道监控' },
  { label: '手动链接', value: '手动链接' },
  { label: '115网盘', value: '115网盘' }
]
// 显示分类：后端 source_cat=115（网盘整理/分享整理）归到「115网盘」，所有「主动订阅*」统一归到「主动订阅」
function dispCat(r) {
  return dispRecordCat(r)
}
// 2.6.48 来源选项按渠道联动白名单：TTD搜索只观影/Re0/扣积分
// （扣积分恒末位），MP搜索/MP-RSS 只 PT 站点+多站，频道监控只
// 频道名，手动链接只机器人，115网盘只整理方式/115存量；
// 渠道「全部」隐藏来源行（2.6.49 哥哥定）。防 MP 站点串入 TTD。
function channelSubAllowed(cat, sub) {
  if (!sub || sub === '过滤') return false
  if (cat === 'all') return true
  if (cat === 'TTD搜索') return ['观影', 'Re0', '栖影', '扣积分'].includes(sub)
  if (cat === 'MP搜索' || cat === 'MP-RSS') {
    return !['观影', 'Re0', '栖影', '扣积分', '多来源', '机器人', '频道未知',
      '115存量', '网盘整理', '分享整理', 'TTD', '直转兜底'].includes(sub)
  }
  if (cat === '频道监控') {
    // 栖影转发识别走频道监控，允许「栖影」子来源（Re0 旧排除口径不变）
    return !['观影', 'Re0', '扣积分', '多来源', '多站', '机器人',
      '115存量', '网盘整理', '分享整理'].includes(sub)
  }
  if (cat === '手动链接') return sub === '机器人'
  if (cat === '115网盘') return ['网盘整理', '分享整理', '115存量'].includes(sub)
  return false
}
const channelSubOptions = computed(() => {
  const cat = filterChannel.value
  const subs = new Set()
  // 2.6.49 根因修复：选项须与列表同源——列表筛选走 90 天
  // historyMerged，选项原只扫近 7 天快照 merged，旧站点（彩虹岛/
  // 天空/憨憨等）漏显。历史未拉到时先用快照兜底，拉到自动补全；
  // 白名单只做渠道类别过滤，不写死站名，各渠道同口径。
  const sourceRows = historyMerged.value || merged.value
  for (const r of sourceRows) {
    const rCat = dispCat(r)
    if ((cat === 'all' || rCat === cat) && dispRecordSub(r)) {
      if ((cat === 'TTD搜索' || cat === 'all') && rCat === 'TTD搜索'
          && Number(r.points) > 0) subs.add('扣积分')
      if (channelSubAllowed(cat, dispRecordSub(r))) {
        subs.add(dispRecordSub(r))
      }
    }
    // 115网盘筛选仍可按整理方式细分（分享整理行来源列已显示最初来源）
    if ((cat === '115网盘' || cat === 'all') && r.organize_method) {
      const orgSub = String(r.organize_method).replace('115/', '')
      if (channelSubAllowed(cat, orgSub)) subs.add(orgSub)
    }
  }
  // 按 MP 站点管理顺序排，只用快照 site_order（2.4.26 F-M4：AppPage 不传 api，/site_order 实时拉取
  // 永远走不到，已删 onMounted 拉取）；不在列表的放最后、字母序兜底
  const order = (props.snapshot && props.snapshot.site_order) || []
  const rank = new Map(order.map((n, i) => [String(n), i]))
  // 115网盘渠道：网盘整理在前、分享整理在后（不跟字母序）
  if (cat === '115网盘') {
    rank.set('网盘整理', 0)
    rank.set('分享整理', 1)
  }
  const sorted = [...subs].sort((a, b) => {
    // 2.6.40（哥哥定）：来源筛选「扣积分」恒放最后一位。
    if (a === '扣积分') return 1
    if (b === '扣积分') return -1
    const ra = rank.has(a) ? rank.get(a) : 1e9
    const rb = rank.has(b) ? rank.get(b) : 1e9
    return ra !== rb ? ra - rb : a.localeCompare(b)
  })
  return [{ label: '全部', value: 'all' }, ...sorted.map((s) => ({ label: s, value: s }))]
})
function setChannel(v) {
  filterChannel.value = v
  filterChannelSub.value = 'all'
}
// 2.4.26（U-M4）：总表横条键盘可达——Enter/空格切换展开；guard 只放行直接落在横条本身的按键，
// 内层按钮（查看全部等）上的按键不冒泡触发，避免一次按键既点按钮又折叠。点击行为不变（仍整条可点）。
function onRecSummaryKeydown(e) {
  if (e.target !== e.currentTarget) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    showFullTable.value = !showFullTable.value
  }
}
function isTodayRec(r) {
  if (!r || r.is_backfill) return false
  // 2.6.28（#5）：判今日与排序/卡片显示共用 display_at。
  const raw = String(recDisplayAt(r) || '').trim()
  if (!raw) return false
  const todayStr = todayCst()
  if (/T|\+|Z$/.test(raw)) {
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return false
    return fmtCstDate(d) === todayStr
  }
  return raw.slice(0, 10) === todayStr
}
const showFullTable = ref(false)
const showAllRows = ref(false)
const allLimit = ref(200)
const filteredLimit = ref(120) // 2.4.87：筛选结果超过 120 条可加载更多
const recBoxRef = ref(null)
const filterStatus = ref('all')
const filterChannel = ref('all')
const filterChannelSub = ref('all')
const filterPoints = ref('all')
const filterToday = ref(false)
// 2.6.39 哥哥改定：无手动明细开关，明细显隐完全由双排序口径
// 控制——按最终入库显示各阶段明细，按首次获取只显示最初来源
// 主行；localStorage 恢复口径时明细状态随口径（computed 派生）。
const showStageDetail = computed(() => stageDetailForSortMode(sortMode.value))
const chipPreset = ref('')
const keyword = ref('')
const keywordInput = ref('')
function applyKeyword() {
  keyword.value = String(keywordInput.value || '').trim().slice(0, 40)
  // 2.6.45 搜索框在「转存记录」行右侧，表格收起时搜了自动展开看结果
  if (keyword.value) showFullTable.value = true
}
function clearKeyword() {
  keywordInput.value = ''
  keyword.value = ''
}
function resetFilter() {
  showAllRows.value = false
  filterStatus.value = 'all'
  filterChannel.value = 'all'
  filterChannelSub.value = 'all'
  filterPoints.value = 'all'
  filterToday.value = false
  chipPreset.value = ''
  keyword.value = ''
  keywordInput.value = ''
}
function applyChipFilter(preset) {
  resetFilter();      showFullTable.value = true
  // 2.6.28（#9）：五芯片统一 chipPreset 谓词，明细与数字同源。
  chipPreset.value = preset
  // 今日 115 整理快筛要看阶段行：切到按最终入库（明细随口径显示）
  if (preset === 'organize_today') sortMode.value = 'final'
  filteredLimit.value = 100000
  // 自动滚到转存记录表格（等展开渲染完）
  nextTick(() => {
    nextTick(() => {
      try {
        const el = recBoxRef.value
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      } catch (e) {}
    })
  })
}
const isFiltered = computed(
  () => filterStatus.value !== 'all' || filterChannel.value !== 'all' || filterChannelSub.value !== 'all' || filterPoints.value !== 'all' || filterToday.value || !!chipPreset.value || !!keyword.value
)
const filtered = computed(() => {
  const st = filterStatus.value
  const ch = filterChannel.value
  const chSub = filterChannelSub.value
  const ptsF = filterPoints.value
  const todayOnly = filterToday.value
  const kw = keyword.value.toLowerCase()
  const sourceRows = ((showAllRows.value || isFiltered.value) && historyMerged.value)
    ? historyMerged.value : merged.value
  const fKeys = finalStageKeys(sourceRows)
  return sourceRows.filter((r) => {
    // 2.6.28（#9）：快筛明细与芯片数字同一谓词。
    if (chipPreset.value) {
      if (!chipPredicate(chipPreset.value, r, fKeys)) return false
      if (kw) {
        const hay = ['title', 'reason', 'error_msg', 'eps', 'source'].map((k) => String(r[k] || '')).join(' ').toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    }
    const s = String(r.status || '')
    const stDisp = normStatusText(r.status, r)
    if (st === '入库') {
      if (!stDisp.startsWith('已入库') && !stDisp.startsWith('已洗版') && !['已入库', '洗版入库', '已洗版'].includes(s)) return false
    } else if (st === '待验真') {
      if (!['待 Emby 验真', '已整理·待确认', '入库告警', '转存待整理', '整理超时'].includes(stDisp)) return false
    } else if (st === '已下载') {
      if (!['已下载', '下载中', '洗版下载中', '离线下载中', '转存待整理', '已转存'].includes(stDisp) && !['已下载', '下载中', '已转存'].includes(s)) return false
    } else if (st === '失败') {
      // 2.6.48：失败筛选含下载/整理失败与 ignored/unrecognized
      // 终态（默认隐藏，筛选时可见）。
      if (!r.is_failed && !['下载失败', '整理失败', '分享失败',
        'ignored', 'unrecognized'].includes(s)) return false
    } else if (st === '已删除') {
      if (s !== '已删除' && stDisp !== '主动删除') return false
    } else if (st === '洗版') {
      if (!stDisp.startsWith('已洗版') && stDisp !== '洗版下载中' && !['洗版入库', '已洗版'].includes(s) && !r.pack_note) return false
    }
    // 2.6.26 五视图：转存记录（近7日）与筛选默认隐藏中间阶段；
    // 查看全部或筛选开启「显示各阶段明细」才展开全部阶段行。
    const stagesVisible = showStageDetail.value // 2.6.39 明细完全由口径控制，查看全部不再单独展开阶段
    if (!stagesVisible) {
      if (r.stage_hidden_default || isDuplicateIntermediate(r, fKeys)) return false
      if (st === 'all' && ch === 'all' && !chipPreset.value && isOrganizeRow(r) && !isSubscribedLibraryRecord(r)) return false
      if (st === 'all' && ch === 'all' && !chipPreset.value && String(r.status || '') === '过滤') return false
    }
    // 2.6.48 终态（已删除/失败/ignored/unrecognized）默认隐藏：
    // 无任何筛选且未查看全部时不进总表；状态/渠道/来源/关键词
    // 等任一筛选开启或查看全部时可见（已删除/失败走状态筛选）。
    const terminalStatus = ['已删除', '主动删除', '下载失败',
      '整理失败', '分享失败', 'ignored', 'unrecognized']
      .includes(String(r.final_status || s))
    if (terminalStatus && st === 'all' && ch === 'all'
        && chSub === 'all' && ptsF === 'all' && !todayOnly
        && !kw && !chipPreset.value && !showAllRows.value) {
      return false
    }
    if (ch !== 'all') {
      const orgSub = String(r.organize_method || '').replace('115/', '')
      // 渠道按最初来源匹配；选「115网盘」同时匹配含 115 整理/分享STRM 阶段的记录
      const catHit = dispCat(r) === ch || (ch === '115网盘' && (isOrganizeRow(r) || !!stageLabel(r)))
      if (!catHit) return false
      if (ch === 'TTD搜索' && chSub === '扣积分') {
        if (!(Number(r.points) > 0)) return false
      } else if (chSub !== 'all' && dispRecordSub(r) !== chSub && orgSub !== chSub) return false
    } else if (chSub !== 'all') {
      // 2.6.48 全部渠道下来源筛选同样生效（全部显全部来源）。
      const orgSub = String(r.organize_method || '').replace('115/', '')
      if (chSub === '扣积分') {
        if (!(Number(r.points) > 0)) return false
      } else if (dispRecordSub(r) !== chSub && orgSub !== chSub) return false
    }
    if (todayOnly && !isTodayRec(r)) return false
    if (ptsF === 'paid') {
      const p = r.points
      if (p === null || p === undefined || Number(p) <= 0) return false
    }
    if (kw) {
      const hay = ['title', 'reason', 'error_msg', 'eps', 'source'].map((k) => String(r[k] || '')).join(' ').toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})
// 2.4.87：近 7 日 = 今天往前 6 天（原 -7 实际含 8 天）；
const recentRows = computed(() => {
  const cutoffStr = cstDateOffset(-6)
  const d7 = filtered.value.filter((r) => String(r.at_raw || '').slice(0, 10) >= cutoffStr)
  return { rows: (d7.length ? d7 : filtered.value.slice(0, 80)).slice(0, 200),
           fallback: !d7.length }
})
watch([filterStatus, filterChannel, filterChannelSub, filterPoints,
       filterToday, chipPreset, keyword],
      () => { if (!chipPreset.value) filteredLimit.value = 120 })
watch([showAllRows, isFiltered], ([all, filteredNow]) => {
  if (all || filteredNow) loadHistoryRows()
})
// 2.6.37：查看全部/筛选态下快照刷新（generated_at 变化）
// 自动重拉历史行，partial 残缺结果随缓存就绪被全量替换。
watch(() => props.snapshot.generated_at, () => {
  if (showAllRows.value || isFiltered.value) loadHistoryRows()
})
const displayRows = computed(() => {
  const showStages = showStageDetail.value
  const rows = showAllRows.value ? filtered.value.slice(0, allLimit.value)
    : isFiltered.value ? filtered.value.slice(0, filteredLimit.value)
    : recentRows.value.rows
  const mapped = rows.map((r) => {
    if (!showStages && r.final_status) {
      // 默认只显示最初来源那条 + 最终状态
      return { ...r, status: r.final_status, storage_stage: r.final_storage_stage || r.storage_stage }
    }
    if (showStages && r.organize_method && r.stage_hidden_default) {
      // 2.6.28 收口：总表来源只显纯最初来源，不拼「→STRM」箭头尾巴；
      // 子阶段在悬停（整理方式）可见。
      const orig = originLabel(r)
      const parts = splitSource(orig, '', '')
      return { ...r, source_cat: parts.cat, source_sub: parts.sub }
    }
    return r
  })
  // 2.6.40 明细平排：全部行按当前口径时间（=左侧显示时间）严格
  // 倒序，阶段行按各自入库时间落位（helpers sortStageDetailRows）。
  return showStages ? sortStageDetailRows(mapped, sortMode.value) : mapped
})
// 2.4.26（F-S5）：总表行级派生字段一次算好（画质/悬浮窗/状态样式/来源色），模板不再每格反复调同一函数；
// computed 派生，响应性不变；RecItemCard 仍用原始 rec（卡片内各算一次，不重复）。
const tableRows = computed(() => displayRows.value.map((r) => {
  const colors = sourceColors(dispRecordCat(r), dispRecordSub(r))
  const stText = normStatusText(r.status, r)
  return {
    ...r,
    _qual: recQual(r),
    _qualTip: recQualTip(r),
    _timeTip: recTimeTip(r),
    _statusText: stText,
    _statusStyle: statusBadgeStyle(stText, !!r.is_failed),
    _catColor: colors.catColor,
    _subColor: colors.subColor,
    _epsFull: normRecEps(r, movieSids.value, movieTitles.value),
    _epsTitle: epsTitleWithCount(r, movieSids.value, movieTitles.value),
    // 2.6.25（哥哥定）：共X集放具体集数前面（如 共2集 · S01E165,E166），共X集标亮、具体集数暗色，同行不单独起行。
    _epsCount: countEps(normRecEps(r, movieSids.value, movieTitles.value)),
    _epsDetail: shortEps(normRecEps(r, movieSids.value, movieTitles.value)),
    // 2.6.28（#8）：原因与状态词相同时隐藏（不重复两遍主动删除）。
    _reasonDisp: (() => {
      const full = String(r.reason || r.error_msg || '')
      return (full.trim() === stText || shortReason(full) === stText) ? '' : full
    })()
  }
}))
function recKey(r) {
  return `${r.channel}|${r.title}|${r.eps}|${r.at_raw}|${r.status}|${r.source}|${r.id || ''}`
}
// 2.4.38：画质格/悬浮窗统一走 helpers qualAndTip（与 ShowDetail 同口径）。
function recQual(r) { return qualAndTip(r).qual }
function recQualTip(r) { return qualAndTip(r).tip }

const RecItemCard = defineComponent({
  props: {
    rec: { type: Object, required: true },
    movieSids: { type: Object, required: true },
    movieTitles: { type: Object, required: true },
    onShow: { type: Function },
    sortMode: { type: String, default: 'first' }
  },
  setup(props2) {
    return () => {
      const r = props2.rec
      const isCloud = r.channel === 'cloud'
      const isFail = !!r.is_failed
      const rTitle = String(r.title || '未知剧集')
      const rPoster = String(r.poster || '')
      const stDisp = normStatusText(r.status, r)
      const [stFg0] = statusBadgeStyle(stDisp, isFail)
      const stFg = r.status_dim ? 'var(--mpt-text-3)' : stFg0
      const srcParts = { cat: dispRecordCat(r), sub: dispRecordSub(r) }
      const { catColor: srcCatFg, subColor: srcSubFg } = sourceColors(srcParts.cat, srcParts.sub)
      const epFull = normRecEps(r, props2.movieSids, props2.movieTitles)
      const epDisp = shortEps(epFull, 40)
      // 2.4.21：卡片第三行的画质同样默认不显示 WEB-DL（与表格格子同一规则）。
      const qualText = stripWebDl(qualityWithTags(r))
      const reasonFull0 = String(r.reason || r.error_msg || '').trim()
      // 2.6.28（#8）：副行与状态词相同（如两遍主动删除）直接隐藏。
      const reasonFull = (reasonFull0 === stDisp || shortReason(reasonFull0) === stDisp) ? '' : reasonFull0
      const reason = reasonFull ? shortReason(reasonFull) : ''
      // 2.4.21：已下载超 24 小时未整理的 warn，金色显示（优先于原因）。
      const warnText = String(r.warn || '').trim()
      const hoverTip = String(r.error_msg || r.torrent_name || r.size || r.source || '')
      const pts = r.points
      const cardBd = isFail ? '1px solid rgba(248,113,113,0.35)' : '1px solid var(--mpt-w-007)'
      const cardBl = isFail ? '3px solid rgba(248,113,113,0.75)' : '3px solid var(--mpt-w-014)'
      const cardBg = isFail ? 'rgba(248,113,113,0.06)' : 'var(--mpt-w-0025)'
      const clickable = r.sid !== null && r.sid !== undefined
      const go = () => {
        if (clickable) props2.onShow?.(r.sid)
      }
      // 2.6.25（哥哥定）：共X集放具体集数前面（如 共2集 · S01E165,E166），共X集标亮、具体集数暗色，同行不单独起行。
      const epTotal = countEps(epFull)
      const midSpans = []
      const epTipTxt = epTotal > 0 ? `${epFull}（共 ${epTotal} 集）` : epFull
      midSpans.push(
        h('span', { style: 'font-size: 12.5px; white-space: nowrap;' }, [
          epTotal > 1 ? h('span', { style: 'font-weight: 600; color: var(--mpt-text-2c);' }, `共${epTotal}集 · `) : null,
          h('span', { style: epTotal >= 1 ? 'color: var(--mpt-text-3);' : 'font-weight: 600; color: var(--mpt-text-2c);' }, epDisp),
          epTipTxt ? h(resolveComponent('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
            default: () => [h('div', { style: 'padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, epTipTxt)]
          }) : null
        ])
      )
      // 第三行：渠道/来源后面接画质 · 体积 · 积分。
      const tailSpans = []
      if (qualText) {
        tailSpans.push(h('span', { style: 'font-size: 12px; color: var(--mpt-text-3); white-space: nowrap;' }, qualText))
      }
      if (r.size) {
        tailSpans.push(h('span', { style: 'font-size: 12px; color: var(--mpt-text-3); white-space: nowrap;' }, r.size))
      }
      if (isCloud && pts !== null && pts !== undefined) {
        const ptsTxt = Number(pts) === 0 ? '0 分' : `${pts} 分`
        tailSpans.push(
          h('span', { style: `font-size: 12px; font-weight: 600; white-space: nowrap; color: ${Number(pts) ? 'var(--mpt-gold)' : 'var(--mpt-text-3)'};` }, ptsTxt)
        )
      }
      return h(
        'div',
        {
          class: 'rounded-lg pa-3 mb-2',
          style: `width: 100%; min-height: 96px; display: flex; flex-direction: column; justify-content: center; background: ${cardBg}; border: ${cardBd}; border-left: ${cardBl};`
        },
        [
          h('div', { style: 'display: flex; align-items: center; gap: 12px; width: 100%;' }, [
            h(
              'div',
              {
                style: `width: 44px; min-width: 44px; aspect-ratio: 2 / 3; border-radius: 6px; overflow: hidden; background: var(--mpt-w-006);${clickable ? ' cursor: pointer;' : ''}`,
                onClick: go
              },
              [
                rPoster ? h('img', { src: rPoster, loading: 'lazy', decoding: 'async', onError: (e) => { e.target.style.display = 'none' }, style: 'width: 100%; height: 100%; object-fit: cover; display: block;' }) : h('div', { class: 'd-flex align-center justify-center text-subtitle-1 font-weight-bold text-medium-emphasis', style: 'width: 100%; height: 100%;' }, rTitle.slice(0, 1) || '?')
              ]
            ),
            h('div', { style: 'flex: 1; min-width: 0;' }, [
              h('div', { class: 'd-flex align-center justify-space-between ga-2' }, [
                h(
                  'div',
                  {
                    // 2.4.47（老板 19:28）：只有点击海报才跳详情，标题点击不跳；统一 120ms 紧凑悬浮窗替代慢原生 title。
                    style: 'font-size: 14px; font-weight: 600; color: var(--mpt-text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0;'
                  },
                  [
                    h('span', null, [
                      `《${rTitle}》`,
                      hoverTip ? h(resolveComponent('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
                        default: () => [h('div', { style: 'padding: 4px 2px; min-width: 200px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere; overflow-wrap: anywhere;' }, hoverTip)]
                      }) : null
                    ])
                  ]
                ),
                h('div', { class: 'd-flex align-center flex-shrink-0' }, [
                  // 2.4.46：已入库理由不直写，悬浮窗只挂状态文字 span 本身（activator=parent），
                  // 子节点为 VNode 数组（文字 + tooltip），不用 TEXT patchFlag（h() 默认 patchFlag 0）。
                  h('span', { style: `font-size: 12px; font-weight: ${r.status_dim ? '400' : '600'}; color: ${stFg}; white-space: nowrap;` }, [
                    stDisp,
                    h(resolveComponent('v-tooltip'), { activator: 'parent', location: 'top', maxWidth: 480 }, {
                      default: () => [h('div', { style: 'padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, recTimeTip(r).map((row) =>
                        h('div', { style: 'display: flex; gap: 8px; font-size: 10px; line-height: 1.7;' }, [
                          h('span', { style: 'color: var(--mpt-text-3); flex-shrink: 0;' }, row.label),
                          h('span', { style: (row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, row.value)
                        ])
                      ))]
                    })
                  ])
                ])
              ]),
              h('div', { class: 'd-flex align-center justify-space-between ga-2 mt-1' }, [
                h('div', { class: 'd-flex flex-wrap align-center ga-1', style: 'flex: 1; min-width: 0;' }, midSpans),
                h(
                  'span',
                  {
                    class: isFail ? 'text-caption text-error text-right flex-shrink-0' : 'text-caption text-medium-emphasis text-right flex-shrink-0',
                    style: `white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 42%; flex-shrink: 0; text-align: right;${warnText ? ' color: var(--mpt-gold); font-weight: 600;' : (stDisp.startsWith('已入库') && r.pack_note ? ' color: var(--mpt-purple-2);' : '')}`
                  },
                  (() => {
                    const rDisp = warnText || (stDisp.startsWith('已入库') ? String(r.pack_note || '') : reason) || ''
                    const rTip = stDisp.startsWith('已入库') ? (warnText || String(r.pack_note || '')) : (warnText || reasonFull)
                    return [
                      rDisp,
                      rTip ? h(resolveComponent('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
                        default: () => [h('div', { style: 'padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, rTip)]
                      }) : null
                    ]
                  })()
                )
              ]),
              h('div', { class: 'd-flex flex-wrap align-center justify-space-between text-caption mt-1 ga-2' }, [
                h(
                  'div',
                  {
                    class: 'd-flex flex-wrap align-center ga-1',
                    style: 'opacity: 0.9; font-weight: 500; min-width: 0; flex: 1; overflow: hidden;'
                  },
                  [
                    h('span', { style: `color: ${srcCatFg}; white-space: nowrap;` }, dispSourceCat(srcParts.cat)),
                    srcParts.sub ? h('span', { style: `color: ${srcSubFg}; font-weight: ${String(srcParts.sub || '').includes('Re0') ? '600' : '400'}; white-space: nowrap;` }, `/${srcParts.sub}`) : null,
                    tailSpans.length ? h('span', { style: 'color: var(--mpt-text-4); white-space: nowrap;' }, '·') : null,
                    // 2.4.22：悬浮窗只在滑到画质/体积/积分文字本身时触发——
                    // tailSpans 与 v-tooltip 包在同一个 span 里，activator="parent"
                    // 挂在这个 span 上，不挂整个 div；滑到来源文字上不触发。
                    // 2.4.21：画质/体积/积分悬浮详情（与 GapfillCard 悬浮窗同一做法；
                    // 原生 title 气泡调不了字号颜色，不用）。
                    tailSpans.length ? h('span', { style: 'display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;' }, [
                      ...tailSpans,
                      h(resolveComponent('v-tooltip'), { activator: 'parent', location: 'top', maxWidth: 480 }, {
                        default: () => [h('div', { style: 'padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, recQualTip(r).map((row) =>
                          h('div', { style: 'display: flex; gap: 8px; font-size: 10px; line-height: 1.7;' }, [
                            h('span', { style: 'color: var(--mpt-text-3); flex-shrink: 0;' }, row.label),
                            h('span', { style: (row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, row.value)
                          ])
                        ))]
                      })
                    ]) : null,
                  ]
                ),
                h('span', { class: 'text-no-wrap flex-shrink-0', style: 'color: var(--mpt-text-4);' }, recModeText(r, props2.sortMode))
              ])
            ])
          ])
        ]
      )
    }
  }
})
</script>

<style>
/* 备份 v252 全局样式（AppPage-v252.css:399-476, 827-838）：转存记录折叠横条与总表、窄屏原因双标签，非 scoped，照原样保留。 */
/* 筛选区药丸分三类（2.4.13，用户批准）：① “全部” 13px 字 / 字重 600；② 内容药丸 12px 字 / 左右 10px；③ 重置 12px 字。
   2.4.14 第 3 项：未选中改回白色（2.4.13 的统一紫描边撤销；:color 只在选中时 primary，来源行子项未选中恢复 dim 内联色）；
   三行药丸容器垂直居中（align-center）。尺寸与间距（gap 10px）不变。
   2.4.26（U-M5）：删掉三类药丸的高度覆盖（原 28px/32px !important，与 AppPage 480px 窄屏 36px 下限打架），
   高度跟随全站（窄屏 36px）；只留内边距/字号/字重。 */
.mpttd-page .rec-filter-btn.v-btn--size-small {
  padding: 0 10px !important;
  font-size: 12px !important;
}
.mpttd-page .rec-filter-btn.rec-filter-all.v-btn--size-small {
  padding: 0 12px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}
.mpttd-page .rec-filter-btn.rec-filter-reset.v-btn--size-small {
  font-size: 12px !important;
}
/* 2.4.96（老板 01:08）：搜索框统一 32px，与洗版候选表/海报墙同款（999 圆角、13px、16px 图标）。 */
/* 2.6.39 哥哥澄清：搜索框位置不变，只对齐大小——与一键洗版/补全
   （.plan-search）、订阅中心（.poster-search）同宽 200px
   （flex 0 1 200px + max-width 200px）、同高 32px、同圆角 999、
   同字号 13px、同 16px 图标，声明与 .plan-search 逐项一致。 */
.mpttd-page .rec-search { flex: 0 0 200px; width: 200px; min-width: 200px; max-width: 200px; } /* 2.6.41 哥哥定与一键洗版 .plan-search 同长 200px，flex 不收缩防筛选行拥挤时被挤短（位置不变，行满时整组换行仍右对齐） */
.mpttd-page .rec-search .v-field { height: 32px; min-height: 32px; font-size: 13px; border-radius: 999px; background: transparent; }
.mpttd-page .rec-search .v-field__input { min-height: 32px; padding-top: 0; padding-bottom: 0; font-size: 13px; }
.mpttd-page .rec-search .v-field__outline { color: var(--mpt-w-016); }
.mpttd-page .rec-search .v-field--focused .v-field__outline { color: rgb(var(--v-theme-primary)); }
.mpttd-page .rec-search .v-field__prepend-inner .v-icon, .mpttd-page .rec-search .v-field__clearable .v-icon { font-size: 16px; }
/* 2.6.38 双排序一键切换（2.6.39 移至卡片标题行右侧，原 115 计数位）：分段胶囊，
   高度与搜索框/筛选钮同排对齐（32px 外框、999 圆角）。 */
.rec-sort-toggle { display: inline-flex; align-items: center; gap: 2px; height: 32px; padding: 2px; border: 1px solid var(--mpt-w-016); border-radius: 999px; flex: 0 0 auto; box-sizing: border-box; }
.rec-sort-toggle button { appearance: none; border: 0; background: transparent; color: var(--mpt-text-3); font-size: 12px; line-height: 1; height: 26px; padding: 0 10px; border-radius: 999px; cursor: pointer; white-space: nowrap; transition: background 0.15s ease, color 0.15s ease; }
.rec-sort-toggle button:hover { color: var(--mpt-text-1); }
.rec-sort-toggle button.active { background: #7c3aed; color: #ffffff; font-weight: 600; box-shadow: 0 4px 14px rgba(124, 58, 237, 0.35); }
.fold-box {
  width: 100%;
  border: 1px solid var(--mpt-w-008);
  border-radius: 11px;
  overflow: hidden;
  background: var(--mpt-w-0016);
}
.fold-summary {
  padding: 11px 16px;
  cursor: pointer;
  user-select: none;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--mpt-gold);
  background: var(--mpt-w-002);
  transition: background 0.16s ease;
}
.fold-summary::-webkit-details-marker {
  display: none;
}
.fold-summary:hover {
  background: var(--mpt-w-0045);
}
/* 2.4.26（U-M3/U-M4）：键盘焦点必须可见——折叠头与总表横条聚焦时用 primary 紫描边。 */
.fold-summary:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.rec-table-summary:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.rec-table-box {
  width: 100%;
  margin-top: 14px;
  border: 1px solid var(--mpt-w-008);
  border-radius: 11px;
  overflow: hidden;
  background: var(--mpt-w-0016);
}
.rec-table-summary {
  flex-wrap: wrap;
  row-gap: 8px;
  padding: 11px 16px;
  font-weight: 600;
  font-size: 15px;
  color: var(--mpt-gold);
  background: var(--mpt-w-0022);
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: background 0.16s ease;
}
.rec-table-summary:hover {
  background: var(--mpt-w-0045);
}
.rec-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 13px;
}
/* table-layout 只对真正的 <table> 生效：v-table 外层 div 上的声明不起作用，
   须写到 wrapper 里的 table 上，否则 auto 布局下行数一多、长内容就把列撑宽 */
.rec-table .v-table__wrapper table {
  table-layout: fixed;
  width: 100%;
}
/* v-table 迁移后：保持透明底，透出 .rec-table-box 的底色，与其余 v-table 视觉一致 */
.rec-table.v-table,
.rec-table .v-table__wrapper {
  background: transparent;
}
.rec-table thead th {
  color: var(--mpt-text-3);
  background: var(--mpt-w-0018);
}
.rec-table tbody tr:hover {
  background: var(--mpt-w-0025);
}
.rec-table td,
.rec-table th {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* ---- 窄屏双标签默认态（桌面）：原因只显示短版，「最新记录（续）」不变 ---- */
.rec-reason-full { display: none; }
.mpt-latest-t2 { display: none; }

@media (max-width: 768px) { .rec-filter-bar { flex-wrap: wrap !important; gap: 6px !important; } }
</style>
