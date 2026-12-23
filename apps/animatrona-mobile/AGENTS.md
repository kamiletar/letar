# Animatrona Mobile

## Жесты и нативный плеер

- При изменении обработки касаний или отладке кэширования обнови метки версий во всей цепочке.
  Проверь `JS_VERSION` в `index.js` и `VERSION` в
  [SyncVideoView.kt](../../libs/exoplayer-sync/android/src/main/java/com/letar/exoplayer/sync/SyncVideoView.kt).
  В `src/components/SyncVideoPlayer.tsx` и `src/screens/PlayerScreen.tsx` при диагностике добавь
  версию в отладочные сообщения. Сверь все метки на устройстве через
  `adb logcat -s ReactNativeJS:* SyncVideoView:*`. Изменения Kotlin требуют пересборки и установки APK.
- Проверь тап с видимыми и скрытыми контролами. Контейнер SyncVideoView принимает касания
  (`isClickable = true`), дочерний PlayerView не должен их перехватывать
  (`isClickable = false`, `isEnabled = false`). Проследи прохождение события от `ACTION_UP`
  через `onSyncVideoTap` и `onTap` до `handleVideoTap`. Для жестов проверь также
  `src/components/player/GestureOverlay.tsx` с PanResponder.
- Спецификации TurboModules находятся в `specs/`. Контракты Fabric плеера и субтитров
  лежат в общих библиотеках [exoplayer-sync](../../libs/exoplayer-sync/src/SyncVideoViewNativeComponent.ts)
  и [exoplayer-ass](../../libs/exoplayer-ass/src/AssSubtitleViewNativeComponent.ts).

## Android на Windows

- Если Kubo занимает 8081, запусти `nx start animatrona-mobile -- --port 8082`.
  После перезапуска Metro проверь `adb reverse --list` и восстанови
  `adb reverse tcp:8081 tcp:8082`. При ошибке десериализации кэша добавь `--reset-cache` к запуску Metro.
- Для автономного debug APK перед сборкой создай свежий JS bundle из каталога приложения.
  Проверь доступность Node в PATH процесса Gradle и путь JAVA_HOME в `project.json`.

  ```powershell
  npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res/
  ```

- Из корня репозитория выполни `nx build-android animatrona-mobile`. APK находится в
  `android/app/build/outputs/apk/debug/app-debug.apk` относительно приложения.
  Если APK содержит старую версию, проверь сборку bundle и кэш в `android/app/build/generated/assets/`
  и `android/app/build/intermediates/assets/`. Избегай `gradlew clean` из-за сбоев автосвязывания CMake.
- Для тапов через ADB пересчитывай координаты по фактическим размерам снимка и его предпросмотра.
  Сверь ориентацию и смещение на известном элементе.
