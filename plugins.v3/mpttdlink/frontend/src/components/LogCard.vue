<!-- LogCard —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:4620-4928）。
     scopeId data-v-7c2e9a4f。还原完整度：完整（脚本逐字还原，模板由 render 函数还原）。
     注意：备份 CSS 里没有 data-v-7c2e9a4f 的规则，.log-* 系列样式是非 scoped 全局样式，
     见 AppPage.vue 的全局 <style>；本组件因此无 <style scoped> 内容。
     另：levelColor 与 expandedIdx 在备份脚本里已定义但 render 未使用；第二阶段优化已删除
        （grep 全工程确认无引用），见 OPTIMIZATION.md 第 3 项。 -->
<template>
  <v-card class="mb-4 plugin-card">
    <v-card-title class="d-flex align-center">
      <v-icon size="18" class="mr-2 card-title-icon">mdi-text-box-outline</v-icon>
      <span class="card-title-text">运行日志</span>
      <v-spacer />
      <v-chip size="small" variant="tonal">
        {{ logsTotal > renderedLogs.length ? `近 7 日共 ${logsTotal} 条 · 显示最新 ${renderedLogs.length} 条` : `近 7 日 · 共 ${logsTotal} 条` }}
      </v-chip>
    </v-card-title>
    <v-card-text>
      <div class="log-filter-bar">
        <div class="log-filter-group">
          <v-select
            v-model="level"
            :items="levelItems"
            label="级别"
            density="comfortable"
            variant="outlined"
            hide-details
            prepend-inner-icon="mdi-filter-variant"
            class="log-filter-item log-filter-select"
          />
          <v-select
            v-model="source"
            :items="sourceItems"
            label="来源"
            density="comfortable"
            variant="outlined"
            hide-details
            prepend-inner-icon="mdi-source-branch"
            class="log-filter-item log-filter-select"
          />
          <v-text-field
            v-model="keyword"
            label="关键词"
            placeholder="搜索日志内容或来源，回车立即查询"
            density="comfortable"
            variant="outlined"
            hide-details
            clearable
            prepend-inner-icon="mdi-magnify"
            class="log-filter-item log-filter-keyword"
            @keyup.enter="load"
          />
        </div>
        <div class="log-filter-actions">
          <v-btn variant="outlined" :prepend-icon="autoRefresh ? 'mdi-pause' : 'mdi-play'" class="log-auto-btn" @click="autoRefresh = !autoRefresh">
            {{ autoRefresh ? '暂停自动刷新' : '继续自动刷新' }}
          </v-btn>
          <v-btn variant="outlined" prepend-icon="mdi-download" class="log-download-btn" @click="downloadLogs">
            下载日志
          </v-btn>
          <v-btn color="primary" variant="elevated" :loading="loading" prepend-icon="mdi-refresh" class="log-refresh-btn" @click="load">
            刷新
          </v-btn>
        </div>
      </div>
      <v-alert v-if="loadFailed" type="error" variant="tonal" density="compact" class="mb-3">
        日志加载失败，请稍后重试。
      </v-alert>
      <div class="log-list">
        <div v-if="logs.length === 0" class="text-body-2 text-medium-emphasis text-center pa-4">{{ loading ? '正在加载日志…' : '该筛选下暂无日志，换个级别/来源或清空关键词' }}</div>
        <div v-for="lg in renderedLogs" :key="lg._key" class="log-row">
          <span :class="['log-ts', isTsOpen(lg._key) ? 'log-ts-open' : '']" style="cursor: pointer" @click="toggleTs(lg._key)">{{ isTsOpen(lg._key) ? String(lg.ts || '') : logTime(lg.ts) }}</span>
          <span :class="'log-src ' + logSrcClass(lg.source)" :title="String(lg.source || '')">{{ lg.source || '—' }}</span>
          <span :class="'log-lv log-lv-' + String(lg.level || 'unknown').toLowerCase()">{{ String(lg.level || '').toUpperCase() }}</span>
          <span class="log-msg">{{ msgTitle(lg.msg || '') }}<span v-if="msgDetail(lg.msg || '')" style="opacity: 0.6">{{ msgDetail(lg.msg || '') }}</span></span>
        </div>
      </div>
      <div v-if="logs.length > LOG_RENDER_LIMIT" class="text-caption text-medium-emphasis text-center py-2">
        已加载 {{ logs.length }} 条，页面仅显示最新 {{ LOG_RENDER_LIMIT }} 条，请用级别 / 来源 / 关键词筛选缩小范围。
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { createApi } from '../api/client.js'
import { mergeRanges } from '../utils/helpers.js'

const props = defineProps({
  api: { type: Object, required: true },
  pluginId: { type: String, required: true }
})

const mptApi = createApi(props.api, props.pluginId)
const logs = ref([])
const logsTotal = ref(0)
// 2.4.26（U-S3）：点日志时间展开完整时间戳（手机无 hover，title 不可达）；按行 key 记录展开态，load 换代后 key 变、自动收起。
const tsOpen = ref({})
// 模板里对 ref 做成员赋值（tsOpen[key] = ...）编译语义不稳妥，走显式方法读写 .value。
function isTsOpen(key) { return !!tsOpen.value[key] }
function toggleTs(key) { tsOpen.value[key] = !tsOpen.value[key] }
// 2.4.87：稳定 key = 时间+来源+级别+消息哈希（同内容重复行加序号），
// 自动刷新新日志插入时旧行 DOM/展开态不串位；筛选变化内容不同 key 自然不同。
const renderedLogs = computed(() => {
  const seen = new Map()
  return logs.value.slice(0, LOG_RENDER_LIMIT).map((lg) => {
    const msg = String(lg.msg || '')
    let h = 0
    for (let i = 0; i < msg.length; i++) h = (h * 31 + msg.charCodeAt(i)) >>> 0
    const base = `${lg.ts || ''}|${lg.source || ''}|${lg.level || ''}|${h}`
    const dup = seen.get(base) || 0
    seen.set(base, dup + 1)
    return { ...lg, _key: dup ? `${base}#${dup}` : base }
  })
})
const level = ref('all')
const source = ref('plugin')
const keyword = ref('')
const loading = ref(false)
const loadFailed = ref(false)
const autoRefresh = ref(true)
let timer = null
const levelItems = [
  { title: '全部', value: 'all' },
  { title: '信息', value: 'info' },
  { title: '警告', value: 'warning' },
  { title: '错误', value: 'error' }
]
const sourceItems = [
  { title: '联动插件', value: 'plugin' },
  { title: 'MP 主程序', value: 'core' }
]
// v2.2.75：把方括号里的连续数字合并成区间，如 [533, 534, 535, 573] → [533-535, 573]
// 只处理纯数字列表（逗号/空格分隔），不改动其他内容，避免误伤。
function compactNumLists(text) {
  const s = String(text == null ? '' : text)
  return s.replace(/\[\s*\d+(?:\s*[,，]\s*\d+)+\s*\]/g, (m) => {
    const nums = m.slice(1, -1).split(/[,，]/).map((x) => parseInt(String(x).trim(), 10)).filter((n) => Number.isFinite(n))
    if (nums.length < 3) return m
    const sorted = Array.from(new Set(nums)).sort((a, b) => a - b)
    const parts = mergeRanges(sorted).map(([a, b]) => a === b ? String(a) : (b - a >= 2 ? a + '-' + b : a + ', ' + b))
    return '[' + parts.join(', ') + ']'
  })
}
// 日志消息按第一个中文冒号分层：冒号前（含冒号）是事件标题、颜色不变；冒号后是详情、亮度 0.6（与“标题：内容”冒号后暗一级同一规则）；无冒号整条原样。
function msgTitle(msg) {
  const s = compactNumLists(msg || '')
  const i = s.indexOf('：')
  return i < 0 ? s : s.slice(0, i + 1)
}
function msgDetail(msg) {
  const s = compactNumLists(msg || '')
  const i = s.indexOf('：')
  return i < 0 ? '' : s.slice(i + 1)
}
const LOG_LIMIT = 1000
const LOG_RENDER_LIMIT = 200
// v2.3.19：来源徽标配色（学 TTD 日志中心：按模块名哈希取色，同名同色）。
const LOG_SRC_COLORS = 6
function logSrcClass(src) {
  const s = String(src || '')
  if (!s) return 'log-src-cx'
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return 'log-src-c' + (h % LOG_SRC_COLORS)
}
// 时间只显示时分秒（学 TTD），点时间展开完整时间戳（2.4.26 U-S3：手机无 hover，title 不可达）。
function logTime(ts) {
  const s = String(ts || '')
  return s.length >= 19 ? s.slice(11, 19) : (s || '—')
}
// 下载日志：把当前已加载的日志拼成文本下载（前端本地生成，不新增后端接口）。
function downloadLogs() {
  const lines = logs.value.map((lg) => `${lg.ts || ''} [${String(lg.level || '').toUpperCase()}] [${lg.source || ''}] ${lg.msg || ''}`)
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  a.href = url
  a.download = `mpttdlink-logs-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.txt`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
let loadSeq = 0
async function load() {
  const seq = ++loadSeq
  loading.value = true
  loadFailed.value = false
  try {
    const data = await mptApi.post('/logs', { level: level.value, log: source.value, q: keyword.value, days: 7, limit: LOG_LIMIT })
    if (seq !== loadSeq) return
    const arr = Array.isArray(data?.logs) ? data.logs : []
    logs.value = arr
    logsTotal.value = Number(data?.total_in_window || arr.length || 0)
  } catch {
    if (seq !== loadSeq) return
    // 保留上次成功列表，只置失败标记显示警告条，不清空丢上下文。
    loadFailed.value = true
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}
function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}
function startTimer() {
  stopTimer()
  if (autoRefresh.value) {
    timer = setInterval(() => {
      load()
    }, 30000)
  }
}
function onVisChange() {
  if (document.hidden) stopTimer()
  else {
    load()
    startTimer()
  }
}
onMounted(() => {
  load()
  startTimer()
  document.addEventListener('visibilitychange', onVisChange)
})
onUnmounted(() => {
  stopTimer()
  document.removeEventListener('visibilitychange', onVisChange)
})
watch([level, source], () => {
  load()
})
watch(autoRefresh, () => {
  startTimer()
})
</script>
