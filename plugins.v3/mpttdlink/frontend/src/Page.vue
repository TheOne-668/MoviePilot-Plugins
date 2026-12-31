<!-- Page —— 联邦入口薄 wrapper（非业务组件），逐字对应原产物
     __federation_expose_Page-v252.js。
     只做一件事：把宿主传来的 api / pluginId / sourcePluginId 转给 AppPage。
     注意：不要把 ./Page 直接指向 ./src/AppPage.vue——@originjs 1.4.1 在两个
     expose 指向同一源文件时，remoteEntry.js 里 ./Page 的 import 路径会残留
     未替换的占位符 `${__federation_expose_./Page}`（实测），运行时 import 失败；
     原产物同样用独立 wrapper 文件规避了这一点。 -->
<template>
  <AppPage :api="api" :plugin-id="pluginId" :source-plugin-id="sourcePluginId" />
</template>

<script setup>
import AppPage from './AppPage.vue'

defineProps({
  api: { type: Object, default: () => ({}) },
  pluginId: { type: String, default: '' },
  sourcePluginId: { type: String, default: '' }
})
</script>
