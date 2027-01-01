import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

const APP_VERSION_PLACEHOLDER = '__APP_VERSION__'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/service-worker',
      filename: 'sw.ts',
      registerType: 'prompt',
      // The worker is an ES module (it imports Workbox), so it must load as a module in dev too.
      devOptions: { enabled: true, type: 'module' },
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'MeepleScore',
        short_name: 'MeepleScore',
        theme_color: '#021f51',
        background_color: '#ffffff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        buildPlugins: {
          rollup: [
            {
              name: 'inject-app-version',
              transform(code) {
                if (!code.includes(APP_VERSION_PLACEHOLDER)) {
                  return null
                }
                return code.replaceAll(APP_VERSION_PLACEHOLDER, JSON.stringify(pkg.version))
              },
            },
          ],
        },
      },
    }),
  ],
  css: {
    preprocessorOptions: {
      scss: { quietDeps: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
  },
})
