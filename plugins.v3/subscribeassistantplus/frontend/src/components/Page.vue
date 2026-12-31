<template>
  <div class="sap-page">
    <div class="sap-hero">
      <div>
        <div class="sap-title-row">
          <span class="sap-dot"></span>
          <h2 class="sap-title">订阅助手（自用版）· 运行概览</h2>
          <v-chip size="x-small" variant="tonal" color="primary">v1.2.0</v-chip>
        </div>
        <div class="sap-sub">全生命周期订阅管家：开播/无下载智能暂停、转存待定联动、洗版串行与 TMDB 膨胀封顶</div>
      </div>
      <v-btn size="small" variant="tonal" prepend-icon="mdi-refresh" :loading="loading" @click="load">
        刷新概览
      </v-btn>
    </div>

    <v-alert v-if="err" type="warning" variant="tonal" density="compact">{{ err }}</v-alert>

    <div class="sap-kpi-grid">
      <div class="sap-kpi" style="--accent: #38bdf8">
        <div class="sap-kpi-label">当前待定订阅</div>
        <div class="sap-kpi-val">{{ summary?.pending_count ?? '-' }}</div>
        <div class="sap-kpi-sub">含 MpTtdLink 转存待入库协同</div>
      </div>
      <div class="sap-kpi" style="--accent: #34d399">
        <div class="sap-kpi-label">受监控下载种子</div>
        <div class="sap-kpi-val">{{ summary?.monitored_torrents ?? '-' }}</div>
        <div class="sap-kpi-sub">超时清理 / 手动删种联动监听中</div>
      </div>
      <div class="sap-kpi" style="--accent: #a78bfa">
        <div class="sap-kpi-label">已开启能力模块</div>
        <div class="sap-kpi-val">{{ enabledDomainCount }} / {{ domainList.length }}</div>
        <div class="sap-kpi-sub">进入插件设置可按业务分组细调</div>
      </div>
    </div>

    <div class="sap-card">
      <div class="sap-card-title">各业务域运行状态</div>
      <div class="sap-domain-grid">
        <div v-for="d in domainList" :key="d.name" class="sap-dom">
          <div class="sap-dom-name">{{ d.name }}</div>
          <v-chip size="x-small" variant="tonal" :color="d.active ? 'success' : 'default'" class="font-weight-medium">
            {{ d.label }}
          </v-chip>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { loadSummary, type PluginApi, type SummaryPayload } from '../config/api'

const props = defineProps<{ api?: PluginApi }>()
const loading = ref(false)
const err = ref('')
const summary = ref<SummaryPayload | null>(null)

const domainList = computed(() => {
  const raw = summary.value?.domains || {}
  return Object.entries(raw).map(([name, val]) => {
    if (typeof val === 'boolean') {
      return { name, active: val, label: val ? '已开启' : '未开启' }
    }
    const s = String(val || 'off')
    const active = !['off', 'no', 'disabled', 'false', ''].includes(s.toLowerCase())
    return { name, active, label: s }
  })
})

const enabledDomainCount = computed(() => domainList.value.filter(d => d.active).length)

async function load() {
  loading.value = true
  err.value = ''
  try {
    const res = await loadSummary(props.api)
    if (res) {
      summary.value = res
    } else {
      err.value = '暂未获取到运行概览，请确认插件已启用'
    }
  } catch (e: unknown) {
    err.value = `读取概览失败：${String(e)}`
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.sap-page { display: flex; flex-direction: column; gap: 14px; padding: 6px 2px 18px; }
.sap-hero {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
  padding: 16px 18px; border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.16);
  border: 1px solid rgba(var(--v-border-color), 0.14);
}
.sap-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sap-title { font-size: 17px; font-weight: 700; margin: 0; }
.sap-dot { width: 9px; height: 9px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px rgba(52, 211, 153, 0.7); }
.sap-sub { margin-top: 5px; font-size: 12.5px; opacity: 0.74; }

.sap-kpi-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.sap-kpi {
  padding: 14px 16px; border-radius: 13px;
  background: rgba(var(--v-theme-surface-variant), 0.14);
  border: 1px solid rgba(var(--v-border-color), 0.12);
  border-top: 2px solid var(--accent, #38bdf8);
}
.sap-kpi-label { font-size: 12px; opacity: 0.72; font-weight: 500; }
.sap-kpi-val { font-size: 24px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
.sap-kpi-sub { font-size: 11.5px; opacity: 0.65; margin-top: 4px; }

.sap-card {
  padding: 14px 16px; border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.12);
  border: 1px solid rgba(var(--v-border-color), 0.12);
}
.sap-card-title { font-size: 13.5px; font-weight: 600; margin-bottom: 12px; }
.sap-domain-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 10px; }
.sap-dom {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 10px 12px; border-radius: 10px;
  background: rgba(var(--v-theme-surface-variant), 0.16);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}
.sap-dom-name { font-size: 12.5px; font-weight: 500; }
@media (max-width: 720px) {
  .sap-kpi-grid { grid-template-columns: 1fr; }
}
</style>
