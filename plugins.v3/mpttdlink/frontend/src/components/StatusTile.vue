<!-- StatusTile —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:152-217）。
     scopeId data-v-2effbfb7。还原完整度：完整。
     注意：底部 sub 行在 subHtml 有值时渲染 v-html（span innerHTML），否则纯文本。 -->
<template>
  <div class="status-tile" :style="accent ? { borderTop: `2px solid ${accent}` } : {}">
    <div class="d-flex align-center justify-space-between ga-1">
      <div class="d-flex align-center ga-1">
        <v-icon size="15" style="color: var(--mpt-text-3)">{{ icon }}</v-icon>
        <span style="font-size: 12px; color: var(--mpt-text-3); font-weight: 500">{{ label }}</span>
      </div>
      <span class="status-dot" :style="{ background: accent }"></span>
    </div>
    <div
      :title="value"
      :style="`font-size: 20px; font-weight: 700; color: ${valColor}; margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums;`"
    >
      <span v-if="valueHtml" v-html="valueHtml"></span>
      <span v-else>{{ value }}</span>
    </div>
    <div
      :title="subTitle || sub"
      class="text-caption mt-1"
      style="color: var(--mpt-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis"
    >
      <span v-if="subHtml" v-html="subHtml"></span>
      <span v-else>{{ sub }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: {},
  label: {},
  value: {},
  sub: {},
  accent: {},
  subTitle: {},
  valColor: {},
  subHtml: {},
  valueHtml: {}
})
</script>

<style scoped>
.status-tile {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px 16px;
  border-radius: var(--mpt-radius-tile, 12px);
  box-shadow: var(--mpt-glass-shadow, none);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  background: var(--mpt-w-0028);
  border: 1px solid var(--mpt-w-007);
  transition: border-color 0.18s ease, background 0.18s ease;
}
.status-tile:hover {
  border-color: var(--mpt-w-012);
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  opacity: 0.9;
  flex-shrink: 0;
}
</style>
