import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'SubscribeAssistantPlus',
      filename: 'remoteEntry.js',
      exposes: {
        './Config': './src/components/Config.vue',
        './Page': './src/components/Page.vue',
      },
      shared: {
        vue: { singleton: true, import: false, generate: false },
        vuetify: { singleton: true, import: false, generate: false },
      },
    }),
  ],
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssMinify: true,
    outDir: 'dist/assets',
    assetsDir: '',
    emptyOutDir: true,
    cssCodeSplit: true,
  },
})
