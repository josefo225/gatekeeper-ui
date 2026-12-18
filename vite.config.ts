/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 5173 is mybudget's web app. strictPort: fail instead of moving to another port, because
    // the redirect URIs registered in gatekeeper name this exact port.
    port: 5174,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    // Only unit tests: the Playwright browser checks in e2e/ run with `npm run e2e`.
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
