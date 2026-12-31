<template>
  <div class="hr-wrap">
    <!-- 顶部玻璃态状态栏 -->
    <div class="hr-hero">
      <div>
        <div class="hr-title-row">
          <span class="hr-dot" :class="st.enabled ? 'is-on' : 'is-off'"></span>
          <h2 class="hr-title">HrLink · HR 定向硬链与保种管家</h2>
          <v-chip size="x-small" variant="tonal" :color="st.enabled ? 'success' : 'warning'">
            {{ st.enabled ? '运行中' : '已停用' }}
          </v-chip>
          <v-chip size="x-small" variant="tonal" :color="cfg.cleanup_live ? 'error' : 'info'">
            {{ cfg.cleanup_live ? '清理：实删模式' : '清理：演练模式 (dry-run)' }}
          </v-chip>
          <v-chip size="x-small" variant="outlined" class="hr-ver">v{{ st.version || '1.3.0' }}</v-chip>
        </div>
        <div class="hr-sub">
          监听下载器：{{ (cfg.downloaders || []).join('、') || '-' }} · HR 目录：<code>{{ cfg.hr_dir || '-' }}</code> · 达标线：{{ cfg.cleanup_threshold_hours || 144 }} 小时
          <span v-if="st.cache_age_sec > 0" class="hr-cache-tag">缓存 {{ st.cache_age_sec }}s</span>
        </div>
      </div>
      <div class="hr-actions">
        <v-btn size="small" variant="tonal" prepend-icon="mdi-refresh" :loading="acting === 'refresh'" @click="forceRefresh">
          实时刷新 qB
        </v-btn>
        <v-btn
          size="small"
          :color="cfg.cleanup_live ? 'warning' : 'primary'"
          variant="flat"
          prepend-icon="mdi-broom"
          :loading="acting === 'cleanup'"
          @click="runCleanup"
        >
          {{ cfg.cleanup_live ? '立即执行清理' : '执行演练巡检' }}
        </v-btn>
      </div>
    </div>

    <v-alert v-if="notice" :type="notice.ok ? 'success' : 'error'" variant="tonal" density="compact" closable @click:close="notice = null">
      {{ notice.text }}
    </v-alert>
    <v-alert v-if="st.live_err" type="warning" variant="tonal" density="compact">
      下载器实时读取异常：{{ st.live_err }}
    </v-alert>

    <!-- 4 格核心 KPI -->
    <div class="hr-kpi-grid">
      <div class="hr-kpi" style="--accent: #38bdf8">
        <div class="hr-kpi-label">当前 HR 种子</div>
        <div class="hr-kpi-val">{{ kpi.hr_count ?? '-' }}</div>
        <div class="hr-kpi-sub">占体积 {{ kpi.total_size_text || '-' }} · 扫描 {{ kpi.scanned ?? 0 }} 个</div>
      </div>
      <div class="hr-kpi" style="--accent: #34d399">
        <div class="hr-kpi-label">保种达标中</div>
        <div class="hr-kpi-val hr-green">{{ kpi.seeding ?? 0 }}</div>
        <div class="hr-kpi-sub">下载中 {{ kpi.downloading ?? 0 }} · 已整理 {{ kpi.organized ?? 0 }}</div>
      </div>
      <div class="hr-kpi" :style="{ '--accent': (kpi.due || 0) > 0 ? '#fb923c' : '#94a3b8' }">
        <div class="hr-kpi-label">到期可清理</div>
        <div class="hr-kpi-val" :class="{ 'hr-warn': (kpi.due || 0) > 0 }">{{ kpi.due ?? 0 }}</div>
        <div class="hr-kpi-sub">满 {{ cfg.cleanup_threshold_hours || 144 }}h 且已整理</div>
      </div>
      <div class="hr-kpi" style="--accent: #a78bfa">
        <div class="hr-kpi-label">累计分流 / 释放</div>
        <div class="hr-kpi-val">{{ kpi.hit_ok ?? 0 }} / {{ kpi.total_deleted ?? 0 }}</div>
        <div class="hr-kpi-sub">分流成功 {{ kpi.hit_ok ?? 0 }} · 失败 {{ kpi.hit_fail ?? 0 }}</div>
      </div>
    </div>

    <!-- 主内容卡片：筛选 + 自适应 6 列表 / 手机卡片 -->
    <div class="hr-card">
      <div class="hr-toolbar">
        <div class="hr-pills">
          <button v-for="f in filters" :key="f.k" class="hr-pill" :class="{ 'is-on': filterKey === f.k }" @click="filterKey = f.k">
            {{ f.label }} <span class="hr-cnt">{{ f.count }}</span>
          </button>
        </div>
        <v-text-field
          v-model="keyword"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          prepend-inner-icon="mdi-magnify"
          placeholder="搜索种子名..."
          class="hr-search"
        />
      </div>

      <div v-if="loading && !torrents.length" class="hr-empty">
        <v-progress-circular indeterminate size="24" width="2" color="primary" />
        <span class="ml-2">正在读取下载器 HR 保种状态...</span>
      </div>
      <div v-else-if="!filteredTorrents.length" class="hr-empty">
        当前条件下无 HR 种子
      </div>
      <template v-else>
        <!-- 桌面 6 列精简宽表（合并进度+保种时长+剩余为进度条列；合并整理+目录为双胶囊列） -->
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>种子名称</th>
                <th style="width: 108px">状态</th>
                <th style="width: 210px">保种达标进度</th>
                <th style="width: 148px">整理 / 目录</th>
                <th style="width: 112px">体积 / 分享率</th>
                <th style="width: 96px">添加时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in filteredTorrents" :key="t.hash || t.name">
                <td>
                  <div class="hr-tname" :title="t.name">{{ t.name }}</div>
                  <div v-if="t.progress < 100" class="hr-tsub">下载进度 {{ t.progress }}%</div>
                </td>
                <td>
                  <v-chip size="x-small" variant="tonal" :color="t.status_color" class="font-weight-bold">{{ t.status }}</v-chip>
                </td>
                <td>
                  <div class="hr-prog-row">
                    <span class="hr-prog-txt">{{ t.seed_text }} / {{ t.threshold_hours }}h</span>
                    <span class="hr-prog-rem" :class="{ 'is-done': t.remain_sec === 0 }">{{ t.remain_text }}</span>
                  </div>
                  <div class="hr-bar">
                    <div class="hr-bar-fill" :class="{ 'is-done': t.pct >= 100 }" :style="{ width: `${t.pct}%` }"></div>
                  </div>
                </td>
                <td>
                  <div class="hr-dual-chips">
                    <v-chip size="x-small" variant="tonal" :color="t.organized ? 'success' : 'warning'">{{ t.organized ? '已整理' : '未整理' }}</v-chip>
                    <v-chip size="x-small" variant="tonal" :color="t.in_hr ? 'primary' : 'warning'">{{ t.in_hr ? 'HR目录' : '普通目录' }}</v-chip>
                  </div>
                </td>
                <td class="hr-num">
                  <div>{{ t.size_text }}</div>
                  <div class="hr-tsub">分享率 {{ t.ratio ?? '-' }}</div>
                </td>
                <td class="hr-num hr-tsub">{{ t.added_text }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 移动端自适应卡片视图 -->
        <div class="hr-mob-list">
          <div v-for="t in filteredTorrents" :key="'m-' + (t.hash || t.name)" class="hr-mob-card">
            <div class="hr-mob-top">
              <v-chip size="x-small" variant="tonal" :color="t.status_color">{{ t.status }}</v-chip>
              <span class="hr-num hr-tsub">{{ t.size_text }} · 率 {{ t.ratio ?? '-' }}</span>
            </div>
            <div class="hr-mob-name">{{ t.name }}</div>
            <div class="hr-prog-row mt-2">
              <span class="hr-prog-txt">{{ t.seed_text }} / {{ t.threshold_hours }}h ({{ t.pct }}%)</span>
              <span class="hr-prog-rem" :class="{ 'is-done': t.remain_sec === 0 }">{{ t.remain_text }}</span>
            </div>
            <div class="hr-bar"><div class="hr-bar-fill" :class="{ 'is-done': t.pct >= 100 }" :style="{ width: `${t.pct}%` }"></div></div>
            <div class="hr-mob-foot">
              <v-chip size="x-small" variant="tonal" :color="t.organized ? 'success' : 'warning'">{{ t.organized ? '已整理' : '未整理' }}</v-chip>
              <v-chip size="x-small" variant="tonal" :color="t.in_hr ? 'primary' : 'warning'">{{ t.in_hr ? 'HR目录' : '普通目录' }}</v-chip>
              <span class="hr-tsub ml-auto">{{ t.added_text }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- 历史记录页签（分流命中 / 清理巡检） -->
    <div class="hr-card">
      <div class="hr-pills mb-3">
        <button class="hr-pill" :class="{ 'is-on': histTab === 'div' }" @click="histTab = 'div'">
          最近分流记录 <span class="hr-cnt">{{ (st.diversions || []).length }}</span>
        </button>
        <button class="hr-pill" :class="{ 'is-on': histTab === 'cln' }" @click="histTab = 'cln'">
          清理巡检日志 <span class="hr-cnt">{{ (st.cleanups || []).length }}</span>
        </button>
      </div>
      <div v-if="histTab === 'div'" class="hr-hist-list">
        <div v-if="!(st.diversions || []).length" class="hr-empty">暂无 HR 分流命中记录</div>
        <div v-for="(d, i) in (st.diversions || []).slice(0, 20)" :key="i" class="hr-hist-row">
          <v-chip size="x-small" variant="tonal" :color="String(d.status || '').includes('失败') ? 'error' : 'success'">{{ d.status || '已分流' }}</v-chip>
          <span class="hr-hist-title">{{ d.title || d.name || '-' }}</span>
          <span class="hr-tsub">{{ d.site || '' }} · {{ d.time || d.at || '' }}</span>
        </div>
      </div>
      <div v-else class="hr-hist-list">
        <div v-if="!(st.cleanups || []).length" class="hr-empty">暂无清理巡检记录</div>
        <div v-for="(c, i) in (st.cleanups || []).slice(0, 20)" :key="i" class="hr-hist-row">
          <v-chip size="x-small" variant="tonal" :color="c.live ? 'warning' : 'info'">{{ c.live ? '实删' : '演练' }}</v-chip>
          <span class="hr-hist-title">扫描 {{ c.scanned ?? 0 }} · 到期 {{ c.due ?? 0 }} · 删除 {{ c.deleted ?? 0 }} · 补分流 {{ c.diverted ?? 0 }}</span>
          <span class="hr-tsub">{{ c.time || c.at || '' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

const props = defineProps({ api: { type: Object, required: true } })

const loading = ref(false)
const acting = ref('')
const notice = ref(null)
const st = ref({})
const filterKey = ref('all')
const keyword = ref('')
const histTab = ref('div')

const cfg = computed(() => st.value.config || {})
const kpi = computed(() => st.value.kpi || {})
const torrents = computed(() => st.value.torrents || [])

const filters = computed(() => [
  { k: 'all', label: '全部', count: torrents.value.length },
  { k: 'due', label: '到期可清理', count: torrents.value.filter((t) => t.status === '到期可清理').length },
  { k: 'seeding', label: '保种中', count: torrents.value.filter((t) => t.status === '保种中').length },
  { k: 'downloading', label: '下载中', count: torrents.value.filter((t) => t.progress < 100).length },
  { k: 'unorg', label: '未整理', count: torrents.value.filter((t) => !t.organized).length },
])

const filteredTorrents = computed(() => {
  const kw = String(keyword.value || '').trim().toLowerCase()
  return torrents.value.filter((t) => {
    if (filterKey.value === 'due' && t.status !== '到期可清理') return false
    if (filterKey.value === 'seeding' && t.status !== '保种中') return false
    if (filterKey.value === 'downloading' && t.progress >= 100) return false
    if (filterKey.value === 'unorg' && t.organized) return false
    if (kw && !String(t.name || '').toLowerCase().includes(kw)) return false
    return true
  })
})

async function loadStatus() {
  loading.value = true
  try {
    const res = await props.api.get('plugin/HrLink/status')
    if (res?.success && res?.data) st.value = res.data
  } catch (e) {
    notice.value = { ok: false, text: `读取状态失败：${e?.message || e}` }
  } finally {
    loading.value = false
  }
}

async function forceRefresh() {
  acting.value = 'refresh'
  try {
    const res = await props.api.post('plugin/HrLink/refresh', {})
    if (res?.success && res?.data) st.value = res.data
    notice.value = { ok: true, text: '已向下载器拉取最新 HR 状态' }
  } catch (e) {
    notice.value = { ok: false, text: `刷新失败：${e?.message || e}` }
  } finally {
    acting.value = ''
  }
}

async function runCleanup() {
  acting.value = 'cleanup'
  try {
    const res = await props.api.post('plugin/HrLink/cleanup_now', {})
    if (res?.data) st.value = res.data
    notice.value = { ok: !!res?.success, text: res?.message || '巡检完成' }
  } catch (e) {
    notice.value = { ok: false, text: `巡检失败：${e?.message || e}` }
  } finally {
    acting.value = ''
  }
}

onMounted(loadStatus)
</script>

<style scoped>
.hr-wrap { display: flex; flex-direction: column; gap: 14px; padding: 6px 2px 18px; }
.hr-hero {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
  padding: 16px 18px; border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.16);
  border: 1px solid rgba(var(--v-border-color), 0.14);
}
.hr-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hr-title { font-size: 17px; font-weight: 700; margin: 0; }
.hr-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.hr-dot.is-on { background: #34d399; box-shadow: 0 0 8px rgba(52, 211, 153, 0.7); }
.hr-dot.is-off { background: #f59e0b; }
.hr-ver { opacity: 0.75; }
.hr-sub { margin-top: 6px; font-size: 12.5px; opacity: 0.74; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.hr-cache-tag { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: rgba(148, 163, 184, 0.16); }
.hr-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.hr-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.hr-kpi {
  padding: 14px 16px; border-radius: 13px;
  background: rgba(var(--v-theme-surface-variant), 0.14);
  border: 1px solid rgba(var(--v-border-color), 0.12);
  border-top: 2px solid var(--accent, #38bdf8);
  transition: transform 0.16s ease;
}
.hr-kpi:hover { transform: translateY(-1px); }
.hr-kpi-label { font-size: 12px; opacity: 0.72; font-weight: 500; }
.hr-kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
.hr-kpi-sub { font-size: 11.5px; opacity: 0.65; margin-top: 4px; }
.hr-green { color: #34d399; }
.hr-warn { color: #fb923c; }

.hr-card {
  padding: 14px 16px; border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.12);
  border: 1px solid rgba(var(--v-border-color), 0.12);
}
.hr-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.hr-pills { display: flex; gap: 6px; flex-wrap: wrap; }
.hr-pill {
  border: 1px solid rgba(var(--v-border-color), 0.16); background: transparent; color: inherit;
  border-radius: 999px; padding: 4px 12px; font-size: 12.5px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: center; gap: 5px;
}
.hr-pill.is-on { background: rgb(var(--v-theme-primary)); color: #fff; border-color: transparent; }
.hr-cnt { font-size: 11px; opacity: 0.8; font-variant-numeric: tabular-nums; }
.hr-search { max-width: 240px; min-width: 170px; }

.hr-table-wrap { overflow-x: auto; }
.hr-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.hr-table th { text-align: left; font-size: 12px; font-weight: 600; opacity: 0.65; padding: 8px 10px; border-bottom: 1px solid rgba(var(--v-border-color), 0.14); }
.hr-table td { padding: 10px 10px; border-bottom: 1px solid rgba(var(--v-border-color), 0.08); vertical-align: middle; }
.hr-table tr:hover td { background: rgba(var(--v-theme-surface-variant), 0.14); }
.hr-tname { font-weight: 600; max-width: 360px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hr-tsub { font-size: 11.5px; opacity: 0.65; }
.hr-num { font-variant-numeric: tabular-nums; }
.hr-dual-chips { display: flex; gap: 5px; flex-wrap: nowrap; }

.hr-prog-row { display: flex; justify-content: space-between; font-size: 11.5px; margin-bottom: 4px; font-variant-numeric: tabular-nums; }
.hr-prog-txt { opacity: 0.82; }
.hr-prog-rem { opacity: 0.68; }
.hr-prog-rem.is-done { color: #fb923c; font-weight: 600; opacity: 1; }
.hr-bar { height: 6px; border-radius: 999px; background: rgba(148, 163, 184, 0.2); overflow: hidden; }
.hr-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #38bdf8, #34d399); transition: width 0.25s ease; }
.hr-bar-fill.is-done { background: linear-gradient(90deg, #f59e0b, #fb923c); }

.hr-mob-list { display: none; flex-direction: column; gap: 10px; }
.hr-mob-card { padding: 12px; border-radius: 12px; background: rgba(var(--v-theme-surface-variant), 0.16); border: 1px solid rgba(var(--v-border-color), 0.12); }
.hr-mob-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.hr-mob-name { font-size: 13.5px; font-weight: 600; word-break: break-all; }
.hr-mob-foot { display: flex; align-items: center; gap: 6px; margin-top: 8px; }

.hr-hist-list { display: flex; flex-direction: column; gap: 8px; }
.hr-hist-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 8px 10px; border-radius: 9px; background: rgba(var(--v-theme-surface-variant), 0.12); font-size: 12.5px;
}
.hr-hist-title { flex: 1 1 200px; font-weight: 500; word-break: break-all; }
.hr-empty { padding: 24px 10px; text-align: center; font-size: 13px; opacity: 0.65; display: flex; align-items: center; justify-content: center; }

@media (max-width: 820px) {
  .hr-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hr-table-wrap { display: none; }
  .hr-mob-list { display: flex; }
  .hr-search { max-width: 100%; width: 100%; }
}
</style>
