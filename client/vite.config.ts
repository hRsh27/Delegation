import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { visualizer } from "rollup-plugin-visualizer"
import { contentSecurityPolicy } from "./vite.csp"

// One id per build: the commit on CI, a timestamp locally. The page compares it with /version.json to notice a new deploy.
const BUILD_ID = (process.env.GITHUB_SHA ?? '').slice(0, 12) || Date.now().toString(36)

const appVersion = (): Plugin => ({
  name: 'app-version',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) })
  },
})

export default defineConfig(({ mode }) => ({
  define: {
    __APP_BUILD__: JSON.stringify(BUILD_ID),
  },
  plugins: [
    appVersion(),
    react(),
    tailwindcss(),
    contentSecurityPolicy(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL),
    process.env.ANALYZE === 'true' &&
      visualizer({ filename: process.env.ANALYZE_TEMPLATE === 'raw-data' ? 'dist/stats.json' : 'dist/stats.html', gzipSize: true, brotliSize: true, template: (process.env.ANALYZE_TEMPLATE as 'treemap' | 'raw-data' | undefined) ?? 'treemap' }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          if (id.includes('react-router')) return 'vendor-router';
          if (id.includes('@radix-ui') || id.includes('@floating-ui') || id.includes('react-remove-scroll')) return 'vendor-radix';
          if (id.includes('/zod/')) return 'vendor-zod';
          if (id.includes('@tanstack')) return 'vendor-query';
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
}))
