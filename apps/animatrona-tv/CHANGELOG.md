# Changelog

## [0.6.9] - 2026-12-29

- Исправлен запуск навигации на Android TV. На экране подключения видны подсказки для пульта и ошибки ввода адреса.

## [0.6.8] - 2026-12-29

- Коралловая иконка с Нэко и отдельный широкоформатный баннер Animatrona TV для домашнего экрана телевизора.

## [0.6.5] - 2026-12-16

- Обновлён React Native до 0.89.1, Metro до 0.88 и инструментарий Android до SDK 37.

## [0.6.4] - 2026-09-09

### Fixed

- `package.json`: `@letar/exoplayer-ass` и `@letar/exoplayer-sync` не были объявлены ни в
  `dependencies`, ни в `nx.implicitDependencies`, хотя реально используются — граф Nx не видел
  эти рёбра. Добавлены в `dependencies` (версия `*`, как остальные локальные RN-либы приложения).

## [0.6.3] - 2026-09-08

### Added

- Первые unit-тесты приложения (`nx test animatrona-tv`, 22 теста в 4 файлах) — до этого
  `PLAN_TESTING.md` с марта 2026 держал строку «Unit | 0 | Планируется». Заведён
  `vitest.config.mts` (environment: node, alias `@` → `src`, по образцу
  `apps/animatrona-folder-player`) — таргет `test` появляется в графе Nx автоматически через
  инферренс-плагин `@nx/vitest`, без ручного блока в `project.json`
  - `src/utils/tvStyles.spec.ts` — чистая функция `focusableStyle`, все ветки (без фокуса, в
    фокусе, несколько base-стилей, `after`-стили, дефолтный `after=[]`)
  - `src/hooks/usePlayerEpisode.spec.ts` — через `@testing-library/react` `renderHook`
    (`@vitest-environment jsdom`), `@/api/client` замокан, реальный сетевой слой не участвует.
    Покрыт выбор дефолтной аудиодорожки (по `isDefault`, с фоллбэком на первую, с пустым
    списком), асимметрия аудио/субтитров (у субтитров нет фоллбэка на первую дорожку — так и
    задумано в коде), обработка «эпизод не найден», `Error`/не-`Error` исключения из API,
    перезапрос при смене `episodeId`, ручное управление `setError`
  - `src/api/client.spec.ts` и `src/store/connection.spec.ts` — тонкие обёртки над
    `createApiClient`/`createConnectionStore` из `@letar/animatrona-shared` (сама фабрика уже
    покрыта тестами библиотеки); проверяют только монтаж — правильный `getState`-геттер,
    уникальный `storageKey`, полнота реэкспорта методов API
- `types.vitest/globals` в `tsconfig.json` — без него `typecheck:tsgo` не видел глобальные
  `describe`/`it`/`expect`/`vi` из спек-файлов (`TS2593`/`TS2304`)

## [0.6.2] - 2026-09-08

### Fixed

- **`nx lint animatrona-tv` не существовал в графе Nx вообще**, при этом блок `lint` в
  `project.json` выглядел настроенным (`options.args`, без `executor`) — классическая ловушка
  `.claude/docs/nx-target-without-executor-silent-noop.md`. Практическое следствие: обязательный
  шаг чек-листа «перед коммитом `nx lint <app>`» на tv молча не проверял ничего, вероятно с самого
  создания приложения. Заведён `apps/animatrona-tv/eslint.config.mjs` (форма и три обхода
  несовместимости ESLint 10 — от `animatrona-mobile-dev`, тред `rn-eslint-config`), `project.json`
  получил связку `oxlint` + `lint: dependsOn: [oxlint]` по образцу `animatrona-tracker`
- Первый прогон линтера по всем 32 файлам (`nx lint`, никогда не запускался) нашёл 3 живых
  `react-hooks/exhaustive-deps` в `TVPlayerScreen.tsx` — `setError`/`setSelectedAudio`/
  `setSelectedSubtitle` приходят не из локального `useState`, а из кастомного хука
  `usePlayerEpisode`, эту стабильность ESLint не может доказать статически через границу хука.
  Добавлены в зависимости `useCallback`

## [0.6.1] - 2026-09-08

### Fixed

- Экран уходил в системный скринсейвер посреди воспроизведения — `WAKE_LOCK` был объявлен в
  `AndroidManifest.xml`, но ничего его не использовало (на TV D-pad трогают редко, в отличие от
  тач-экрана). Фикс — `WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON` на `MainActivity.onCreate()`,
  держится весь activity lifecycle, а не только на экране плеера (TV всегда от розетки — в
  отличие от `useWakeLock` в animatrona-mobile через TurboModule, батарею жалеть незачем). Не
  требует JS-моста/TurboModule (в tv их инфраструктуры нет вообще, в отличие от mobile). Заодно
  убран сам `WAKE_LOCK` permission из манифеста — был объявлен под несуществующий
  `PowerManager.WakeLock`, вводил в заблуждение

### Changed

- Убраны локальные пины `react-native`/`@react-native/codegen`/`@react-native/gradle-plugin` в
  `package.json` (были `0.87.0`, корень уже на `0.87.1` — тот же класс дрейфа, что раньше был у
  `react`). Заменены на `"*"`, резолв только через hoisting из корня — найдено
  `animatrona-mobile-dev`, подтверждено координатором

## [0.6.0] - 2026-08-25

### Fixed

- Android toolchain под RN 0.87 (перенесено из `animatrona-mobile` после теста на реальном
  устройстве): `gradle-wrapper.properties` Gradle 8.13 → 9.4.1, `android/build.gradle` AGP
  8.7.3 → 9.2.1 / Kotlin 2.1.20 → 2.2.0, `android/gradle.properties` —
  `android.builtInKotlin=false` + `android.newDsl=false` (обход конфликта AGP 9.0+ built-in
  Kotlin support с явным плагином `org.jetbrains.kotlin.android` в `:app`/`exoplayer-ass`/
  `exoplayer-sync`)
- `metro.config.js`: `resolveRequest` для singleton-пакетов (`react`, `react-native` и др.)
  падал под RN 0.87 на глубоких внутренних импортах через строгий `require.resolve` —
  заменён на резолв через якорный `originModulePath` (перенесено из `animatrona-mobile`),
  список пакетов расширен до фактически используемых в tv

## [0.5.3] - 2026-08-20

### Changed

- Дублирующийся паттерн «экран ошибки» (центрированное сообщение + кнопка(и) повтора/назад)
  из 4 мест (`TVPlayerScreen.tsx` ×2, `TVHomeScreen.tsx`, `TVAnimeScreen.tsx`) вынесен в
  `components/tv/TVErrorScreen.tsx`

## [0.5.2] - 2026-08-20

### Changed

- `TVPlayerScreen.tsx` (652 строки) разбит на подкомпоненты: диалог возобновления просмотра
  вынесен в `components/tv/ResumeOverlay.tsx` (по образцу уже существующего
  `TVNextEpisodeOverlay.tsx`), загрузка аниме/эпизода и выбор дефолтных аудио/субтитр дорожек —
  в хук `hooks/usePlayerEpisode.ts`. Экран сократился до ~550 строк, логика загрузки данных
  отделена от рендера плеера

## [0.5.1] - 2026-08-20

### Changed

- Убрано дублирование `({ focused }: TVPressableState) => [...]` в ~20 местах 9 файлов — вынесен
  helper `focusableStyle(base, focusedStyle, after?)` в `src/utils/tvStyles.ts`

## [0.5.0] - 2026-08-20

### Changed

- Убран локальный пин `react` (19.2.3) — версии зависимостей только в корне монорепо
- Обновление React Native 0.84.1 → 0.87.0 вслед за корневым пином и `animatrona-mobile`
- Миграция кода под breaking changes RN 0.87: `StyleSheet.absoluteFillObject` → `absoluteFill`,
  `TextInput` ref-тип → `TextInputInstance`, `PressableStateCallbackType` (0.87 — `type`, не
  `interface`) перестал расширяться через declaration merging — заменено на локальный union-тип
  `TVPressableState` с явной аннотацией параметра
- `libs/exoplayer-ass`/`libs/exoplayer-sync`: `@types/react` `^18.3.18` → `^19.2.18` (унификация с
  корнем), `StyleSheet.flatten(...)` может вернуть `null` в типах RN 0.87 — добавлен `?? undefined`

## [0.4.0] - 2026-03-02

### Changed

- Обновление React Native 0.80.3 → 0.84.1
- Обновление React 19.1.0 → 19.2.3
- Исправлены runtime краши после обновления RN 0.84
- Исправлены deprecation warnings

## [0.3.0] - 2026-02-06

### Улучшено

- **Фокус-стейты** — кардинально улучшена видимость фокуса на TV:
  - Бордеры увеличены 2-3px → 4px, цвет изменён на белый (#fff) для максимального контраста
  - Добавлены фоновые изменения при фокусе (backgroundColor) на всех интерактивных элементах
  - Scale transforms увеличены (1.05→1.1, кнопки play до 1.2)
  - Добавлен Android `elevation` вместо iOS-only `shadowColor`
- **TextInput** — добавлен фокус-стейт на ConnectScreen (бордер + фон) и onSubmitEditing
- **FlatList TV** — увеличен windowSize/initialNumToRender, заменён gap на ItemSeparatorComponent для лучшей совместимости с D-pad навигацией
- **TVRow** — исправлен порядок хуков (useCallback перед ранним return)

## [0.2.0] - 2026-02-03

### Добавлено

- Адаптивная иконка приложения (ic_launcher с фиолетовым фоном)
- Полноценное тестирование на Android TV эмулляторе (AOSP TV API 36)

### Исправлено

- **SDK path** — создан `local.properties` для корректной сборки exoplayer-ass/exoplayer-sync модулей
- **JDK path** — исправлен `gradle.properties` (org.gradle.java.home), WebStorm JBR не содержит jlink
- **Тема** — изменена с `Theme.Leanback` на `Theme.AppCompat.NoActionBar` (требование ReactActivity)
- **Metro config** — полная переработка для поддержки монорепо libs/ (nodeModulesPaths, singletonPackages, resolveRequest)
- **JAVA_HOME** в project.json — исправлен путь на `C:\Android\jdk-17.0.13+11`

### Проверено на эмуляторе

- TVConnectScreen — ввод URL, D-pad навигация, подключение к серверу
- TVHomeScreen — отображение библиотеки, карточки аниме, секции
- TVAnimeScreen — детали аниме, список эпизодов
- TVPlayerScreen — видеоплеер, overlay контролы, Play/Pause, перемотка, аудио/субтитры

## [0.1.0] - 2026-02-03

### Добавлено

- Инициализация проекта React Native 0.80.3 для Android TV
- Экраны: Connect, Home, Anime, Player, Settings
- Интеграция SyncVideoPlayer (exoplayer-sync) и ASS субтитров (exoplayer-ass)
- D-Pad навигация с визуальным фокусом на всех экранах
- Выбор аудиодорожки и субтитров (TVTrackSelector)
- Автоскрытие контролов плеера
- Сохранение прогресса просмотра (useWatchProgress)
- Экран настроек (TVSettingsScreen)
