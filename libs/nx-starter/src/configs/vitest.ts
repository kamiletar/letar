import type { ViteUserConfig as UserConfig } from 'vitest/config'

/** Конфиг не вычисляет пути относительно установленного пакета. */
export function createVitestConfig(extensions: UserConfig = {}): UserConfig {
  return {
    ...extensions,
    test: {
      environment: 'node',
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      exclude: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/src/generated/**'],
      clearMocks: true,
      restoreMocks: true,
      ...extensions.test,
    },
  }
}
