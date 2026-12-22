import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { visualizer } from "rollup-plugin-visualizer"

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    process.env.ANALYZE === 'true' &&
      visualizer({ filename: process.env.ANALYZE_TEMPLATE === 'raw-data' ? 'dist/stats.json' : 'dist/stats.html', gzipSize: true, brotliSize: true, template: (process.env.ANALYZE_TEMPLATE as 'treemap' | 'raw-data' | undefined) ?? 'treemap' }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'vendor-router', test: /node_modules[\\/]react-router/, priority: 20 },
            { name: 'vendor-radix', test: /node_modules[\\/](@radix-ui|@floating-ui|react-remove-scroll)/, priority: 20 },
            { name: 'vendor-zod', test: /node_modules[\\/]zod[\\/]/, priority: 20 },
            { name: 'vendor-query', test: /node_modules[\\/]@tanstack[\\/]/, priority: 20 },
            { name: 'vendor-icons', test: /node_modules[\\/]lucide-react[\\/]/, priority: 20 },
            // Only code that most pages use belongs here; anything rarer stays with the pages that need it.
            { name: 'ui', test: /src[\\/](components|lib|api|context)[\\/]/, minShareCount: 20, priority: 10, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
})
