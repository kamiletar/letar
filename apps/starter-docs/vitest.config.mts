import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  cacheDir: '../../node_modules/.vitest/starter-docs',
  test: {
    name: 'starter-docs',
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
  resolve: {
    alias: { '@': resolve(import.meta.dirname, './src') },
  },
})
