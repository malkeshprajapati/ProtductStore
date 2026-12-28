import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 3000 },
  // Same output folder as before, so existing hosting settings keep working.
  build: { outDir: 'build' },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'netlify/*.test.ts'],
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    env: { VITE_API_BASE_URL: 'https://api.test' },
  },
})
