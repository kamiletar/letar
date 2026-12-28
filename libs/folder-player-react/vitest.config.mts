/// <reference types="vitest" />
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  cacheDir: '../../node_modules/.vitest/folder-player-react',
  test: {
    name: '@letar/folder-player-react',
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reportsDirectory: '../../coverage/libs/folder-player-react',
      reporter: ['text', 'json', 'html'],
    },
    clearMocks: true,
    restoreMocks: true,
  },
  resolve: {
    alias: {
      '@letar/folder-scan/season': resolve(import.meta.dirname, '../folder-scan/src/lib/season.ts'),
      '@letar/folder-scan': resolve(import.meta.dirname, '../folder-scan/src/index.ts'),
    },
  },
})
