import nx from '@nx/eslint-plugin'
import reactNativeMetaPlugin from '@react-native/eslint-plugin'
import baseConfig from '../../eslint.config.mjs'

// ⚠️ Пресет `@react-native/eslint-config/flat` целиком подключить НЕЛЬЗЯ: он тянет
// `eslint-plugin-eslint-comments@3.2.0`, несовместимый с ESLint 10 — падает весь прогон с
// `TypeError: context.getSourceCode is not a function`. По той же причине недоступен
// `eslint-plugin-react-native@5.0.0` (`lib/util/Components.js`), а вместе с ним его правила
// `no-unused-styles` / `no-inline-styles` / `split-platform-components`. Вернуть их можно будет
// только после апдейта плагинов под ESLint 10. Проверено 2026-09-08 (animatrona-mobile-dev).
//
// Поэтому из RN-пресета берём вручную две годные части: рабочий плагин `@react-native`
// (правило `no-deep-imports`) и список глобалов рантайма.
//
// Глобальные переменные рантайма React Native — подмножество `globals` из
// `@react-native/eslint-config/shared.js`.
const reactNativeGlobals = {
  __DEV__: 'readonly',
  __dirname: 'readonly',
  __fbBatchedBridgeConfig: 'readonly',
  ErrorUtils: 'readonly',
  global: 'readonly',
  process: 'readonly',
  require: 'readonly',
  module: 'writable',
  exports: 'writable',
  console: 'readonly',
  fetch: 'readonly',
  navigator: 'readonly',
  alert: 'readonly',
  AbortController: 'readonly',
  Blob: 'readonly',
  File: 'readonly',
  FileReader: 'readonly',
  FormData: 'readonly',
  Headers: 'readonly',
  Request: 'readonly',
  Response: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  WebSocket: 'readonly',
  XMLHttpRequest: 'readonly',
  TextEncoder: 'readonly',
  TextDecoder: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  setImmediate: 'readonly',
  clearImmediate: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  requestIdleCallback: 'readonly',
  cancelIdleCallback: 'readonly',
  queueMicrotask: 'readonly',
  performance: 'readonly',
  structuredClone: 'readonly',
}

export default [
  ...nx.configs['flat/react-typescript'],
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js'],
    languageOptions: {
      globals: reactNativeGlobals,
    },
    plugins: {
      '@react-native': reactNativeMetaPlugin,
    },
    rules: {
      // Глубокий импорт из внутренностей react-native ломается на минорных апдейтах
      '@react-native/no-deep-imports': 'error',
    },
  },
  {
    ignores: ['android/**', 'ios/**', 'dist/**', 'build/**', '.bundle/**', 'vendor/**'],
  },
]
