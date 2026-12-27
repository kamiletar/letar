# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 0.5.29 — 2026-12-27

- Обновлён Electron до `45.8.2` (LT-526).

## 0.5.27 — 2026-12-27

- Обновлены зависимости `pdfjs-dist` до `6.5.438` (LT-522).

## 0.5.26 — 2026-12-12

- Сборка использует локальные инструменты workspace и Electron 44.12.2.

## [Unreleased]

## [0.5.26] — 2026-12-11

### Changed

- Electron обновлён до 44.12.2 (LT-113).

## [0.5.25] - 2026-10-07

### Changed

- `renderer/tsconfig.json`: `"strict": true` (раньше `false`, при `strict: true` в корневом `tsconfig.json`) и `typecheck:tsgo` теперь два прогона подряд — по корневому и по `renderer/tsconfig.json`, чтобы расхождение ловилось до `next build`
  ([разбор](/.claude/docs/electron-nextron-dual-tsconfig-paths-drift.md)).

## [0.5.24] - 2026-09-30

### Changed

- Реквизиты продавца на этикетке (сайт, ИП, ИНН, номер декларации) вынесены из кода в
  `renderer/.env.local` (образец — `renderer/env.seller.example`). ⚠️ Перед сборкой файл нужно
  создать, иначе этикетка не отрисуется и покажет список недостающих полей.

## [0.5.23] - 2026-09-27

Без изменений кода — тестовый релиз для живой проверки цикла автообновления 0.5.22 → 0.5.23
(методика `.claude/docs/electron-monorepo-shared-releases.md` § «Живая проверка цикла
обновления»).

## [0.5.22] - 2026-09-27

### Fixed

- **Приложение падало сразу при запуске: `Error: Cannot find module 'serialport'`.** Найдено
  живой проверкой обновления 0.5.21 (главная задача сессии — тихая установка, см. ниже). `main/services/scanner.service.ts`
  импортирует `serialport` напрямую, `main/webpack.config.js` объявляет его `external`
  (`commonjs serialport`) — значит модуль должен резолвиться из `node_modules` упакованного
  приложения в рантайме, а не бандлиться webpack'ом. Пакет стоял только в корневом
  `package.json` монорепо: в dev Bun резолвит его оттуда через свой воркспейс-резолвер, но
  electron-builder собирает `node_modules` упаковки по дереву зависимостей **самого
  приложения** и корневой hoisted-пакет, не будучи прямой (или транзитивной) зависимостью,
  в `app.asar` не попал — тот же класс граблей, что в `.claude/rules/electron.md`
  («транзитивные зависимости native-модулей не хостятся в root node_modules» — здесь наоборот,
  пакет **есть** только в root, а нужен как прямая зависимость приложения). Добавлен
  `serialport: ^13.0.0` в `dependencies`. **0.5.21 несобираема к использованию — падает у
  любого пользователя сразу после установки**, эта версия — обязательная замена.

## [0.5.21] - 2026-09-27

Первый релиз, опубликованный на GitHub. Версии 0.5.16–0.5.20 собирались, но не публиковались —
их изменения тоже здесь.

### Security

- **Автообновление смотрело в чужой аккаунт GitHub.** `electron-builder.yml` указывал
  `publish: github lena/label-printer-desktop` — наследие старого имени монорепо. `lena` на GitHub —
  посторонний пользователь, репозитория `label-printer-desktop` у него нет, поэтому ни одна
  установленная версия не могла найти обновление. Если бы такой репозиторий появился, его
  владелец мог бы выложить установленным копиям любой exe (сборка не подписана). Публикация
  перенесена в `kamiletar/letar` с тегом `label-printer-desktop-v<semver>`; `updater.service.ts`
  находит свой релиз через `pointFeedAtOwnRelease` (`@letar/electron-monorepo-updater`), а не через
  repo-wide `/releases/latest`, который принадлежит другим приложениям монорепо.
  `build:win`/`build:linux` теперь с `--publish never`.

  ⚠️ Копии 0.5.20 и старше по-прежнему смотрят в `lena/label-printer-desktop`, до них это
  обновление само не дойдёт: 0.5.21 ставится вручную, один раз.

### Fixed

- **Тихая установка обновления** — `@letar/electron-monorepo-updater` 0.2.3:
  аргументы инсталлятора без кавычек (на `"/S"` NSIS показывал полный мастер вместо тихой
  установки) и `.bat` перезапуска через `conhost.exe --headless` (окно `cmd` висело всё время
  работы приложения). Приложение своих `installerArgs` не передаёт — действуют исправленные
  значения библиотеки. Код обновления исполняет версия, с которой обновляются, поэтому
  исправление сработает начиная с обновления 0.5.21 → следующая версия.

### Changed

- **`next/font/google` → `next/font/local` для Source Sans 3 и Cousine** (`renderer/app/_fonts/`).
  Причина — репо-широкая миграция 2026-09-22 (`PLAN-INFRA-6.md` §195): загрузчик Google Fonts
  падал на domwellbes на хрупком парсере ответа при полностью доступной сети, не только при её
  отсутствии; `label-printer-desktop` собирает renderer через `next build` в каждом
  `build`/`build:win`/`build:linux`, поэтому та же хрупкость применима к любому релизу. Шрифты
  вырезаны субсеттером под `latin`+`cyrillic` (те же диапазоны, что были в `subsets`), без
  дополнительных символов — единственный найденный не-latin/cyrillic глиф (`→`) оказался внутри
  серверного `console.error`, не рендерится в UI. Подробности — `renderer/app/_fonts/fonts/README.md`.

### Fixed

- **Удалён debug-дамп PNG с захардкоженным путём в `print:printImage`** —
  `main/ipc/print.handlers.ts` писал каждое напечатанное изображение в
  `C:\web\lena\debug_label_*.png` (наследие переименования репозитория `lena` → `letar`, путь
  не подчищен при ребрендинге). На любой машине, кроме исходной, каталог не существует, и
  `writeFileSync` бросает исключение — ломается fallback-ветка предпросмотра (используется,
  когда у `IPrinterService.printDirect` нет реализации, например `MockPrinterService`).
  Дамп был безусловным, не за debug-флагом, и использовал `require('fs')` вместо импорта `fs`
  наверху файла. `MockPrinterService.printDirect` уже сохраняет изображение в свой
  `outputDir` — отдельный дамп был избыточен, поэтому удалён целиком, а не переведён на
  `app.getPath('temp')`.
- **`main/` (Electron main-процесс) никогда не типизировался** — корневой `tsconfig.json`
  явно исключает `main/` (не должен попадать в Next.js typecheck рендерера), а
  `typecheck:tsgo` гонял `tsgo` только по этому корневому конфигу; `tsconfig.spec.json`
  включает `main/**/*.ts`, но `tsc/tsgo --noEmit` не читает `references` (их собирает только
  режим `--build`, который ни один таргет здесь не вызывает). Завели отдельный
  `main/tsconfig.json` (по образцу `apps/animatrona/main/tsconfig.json`) и таргет
  `typecheck:main`, подключённый как `dependsOn` у `typecheck:tsgo` — как в `animatrona`.
  Первый прогон нашёл 26 реальных ошибок типов в `main/`, все исправлены:
  - `logger` из `utils/logger-helper.ts` был типизирован как статический класс `Logger`
    (без инстанс-методов) — `logger.error(...)` не проходил typecheck на 14 вызовах, хотя
    в рантайме прокси корректно делегировал в `getInstance().error(...)`. Перетипизирован в
    `LoggerMethods`.
  - `createPrinterService()`/`WindowsPrinterService` принимали `behaviorConfig` с
    `allowDuplicates`, которого не было в объявленном типе параметра — сам параметр нигде не
    читался (`_behaviorConfig` в `WindowsPrinterService`, `MockPrinterService` его не
    принимает вовсе). Удалён как мёртвый — дубликация проверки допустимости повторов уже
    живёт на уровне рендерера (`renderer/app/home/page.tsx`).
  - `scanner.handlers.ts`: `scanner:list-ports` объявлял `PortInfo[]`, а
    `scannerService.getAvailablePorts()` реально возвращает `string[]` (только пути портов);
    `scanner:reconnect` использовал результат `connect()` (`boolean`) как `ScannerStatus`.
    Типы приведены к фактическому поведению.
  - `AppSettings.templateId` в `shared/types.ts` был объявлен как `string`, хотя в схеме
    (`templateId String?`) и в `SettingsData` поле нативно нулевое (шаблон не выбран по
    умолчанию) — расширен до `string | null`.
  - `settings.service.ts`: `response.json()` под `lib: ["ES2022"]` (main/ без DOM lib)
    типизируется как `unknown` (undici-типы из `@types/node`), а не `any` — добавлен явный
    тип обёртки ZenStack-ответа (`{ data?: T } & T`).
  - Тестовый фикстур `settings.handlers.spec.ts` (`mockSettings`) отстал от актуальной формы
    `SettingsData` — не хватало `labelPrintMode`/`autoUpdate`/`scannerPort`/`scannerBaudRate`/
    `scannerEnabled`, был лишний `updatedAt`, `mockResolvedValue(undefined)` не соответствовал
    сигнатуре `updateSettings(): Promise<SettingsData>`.

  Разбор — `PLAN_COMPLETED.md`.
- **Автообновление показывало полный мастер NSIS вместо тихой установки** —
  `main/services/updater.service.ts` вызывал `autoUpdater.quitAndInstall()` без аргументов
  (`isSilent=false` по умолчанию), а `electron-builder.yml` собирает NSIS с `oneClick: false`:
  вместо перезапуска, обещанного диалогом «Обновление готово», пользователь видел мастер с
  выбором «для всех/для себя» и папки установки. Тот же баг был найден и исправлен в
  KamiKeyThe 1.9.6 (см. его `CHANGELOG.md`). Перешли на `installAndRelaunchViaScheduler` из
  `@letar/electron-monorepo-updater` — тихая установка через `schtasks`, гарантированный
  перезапуск по exe-пути. Прямой `autoUpdater.quitAndInstall(...)` в обход этой либы теперь
  ловит semgrep-правило `letar-electron-quitandinstall-bypasses-scheduler` — см.
  `.claude/docs/electron-monorepo-shared-releases.md`.

### Changed

- `vitest.config.mts`: убран избыточный alias `@letar/label-printer-core` — пакет уже прямая
  зависимость, симлинк bun резолвит его без alias.
- Устранено дублирование `const getLogger = () => Logger.getInstance()` — 10 файлов `main/`
  (`background.ts`, `services/{settings,scanner,updater,database}.ts`,
  `ipc/{print,printer,scanner,settings,pdf}.handlers.ts`) переведены на импорт из
  `utils/logger-helper.ts`, единственного источника `getLogger`/`logger`. В `printer.handlers.ts`
  локальный `const logger = Logger.getInstance()` внутри `registerPrinterHandlers()` заменён на
  импорт готового `logger`-прокси. В `background.ts` порядок сохранён: `Logger.initialize(...)`
  по-прежнему вызывается до первого использования лениво импортированного `getLogger()`.

## [0.5.15] - 2026-09-15

### Fixed

- `tsconfig.spec.json` дублировал `shared/**/*.ts` в своём `include`, хотя эти файлы уже покрыты
  корневым `tsconfig.json` — composite-проект объявлял себя владельцем этих файлов, из-за чего
  `next build`, вызванный напрямую через `npx`/`next.exe` (Windows-специфичная ловушка резолва
  корня проекта, не задевает реальные nx-таргеты `build`/`build:win`), падал на `TS6305`. Убрано
  дублирование, оставлен обязательный полный `main/**/*.ts` (Electron-кейс, `main/` исключён из
  корневого tsconfig). Разбор в `PLAN_COMPLETED.md`.
- `scripts/db-template-safe.ts` вызывал `prisma db push --skip-generate` — флаг удалён в Prisma 7,
  `db:template` (зависимость `build:win`) падал на `unknown or unexpected option`.

## [0.5.14] - 2026-09-15

### Fixed

- Критичный prod-only краш main-процесса сразу при запуске (`TypeError: Cannot set properties of
  undefined (setting 'options')`, до `app.whenReady()`) — `optimization.concatenateModules`
  webpack'а (scope hoisting, включён по умолчанию в `mode: production`) ломает циклическую CJS-
  загрузку внутри `js-yaml` (транзитивная зависимость `electron-updater`, используемого в
  `main/services/updater.service.ts`). `nx dev` баг не воспроизводит — только собранный
  инсталлятор. Фикс — `optimization: { concatenateModules: false }` в `main/webpack.config.js`.
  Разбор — [webpack-concatenatemodules-electron-updater-jsyaml-crash.md](/.claude/docs/webpack-concatenatemodules-electron-updater-jsyaml-crash.md).

## [0.5.13] - 2026-09-09

### Fixed

- `package.json`: `@letar/chakra-provider`, `@letar/forms`, `@letar/label-printer-core` не были
  объявлены ни в `dependencies`, ни в `nx.implicitDependencies`, хотя реально импортируются —
  граф Nx не видел эти рёбра. Добавлены в `dependencies` (`workspace:*`).

## [0.5.12] - 2026-09-01

### Fixed

- `Table.Root` внутри `Card.Body` без `overflowX="auto"` вызывал горизонтальный скролл всей
  страницы вместо локального скролла таблицы на узких экранах — добавлен `overflowX="auto"` на
  `Card.Body` в `renderer/app/products/page.tsx`, `renderer/app/history/page.tsx`,
  `renderer/app/batch/page.tsx`.

## [0.5.11] - 2026-08-25

### Changed

- `scripts/generate-icons.mjs` переведён с `@resvg/resvg-js` (не был установлен как зависимость —
  скрипт падал бы `Cannot find module` при первом реальном запуске) на общую библиотеку
  `@letar/icon-generator` (движок `sharp`, как у остальных Electron-приложений монорепо).

## [0.5.10] - 2026-08-25

### Fixed

- `scripts/generate-icons.mjs` не генерировал `icon.ico` программно — только печатал инструкцию
  запустить `npx png-to-ico` вручную. Дописана прямая генерация через `png-to-ico`, как в
  остальных Electron-приложениях монорепо.

### Changed

- Убрана неиспользуемая зависимость `to-ico` из корневого `package.json`/`bun.lock` — устранена
  уязвимая транзитивная цепочка `request`→`form-data@2.3.3` (CVE-2025-7783).

## [0.5.9] - 2026-08-25

### Changed

- Electron `43.3.0` → `44.0.0` — приведён к версии из корневого `package.json`, устранён
  физический дубль в `bun.lock`.

## [0.5.8] - 2026-08-19

### Fixed

- `nx lint` падал 3 ошибками `no-restricted-syntax` на `NODE_ENV === 'production'` в
  `main/background.ts` и `main/services/database.ts` — код уже использовал легитимный
  `app.isPackaged`-паттерн, ошибка была в резолве allow-list'а из-за вложенного
  `main/eslint.config.mjs`. Фикс — локальный override в этом файле, подробности в
  `.claude/docs/node-env-not-production-signal.md` § Случай 5.

## [0.5.7] - 2026-08-17

### Fixed

- Prisma 7 отвергал инлайновый `url` в `datasource` внутри `schema.zmodel` (`db:push` падал с
  P1012). Убран `url` из `datasource`, добавлен `prisma.config.ts` (по образцу
  `driving-school`) с путём к SQLite-файлу `./prisma/data/app.db`.
- `schema.zmodel` не содержал `plugin typescript` и `generator client` — реальный
  Prisma Client (`src/generated/prisma/`) никогда не генерировался, из-за чего
  `typecheck:tsgo` падал на `Cannot find module '.../generated/prisma'`. Добавлены оба блока
  (по образцу `driving-school`), таргет `zenstack:generate` в `project.json` теперь
  дополнительно прогоняет `prisma generate` и пишет `index.ts`-реэкспорт.
- Таргеты `db:push`/`db:migrate`/`db:studio`/`db:seed` в `project.json` получили
  `cwd: apps/label-printer-desktop` — без него Prisma CLI искал `prisma.config.ts` в корне
  монорепо, а не рядом со схемой.
- 3 ошибки `implicitly has an 'any' type` в `renderer/app/settings/page.tsx` (параметр `prev`
  в `setSettings((prev) => ...)`) — добавлена явная аннотация `AppSettings | null`.

## [0.5.6] - 2026-08-09

### Changed

- Electron 39.2.7 → 43.3.0. `canvas` пересобран под новый ABI и проверен headless-запросом
  (`ELECTRON_RUN_AS_NODE=1 electron -e "require('canvas')"`).

## [0.5.5] - 2026-02-28

### Added

- Автопечать при сканировании
- Защита от дубликатов
- Настройки DataMatrix

### Fixed

- NSIS installer — Bun симлинки и standalone модули

## [0.5.4] - 2026-02-04

### Fixed

- **PowerShell печать: `System.Drawing.Printing` not found** — команда `powershell` вызывала PowerShell 7 (Core), где нет сборки System.Drawing. WMI/Get-Printer вызовы заменены на полный путь к Windows PowerShell 5.1
- **`PrintDocument.Print()` зависал навсегда** — блокировка на уровне драйвера/спулера TSC, процесс PowerShell оставался висеть. Заменён на `mspaint /pt` — стандартный Windows способ тихой печати изображений, без PowerShell
- Рефакторинг print pipeline: добавлена функция `printImageViaMspaint()`, убрана зависимость от `print-image.ps1` в методах `print` и `printDirect`

## [0.5.2] - 2026-02-04

### Fixed

- **Ложный статус принтера** — StatusBar показывал зелёный индикатор и «Готов» даже при отключённом принтере. Добавлена проверка через WMI `Win32_Printer.WorkOffline` (надёжнее для USB принтеров) и периодический опрос статуса каждые 15 секунд

## [0.5.1] - 2025-12-29

### Changed

- Оптимизация bundle и рендеринга производительности
- Миграция на @letar/hooks и @letar/query-provider
- Замена better-sqlite3 на sql.js для лучшей совместимости
- Улучшение архитектуры и качества кода

### Fixed

- Исправления форм

## [0.5.0] - 2025-12-27

### Fixed

- **Сборка для Windows** — исправлена конфигурация webpack externals для нативных модулей (@resvg/resvg-js, canvas, pdfjs-dist)
- **Иконки приложения** — регенерированы PNG и ICO файлы из SVG через sharp

### Added

- **Реальные ассеты для этикеток** — логотип РОССТИЛЬ (SVG), знак EAC, иконки ухода по ISO 3758 (стирка, отбеливание, глажка, химчистка, сушка) с автовыбором по составу ткани
- **Загрузка шрифта Inter** — для корректного рендеринга кириллицы в этикетках через Satori
- **FAQ документ** — ответы на частые вопросы (установка, сканер, печать, база данных, ошибки, разработка)
- **Retry с exponential backoff** — автоматические повторные попытки при временных ошибках принтера (configurable: maxAttempts, delays, jitter)
- **Парсинг DataMatrix из PDF** — извлечение кодов маркировки из PDF документов через pdfjs-dist + @zxing/library
- **Test coverage 80%+** — достигнуто 83.74% statements, 84.69% lines (добавлены тесты для retry, assets)
- **Кнопка тестовой печати** — в настройках принтера, с loading состоянием и toast уведомлениями
- **База товаров** — модель Product, страница /products с CRUD операциями, поиск, Dialog формы
- **Связь PrintJob → Product** — товары связаны с историей печати по GTIN
- **Пакетная печать** — страница /batch с drag&drop загрузкой CSV/TXT, очередью печати с прогрессом и паузой
- **Экспорт истории в Excel** — библиотека xlsx, выбор диапазона дат, автоширина колонок
- **Экспорт статистики в PDF** — генерация через Electron printToPDF, красивый HTML шаблон
- **Фильтры по дате** — на страницах История и Статистика для выборки данных
- **TSX шаблоны этикеток** — TemplateRendererService (Satori + resvg) для динамической генерации этикеток
- **MetricCard компонент** — красивые карточки метрик с иконками, цветами и hover эффектами
- **Улучшенная статистика** — страница Stats теперь использует MetricCard вместо простых Stat
- **Tabs в настройках** — страница Settings разделена на 4 вкладки: Принтер, Этикетка, Поведение, О приложении
- **Улучшенная история** — поиск по GTIN/серийному номеру, пагинация, сброс фильтров
- **Глобальная обработка ошибок** — uncaughtException/unhandledRejection с диалогом ошибки
- **Автообновление** — electron-updater для автоматических обновлений с GitHub Releases

## [0.4.0] - 2025-12-25

### Added

- **Симуляция сканера** — панель на странице Home для тестирования без физического USB сканера
- **Выбор шаблона этикетки** — RadioCard в настройках для выбора между шаблонами
- **Тёмная тема** — кнопка переключения темы в sidebar
- **Улучшенные уведомления** — toast с loading spinner, action кнопками и closable
- **Анимации переходов** — плавное появление контента при навигации между страницами
- **Индикатор прогресса печати** — анимированный Progress bar при печати на страницах Home и Manual

### Changed

- Улучшенная архитектура компонента Toaster
- Sidebar получил flex layout для переключателя темы внизу
- Layout обёрнут в PageTransition для анимаций

## [0.3.0] - 2025-12-25

### Added

- Интеграция с `@letar/label-printer-core` — shared библиотека сервисов
- Electron IPC handlers для работы с принтером и настройками
- Preload скрипты для безопасного взаимодействия между процессами
- Status bar компонент с отображением состояния принтера

### Changed

- Рефакторинг архитектуры: сервисы вынесены в `@letar/label-printer-core`
- Улучшенная страница настроек принтера

## [0.2.0] - 2025-12-20

### Added

- ZenStack + Prisma интеграция с SQLite
- Шаблоны этикеток
- История и статистика печати
- Настройки принтера и этикетки

## [0.1.0] - 2025-12-15

### Added

- Первый релиз
- Nextron (Electron + Next.js) структура
- Chakra UI v3 интеграция
- Базовый UI для ввода кодов маркировки
- Автоматическое чтение с USB сканера
