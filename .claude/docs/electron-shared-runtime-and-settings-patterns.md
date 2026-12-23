# Electron/Nextron: `shared/` рантайм-код и единый объект настроек

Два паттерна, повторяющиеся во всех Electron-приложениях монорепо (`label-printer-desktop`,
`poster-microtext-desktop`) — не дублирование кода (у каждого приложения свои типы/расчёты), а
один и тот же устоявшийся способ решать одну и ту же структурную задачу.

## `shared/` — рантайм-код для main и renderer одновременно

В `label-printer-desktop` `shared/` содержит только типы (стираются при компиляции, не требуют
настройки сборки). В `poster-microtext-desktop` `shared/` — **рантайм-код**
(`visibility-model.ts`, `masking-model.ts`: расчётные модели видимости/маскировки), и он
собирается и Next.js-рендерером, и webpack-бандлом main-процесса **без дополнительной
настройки** — оба бандлера у Nextron уже резолвят пути относительно корня приложения.

Зачем нужен рантайм-код в `shared/`, а не только типы: main-процесс использует формулу для
применения эффекта к пикселям, renderer — ту же формулу для показа пользователю подсказки («с
какой дистанции надпись читается»). Если формулу продублировать, они разойдутся при первой же
правке одной из копий — ровно то, что `shared/` предотвращает по конструкции (один файл, один
источник истины для обоих процессов).

**Когда заводить `shared/` с рантайм-кодом:** как только один и тот же расчёт (не просто тип)
нужен и main, и renderer. Не нужно ничего специально прописывать в `webpack.config.js` или
`next.config.js` — просто `import { ... } from '../../shared/foo'` из обоих мест.

## Единый объект настроек вместо россыпи `useState`

Найдено независимо в двух приложениях (`label-printer-desktop` `renderer/app/settings/page.tsx`,
`poster-microtext-desktop` `renderer/app/page.tsx`) — один и тот же устоявшийся способ держать
персистентные настройки формы.

**Проблема, которую он решает.** Одна настройка на `useState` — это пять мест, где легко забыть
одно: объявление `useState`, строка `if (saved.X !== undefined) setX(saved.X)` при загрузке,
поле в объекте на сохранение, элемент зависимостей автосохранения, элемент зависимостей
обработчика, который эти настройки читает. Прецедент: `edgeSoftness` забыли в зависимостях
`handleProcess` — поле сохранялось и подгружалось, но не участвовало в пересчёте (`PLAN.md`
`poster-microtext-desktop`, 2026-07-28).

**Реализация:**

```typescript
const DEFAULT_SETTINGS: Required<MySettings> = { widthCm: 91, letterMm: 1.2 /* ... */ }

const [settings, setSettings] = useState<Required<MySettings>>(DEFAULT_SETTINGS)
const patchSettings = useCallback((patch: Partial<MySettings>) => {
  setSettings((prev) => ({ ...prev, ...patch }))
}, [])

// Загрузка — одним setSettings поверх дефолтов, а не десятком точечных if
useEffect(() => {
  void window.myAPI.loadSettings().then((saved) => {
    if (saved) { setSettings((prev) => ({ ...prev, ...saved })) }
  })
}, [])

// Автосохранение и любой обработчик, читающий настройки, — зависят от settings целиком
useEffect(() => {
  void window.myAPI.saveSettings(settings)
}, [settings])
```

Новое поле настройки добавляется в **одном месте** (`DEFAULT_SETTINGS` + тип настроек в
IPC-хендлере) — без права забыть одно из пяти. Библиотека для этого не нужна.

## Сторонние CLI-инструменты: portable exe вместо native-модуля

Когда приложению нужен тяжёлый сторонний инструмент (апскейлер, кодек, ML-модель),
**предпочитай портативный exe, вызываемый через `child_process`, а не npm-пакет с нативным
биндингом.** Причина — раздел про упаковку native-модулей ниже: транзитивные зависимости
нативных пакетов под Bun+electron-builder резолвятся непредсказуемо, и ошибка вылезает
только в рантайме упакованной сборки. Отдельный процесс этой проблемы лишён вовсе.

Прецедент: `poster-microtext-desktop` использует `realesrgan-ncnn-vulkan` (Real-ESRGAN
через Vulkan, работает на любой видеокарте, Python не нужен) вместо npm-обёрток вокруг
ONNX/torch.

**Где хранить:** `apps/<app>/vendor/<tool>/`, папка добавлена в `.gitignore` приложения —
бинарники (десятки-сотни МБ) в git не тащим. В README/PLAN приложения обязательно записать
точный URL релиза и версию, чтобы инструмент можно было восстановить после клонирования.

**Что учесть при упаковке** (актуально в момент интеграции, не раньше):

- `extraResources` в `electron-builder.yml` — иначе exe не попадёт в сборку;
- путь резолвить по-разному в dev и в проде (`process.resourcesPath` против пути в репо);
- дочерний процесс наследует stdout — прогресс инструмента можно парсить и слать в UI
  через тот же IPC-канал прогресса, что и остальные этапы.

## Грабли (найдено на `poster-microtext-desktop`, 2026-07-18)

**Статический экспорт Next.js (`output: 'export'`) + `loadFile()` (file://) — только
относительные пути к ассетам.** По умолчанию Next генерирует `<script src="/_next/...">`
(абсолютный путь). Под `file://` браузер резолвит его от корня диска — JS вообще не грузится,
страница выглядит нормально отрендеренной (HTML/CSS есть), но **вся интерактивность мертва**
(клики по кнопкам ничего не делают — выглядит как «кнопка не работает», а не как ошибка).
Фикс: `assetPrefix: isProd ? './' : undefined` в `next.config.js`. Работает корректно только
если экспортируемая страница на **глубине 0** (`out/index.html` рядом с `out/_next/`) — для
однoстраничных Electron-приложений держи единственную реальную страницу на корне `/`, без
вложенных роутов, иначе `_next` не найдётся относительным путём.

**⚠️ Нужен Web Worker или WASM — `file://` не годится вообще, никакой `assetPrefix` не спасёт.**
Под `file://` origin равен `null`, и Chromium блокирует и создание Worker'а
(`Script cannot be accessed from origin 'null'`), и `fetch` к соседним файлам (схема `file` в
fetch не поддерживается), и secure context. Конкретный случай — SubtitlesOctopus для
ASS-субтитров: он одновременно Worker и `.wasm`. Решение — привилегированная схема `app://`
(`protocol.registerSchemesAsPrivileged` **до** `whenReady` + `protocol.handle` после), она же
попутно снимает хак `assetPrefix: './'` и ограничение «одна страница на корне». Подробно, с
кодом и таблицей выбора между `file://` / `app://` / localhost-сервером —
[electron-app-protocol.md](/.claude/docs/electron-app-protocol.md).

**Electron ≥32: `File.path` у перетащенных (drag&drop) файлов больше не работает** — убрано
из соображений безопасности. Нужен `webUtils.getPathForFile(file)` (модуль `electron`,
доступен в preload), экспортированный через `contextBridge` как функция, принимающая `File`
(объект `File` корректно проходит границу изолированного мира context bridge).

**electron-builder + Bun монорепо: транзитивные зависимости native-модулей не хостятся в root
node_modules и не резолвятся под plain Node.js после упаковки.** Native-модуль (например
`sharp`) в dev резолвит свои транзитивные зависимости (`detect-libc`, `semver` и т.п.) через
собственный резолвер Bun, но упакованный `app.asar.unpacked` копируется плоско и требуется
через штатный `require()` (Electron main — обычный Node, не bun). Если транзитивная
зависимость не хостится в root `node_modules` (конфликт версий в монорепо — обычное дело для
`detect-libc`/`semver`), паковка падает в рантайме (`Cannot find module 'detect-libc'`), хотя
`bun run` в dev работает без единой жалобы. **Фикс:** явно прописать проблемную транзитивную
зависимость (смотреть `dependencies` в `package.json` самого native-пакета) как ПРЯМУЮ
зависимость приложения, затем `bun install` из корня. **Обязательно проверять после сборки:**
`node -e "require('<app>/dist/win-unpacked/resources/app.asar.unpacked/node_modules/<pkg>')"` —
успешная сборка НЕ гарантирует, что модуль реально резолвится под чистым Node.

**electron-builder требует точную версию electron** в `devDependencies` (`"electron": "42.6.1"`,
не `"^42.6.1"`) — иначе падает при определении версии для скачивания бинарника. И `publish: null`
в `electron-builder.yml`, если нет настроенного provider — иначе падает на шаге генерации
update-метаданных даже без реального `--publish`.

**GUI-уровень (диалоги, drag&drop, click-хендлеры) невозможно проверить в сендбоксе
Claude Code** — Chromium network service падает даже с `--no-sandbox`. Реальные GUI-баги
вылезают только на первом живом запуске у пользователя — закладывай это в ожидания при
релизе нового Electron-приложения, не считай «собралось и алгоритм проверен» равным
«протестировано».

**НО main-процесс проверяется headless — окно создавать не обязательно.** Скрипт,
запущенный как `npx electron scripts/verify-*.cjs`, доходит до `app.whenReady()` и
гоняет любые сервисы main-процесса (Chromium при этом не поднимается, падать нечему).
Сервисы на TypeScript под это удобно собирать отдельным бандлом, не трогая рабочий
webpack-конфиг приложения:

```bash
bun build main/services/<сервис>.ts --target=node --format=cjs \
  --external electron --external sharp --outfile scripts/.bundle.cjs
npx electron scripts/verify-pipeline.cjs <аргументы>
```

Прецедент: так проверен весь пайплайн `poster-microtext-desktop` (апскейл → цвет →
микротекст) на реальной картинке — без единого клика в GUI (2026-07-26).

⚠️ **`npx electron ...` падает `EOVERRIDE`** («Override for kysely@0.29.5 conflicts with
direct dependency») — npx резолвит пакет по-своему и спотыкается о override в корневом
`package.json` монорепо. Не связано с кодом приложения, воспроизводится в любом
Electron-приложении. Обход, подтверждённый минимум дважды (`poster-microtext-desktop`,
2026-08-18) — звать уже установленный Electron-бинарник монорепо напрямую, минуя npx:

```bash
../../node_modules/.bin/electron.exe scripts/verify-*.cjs <аргументы>
```

Путь — относительно `apps/<app>/`, глубину `../../` поправить под реальное вложение.
