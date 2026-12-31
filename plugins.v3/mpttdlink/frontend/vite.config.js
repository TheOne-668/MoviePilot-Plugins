import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'
import { fileURLToPath, URL } from 'node:url'

// MpTtdLink 前端工程骨架（源码重建第一阶段，忠实还原原产物结构）
//
// 原产物对应关系（以备份 backup-2.3.54/dist/assets/ 为准）：
//   - 联邦 remote 名：MpTtdLink（原 remoteEntry.js 里 dynamicLoadingCss 的
//     css key 为 `css__MpTtdLink__<expose名>`，即由此名生成）
//   - exposes：./AppPage、./Page、./Config（原 remoteEntry.js moduleMap 三项）
//   - ./Page 原为包 AppPage 的薄 wrapper（props api/pluginId/sourcePluginId，
//     渲染 <AppPage :api :plugin-id :source-plugin-id>）；新工程保留同款 wrapper
//     src/Page.vue（见该文件头注释）。不要把 ./Page 直接指向 ./src/AppPage.vue：
//     @originjs 1.4.1 在两个 expose 指向同一源文件时，remoteEntry.js 里 ./Page
//     的 import 路径会残留未替换的占位符 `${__federation_expose_./Page}`（实测），
//     运行时 import 失败；原产物同样用独立 wrapper 文件。
//   - 共享依赖：只有 vue 与 vuetify，且均为宿主提供的单例（原产物
//     __federation_fn_import-*.js 里 moduleMap = {}，且 dist 里没有
//     __federation_shared_*.js 本地副本）。`generate: false` 即复现这一点：
//     不生成本地共享 chunk、不写 moduleMap；`import: false` 使运行时缺宿主
//     提供时直接报错而不回退本地副本。
//     主 chunk 只 importShared('vue')，调试入口 index-*.js 再
//     importShared('vuetify')。Vuetify 组件（v-btn / v-card / v-table 等）
//     在模板里以 kebab-case 运行时解析，来自宿主全局注册，不打包进 remote。
//   - 构建产物全部平铺在 dist/assets/（remoteEntry.js 也在其中），
//     与部署布局一致：源码库 dist/assets、宿主插件根 dist/assets、
//     宿主 frontend/assets、容器 dist/assets 四处同步。
//
// 手动 vXXX 版本化命名已退役：
//   旧方案靠改文件名后缀（v221→v222…v252）破浏览器/联邦缓存，每次升级
//   必须整套新建 chunk + expose + CSS + remoteEntry（2.3.43 曾因此漏文件
//   导致组件加载错误）。新方案改用 Vite 默认 content-hash 文件名，内容
//   一变文件名即变，天然破缓存；remoteEntry.js 内容变化也会改变 MP 服务端
//   的 bundle_hash（sha256(remoteEntry.js)[:12]）。部署时不再手工改名，
//   只需同步四处产物并校验 md5。
export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'MpTtdLink',
      filename: 'remoteEntry.js',
      exposes: {
        './AppPage': './src/AppPage.vue',
        './Page': './src/Page.vue',
        './Config': './src/Config.vue'
      },
      shared: {
        // 单例 + import: false + generate: false：vue / vuetify 只用宿主提供的，
        // 不打包本地副本、不写 moduleMap（与原产物一致：__federation_fn_import-*.js
        // 的 moduleMap 为 {}，dist 里无 __federation_shared_*.js）。
        // 注意：若宿主未提供，importShared 会在运行时报错，构建期不兜底。
        vue: { singleton: true, import: false, generate: false },
        vuetify: { singleton: true, import: false, generate: false }
      }
    })
  ],
  resolve: {
    // 与 jsconfig.json 的 @/* 别名一致；现有反推组件用相对路径，此别名备用。
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  build: {
    // target 须 >= es2020，否则 remoteEntry.js 里的 import.meta.url 会被改写；
    // 联邦生成的 expose 文件含顶层 await，用 esnext 与原产物能力一致。
    target: 'esnext',
    // 原产物未压缩（chunk 与 CSS 均保留完整格式与中文注释，“产物即源码”维护
    // 方式依赖这一点）；新构建同样关闭压缩，产物大小与可读性与原产物可比，
    // 也便于验收做行为等价核对。
    minify: 'esbuild',
    cssMinify: true,
    // 产物直接输出到 dist/assets/（平铺，remoteEntry.js 也在其中），
    // 与 MP 插件 get_render_mode 返回的 ("vue", "dist/assets") 对齐。
    outDir: 'dist/assets',
    assetsDir: '',
    emptyOutDir: true,
    cssCodeSplit: true
  }
})
