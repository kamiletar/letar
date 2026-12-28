const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config')
const path = require('path')

// Корень монорепо
const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

/**
 * Metro configuration
 * https://metrobundler.dev/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
// Пакеты которые должны быть единственными (без дубликатов)
const singletonPackages = {
  react: path.resolve(projectRoot, 'node_modules/react'),
  'react-native': path.resolve(projectRoot, 'node_modules/react-native'),
  zustand: path.resolve(projectRoot, 'node_modules/zustand'),
  // Shared библиотеки из libs/
  '@letar/exoplayer-ass': path.resolve(monorepoRoot, 'libs/exoplayer-ass/src'),
  '@letar/exoplayer-sync': path.resolve(monorepoRoot, 'libs/exoplayer-sync/src'),
  '@letar/animatrona-shared': path.resolve(monorepoRoot, 'libs/animatrona-shared/src'),
  '@letar/hooks': path.resolve(monorepoRoot, 'libs/hooks/src'),
  '@letar/hooks/utility': path.resolve(monorepoRoot, 'libs/hooks/src/utility.ts'),
  '@letar/hooks/browser': path.resolve(monorepoRoot, 'libs/hooks/src/browser.ts'),
  '@letar/hooks/query': path.resolve(monorepoRoot, 'libs/hooks/src/query.ts'),
}

const config = {
  // Корень приложения уже включён в Metro. Не обходим чужие сборки и временные каталоги.
  watchFolders: [path.join(monorepoRoot, 'node_modules'), path.join(monorepoRoot, 'libs')],
  resolver: {
    // Подключаем shared библиотеки из libs/
    nodeModulesPaths: [path.resolve(projectRoot, 'node_modules'), path.resolve(monorepoRoot, 'node_modules')],
    // Дополнительные расширения для Tamagui
    sourceExts: ['js', 'jsx', 'json', 'ts', 'tsx', 'cjs', 'mjs'],
    // Принудительно использовать локальные версии singleton пакетов
    extraNodeModules: singletonPackages,
    // Перехватываем все импорты react и react-native из библиотек
    // ВАЖНО: перехватывать и deep imports (react-native/Libraries/...), иначе
    // bun создаёт отдельные копии react-native для каждого workspace пакета,
    // что приводит к дублированию ReactNativeViewConfigRegistry и ошибкам Fabric
    resolveRequest: (context, moduleName, platform) => {
      // Для singleton пакетов и их deep imports всегда используем версию из app
      // ВАЖНО: в bun monorepo нативные модули могут дублироваться через .bun/ cache,
      // что приводит к "Tried to register two views с одинаковым именем"
      if (
        moduleName === 'react'
        || moduleName === 'react-native'
        || moduleName.startsWith('react-native/')
        || moduleName.startsWith('react/')
        || moduleName === 'react-native-safe-area-context'
        || moduleName.startsWith('react-native-safe-area-context/')
        || moduleName === 'react-native-gesture-handler'
        || moduleName.startsWith('react-native-gesture-handler/')
        || moduleName === 'react-native-screens'
        || moduleName.startsWith('react-native-screens/')
        || moduleName === 'react-native-svg'
        || moduleName.startsWith('react-native-svg/')
        || moduleName === 'react-native-reanimated'
        || moduleName.startsWith('react-native-reanimated/')
        || moduleName === 'react-native-video'
        || moduleName.startsWith('react-native-video/')
        || moduleName === '@react-native-async-storage/async-storage'
        || moduleName.startsWith('@react-native-async-storage/async-storage/')
      ) {
        // ВАЖНО: не резолвить через `require.resolve` (Node) — он строго проверяет
        // "exports" в package.json и падает на глубоких внутренних импортах react-native
        // (напр. `react-native/src/private/featureflags/...`), которых нет в exports-карте
        // пакета в 0.87. Вместо этого подменяем originModulePath на файл внутри node_modules
        // приложения — так Metro сам находит singleton-копию своим (нестрогим) резолвером.
        return context.resolveRequest(
          { ...context, originModulePath: path.join(projectRoot, 'node_modules', '.singleton-anchor.js') },
          moduleName,
          platform,
        )
      }
      // Остальные модули резолвим стандартно
      return context.resolveRequest(context, moduleName, platform)
    },
  },
}

module.exports = mergeConfig(getDefaultConfig(__dirname), config)
