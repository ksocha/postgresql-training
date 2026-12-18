import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // PGlite ships its own WASM/data files and must not be pre-bundled
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  server: { port: 5199, strictPort: true },
  preview: { port: 5199, strictPort: true },
  // a local app: the main bundle (editor + all course content) is intentionally one chunk
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
})
