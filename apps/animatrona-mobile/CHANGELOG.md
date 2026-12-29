# Changelog

Все значимые изменения в Animatrona Mobile документируются здесь.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [Unreleased]

## [0.7.23] - 2026-12-29

- Форма подключения прокручивается с открытой клавиатурой. Видны подписи полей, выбранный сервер и подсказки для Desktop и Tracker.

## [0.7.22] - 2026-12-29

- Мятная иконка с Нэко и телефоном для рабочего стола и тематической палитры Android.

## [0.7.16] - 2026-12-16

- Worklets использует Babel 7 из зависимостей приложения после перехода веб-компилятора на Babel 8.

## [0.7.15] - 2026-12-16

- Обновлён React Native до 0.89.1, Metro до 0.88 и инструментарий Android до SDK 37.

## [0.7.14] - 2026-09-09

### Fixed

- `tsconfig.json`: убран `"dom"` из `lib`. Root cause 0.7.13 был не в приложении, а в
  `@letar/hooks`: `useLocalStorage` физически лежал в `src/lib/utility/` рядом с
  платформенно-нейтральными хуками, хотя использует `window`/`StorageEvent` — перенесён в
  `src/lib/browser/` (`@letar/hooks` 0.6.1). `./utility` больше не тянет DOM-типы,
  `typecheck:tsgo` зелёный без `"dom"`.

## [0.7.13] - 2026-09-09

### Changed

- Подключена `@letar/hooks` (подпуть `./utility`) — `useDebounce` из библиотеки заменил ручной
  `useEffect`+`setTimeout` дебаунс поиска в `LibraryScreen.tsx`. Follow-up к разделению
  `@letar/hooks` на подпути `utility/browser/query` (коммит `68bde65f`), где сама
  animatrona-mobile осталась не подключена.
- `package.json`: `@letar/hooks: "*"` в зависимостях (симлинк создаёт `bun install` из корня).
- `metro.config.js`: `@letar/hooks` и все три подпути (`./utility`, `./browser`, `./query`)
  добавлены в `extraNodeModules` поимённо — Metro не резолвит подпути `exports` пакета сам по
  себе, нужна отдельная запись на каждый файл.
- `tsconfig.json`: добавлен `"dom"` в `lib` — подпуть `./utility` физически является барабаном
  (`useDebounce`, `useLocalStorage`, `usePrevious`, `useThrottle` в одном файле), и `useLocalStorage`
  использует `window`/`StorageEvent`. Без `"dom"` `typecheck:tsgo` падает `TS2304` на чужом файле
  библиотеки, хотя сам используемый хук (`useDebounce`) DOM не касается — тот же класс, что
  описан в `.claude/docs/lib-consumer-missing-lib-dom.md`. Также добавлены `paths` на все три
  подпути `@letar/hooks/*` по правилу «полный набор подпутей, не только используемый»
  (`libs.md § Несколько точек входа`).
- Проверено сборкой JS bundle (`react-native bundle --platform android`) — Metro резолвит
  `@letar/hooks/utility` без `Unable to resolve module`, код `useDebounce` присутствует в бандле.

## [0.7.12] - 2026-09-08

### Added

- Заведено unit-тестирование (vitest) — до этого приложение не имело ни одного теста. Добавлены
  `vitest.config.mts` (по образцу `animatrona-tv`: alias `@` → `src`, `environment: 'node'`) и
  `vitest/globals` в `types` `tsconfig.json`. Первый тестовый файл —
  `src/api/client.spec.ts`, 26 тестов на `src/api/client.ts` (кэш-адаптер, кэш-фоллбэк для
  оффлайн-режима, приоритет скачанных файлов над серверным адаптером) — детали в
  `PLAN_TESTING.md`.

## [0.7.11] - 2026-09-08

### Fixed

- Снят локальный пин `react-native`/`@react-native/codegen`/`@react-native/gradle-plugin`
  (`0.87.0` → `"*"`), версия теперь резолвится только из корневого `package.json` (`0.87.1`), по
  решению координатора (письмо #1408). Тот же класс, что уже дважды чинили в каскаде RN 0.87
  (`react`, `react-native-gesture-handler`) — локальный пин перекрывал корневой через bun
  workspace resolution, `metro.config.js` тянул `@react-native/metro-config` из корня, а сам
  `react-native` — из приложения, разные версии. `bun install --force` (обычный не пронул
  устаревшие isolated-копии `0.87.0`). Перепроверено: `typecheck:tsgo` зелёный, сборка debug
  APK (`react-native bundle` + `gradlew assembleDebug`) прошла чисто.
- Заодно поймана и обойдена независимая проблема сборки на Windows: ninja падал на
  `armeabi-v7a` из-за превышения лимита длины пути (260 символов) для codegen-объекта
  `react-native-gesture-handler` — воспроизводится и на `0.87.0`, не связано с версией RN.
  Обход в этой сессии — `subst X: C:\web\letar` (постоянного фикса нет, вне объёма задачи).

## [0.7.10] - 2026-09-08

### Fixed

- Закрыты все 4 предупреждения `react-hooks/exhaustive-deps` в плеере (`usePictureInPicture.ts:128`,
  `PlayerScreen.tsx:223,424,575`), первый прогон ESLint 2026-09-08. Разобраны индивидуально:
  `enterPipModeRef` для нестабильного `enterPipMode` (по образцу существующего `onPipActionRef`),
  деструктурированный `updatePlaybackState` вместо member-expression `pip.updatePlaybackState`,
  осознанный пропуск `viewingMode`/`preferredAudioIndex`/`preferredSubtitleIndex` в эффекте
  загрузки эпизода (с `eslint-disable-next-line` и обоснованием — иначе смена аудио/сабов во
  время просмотра перезапускала бы `getAnimeDetails` и сбрасывала видео), и настоящий пропуск
  `episodeId` в `selectExternalAudio` — добавлен как обычная зависимость.
  ⚠️ Не проверено на реальном устройстве (в среде сессии не было подключённого Android-девайса) —
  открытый вопрос занесён в `PLAN.md`.

## [0.7.9] - 2026-09-08

### Added

- Заведён `src/utils/logger.ts` — единый dev-логгер (`log`/`info`/`debug`, no-op вне `__DEV__`)
  вместо 9 разрозненных `console.log`, найденных при первом прогоне ESLint (`index.js:11`,
  `RootNavigator.tsx:70`, `ConnectScreen.tsx:65,67,86`, `store/servers.ts:14,138,141,211`).
  Единственная точка `eslint-disable no-console` в модуле. Существующие `libs/*`-логгеры
  (`label-printer-core`, `ipfs-kubo-core`, `folder-scan`) не подошли — построены на `winston`/
  `node:path`, для Metro/React Native непригодны. Версионная строка в `index.js` (`JS_VERSION`)
  оставлена прямым `console.log` с точечным `eslint-disable-next-line` — обязана печататься и
  вне `__DEV__`, см. `CLAUDE.md` «⚠️ ОБЯЗАТЕЛЬНО: Версионирование в логах». Итог:
  `nx lint animatrona-mobile` — 0 предупреждений, 0 ошибок (86 файлов).

## [0.7.8] - 2026-09-08

### Added

- Заведён `eslint.config.mjs` — до этого ESLint не запускался для приложения **вообще**.
  `@nx/eslint/plugin` не порождал inferred-таргет без конфига, а блок `"lint"` в `project.json`
  состоял из одних `options` без `executor` — мёртвая добавка к несуществующему таргету, из-за
  которой `nx lint animatrona-mobile` падал с «Cannot find configuration for task». Обязательный
  шаг чек-листа перед коммитом молча не выполнял ничего. Состав конфига:
  `nx.configs['flat/react-typescript']` + корневой `eslint.config.mjs` + глобалы рантайма RN
  (`__DEV__`, `ErrorUtils`, …) + правило `@react-native/no-deep-imports` + игноры `android/**`,
  `ios/**`, `build/**`. Проверено по числу файлов, а не по зелёному статусу: 85 файлов, 5.8 с
- Таргет `oxlint` и `lint.dependsOn: ["oxlint"]` — как у `animatrona-tracker`, чтобы `nx lint`
  делал обещанное в корневом `CLAUDE.md`: сначала oxlint (fast-fail), затем ESLint

### Removed

- `timeTextStyle` в `SeekBar.tsx` — `useAnimatedStyle`, который ни к чему не применялся:
  worklet считался на каждом кадре drag впустую
- Состояние `searching` в `LibraryScreen.tsx` — писалось в трёх местах и не читалось нигде.
  Индикатора поиска на экране нет, так что два лишних ре-рендера на каждый запрос уходили
  в никуда. Ветка `else if (searchQuery)` осталась с комментарием: полноэкранный лоадер во
  время поиска не показывается намеренно, он сбрасывает фокус с поля ввода

## [0.7.7] - 2026-09-08

### Changed

- Четыре локальные копии `formatTime` заменены на `formatDuration` из `@letar/animatrona-shared`
  (`SeekBar.tsx`, `AnimeScreen.tsx`, `GestureOverlay.tsx`) — задача от координатора экосистемы
  Animatrona. Паттерн в приложении уже был: `ResumeOverlay.tsx` пользовался общей функцией,
  остальные точки с ней разошлись

### Fixed

- Таймкоды длиннее часа отображались как минуты: фильм на 1:35:30 показывался в `SeekBar` как
  `95:30`. Три из четырёх копий `formatTime` не умели формат `h:mm:ss` — общая `formatDuration`
  умеет. Затронуты полоса перемотки, прогресс на странице аниме
- Битая длительность (`NaN`/`Infinity`) больше не рендерится как `NaN:NaN` — общая функция
  отдаёт `--`

### Removed

- Мёртвый код: `formatTime` в `PlayerScreen.tsx` был объявлен и ни разу не вызывался

## [0.7.6] - 2026-08-25

### Fixed

- Тест `react-native` 0.87.0 на реальном устройстве пройден (Redmi Note 8 Pro) — приложение
  запускается, тач-хендлинг и переключение вкладок работают, JS-ошибок нет. По пути вскрылись и
  исправлены реальные несовместимости, которые типами/typecheck не ловились:
  - `metro.config.js`: кастомный `resolveRequest` для singleton-пакетов резолвил deep imports
    через `require.resolve` (строгий Node `exports`) — react-native 0.87 не экспортирует
    `./src/private/featureflags/ReactNativeFeatureFlags`. Заменено на подмену
    `context.originModulePath` + `context.resolveRequest` (нестрогий резолвер Metro)
  - Gradle 8.13 → 9.4.1 — AGP из RN 0.87 требует минимум 9.4.1 (и `animatrona-mobile`, и
    `animatrona-tv` были на 8.13)
  - AGP 8.7.3 → 9.2.1, Kotlin Gradle Plugin → 2.2.0 — AGP 9.0+ несёт встроенную поддержку Kotlin,
    конфликтующую с явным `org.jetbrains.kotlin.android` (`Cannot add extension with name
    'kotlin'`); временный официальный обход — `android.builtInKotlin=false` +
    `android.newDsl=false` в `gradle.properties` (уберут в AGP 10, тогда — полная миграция на
    built-in Kotlin во всех трёх модулях: `:app`, `exoplayer-ass`, `exoplayer-sync`)
  - `libs/exoplayer-ass`, `libs/exoplayer-sync`: `kotlinOptions { jvmTarget }` → `compilerOptions`
    DSL — старый API помечен `DeprecationLevel.ERROR` в связке AGP 9.2.1/Kotlin 2.2.0
  - `react-native-worklets` 0.8.1 → 0.12.1, `react-native-reanimated` 4.3.0 → 4.6.0,
    `react-native-screens` 4.25.2 → 4.27.0 — все три декларировали несовместимость с RN 0.87
    (assert/ошибка компиляции)
  - `react-native-gesture-handler`: стабильный 3.2.1 использует внутренний Android API
    (`ReactViewGroup.getZIndexMappedChildIndex`), удалённый в RN 0.87 — фикса в stable нет,
    временно на nightly `3.3.0-nightly-20260824-5de6d2358`; откатить на stable, когда выйдет
    релиз с поддержкой 0.87
  - Убран локальный пин `react-native-gesture-handler: ^2.31.0` из `package.json` приложения —
    перекрывал корневую версию через bun workspace resolution (тот же класс проблемы, что уже
    чинили для `react`), а `bun install` без `--force` не чистит устаревшие изолированные копии
    в `node_modules/.bun`
  - Windows: сборка `:app` падает на `ninja: Filename longer than 260 characters` — старый
    `ninja.exe` из NDK-тулчейна не поддерживает длинные пути даже при системном
    `LongPathsEnabled=1`. Обход — `subst X: C:\web\letar` и сборка из `X:\apps\animatrona-mobile\android`

## [0.7.5] - 2026-08-20

### Changed

- `react-native` 0.85.0 → 0.87.0 (синхронно с корневым `package.json` монорепо), код был мигрирован под 0.87 API заранее (см. 0.7.4)
- ⚠️ Тест на реальном устройстве (тач-хендлинг/жесты, PiP, remote-control) не пройден — не было подключённого устройства в сессии бампа. Обязателен перед релизом.

## [0.7.4] - 2026-08-19

### Fixed

- Миграция типов под react-native 0.87 API (без апдейта версии — код готов, версия ждёт унификации `react` по монорепо): публичные `CodegenTypes`/`codegenNativeCommands` вместо глубоких путей `Libraries/*` в `libs/exoplayer-ass`/`libs/exoplayer-sync`, явная типизация `UIManager.getViewManagerConfig(...).Commands`, `NativeEventEmitter.addListener` под новую сигнатуру в `usePictureInPicture.ts`/`useRemoteControl.ts`
- `StatusBar`: убраны `backgroundColor`/`translucent` — пропали из API RN 0.87 (Android теперь всегда edge-to-edge)
- `SeekBar`: реф `Animated.View` сужен до локального интерфейса с `measureInWindow` вместо `View`-типа, расходящегося между версиями reanimated/react-native

## [0.7.3] - 2026-05-29

### Fixed

- tsconfig: совместимость с TypeScript 6.0 — исправлен `extends` для `@react-native/typescript-config` (убран суффикс `.json`, добавлен `ignoreDeprecations: "6.0"`)
- tsconfig: добавлены wildcard пути для subpath-импортов `@letar/exoplayer-ass/*` и `@letar/exoplayer-sync/*`
- tsconfig: добавлены пути для `@letar/animatrona-types` и `@letar/animatrona-utils` (транзитивные зависимости через animatrona-shared)
- `animatrona-shared`: экспортирован тип `AnimeRelationInfo` (отсутствовал в api/index.ts и index.ts)
- `tracker.ts`: маппинг chapters с обязательными полями `id`, `type`, `skippable` (OP/ED автоопределение по заголовку)
- `navigation/types.ts`: `type RootParamList` → `interface RootParamList extends` (конфликт с React Navigation v7)
- `ServerSwitcher`: типизирован `useNavigation<NativeStackNavigationProp<RootStackParamList>>`
- `PlayerScreen`: перемещён `navigateToEpisode` до `handleEnd`, null-guard для `audioUrl`
- `offlineInit`/`downloadManager`: передаётся `activeServerId` в функции кэша (API изменился на multi-server)
- `exoplayer-ass`/`exoplayer-sync`: убраны лишние `@ts-expect-error` (TS 6.0 + `moduleResolution: bundler` корректно резолвит `require()`)

## [0.7.2] - 2026-05-29

### Changed

- Миграция Tamagui v1 → v2: `@tamagui/config@2.0.0`, `@tamagui/shorthands@2.0.0`, `@tamagui/lucide-icons@2.0.0-rc.26`
- Конфиг обновлён с `/v3` на `/v5` (`@tamagui/config/v5`)
- Шорткаты переключены на Tailwind-aligned (`@tamagui/shorthands/v4`)
- Убран несуществующий в v5 спред `defaultTokens.color` (цветовые токены теперь только кастомные)
- Фикс модульной аугментации `TamaguiCustomConfig`: `type` → `interface extends`

## [0.7.1] - 2026-04-04

### Added

- Загрузка watchStatus из `/watch-progress/summary` для отображения прогресса просмотра
- react-native-worklets для поддержки Reanimated 4

### Fixed

- SeekBar seek-jump — исправлен скачок при перемотке

## [0.7.0] - 2026-04-02

### Added

- **Группировка по франшизам:** collapsible карточки — одна на франшизу, раскрывается в список сезонов
  - Группировка по `franchiseKey` (серверный) или эвристика по названию (fallback)
  - Toggle кнопка в шапке: список / франшизы
  - FranchiseCard с анимацией expand/collapse
- **Серверный поиск для Tracker:** ввод текста → запрос `GET /api/anime?search=` вместо загрузки всех аниме
  - Desktop: клиентская фильтрация (как раньше)
  - Tracker: серверный поиск по title, titleOriginal, description, studio
- **Franchise данные в shared типах:** `AnimeListItem.franchiseKey`, `franchiseName`, `shikimoriId`

## [0.6.0] - 2026-04-01

### Added

- **Мульти-сервер:** поддержка нескольких серверов одновременно (Desktop + Tracker)
- **Animatrona Tracker:** подключение к веб-каталогу аниме через API Key
  - Просмотр каталога, воспроизведение через IPFS
  - Синхронизация прогресса просмотра
- **Server Switcher:** быстрое переключение между серверами в шапке библиотеки
- **ConnectScreen:** выбор типа сервера (Desktop/Tracker), ввод API Key
- **API Adapter Pattern:** унифицированный интерфейс для Desktop и Tracker API
- **Per-server cache:** изолированный кэш данных для каждого сервера
- **Миграция:** автоматическая миграция из старого формата подключения

## [0.5.6] - 2026-03-11

### Fixed

- **PiP цикл** — выход из PiP больше не вызывает повторный вход
  - `exitPictureInPictureMode()` теперь использует `Intent.FLAG_ACTIVITY_REORDER_TO_FRONT` вместо `moveTaskToBack()` (который не выходил из PiP)
  - Cooldown 1.5 сек после выхода из PiP — `autoEnterOnBackground` не триггерит повторный вход во время перехода PiP → fullscreen
  - Таймстамп выхода записывается при получении `onPictureInPictureModeChanged(false)` от нативного модуля

## [0.5.5] - 2026-03-02

### Fixed

- **PiP play/pause** — кнопка теперь корректно управляет воспроизведением
  - `WeakReference<Activity>` для доступа к Activity в PiP-режиме (Android < 12)
  - `RECEIVER_EXPORTED` для BroadcastReceiver на Android 13+ (SystemUI broadcasts)
  - Прямое управление ExoPlayer через обход view hierarchy (bypass Fabric в PAUSED state)
  - Pre-hide UI перед входом в PiP + AppState safety net для восстановления UI
  - ProGuard rules для release-сборок (предотвращает обфускацию нативных модулей)
- **Кнопка переключения озвучка/субтитры** — корректное отображение и поведение
  - Цвет кнопки определяется по реальному аудиотреку, а не по store
  - Позиция видео сохраняется при переключении аудиодорожки (`SyncVideoView.setAudioSource`)
  - Поддержка ISO 639-1 (`ru`) и ISO 639-2 (`rus`) для выбора русских субтитров
- **Кэш постеров** — корректная работа при обновлении постеров на десктопе
  - Валидация HTTP статуса после загрузки (BlobUtil создавал файл даже при 404)
  - Проверка размера файла — битые кэши (<1KB) автоматически перескачиваются
  - Cache-busting через `path|timestamp` формат и `?v=` параметр в file:// URI

## [0.5.4] - 2026-02-28

### Fixed

- Исправлен оффлайн-режим (Phase 8.3)

## [0.5.3] - 2026-02-27

### Added

- Умные переходы между эпизодами (Phase 8.5)
- Режимы просмотра (Phase 8.6)

## [0.5.2] - 2026-02-26

### Fixed

- Исправлен PiP режим (Phase 8.2)
- UI polish (Phase 8.4)

## [0.5.1] - 2026-02-25

### Fixed

- Баг-фиксы плеера (Phase 8.1)

## [0.5.0] - 2026-02-06

### Changed

- **React Native 0.80.3 → 0.83.2** — обновление фреймворка с включением New Architecture
  - React 19.1.0 → 19.2.4
  - Gradle 8.11.1 → 8.13
  - `newArchEnabled=true` — включена New Architecture (Fabric + TurboModules)
  - Убран `android.enableJetifier` (deprecated)
  - Обновлён `@react-native-community/cli` до 20.1.1

- **TurboModules миграция** — 6 нативных модулей переведены на TurboModule архитектуру
  - `HapticsModule` — haptic feedback (void методы)
  - `DownloadServiceModule` — foreground service для загрузок
  - `BrightnessModule` — управление яркостью экрана (Promise методы)
  - `VolumeModule` — управление системной громкостью (Promise методы)
  - `KeyEventModule` — обработка аппаратных кнопок (EventEmitter)
  - `PipModule` — Picture-in-Picture (методы + EventEmitter)
  - Каждый модуль имеет TypeScript spec в `specs/`, Kotlin наследует от сгенерированного Spec класса
  - Удалены все `*Package.kt` файлы — codegen auto-registration

- **Fabric Components** — 2 ViewManager'а обновлены для Fabric совместимости
  - `SyncVideoView` — spec с props, events (DirectEventHandler), commands
  - `AssSubtitleView` — spec с props и commands
  - JS компоненты используют `codegenNativeComponent` и `codegenNativeCommands`
  - Убраны все `requireNativeComponent`, `UIManager.dispatchViewManagerCommand`, `findNodeHandle`

### Removed

- **react-native-reanimated** — заменён на стандартный `Animated` API
  - `GestureLayer.tsx`: `FadeIn`/`FadeOut`/`ZoomIn` → кастомные `FadeView`/`ZoomFadeView` на `Animated.timing()`
  - Удалён `'react-native-reanimated/plugin'` из babel.config.js
- Все legacy API вызовы: `NativeModules.*`, `requireNativeComponent()`, `UIManager.dispatchViewManagerCommand()`, `findNodeHandle()`
- 6 файлов `*Package.kt` (HapticsPackage, DownloadServicePackage, BrightnessPackage, VolumePackage, KeyEventPackage, PipPackage)

## [0.4.2] - 2026-02-05

### Added

- **Отображение прогресса просмотра в списке эпизодов** — AnimeScreen теперь показывает прогресс для всех эпизодов
  - Прогресс загружается из локального AsyncStorage (не зависит от API)
  - Прогресс-бар для эпизодов с прогрессом 1-89%
  - Зелёная точка для завершённых эпизодов (≥90%)
  - Логирование загруженного прогресса для отладки

## [0.4.1] - 2026-02-04

### Fixed

- **Краш при нажатии аппаратных кнопок громкости и Назад** — `MainActivity.dispatchKeyEvent()` пытался отправить события всех аппаратных кнопок в JS через `reactInstanceManager`, что вызывало краш
  - Кнопки громкости (VOLUME_UP/DOWN/MUTE) и Back передаются системе напрямую без отправки в JS
  - Back обрабатывается React Navigation через `BackHandler`, не через `dispatchKeyEvent`
  - Обёрнут доступ к `reactInstanceManager` в try-catch (`Throwable`) для защиты от любых ошибок
  - Аналогичная защита добавлена в `onPictureInPictureModeChanged`
- **PiP при паузе** — видео больше не сворачивается в PiP при выходе на домашний экран, если воспроизведение на паузе (`autoEnterOnBackground: isPlaying`)

## [0.4.0] - 2026-02-03

### Added

- **Android Foreground Service для загрузок** — загрузки продолжаются при сворачивании приложения
  - `DownloadService.kt` — foreground service с notification channel (IMPORTANCE_LOW, без звука)
  - `DownloadServiceModule.kt` — NativeModule для управления service из JS
  - `DownloadServicePackage.kt` — ReactPackage для регистрации модуля
  - Notification с прогресс-баром, тап открывает приложение
  - `foregroundServiceType="dataSync"` для API 29+
  - Автостарт при начале очереди, автостоп при пустой очереди
  - Throttle обновлений notification — только при изменении целого процента

### Fixed

- **Баг зависания загрузки на 100%** — progress callback рапортовал `received === total` раньше закрытия HTTP-соединения IPFS gateway
  - Watchdog каждые 10 сек: если прогресс = 100% более 30 сек → проверка файла на диске → принудительное завершение
  - Watchdog: если нет progress callback 120 сек → отмена загрузки с ошибкой
  - Если файл на диске полный (±1% от expected size) после cancel — считается успешной загрузкой

## [0.2.2] - 2026-02-03

### Fixed

- **Исправлен перехват тапов в плеере** — тапы теперь работают когда контролы скрыты
  - Причина: `isClickable = false` в SyncVideoView.kt предотвращал получение touch событий
  - Решение: `isClickable = true` на FrameLayout контейнере, при этом PlayerView остаётся disabled
  - Native компонент теперь отправляет `onSyncVideoTap` событие в React Native

## [0.2.1] - 2026-02-03

### Added

- Улучшен Resume Overlay: видео не загружается до выбора пользователя "Продолжить" или "Сначала"
- Кнопка "Продолжить просмотр" в AnimeScreen — автоматический переход на сохранённую позицию последнего эпизода

### Changed

- `useWatchProgress`: добавлена опция `skipResumePrompt` для пропуска диалога при внешнем `startTime`
- PlayerScreen: логика отложенного рендеринга видео через `userMadeResumeDecision`

## [0.2.0] - 2026-02-01

### Added

- VLC-style жесты плеера
  - Масштаб видео (contain/cover) — JS-based вычисление размеров
  - Улучшенный сикбар с динамической шириной через onLayout
  - Double tap ±10 сек через PanResponder
  - Свайп громкость справа (react-native-volume-manager)
  - Свайп яркость слева (react-native-screen-brightness)
  - Свайп перемотка по центру
  - Long press = 2x ускорение
  - Тап для показа контролов с задержкой для double tap

### Changed

- Блокировка экрана упрощена до кнопки разблокировки
- ASS субтитры: fontScale увеличен до 1.5
- Улучшена синхронизация видео и аудиодорожек

### Fixed

- Исправлена навигация между экранами
- Исправлен файловый плеер

## [0.1.0] - 2026-01-31

### Added

#### Инфраструктура (Фаза 1)

- React Native проект с TypeScript
- Nx интеграция (project.json)
- Metro bundler для монорепо
- Тёмная тема Tamagui (purple accent)
- React Navigation 7.x с типизацией
- Zustand store с AsyncStorage persistence

#### Экраны

- **ConnectScreen** — QR сканер для подключения к Animatrona Desktop
- **LibraryScreen** — Библиотека аниме с поиском, фильтрами, сортировкой
- **AnimeScreen** — Детали аниме с blur header и списком эпизодов
- **PlayerScreen** — Видеоплеер с контролами, субтитрами, автосохранением

#### Жесты плеера (Фаза 5)

- GestureLayer с react-native-gesture-handler
- Double-tap ±10 сек с ripple эффектом
- Вертикальный свайп: громкость (лево), яркость (право)
- Горизонтальный свайп: перемотка

#### Модальные окна плеера

- TrackSelector — выбор аудио и субтитров
- SpeedSelector — скорость воспроизведения (0.5x - 2x)
- SkipChapterButton — пропуск OP/ED
- NextEpisodeOverlay — автопереход к следующему эпизоду

#### Picture-in-Picture

- usePictureInPicture хук
- PipModule нативный модуль для Android
- ChapterMarkers — маркеры OP/ED на прогресс-баре

#### Хуки

- useNetworkStatus — отслеживание состояния сети
- useBrightness — управление яркостью экрана
- useWakeLock — предотвращение засыпания экрана
- usePlayerGestures — обработка жестов плеера

#### Нативные модули

- **libs/exoplayer-ass** — ASS субтитры через libass (JNI + C++)
- **libs/exoplayer-sync** — MergingMediaSource для видео + аудио
