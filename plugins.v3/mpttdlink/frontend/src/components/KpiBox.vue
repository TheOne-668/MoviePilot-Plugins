<!-- KpiBox —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:55-151）。
     scopeId data-v-a351a859。还原完整度：完整。
     模板由 render 函数逐项还原；valueParts 的数字/非数字分段渲染保留。 -->
<template>
  <div :class="['kpi-box', { 'kpi-box-muted': muted }]" :style="accent ? { borderTop: `2px solid ${accent}` } : {}">
    <div class="d-flex align-center justify-space-between ga-1">
      <div class="text-caption" style="color: var(--mpt-text-3); font-weight: 500">{{ label }}</div>
      <v-chip v-if="badge" size="x-small" variant="outlined">{{ badge }}</v-chip>
      <span v-else class="kpi-dot" :style="{ background: accent }"></span>
    </div>
    <div class="mt-1">
      <span style="display: inline-flex; align-items: baseline">
        <span
          v-for="(part, i) in valueParts"
          :key="i"
          :class="part.isNum ? 'kpi-num font-weight-bold text-no-wrap' : ''"
          :style="part.isNum ? (muted ? 'opacity: 0.78;' : `color: ${valColor || 'var(--mpt-text-1)'};`) : 'font-size: 12px; opacity: 0.85; color: var(--mpt-text-1);'"
        >{{ part.text }}</span>
        <slot name="value-tip" />
      </span>
    </div>
    <div style="margin-top: auto; padding-top: 8px">
      <div v-if="pct !== null && pct !== undefined" class="kpi-bar mb-2">
        <div class="kpi-bar-fill" :style="{ width: `${pct}%`, background: accent || (Number(pct) >= 100 ? 'var(--mpt-green)' : 'rgb(var(--v-theme-primary))') }"></div>
      </div>
      <div class="text-caption" style="line-height: 1.45; color: var(--mpt-text-3)"><slot name="sub">{{ sub }}</slot></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: {},
  value: {},
  sub: {},
  accent: {},
  valColor: {},
  pct: {},
  muted: { type: Boolean },
  badge: {}
})

const valueParts = computed(() => {
  const parts = String(props.value || '').match(/[0-9][0-9./%]*|[^\d\s]+|\s+/g) || [String(props.value || '')]
  return parts.map((part) => ({
    text: part,
    isNum: !/^\s+$/.test(part) && /^[0-9][0-9./%]*$/.test(part)
  }))
})
</script>

<style scoped>
.kpi-box {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  border-radius: var(--mpt-radius-tile, 12px);
  background: var(--mpt-w-0028);
  border: 1px solid var(--mpt-w-008);
  box-shadow: var(--mpt-glass-shadow, none);
  transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}
.kpi-box:hover {
  transform: translateY(-1px);
  border-color: var(--mpt-w-014);
  box-shadow: var(--mpt-glass-shadow-hover, none);
}
.kpi-box-muted {
  background: var(--mpt-w-0014);
  border: 1px dashed var(--mpt-w-011);
}
/* 2.4.82（老板 10:21）：顶部卡片数字字号统一，显式 24px 不靠 text-h5/h6 差异。 */
.kpi-num { font-size: 24px; line-height: 1.25; letter-spacing: 0; font-variant-numeric: tabular-nums; }
.kpi-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  opacity: 0.9;
  flex-shrink: 0;
}
.kpi-bar {
  height: 5px;
  border-radius: 999px;
  background: var(--mpt-w-008);
  overflow: hidden;
}
.kpi-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}
</style>
