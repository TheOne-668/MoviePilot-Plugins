<!-- PosterWall —— 订阅中心海报墙。
     2.5.3（老板 2026-12-14 09:34）：海报墙悬浮窗不要了——去掉悬停信息层
     （已入库/最新已播/缺集/下一集及电影悬浮字段）与其样式，信息仍看角标与下方三行。其他定稿不变。
     2.5.1（老板 2026-12-14 03:20 截图）：筛选胶囊与「订阅中心」标题放一行
     （标题+胶囊+搜索框同排，胶囊区横滚、搜索靠右；原工具栏占满整行致胶囊掉到标题下一行）。其他定稿不变。
     2.4.99（老板 2026-12-14 02:06 截图）：筛选胶囊再加「已完结」（带数量，单选，
     与搜索叠加、与其他胶囊互斥，同现有筛选口径）。已完结口径与分组一致：
     剧集、非暂停/待定/未开始、无缺集、无待播、无下集、已播大于 0，即
     「暂停·完结」组里的已完结追齐（与右上已完结角标/下方已完结行同判定）；
     电影、已暂停、缺集未补齐不算。其他定稿不变。
     2.4.98（老板 01:51/01:53）：海报墙搜索框宽度与上方洗版候选表统一 200px
     （flex 0 1 200px，同口径可收缩，手机不再单独缩到 118px，胶囊区横滚不挤坏）；
     海报下方去掉「已入库/未入库」文字只留未入库橙色角标（电影下方只留上映日期，
     无日期不留空行；剧集下方本无此文字）；已暂停剧集第二行补「已暂停」
     （待定/未开始同类补状态行），凑齐标题/状态/评分三行，有下集行的正常剧集不变。
     2.4.97（老板 01:37）：未入库明显标识——电影未入库与剧集零入库在海报左下加橙色
     实心「未入库」角标（白字加粗带投影），电影下方行「未入库」同步橙色加粗，
     不再只是下方一行小字。已入库不加标，其他定稿不变。
     2.4.96（老板 01:08/01:10/01:11）：搜索框统一 32px；电影加「电影」角标（只电影、
     剧集不加）+ 上映日期（后端 release_date，订阅优先 TMDB 兜底，无日期不显示）；
     电影悬浮只显示上映日期/状态/评分/类型，去掉最新已播/缺集/下一集等电视剧字段。
     2.4.95（老板 2026-12-14 00:53/00:55/00:56 截图）：海报大小保持 2.4.94 不再缩小；
     搜索框与筛选胶囊强制同排（工具栏 nowrap，胶囊区可横滚）；海报下方去重复——
     库/新/缺只在海报角标显示，下方只留标题+下集行+评分·年份·类型行，
     最下行不再被挤成省略号，完整显示。
     2.4.93（老板 2026-12-14 00:08 授权，按预览图 posterwall-preview-2493-v2 落地）：
     分组（今日更新/本週更新/已播缺集/暂停·完结）+ 追更进度条贴海报底边 +
     状态分层（今日蓝描边柔光、缺集橙标、暂停降饱和）+ 顶部搜索与筛选胶囊带数量 +
     顶部统计关键数字着色 + 悬浮信息（已入库/最新已播/缺集/下一集，标题只在下方出现一次）。
     定稿红线不变：只点海报进详情、无补搜按钮、左上角无电影/剧集角标、今日播出最前
     （组内保持原排序：下一集日期升序）、徽标自然周、左下库角标多季带季数、
     卡片评分·年份·单类型。
     分组口径：今日=最新已播或下一集是今天；本周=仍在播（有待播/下集）的活跃剧集
     （含下集日期待定者，按下一集播出日排）；已播缺集=已播完还没补齐；
     暂停·完结=已暂停/待定/未开始、电影、已完结追齐。 -->
<template>
  <v-card class="mb-4 plugin-card">
    <v-card-title class="poster-head">
      <v-icon size="18" class="mr-2 card-title-icon">mdi-television-play</v-icon>
      <span class="card-title-text">订阅中心</span>
      <div class="poster-toolbar">
      <div class="poster-filters" role="group" aria-label="订阅筛选">
        <button
          v-for="f in filterDefs"
          :key="f.key"
          type="button"
          class="poster-filter-chip"
          :class="{ active: filter === f.key }"
          :aria-pressed="filter === f.key"
          @click="filter = f.key"
        >{{ f.label }} <span class="poster-filter-count">{{ f.count }}</span></button>
      </div>
      <label class="poster-search">
        <v-icon size="16">mdi-magnify</v-icon>
        <input v-model.trim="query" type="search" placeholder="搜索剧名" aria-label="搜索剧名" />
      </label>
      </div>
    </v-card-title>
    <v-card-text>
      <div v-if="posterShows.length" class="poster-stats">
        <span>共 <b>{{ posterShows.length }}</b> 部</span>
        <span>今日更新 <b class="stat-today">{{ todayCount }}</b> 部</span>
        <span>已播缺 <b class="stat-miss">{{ wallMiss }}</b> 集</span>
        <span>本周待播 <b>{{ weekPendingEps }}</b> 集</span>
      </div>
      <template v-if="groups.length">
        <section v-for="g in groups" :key="g.key" class="poster-group" @click="onGroupBlankClick(g, $event)">
          <div class="poster-group-head">
            <span class="poster-group-bar" :style="{ background: g.color }"></span>
            <span class="poster-group-title">{{ g.title }}</span>
            <span class="poster-group-count">{{ g.items.length }} 部</span>
            <v-spacer />
            <span class="poster-group-note">{{ g.note }}</span>
          </div>
          <div :ref="g.key === 'paused' ? setPausedGridEl : undefined" class="poster-grid">
            <PosterItem
              v-for="b in visibleGroupItems(g)"
              :key="b.sid"
              :show="b"
              :on-show="onShow"
            />
          </div>
          <div v-if="g.key === 'paused' && g.items.length > pausedLimit" class="poster-fold-more">
            <button type="button" class="poster-fold-btn" @click="pausedExpanded = !pausedExpanded">
              {{ pausedExpanded ? '收起 ▴' : `展开其余 ${g.items.length - pausedLimit} 部 ▾` }}
            </button>
          </div>
        </section>
      </template>
      <div v-else-if="posterShows.length" class="text-center text-medium-emphasis py-6">
        暂无符合条件的订阅。
        <button type="button" class="poster-clear" @click="query = ''; filter = 'all'">清除筛选</button>
      </div>
      <div v-else class="text-center text-medium-emphasis py-6">暂无订阅，请先在 MoviePilot 里添加订阅，再回来查看海报墙。</div>
      <details v-if="unlinked.length" class="fold-box" style="margin-top: 12px" @toggle="onUnlinkedToggle">
        <summary class="fold-summary" style="font-size: 13.5px; color: var(--mpt-text-2c)">
          {{ (unlinkedOpen ? ' ▾ 收起未联动 / 未监控清单（' : ' ▸ 展开未联动 / 未监控清单（') + unlinked.length + ' 部：电影、待定或未关联剧集） ' }}
        </summary>
        <div style="width: 100%; overflow: auto; border-top: 1px solid rgba(128,128,128,0.14)">
          <v-table hover density="compact" class="unlinked-table" style="width: 100%; table-layout: fixed">
            <thead>
              <tr>
                <th class="text-start text-no-wrap" style="width: 26%; padding: 0 12px">剧名</th>
                <th class="text-center text-no-wrap" style="width: 12%; padding: 0 12px">状态</th>
                <th class="text-center text-no-wrap" style="width: 12%; padding: 0 12px">缺集</th>
                <th class="text-start text-no-wrap" style="width: 34%; padding: 0 12px">原因</th>
                <th class="text-center text-no-wrap" style="width: 16%; padding: 0 12px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in unlinked" :key="u.sid">
                <td class="font-weight-medium text-no-wrap" style="width: 26%; padding: 0 12px; overflow: hidden; text-overflow: ellipsis">《{{ u.title || u.sid }}》</td>
                <td class="text-center text-no-wrap" style="width: 12%; padding: 0 12px">{{ stateMap[u.state] || u.state || '—' }}</td>
                <td class="text-center text-no-wrap" style="width: 12%; padding: 0 12px">{{ u.kind === 'movie' ? '—' : (u.missing_eps !== null && u.missing_eps !== undefined ? String(u.missing_eps) : '—') }}</td>
                <td class="text-start text-medium-emphasis" style="width: 34%; padding: 0 12px">{{ u.reason || '未联动' }}</td>
                <td class="text-center text-no-wrap" style="width: 16%; padding: 0 12px">
                  <v-btn v-if="u.suggestion === 'link' || u.suggestion === 'link_disabled'" size="small" color="primary" :loading="posterBusy[u.sid]" :disabled="posterBusy[u.sid]" @click="onLink(u.sid)">立即联动</v-btn>
                  <v-btn v-else-if="u.suggestion === 'search'" size="small" color="primary" :loading="posterBusy[u.sid]" :disabled="posterBusy[u.sid]" @click="onSearch(u.sid)">一次性搜索</v-btn>
                  <span v-else class="text-medium-emphasis">暂不处理</span>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
      </details>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { computed, defineComponent, h, ref } from 'vue'
import { latestAirDate, nextAirDate, todayCst, weekdayZh, weekOffset, posterStateMap, posterTopBadge, downloadRelText } from '../utils/helpers.js'

const props = defineProps({
  snapshot: {},
  api: {},
  onShow: { type: Function },
  onNotice: { type: Function },
  onRefresh: { type: Function }
})

const stateMap = posterStateMap
const query = ref('')
const filter = ref('all')

function isTodayShow(s, today) {
  return String(s.kind || '') !== 'movie' && String(s.state || 'R') === 'R' &&
    (latestAirDate(s)[1] === today || nextAirDate(s)[1] === today)
}
// 2.4.99 已完结口径：与分组「暂停·完结」里的已完结追齐一致——剧集、
// 非暂停/待定/未开始、无缺集、无待播、无下集、已播大于 0（同右上
// 已完结角标与下方已完结行判定）；电影/已暂停/缺集未补齐不算。
function isFinishedShow(s) {
  const st = String(s.state || 'R')
  return String(s.kind || '') !== 'movie' && st !== 'S' && st !== 'P' && st !== 'N' &&
    Number(s.missing_eps || 0) === 0 && Number(s.unaired_eps || 0) === 0 &&
    Number(s.max_aired || 0) > 0 && Number(nextAirDate(s)[0] || 0) === 0
}
// 2.4.93 分组口径（见文件头）：四组互斥、全覆盖，不漏任何一部。
function groupKeyOf(s, today) {
  const st = String(s.state || 'R')
  if (isTodayShow(s, today)) return 'today'
  const isMovie = String(s.kind || '') === 'movie'
  const missN = Number(s.missing_eps || 0)
  const unairedN = Number(s.unaired_eps || 0)
  const nextEp = Number(nextAirDate(s)[0] || 0)
  if (!isMovie && st === 'R' && (unairedN > 0 || nextEp > 0)) return 'week'
  if (!isMovie && missN > 0) return 'missing'
  return 'paused'
}

const posterShows = computed(() => {
  const today = todayCst()
  // 排序保持定稿：① 今日播出排最前面；② 同组内按下一集播出日期升序（无下集/无日期排最后）。
  const nextD = (s) => String(nextAirDate(s)[1] || '').trim() || '9999-99-99'
  return [...props.snapshot.shows || []].sort((a, b) => {
    const aToday = isTodayShow(a, today) ? 0 : 1
    const bToday = isTodayShow(b, today) ? 0 : 1
    if (aToday !== bToday) return aToday - bToday
    const da = nextD(a)
    const db = nextD(b)
    if (da !== db) return da < db ? -1 : 1
    return 0
  })
})
const unlinked = computed(() => props.snapshot.unlinked || [])
const wallMiss = computed(() => posterShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0))
const todayCount = computed(() => {
  const today = todayCst()
  return posterShows.value.filter((s) => groupKeyOf(s, today) === 'today').length
})
// 本周待播集数：集号大于最新已播、播出日在今天至本周日（自然周，周一起）之间的集数。
const weekPendingEps = computed(() => {
  const today = todayCst()
  const m = today.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return 0
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const sunday = new Date(d)
  sunday.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7) - 1))
  const pad = (n) => String(n).padStart(2, '0')
  const sundayStr = `${sunday.getFullYear()}-${pad(sunday.getMonth() + 1)}-${pad(sunday.getDate())}`
  let n = 0
  for (const s of posterShows.value) {
    if (String(s.kind || '') === 'movie') continue
    const maxAired = Number(s.max_aired || 0)
    for (const [ep, date] of Object.entries(s.air_dates || {})) {
      const ds = String(date || '').trim()
      if (Number(ep) > maxAired && ds >= today && ds <= sundayStr) n += 1
    }
  }
  return n
})
const warnSidSet = computed(() => {
  const s = new Set()
  const bySid = props.snapshot?.v2_summary?.by_sid || {}
  for (const [k, list] of Object.entries(bySid)) {
    if (Array.isArray(list) && list.some((c) => c && c.state === 'VERIFY_WARN')) s.add(String(k))
  }
  return s
})
const filterDefs = computed(() => {
  const today = todayCst()
  const all = posterShows.value
  const warnCnt = all.filter((s) => warnSidSet.value.has(String(s.sid))).length
  const defs = [
    { key: 'all', label: '全部', count: all.length },
    { key: 'today', label: '今日', count: all.filter((s) => groupKeyOf(s, today) === 'today').length },
    { key: 'missing', label: '缺集', count: all.filter((s) => Number(s.missing_eps || 0) > 0).length },
    { key: 'movie', label: '电影', count: all.filter((s) => String(s.kind || '') === 'movie').length },
    { key: 'tv', label: '剧集', count: all.filter((s) => String(s.kind || '') !== 'movie').length },
    { key: 'paused', label: '暂停', count: all.filter((s) => String(s.state || '') === 'S').length },
    { key: 'finished', label: '已完结', count: all.filter((s) => isFinishedShow(s)).length }
  ]
  if (warnCnt > 0) defs.splice(2, 0, { key: 'alert', label: '告警', count: warnCnt })
  return defs
})
const filteredShows = computed(() => {
  const today = todayCst()
  const q = query.value.toLowerCase()
  return posterShows.value.filter((s) => {
    if (q && !String(s.title || '').toLowerCase().includes(q)) return false
    switch (filter.value) {
      case 'today': return groupKeyOf(s, today) === 'today'
      case 'alert': return warnSidSet.value.has(String(s.sid))
      case 'missing': return Number(s.missing_eps || 0) > 0
      case 'movie': return String(s.kind || '') === 'movie'
      case 'tv': return String(s.kind || '') !== 'movie'
      case 'paused': return String(s.state || '') === 'S'
      case 'finished': return isFinishedShow(s)
      default: return true
    }
  })
})
const groups = computed(() => {
  const today = todayCst()
  const defs = [
    { key: 'today', title: '今日更新', color: '#38bdf8', note: '' },
    { key: 'week', title: '本周更新', color: '#a78bfa', note: '按下一集播出日排' },
    { key: 'missing', title: '已播缺集', color: '#fb923c', note: '播完还没补齐' },
    { key: 'paused', title: '电影 · 暂停与完结', color: '#94a3b8', note: '' } // 2.6.39 分组标题改名（哥哥定） // 2.4.96（老板 01:12）：删分组头标注文案，降饱和效果本身保留
  ]
  return defs
    .map((d) => ({ ...d, items: filteredShows.value.filter((s) => groupKeyOf(s, today) === d.key) }))
    .filter((g) => g.items.length)
    .map((g) => (g.key === 'today' ? { ...g, note: `今天追这 ${g.items.length} 部` } : g))
})
const posterBusy = ref({})
const unlinkedOpen = ref(false)
const pausedExpanded = ref(false)
const pausedCols = ref(8)
let pausedGridRo = null
function updatePausedCols(el) {
  if (!el) return
  const w = el.clientWidth || 0
  if (w > 0) pausedCols.value = Math.max(2, Math.floor((w + 14) / (148 + 14)))
}
function setPausedGridEl(el) {
  if (pausedGridRo) {
    pausedGridRo.disconnect()
    pausedGridRo = null
  }
  if (!el) return
  updatePausedCols(el)
  if (typeof ResizeObserver !== 'undefined') {
    pausedGridRo = new ResizeObserver(() => updatePausedCols(el))
    pausedGridRo.observe(el)
  }
}
const pausedLimit = computed(() => pausedCols.value * 2)
function visibleGroupItems(g) {
  if (g.key === 'paused' && !pausedExpanded.value && g.items.length > pausedLimit.value) {
    return g.items.slice(0, pausedLimit.value)
  }
  return g.items
}
// 2.6.39 点空白快速收起（哥哥截图）：展开的「电影·暂停与完结」
// 分组下方大片空白，点空白即收起，不必滚到底部收起钮。只认空白
// 本身：点海报卡片/按钮/链接/输入框一律不误触（closest 拦截）。
function onGroupBlankClick(g, e) {
  if (!g || g.key !== 'paused' || !pausedExpanded.value) return
  const el = e && e.target
  if (el && typeof el.closest === 'function'
      && el.closest('.poster-card-item, button, a, input, select, textarea, [role="button"]')) return
  pausedExpanded.value = false
}
function onUnlinkedToggle(e) {
  unlinkedOpen.value = e.target.open
}
async function onSearch(sid) {
  if (posterBusy.value[sid]) return
  posterBusy.value[sid] = true
  try {
    const r = await props.api.post('/search_missing', {
      subscribe_id: sid
    })
    props.onNotice(`已开始一次性搜索（订阅 ${r.subscribe_id}），完成后发通知`, true)
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '搜索失败', false)
  } finally {
    posterBusy.value[sid] = false
  }
}
async function onLink(sid) {
  if (posterBusy.value[sid]) return
  posterBusy.value[sid] = true
  try {
    await props.api.post('/link_disabled', { subscribe_id: sid })
    props.onNotice(`订阅 ${sid} 已联动（启用），正在刷新快照`, true)
    props.onRefresh()
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '联动失败', false)
  } finally {
    posterBusy.value[sid] = false
  }
}

const PosterItem = defineComponent({
  props: {
    show: { type: Object, required: true },
    onShow: { type: Function, required: true }
  },
  setup(props2) {
    return () => {
      const b = props2.show
      const haveN = Number(b.have_eps || 0)
      const rangeN = Number(b.range_eps || 0)
      const missN = Number(b.missing_eps || 0)
      const unairedN = Number(b.unaired_eps || 0)
      const title = String(b.title || '')
      const poster = String(b.poster || '').trim()
      const sid = b.sid
      const [nextEp, nextAirD] = nextAirDate(b)
      const [latestEp, latestAirD] = latestAirDate(b)
      const today = todayCst()
      const isMovie = String(b.kind || '') === 'movie'
      const movieUnobtained = isMovie && !b.movie_obtained
      const st = String(b.state || 'R')
      const isPaused = st === 'S'
      const isToday = !isMovie && st === 'R' && (latestAirD === today || nextAirD === today)
      const seasonN = Number(b.season || 1)
      const multiSeason = Number(b.seasons_total || 0) > 1
      const seasonPrefix = multiSeason ? `S${String(seasonN).padStart(2, '0')}` : ''
      const airDates = b.air_dates || {}
      let epEnd = nextEp
      if (nextEp > 0 && nextAirD) {
        let e = nextEp + 1
        while (String(airDates[String(e)] || '').trim() === nextAirD) {
          epEnd = e
          e += 1
        }
      }
      const epLabel = nextEp > 0 ? (epEnd > nextEp ? `${seasonPrefix}E${nextEp}-E${epEnd}` : `${seasonPrefix}E${nextEp}`) : ''
      const isNextToday = nextEp > 0 && nextAirD === today
      const whenText = (dateStr) => {
        if (!dateStr) return '待定'
        if (dateStr === today) return '今天'
        const off = weekOffset(dateStr, today)
        if (off === 0) return weekdayZh(dateStr)
        if (off === 1) return '下' + weekdayZh(dateStr)
        return dateStr.length >= 10 ? dateStr.slice(5) : dateStr
      }
      const badges = []
      const wOff = nextEp > 0 && nextAirD ? weekOffset(nextAirD, today) : null
      let nextWeekday = ''
      if (wOff === 0) nextWeekday = weekdayZh(nextAirD)
      else if (wOff === 1) nextWeekday = '下' + weekdayZh(nextAirD)
      if (isMovie) {
        badges.push(h('div', { class: 'poster-badge-movie' }, '电影'))
      } else if (isToday) {
        badges.push(h('div', { class: 'poster-badge-today' }, '今日'))
      } else if (nextWeekday) {
        badges.push(
          h(
            'div',
            {
              style: 'position: absolute; top: 6px; left: 6px; padding: 1.5px 6px; border-radius: 6px; font-size: 10.5px; font-weight: 600; line-height: 1.35; background: rgba(37, 99, 235, 0.82); border: 1px solid rgba(147, 197, 253, 0.42); backdrop-filter: blur(6px); color: #ffffff; z-index: 3; pointer-events: none;'
            },
            nextWeekday
          )
        )
      }
      // 2.5.4（老板 2026-12-14 09:50）：今日新播集还没入库才显示文字「缺 N 集」
      // （N=今日播出且不在 have_list 的集数）；其他情况当前季有缺集只在右上角
      // 叠黄色小点（有状态角标叠在其右上角、无则单独在右上角）。电影不加。
      const haveSet = new Set((b.have_list || []).map((x) => Number(x)))
      const todayMissN = isMovie ? 0 : Object.entries(airDates).filter(
        ([ep, date]) => String(date || '').trim().slice(0, 10) === today && !haveSet.has(Number(ep))
      ).length
      const showTodayMissText = !isMovie && st !== 'S' && st !== 'P' && st !== 'N' && todayMissN > 0
      const topR = posterTopBadge({ state: st, isMovie, missN, unairedN, posterWall: true, todayMissN: showTodayMissText ? todayMissN : 0, bestVersion: Number(b.best_version || 0), obtained: !!b.movie_obtained, priority: Number(b.current_priority || 0), haveN, maxAired: Number(b.max_aired || 0) })
      if (topR) {
        badges.push(
          h(
            'div',
            {
              style: `position: absolute; top: 6px; right: 6px; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 600; line-height: 1.35; background: ${topR[1]}; backdrop-filter: blur(6px); color: ${topR[2]}; z-index: 3; pointer-events: none;`
            },
            topR[0]
          )
        )
      }
      if (!isMovie && missN > 0 && !showTodayMissText) {
        badges.push(
          h('div', {
            class: 'poster-badge-miss-dot',
            title: `缺 ${missN} 集`,
            style: `position: absolute; top: ${topR ? 1 : 6}px; right: ${topR ? 1 : 6}px; width: 10px; height: 10px; border-radius: 50%; background: #facc15; border: 1.5px solid rgba(15, 23, 42, 0.85); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45); z-index: 4; pointer-events: none;`
          })
        )
      }
      if (movieUnobtained) {
        badges.push(h('div', { class: 'poster-badge-unobtained', title: '尚未入库' }, '未入库'))
      }
      const haveNums = (b.have_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n))
      const maxHave = haveNums.length ? Math.max(...haveNums) : 0
      const totalN = Number(b.total || 0)
      // 已播未知（max_aired=0）不回退 total 显假「新 E{total}」
      const maxAired = Number(b.max_aired || 0)
      if (!isMovie && maxHave > 0) {
        badges.push(
          h(
            'div',
            {
              title: `媒体库最新一集：${seasonPrefix}E${maxHave}`,
              style: 'position: absolute; bottom: 10px; left: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: rgba(248, 250, 252, 0.92); z-index: 3;'
            },
            `库 ${seasonPrefix}E${maxHave}`
          )
        )
      } else if (!isMovie && totalN > 0) {
        badges.push(
          h(
            'div',
            {
              title: '媒体库暂无已入库集数',
              class: 'poster-badge-unobtained'
            },
            '未入库'
          )
        )
      }
      // 2.6.39 右下角标：剧集「新E{N}」优先；已追齐且 7 天内入库
      // 才显「⬇相对时间」（last_update），超 7 天隐藏。电影已入库
      // 显「⬇相对时间」，无时间不显。左下库/未入库定稿不变。
      const relText = downloadRelText(b.last_update)
      const relDays = (() => {
        const ts = Date.parse(String(b.last_update || '').replace(' ', 'T'))
        return Number.isFinite(ts) ? (Date.now() - ts) / 86400000 : Infinity
      })()
      const bottomRight = (!isMovie && maxAired > maxHave)
        ? { text: `新 E${maxAired}`, title: `TMDB 最新已播：E${maxAired}`, color: '#FBBF24' }
        : (isMovie && b.movie_obtained && relText)
          ? { text: relText, title: `最近入库：${b.last_update}`, color: 'rgba(248, 250, 252, 0.92)' }
          : (!isMovie && maxHave > 0 && maxHave >= maxAired && missN === 0 && relText && relDays <= 7)
            ? { text: relText, title: `最近入库：${b.last_update}`, color: 'rgba(248, 250, 252, 0.92)' }
            : null
      if (bottomRight) {
        badges.push(
          h(
            'div',
            {
              title: bottomRight.title,
              // 深底前景保留字面量（主题令牌铁律4）：新E亮黄 color: #FBBF24
              style: bottomRight.color === '#FBBF24'
                ? 'position: absolute; bottom: 10px; right: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: #FBBF24; z-index: 3; pointer-events: none;'
                : `position: absolute; bottom: 10px; right: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: ${bottomRight.color}; z-index: 3; pointer-events: none;`
            },
            bottomRight.text
          )
        )
      }
      const releaseDate = isMovie ? String(b.release_date || '').trim().slice(0, 10) : ''
      const go = () => {
        if (sid !== null && sid !== undefined) props2.onShow(sid)
      }
      const thumbInner = poster ? h('img', {
        src: poster,
        loading: 'lazy',
        decoding: 'async',
        alt: '',
        onError: (e) => { e.target.style.display = 'none' },
        style: `width: 100%; height: 100%; object-fit: cover; display: block;${isPaused ? ' filter: saturate(0.32) brightness(0.86);' : ''}`
      }) : h(
        'div',
        { class: 'd-flex align-center justify-center text-h4 font-weight-bold text-medium-emphasis', style: `width: 100%; height: 100%;${isPaused ? ' filter: saturate(0.32);' : ''}` },
        title.slice(0, 1) || '?'
      )
      // 2.4.95 去重复：库/新/缺只在海报角标，下方不再重复；下集行与评分行分开，
      // 最下行完整显示不截断。今日播与「今日」角标重复，下集行只写下集时间。
      // 2.4.98：下方不标已入库/未入库（只留未入库角标），电影只留上映日期、
      // 无日期整行不显示不占位；已暂停/待定/未开始剧集补状态行凑齐三行。
      let nextText
      let nextEpPart = ''
      let nextWhenPart = ''
      if (isMovie) nextText = releaseDate ? `上映 ${releaseDate}` : ''
      else if (isPaused) nextText = '已暂停'
      else if (st === 'P') nextText = '待定'
      else if (st === 'N') nextText = '未开始'
      else if (nextEp > 0) {
        nextEpPart = `下集·${seasonPrefix}E${String(nextEp).padStart(2, '0')}`
        nextWhenPart = whenText(nextAirD)
        nextText = nextWhenPart ? `${nextEpPart} ${nextWhenPart}` : nextEpPart
      }
      else if (unairedN > 0) {
        nextEpPart = '下集'
        nextWhenPart = '待定'
        nextText = '下集 待定'
      }
      else if (missN > 0) nextText = '已播缺集'
      else if (maxAired > 0) nextText = '已完结'
      else nextText = '播出待定'
      const ratingNum = Number(b.rating) > 0 ? Number(b.rating).toFixed(1) : ''
      const metaRest = []
      if (b.year && !releaseDate) metaRest.push(String(b.year))
      if ((b.genres || []).length) metaRest.push(String(b.genres[0]))
      const line2Text = nextText
      const line3Text = [ratingNum ? `★ ${ratingNum}` : '', ...metaRest].filter(Boolean).join(' · ')
      const line2Node = nextEpPart && nextWhenPart
        ? h('div', { class: 'poster-line2 poster-line2--split', title: line2Text }, [
            h('span', null, nextEpPart),
            h('span', { class: 'poster-line2-when' }, nextWhenPart)
          ])
        : h('div', { class: 'poster-line2', title: line2Text }, line2Text)
      const line3Node = line3Text
        ? h('div', { class: 'poster-line3', title: line3Text }, [
            ratingNum ? h('span', { class: 'poster-star' }, `★ ${ratingNum}`) : null,
            ratingNum && metaRest.length ? h('span', null, ` · ${metaRest.join(' · ')}`) : (!ratingNum ? h('span', null, metaRest.join(' · ')) : null)
          ])
        : null
      return h(
        'div',
        { class: `poster-card-item${isToday ? ' is-today' : ''}${isPaused ? ' is-paused' : ''}` },
        [
          h(
            'div',
            {
              class: 'poster-thumb',
              style: sid !== null && sid !== undefined ? 'cursor: pointer;' : '',
              onClick: go
            },
            [
              thumbInner,
              h('div', { class: 'poster-fade' }),
              ...badges
            ]
          ),
          h(
            'div',
            { class: 'poster-info' },
            [
              h(
                'div',
                {
                  title,
                  class: 'text-body-2 font-weight-bold poster-title'
                },
                title
              ),
              ...(line2Text ? [line2Node] : []),
              ...(line3Node ? [line3Node] : [])
            ]
          )
        ]
      )
    }
  }
})
</script>

<style>
/* 2.4.93 海报墙：分组/筛选/进度条/悬浮/状态分层。全局样式（与原 PosterWall 一致，非 scoped）。 */
.poster-head {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 10px 14px;
}
.poster-head .card-title-icon,
.poster-head .card-title-text { flex: none; white-space: nowrap; }
.poster-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  box-sizing: border-box;
}
.poster-filters {
  display: flex;
  gap: 8px;
  flex-wrap: nowrap;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 2px;
}
.poster-filters::-webkit-scrollbar { display: none; }
.poster-filter-chip {
  appearance: none;
  border: 1px solid var(--mpt-w-016);
  background: transparent;
  color: var(--mpt-text-2c);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 13px;
  line-height: 1.35;
  cursor: pointer;
  white-space: nowrap;
  flex: none;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.poster-filter-chip:hover { color: var(--mpt-text-1); }
.poster-filter-chip.active {
  background: #7c3aed;
  border-color: #7c3aed;
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.35);
}
.poster-filter-count { opacity: 0.72; font-size: 12px; margin-left: 2px; }
/* 2.4.96（老板 01:08）：全站搜索框统一 32px 高（洗版候选表/海报墙/转存记录同款：
   999 圆角、13px 字、16px 图标、透明底、--mpt-w-016 边框）。
   2.4.98（老板 01:51）：宽度与上方洗版候选表 .plan-search 统一 200px
   （flex: 0 1 200px; max-width: 200px 同口径，窄屏可收缩、胶囊区横滚）。 */
.poster-search {
  flex: 0 1 200px;
  width: 200px;
  max-width: 200px;
  height: 32px;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--mpt-w-016);
  border-radius: 999px;
  padding: 0 12px;
  color: var(--mpt-text-3);
  min-width: 0;
  box-sizing: border-box;
  margin-left: auto;
}
.poster-search input {
  appearance: none;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--mpt-text-1);
  font-size: 13px;
  line-height: 1.35;
  height: 100%;
  width: 100%;
  min-width: 0;
}
.poster-search input::placeholder { color: var(--mpt-text-4); }
.poster-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 22px;
  font-size: 13px;
  color: var(--mpt-text-3);
  margin-bottom: 6px;
}
.poster-stats b { color: var(--mpt-text-1); font-weight: 700; }
.poster-stats .stat-today { color: var(--mpt-blue); }
.poster-stats .stat-miss { color: var(--mpt-orange); }
.poster-group { margin-top: 22px; }
.poster-group-head {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 14px;
}
.poster-group-bar { width: 4px; height: 18px; border-radius: 2px; flex: none; }
.poster-group-title { font-size: 16px; font-weight: 700; color: var(--mpt-text-1); }
.poster-group-count {
  font-size: 12px;
  color: var(--mpt-text-3);
  background: var(--mpt-w-006);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}
.poster-group-note { font-size: 12.5px; color: var(--mpt-text-4); white-space: nowrap; margin-left: auto; }
.poster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 12px 14px;
  width: 100%;
  box-sizing: border-box;
}
.poster-card-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.poster-thumb {
  position: relative;
  width: 100%;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 12px;
  background: rgba(128,128,128,0.12);
  border: 1px solid var(--mpt-w-008);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.poster-card-item:hover .poster-thumb {
  transform: translateY(-2px);
  border-color: var(--mpt-w-016);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.32);
}
.poster-card-item.is-today .poster-thumb {
  border-color: rgba(56, 189, 248, 0.78);
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.42), 0 8px 22px rgba(37, 99, 235, 0.24);
}
.poster-info {
  padding: 7px 2px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.poster-line2--split {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}
.poster-line2-when {
  color: var(--mpt-text-2);
  flex-shrink: 0;
}
.poster-star {
  color: var(--mpt-gold);
  font-weight: 600;
}
.poster-badge-today {
  position: absolute; top: 6px; left: 6px; z-index: 3; pointer-events: none;
  padding: 1.5px 7px; border-radius: 6px;
  font-size: 10.5px; font-weight: 700; line-height: 1.35;
  background: rgba(37, 99, 235, 0.85); border: 1px solid rgba(147, 197, 253, 0.35);
  backdrop-filter: blur(6px); color: #ffffff;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.35);
}
/* 2.4.96：电影标识（只电影，左上角小胶囊，与今日蓝标同尺寸，不与右上状态标冲突）。2.6.41 哥哥定黑色系（半透明黑底+白字，压海报不抢眼）。 */
.poster-badge-movie {
  position: absolute; top: 6px; left: 6px; z-index: 3; pointer-events: none;
  padding: 1.5px 7px; border-radius: 6px;
  font-size: 10.5px; font-weight: 700; line-height: 1.35;
  background: rgba(17, 17, 20, 0.78); border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(6px); color: #f5f5f7;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}
/* 2.4.97（老板 01:37）：未入库明显标识——左下橙色实心角标，白字加粗，扫一眼能认出。 */
.poster-badge-unobtained {
  position: absolute; bottom: 10px; left: 6px; z-index: 3; pointer-events: none;
  padding: 3px 9px; border-radius: 999px;
  font-size: 11.5px; font-weight: 800; line-height: 1.35; letter-spacing: 0.5px;
  background: #ea580c; color: #ffffff;
  box-shadow: 0 2px 10px rgba(234, 88, 12, 0.55);
}
.poster-fade {
  position: absolute; left: 0; right: 0; bottom: 0; height: 48px;
  background: linear-gradient(to bottom, transparent, rgba(0,0,0,0.42));
  z-index: 1; pointer-events: none;
}
.poster-fold-more {
  display: flex;
  justify-content: center;
  margin-top: 12px;
}
.poster-fold-btn {
  padding: 5px 16px;
  border-radius: 999px;
  border: 1px solid var(--mpt-w-014);
  background: var(--mpt-w-003);
  color: var(--mpt-text-2);
  font-size: 12.5px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.poster-fold-btn:hover {
  background: var(--mpt-w-008);
  border-color: rgba(167, 139, 250, 0.45);
  color: var(--mpt-text-1);
}
.poster-title {
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  color: var(--mpt-text-1);
}
.poster-line2 {
  font-size: 12.5px; color: var(--mpt-text-2c);
  line-height: 1.45; white-space: normal; overflow: visible; overflow-wrap: anywhere;
}
.poster-line3 {
  font-size: 11px; color: var(--mpt-text-4);
  line-height: 1.45; white-space: normal; overflow: visible; overflow-wrap: anywhere;
  padding-bottom: 2px;
}
.poster-clear {
  appearance: none; border: 0; background: transparent; cursor: pointer;
  color: var(--mpt-blue); font-size: 13px; padding: 2px 4px;
}
@media (max-width: 600px) {
  .poster-grid { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 14px 10px; }
  .poster-filters { flex-wrap: nowrap; max-width: none; }
  .poster-line2, .poster-line3 { white-space: normal; overflow: visible; text-overflow: clip; font-size: 11px; line-height: 1.45; }
  .poster-group-note { display: none; }
}

.poster-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
.poster-card:hover { transform: translateY(-3px); }
@media (max-width: 640px) { .poster-grid { gap: 10px !important; } }
</style>
