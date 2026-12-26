import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import AppPage from './__federation_expose_AppPage-sidebar2673.js';

true&&(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
}());

const {createApp} = await importShared('vue');

const {createVuetify} = await importShared('vuetify');

// 调试图入口（对应旧产物 dist/assets/index-*.js，独立调试用，非线上路径）。
// 线上由 MoviePilot 宿主通过 Module Federation 加载 ./AppPage / ./Page /
// ./Config；vue 与 vuetify 均为联邦共享单例，由宿主提供，本工程不打包。
//
// 与原产物逐行对应（旧 index-CSBxN_tX.js 尾部）：
//   const { createApp } = await importShared('vue')
//   const { createVuetify } = await importShared('vuetify')
//   const vuetify = createVuetify()
//   createApp(_sfc_main, { api: {}, pluginId: 'MpTtdLink' }).use(vuetify).mount('#app')
//
// 注意：
//   1. 原产物 createVuetify() 不传参（Vuetify 3 默认图标集即 mdi）；此处显式
//      写出 defaultSet: 'mdi'，行为与原产物一致，只是写明白。
//   2. 此处不 import 'vuetify/styles' 与 '@mdi/font/css/materialdesignicons.css'：
//      原产物 dist 里没有 Vuetify 框架 CSS（只有组件 scoped 样式），样式由宿主
//      提供。本地 `npm run dev` 预览时 Vuetify 组件无宿主样式、仅结构可用；
//      如需带样式预览，可临时在本地加这两行 import，构建/提交前去掉。
const vuetify = createVuetify({
  icons: { defaultSet: 'mdi' }
});

createApp(AppPage, { api: {}, pluginId: 'MpTtdLink' }).use(vuetify).mount('#app');
