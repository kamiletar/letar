import js from '@eslint/js'
import type { Linter } from 'eslint'
import tseslint from 'typescript-eslint'

/** Переносимый flat-config. Пользовательские расширения применяются последними. */
export function createEslintConfig(extensions: Linter.Config[] = []): Linter.Config[] {
  return [
    {
      ignores: [
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '**/.nx/**',
        '**/.next/**',
        '**/.next-*/**',
        '**/src/generated/**',
      ],
    },
    { ...js.configs.recommended, files: ['**/*.{js,mjs,cjs,ts,tsx}'] },
    ...tseslint.configs.recommended.map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] })),
    ...extensions,
  ]
}
