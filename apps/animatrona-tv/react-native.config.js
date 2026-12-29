/**
 * Конфигурация React Native
 *
 * Нативные зависимости объявлены в корневом package.json монорепо,
 * здесь указываем их явно для autolinking.
 */
module.exports = {
  dependencies: {
    // Эти модули подключаются вручную в settings.gradle и MainApplication.
    '@letar/exoplayer-ass': { platforms: { android: null } },
    '@letar/exoplayer-sync': { platforms: { android: null } },
    '@react-native-async-storage/async-storage': {},
    'react-native-safe-area-context': {},
    // Native Stack требует компоненты экранов и в автономной сборке.
    'react-native-screens': {},
  },
}
