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
    'react-native-blob-util': {},
    'react-native-gesture-handler': {},
    'react-native-safe-area-context': {},
    'react-native-screens': {},
    'react-native-svg': {},
    'react-native-video': {},
  },
}
