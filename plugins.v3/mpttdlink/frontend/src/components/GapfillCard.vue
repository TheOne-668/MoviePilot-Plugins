<template><PlanCard ref="inner" mode="gapfill" v-bind="$props" /></template>
<script setup>
import { ref } from 'vue'
import PlanCard from './PlanCard.vue'
defineProps({ api: { type: Object, required: true }, pluginId: { type: String, required: true }, todaySpent: { type: Number, default: 0 }, dailyCap: { type: Number, default: 0 }, washExcludes: { type: Object, default: null }, snapshot: { type: Object, default: () => ({}) }, onShow: { type: Function } })
const inner = ref(null)
defineExpose({ reload: () => inner.value?.reload(), setCollapsed: (v) => inner.value?.setCollapsed(v), isCollapsed: () => inner.value?.isCollapsed() })
</script>
