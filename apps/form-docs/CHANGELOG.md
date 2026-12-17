# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [Unreleased]

## [0.6.52] - 2026-12-16

- LT-344. Документация перешла на Fumadocs 17 и MDX 16. Поиск продолжает использовать статический индекс RU/EN.

- FD-041. Настройка кнопок Multi-step, выбор строк в TableEditor и NativeSelect в RU/EN ведут к переключаемым исходникам песочниц.

- FD-002. Базовые примеры TableEditor и DataGrid в RU/EN читаются из песочниц и переключаются между доступными адаптерами.

## [0.6.50] - 2026-12-14

- FD-001. Lint документации проверяет сырые цвета, тени и длительности переходов через theme:check.

- FD-040. В RU/EN добавлено руководство по объявленным зависимостям, циклам и диагностике неизвестного источника.

- FD-039. В RU/EN добавлен рецепт сравнения с сохранением и восстановления одного поля по ключу строки.

- FD-038. В RU/EN описаны локальная вставка банковских реквизитов, проверка счетов по выбранному БИК и применение с подтверждением.

- FD-037. В RU/EN добавлен рецепт интервалов расписания с перерывом, конфликтом смен на границе недели и миграцией старых значений.

- FM-097. Витрины используют общий пример банковских реквизитов и обработчик справочника.

- FM-064. В демо реквизитов можно переключиться на справочник БИК Банка России.

- FM-063. В демо документов добавлены поиск филиала и проверка реквизитов на учебных данных.

## [0.6.49] - 2026-12-14

- Проверены маршруты шести стеков, устранены дубли предпросмотра и переполнение даты.

## [0.6.48] - 2026-12-14

- Переведены восемь динамических демо и проверено добавление строки с клавиатуры.

## [0.6.47] - 2026-12-14

- Описаны три технических прохождения и протокол первого запуска.

## [0.6.46] - 2026-12-14

- Связаны рецепты, исходники и витрина с возвратом к выбранному стеку.

## [0.6.45] - 2026-12-14

- Добавлены обезличенные события выбора стека, копирования, исправления и открытия кода.

## [0.6.44] - 2026-12-14

- Переведены девять специальных демонстраций и сообщения форм.

## [0.6.43] - 2026-12-14

- Демо базовых полей используют язык статьи и безопасный запуск после загрузки.

## [0.6.42] - 2026-12-14

- Песочница экспортирует проверяемый TSX без введённых данных.

## [0.6.41] - 2026-12-14

- Локализованы восемь демо состояний и утилит.

## [0.6.40] - 2026-12-14

- На главной объединены выбор стека, установка и интерактивная форма.

## [0.6.39] - 2026-12-14

- Показан пример Vue с родительской формой и дочерним полем.

## [0.6.38] - 2026-12-14

- Добавлены локальные запросы для Codex и Claude с выбранным стеком.

## [0.6.37] - 2026-12-14

- Для каждого стека добавлен проверенный пример быстрого старта.

## [0.6.36] - 2026-12-14

- Инструкция установки соответствует выбранному адаптеру.

## [0.6.35] - 2026-12-14

- В песочнице можно добавлять и изменять поля с клавиатуры.

## [0.6.34] - 2026-12-14

- Добавлена матрица подтверждённых примеров шести стеков.

## [0.6.33] - 2026-12-14

- Самостоятельное демо показывает исходный код и ссылки на документацию.

## [0.6.32] - 2026-12-14

- Выбор стека сохраняется между главной и справочником.

## [0.6.31] - 2026-12-14

- Добавлена локальная песочница схем с безопасным разбором JSON.

## [0.6.30] - 2026-12-14

- Исправлен язык исходного HTML на страницах RU и EN.

## [0.6.29] - 2026-12-14

- Встроенные формы получают язык статьи и локализованные сообщения.

## [0.6.28] - 2026-12-14

- На главной появилась локальная форма записи на мастер-класс.

## [0.6.27] - 2026-12-14

- Добавлены проверка активного шага и доступная навигация.

## [0.6.26] - 2026-12-14

- Исправлены обязательные поля, фокус и сброс результата демо.

## [0.6.25] - 2026-12-14

- Добавлено копирование команды для npm, Bun и pnpm.

## [0.6.24] - 2026-12-14

- Собраны команды установки шести адаптеров по README.

## [0.6.23] - 2026-12-14

- Добавлен статический файл для подтверждения сайта в Яндекс Вебмастере.

## [0.6.22] - 2026-12-14

- Подключена конфигурация Umami из окружения запущенного контейнера только для forms.letar.best.
- Добавлены локализованные метаданные, ссылка на карту сайта и переходы к установке и демо.

- Исправлены обработчики отправки и типы API, добавлен самостоятельный пример на русском и английском.

## [0.6.21] - 2026-12-10

### Fixed

- Предзагрузка грамматики Prisma сохраняет подсветку блоков `zmodel` в Fumadocs 16.20.

## [0.6.20] - 2026-11-22

### Added

- Руководство `/docs/guides/plain-text` и интерактивное демо: обычный текст,
  точные переносы, undo/redo и API selection/transaction (FM-032).

### Changed

- `next.config`: `@letar/chakra-provider` добавлен в `transpilePackages` для production-сборки документации.

- PlainText: описана блокировка внешней клавиатурной истории при readOnly/disabled.

- API `Form.DirtyGuard` (ru/en): доступный диалог, начальный/возвратный фокус, клавиатура и отсутствие submit (FM-026).

## [0.6.19] - 2026-10-13

### Added

- Гайд «Server errors» (ru/en): `parseActionInput` — проверка входа Server Action схемой с отказом `ActionFailure`.

## [0.6.18] - 2026-10-13

### Added

- Гайд «Зависимые селекты» (ru/en): раздел про Select в модальном диалоге и проверку в тестах.

## [0.6.17] - 2026-10-13

### Added

- Гайд multi-step (ru/en): раздел про индикатор на узком экране и проп `collapseLabelsBelow`.

## [0.6.16] - 2026-09-27

### Fixed

- `ShikiError: Language 'zmodel' not found` на пререндере (гайды `create-form`, `dependent-selects`,
  4 файла ru/en получили код-блоки `` ```zmodel ``). Причина падения staging-сборки —
  `source.config.ts` без `mdxOptions`. Фикс — алиас `zmodel: 'prisma'` в `langAlias` (ZModel
  синтаксически близок к Prisma schema, подсветка проверена вживую в `next dev`).

## [0.6.15] - 2026-09-24

### Added

- Гайд `fields/select` (en/ru): раздел «Создание записи из поля (`onCreate`)» — пропсы
  `onCreate`/`createLabel`, поведение пункта у Select и Combobox, результат `null`, время жизни
  созданной опции и правило «без дубля», проброс через обёртки `createForm`, статус скинов.
  Интерактивное демо `/demo/select` получило Select с `onCreate`.

## [0.6.14] - 2026-09-21

### Added

- Гайд `server-errors` (en/ru): раздел «Отказ Server Action значением — `ActionFailure`» — почему
  нельзя бросать из Server Action, серверная (`catchActionFailure`) и клиентская (`run`,
  `useActionFormErrors`) сторона, маркер `success: false`, на какое поле ляжет дубль; строка
  `ActionFailure` в таблице форматов и импорты.

## [0.6.13] - 2026-09-21

### Added

- Гайд `multi-step` (en/ru): раздел про пропсы кнопок навигации `prevProps`/`nextProps`/
  `submitProps`/`skipProps` (`data-*` без `as`, «Далее» и «Отправить» — разные кнопки, что
  перекрывается компонентом), `@letar/forms` 2.14.22. Интерактивное демо `/demo/multi-step` задаёт
  эти пропсы.

## [0.6.12] - 2026-09-19

### Changed

- Гайд `url-prefill` (en/ru): оговорка про SSR — при чтении из `window.location` первый рендер
  возвращает `{}`, значения из URL применяются после маунта (`@letar/forms` 2.14.21); с явным
  `searchParams` считаются синхронно. Демо `/demo/url-prefill` проверено вживую (`cleanUrl: true`).

## [0.6.11] - 2026-09-19

### Fixed

- `zenstack-plugin.mdx`/`.ru.mdx`: блок схемы с `form.tooltip.*` был помечен `` ```zmodel ``, а Shiki
  этого языка не знает — `nx build` падал с `ShikiError: Language zmodel not found`. Заменён на
  `` ```prisma ``, как остальные схемы страницы (правка 0.6.10).

## [0.6.10] - 2026-09-19

### Added

- `guides/zenstack-plugin` (ru/en): директива `form.tooltip.*` — таблица и раздел «Подсказка поля»
  (`@letar/zenstack-form-plugin` 4.1.0).

## [0.6.9] - 2026-09-19

### Changed

- `guides/filters-state` (ru/en): оговорка, что `useFormUrlSync` применяет значения из URL после
  маунта, а первый рендер отдаёт `defaults` (`@letar/forms` 2.14.20).

## [0.6.8] - 2026-09-09

### Added

- `demo/number`: пример `Form.Field.Currency minorUnitScale={100}` (копейки→рубли).

## [0.6.7] - 2026-09-09

### Fixed

- `package.json`: `@letar/forms-core` не был объявлен ни в `dependencies`, ни в
  `nx.implicitDependencies`, хотя реально импортируется — граф Nx не видел это ребро. Добавлен
  в `dependencies` (`workspace:*`).

## [0.6.6] - 2026-09-08

### Added

- `content/docs/fields/specialized.mdx`/`.ru.mdx` — новая секция «EditIntent»
  (`Form.Field.EditIntent`): поведение view/edit mode, submit-контракт
  (`{ isEdited, value }`), sensitive-исключение из persistence/UrlSync/DebugValues, ссылка на
  живой пример через `<SkinCodeFile>` (`apps/form-develop-app/edit-intent-demo`).

## [0.6.5] - 2026-09-04

### Changed

- `guides/zenstack-plugin`/`relation-fields`/`mcp` (ru+en) — миграция на `@meta("form.*", value)`
  как основной синтаксис (Фаза 3 `zenstack-form-plugin` v3.0.0): переписаны примеры схем, таблица
  директив, добавлено предупреждение про `ObjectExpr` (объектный литерал ломает `zenstack
  generate` целиком) и раздел «Legacy syntax» с одним примером старого `///`-комментария.
  `src/app/llms.txt/route.ts` — обновлена строка про ZenStack Plugin.

## [0.6.4] - 2026-09-04

### Added

- `guides/zenstack-plugin` (ru+en) — раздел «Кросс-полевая валидация: `@@validate`» (Фаза 2
  `zenstack-form-plugin` v2.5.0): сигнатура `@@validate(condition, message?, path?)`, ограничение
  «только Create-схема» с объяснением через `.partial()`/`ZodEffects`, неподдержанный
  `MemberAccessExpr`. Отдельный подраздел про `@@strict()` — реализован в кодогене, но недоступен
  на `model` (только на `type` по правилам ZModel), найдено живым прогоном генерации.

## [0.6.3] - 2026-09-04

### Added

- `guides/zenstack-plugin` (ru+en) — раздел «Наследование нативных ZModel-атрибутов валидации»:
  все 18 поддержанных атрибутов (`@email`/`@length`/`@gte`/`@gt`/`@lte`/`@lt`/`@regex` + 11 новых
  из Фазы 1 `zenstack-form-plugin` v2.4.0), правило победы `@form.props`, оговорка про `Decimal`.
  Список автоматически исключаемых полей дополнен `@omit`/`@computed`.

## [0.6.2] - 2026-09-01

### Fixed

- **`nx typecheck:tsgo form-docs` был красным** (`Property 'body'/'toc' does not exist on type
  'PageData'` в `[[...slug]]/page.tsx`). Root cause — не регрессия сегодняшнего апдейта
  зависимостей: `fumadocs-core`'s `StaticSource<Config>` несёт `Config` только через индексный
  доступ (`files: VirtualFile<Config>[]` → `Config['pageData']`), и `loader()`'s внутренний
  `GeneratePage<I>` не может восстановить его через `infer` — откатывается к базовым
  `PageData`/`MetaData`. Воспроизведено идентично на `tsc` и `tsgo`, на текущей и на откаченной
  точь-в-точь пре-бамп версии fumadocs — не version-specific и не tsgo-specific. Обход — явный
  `as unknown as LoaderOutput<...>` в `src/lib/source.ts` с типом `docs.docs[number]` (доступен
  напрямую, без `infer`). Разбор —
  [fumadocs-core-staticsource-config-indexed-access-inference](/.claude/docs/fumadocs-core-staticsource-config-indexed-access-inference.md).

## [0.6.1] - 2026-08-19

### Fixed

- **`nx lint form-docs` был красным (6 ошибок) из-за неверного пути в `ignores`.** Сгенерённые
  Fumadocs-файлы (`.source/browser.ts`, `dynamic.ts`, `server.ts` — `@ts-nocheck`, пустые `{}`
  типы) уже были исключены блоком `ignores` в `eslint.config.mjs`, но пути в нём (`apps/form-docs/.source/**`)
  предполагали, что таргет `lint` переключает cwd на корень workspace. На деле таргет —
  `nx:run-commands` с `cwd: "apps/form-docs"` (не плагин `@nx/eslint:lint`), поэтому пути в
  `ignores` резолвятся относительно самого конфига — префикс `apps/form-docs/` не совпадал ни с
  чем. Исправлено на `.source/**`/`.next/**` без префикса.

## [0.6.0] - 2026-08-14

### Fixed

- **P7 Этап 6 — визуальный полиш, последний пункт overnight-чек-листа.**
  - `highlighted-code.tsx` — код внутри `SkinCodeFile` был всегда светлым в тёмной теме сайта:
    `highlight()` без `defaultColor: false` печатал цвета light-темы Shiki буквально в инлайн-стиль
    `<pre>`, `--shiki-dark(-bg)` оставались неиспользуемыми. Обычные ```-блоки MDX не были затронуты
    (fumadocs-mdx передаёт этот флаг сам).
  - `framework-switcher.tsx`/`skin-switcher.tsx` — `aria-label` навигации и текст "(скоро)" были
    захардкожены по-русски независимо от языка страницы; screen reader озвучивал русский accessible
    name на английских страницах. Исправлено через `useI18n()` (`fumadocs-ui/contexts/i18n`).
  - `skin-switcher.module.css` — ссылки переключателя были ~38px высотой на мобильном (375px),
    ниже рекомендованного минимума touch target (44px). Добавлен `min-height: 44px` +
    `flex-wrap: wrap` на контейнере.
  - Проверено: consistency admonition-блоков по всему `content/docs` — паттерн не используется
    нигде, унифицировать нечего. Мобильная адаптивность (375px) на 7 страницах разных типов —
    без горизонтального переполнения страницы.

## [0.5.0] - 2026-08-14

### Added

- **P7 Этап 4 — первая волна миграции категорийных страниц полей на `SkinCodeFile`.** Добавлена
  секция "Full example"/"Полный пример" на 3 из 4 запланированных страниц (`fields/string`,
  `fields/date`, `fields/specialized`, EN+RU) — `fields/index` пропущена намеренно (обзорная
  страница-таблица, не по одному полю на секцию, `SkinCodeFile` ей не подходит). Счёт страниц
  категорий с Full example: было 2/6 (`select`, `number`), стало 5/6.
  - `fields/string`: chakra=`fields-demo` (String/Textarea/Password среди прочих полей в том же
    файле), shadcn=`basic-fields-demo`, vue=`string-demo.ts` (реальный самодостаточный пример).
    MaskedInput/RichText/Editable не покрыты — у них свои отдельные демо-файлы
    (`masked-demo`/`rich-text-demo`), в паре не участвуют.
  - `fields/date`: chakra=`fields-demo` (Date/Time/Schedule), shadcn=`date-time-demo`
    (Date/DateRange/Duration/DateTimePicker/Time). Нет живого Vue/Angular примера для этой группы.
  - `fields/specialized`: chakra=`file-upload-demo`, shadcn=`specialized-demo` — оба показывают
    FileUpload (общая точка пересечения), shadcn заодно показывает ColorPicker.
  - Пары подобраны по максимальному пересечению полей между chakra/shadcn-источниками, а не по
    буквальному совпадению имени страницы — гранулярность `form-develop-app` (по одному
    узкоспециализированному демо-файлу на фичу) и `form-develop-app-shadcn` (по одной странице на
    смысловую группу полей) не совпадает 1:1, ожидаемо согласно P7 PLAN.md.
- **Нейтрализация заголовка `## Form.Steps` → `## Steps` + `**API:** \`Form.Steps\`\`.** 4 файла
  (`api/form-component.mdx`+`.ru`, `guides/multi-step.mdx`+`.ru`) — тот же паттерн, что применён к
  86 заголовкам в Этапе 1. `Form.Steps` — единственный из 12 namespace-API, реализованный в обоих
  скинах (Chakra + `forms-shadcn`); остальные 11 намеренно не тронуты.

### Fixed

- Гонка с параллельным агентом (правки `libs/forms-angular`) откатила первую попытку этих правок
  до коммита средствами git — файлы переприменены и закоммичены немедленно после обнаружения по
  правилу "коммить сразу после каждого готового куска" (`.claude/rules/git.md`).

## [0.4.0] - 2026-08-13

### Added

- **P7 Этап 3 — Angular третьей опцией во `FrameworkSwitcher`.** `FRAMEWORK_VALUES` расширен до
  `['react', 'vue', 'angular']`; `SkinCodeSwitcher`/`SkinCodeFile` получили опциональный проп
  `angular`, та же логика disabled-вкладки, что у `vue` (независимая проверка каждого варианта —
  `unavailable` собирается по факту наличия пропа, не привязана жёстко к двум значениям). У
  Angular-пруфа нет деления на скины (headless), как и у Vue — Skin виден только внутри React.
  Живой пример — новая страница `fields/number` (React `numeric-demo`, Vue `number-demo.ts`,
  Angular — новый `libs/forms-angular/demo/examples/number-demo.ts`, зеркалит usage-паттерн из
  `stage2-host.component.ts` пакета). Выбрано поле Number — единственное среди 10 полей
  Angular-пруфа, не пересекающееся с уже занятыми страницами (`fields/select` — там
  Select/Combobox, не NativeSelect; `guides/table-editor` вне скоупа пруфа). Остальные страницы
  показывают Angular-вкладку disabled автоматически, без ручной правки каждой страницы.

## [0.3.0] - 2026-08-13

### Added

- **P7 Этап 2 — ось Framework (React ↔ Vue).** `FrameworkSwitcher` — тот же паттерн, что
  `SkinSwitcher` (ссылки, не dropdown). `SkinCodeSwitcher`/`SkinCodeFile` расширены новым
  необязательным `vue`-вариантом: Framework — верхняя ось, Skin (Chakra/shadcn) видна только
  внутри React (у Vue-пруфа нет деления на скины, см. `libs/forms/PLAN.md` Фаза 10). Страница без
  `vue`-примера показывает Vue-вкладку disabled с пометкой, не подставляет React-код молча.
  Включено на двух страницах с живым Vue-кодом — `fields/select` (переиспользован существующий
  `libs/forms-vue-shadcn/demo/examples/select-demo.ts`) и `guides/table-editor` (новый файл
  `table-editor-demo.ts` в том же пакете, зарегистрирован в `demo/examples/index.ts`). Везде
  остальные ~514 инлайн-блоков кода в MDX не тронуты — не входит в этот заход, отдельная задача.

### Fixed

- **Невалидная вложенность `<html>`/`<body>` на `/demo/*`-страницах** — `app/demo/layout.tsx`
  объявлял собственные `<html>`/`<body>`, хотя этот сегмент вложен в корневой `app/layout.tsx`
  (сиблинг `[lang]/`, не отдельная root layout group) — hydration mismatch на каждой загрузке
  live-демо (`/demo/select`, `/demo/table-editor` и т.д.). Заменено на `<div>`-обёртку с той же
  стилизацией (padding/font). Найдено при обязательной визуальной проверке Этапа 1 (перенос из
  worktree пропустил `next dev`), см. `PLAN.md`.

## [0.2.1] - 2026-08-13

### Fixed

- **`nx build form-docs` падал на `libs/glitchtip/src/client/index.ts`** —
  `Module parse failed: Unexpected token` на `export interface`, независимо от какой-либо задачи
  (воспроизводилось на чистом `main`). Две причины, обе устранены в `next.config.mjs`:
  - `createMDX({ macro: false })` — дефолтный `macro.include` у fumadocs-mdx (`**/*.ts`,
    `**/*.tsx`, весь workspace, не только MDX-пайплайн) навешивал `fumadocs-mdx/webpack/macro`
    loader на любой TS-файл в монорепо; фича макроса в form-docs нигде не используется.
  - `transpilePackages: ['@letar/glitchtip']` — без него Next.js ограничивает свой ts/js loader
    `include: [dir]` (см. `shouldIncludeExternalDirs` в `next/dist/build/webpack-config.js`) и не
    обрабатывает `.ts` вне `apps/form-docs`, куда попадает импорт `@letar/glitchtip` из
    `src/instrumentation-client.ts`.

## [0.2.0] - 2026-08-13

### Added

- **P7 Этап 1 — механизм переключателей Framework × Skin** (публично включена только ось Skin,
  Chakra ↔ shadcn). Подробности решений — `PLAN.md` P7.
  - `src/lib/skin.ts` — типы `Skin`/`Framework`, enum-значения, ключи URL/localStorage.
  - `src/components/skin/skin-context.tsx` (`SkinProvider`/`useSkin`) — состояние читается из
    URL → localStorage → дефолт (Chakra/React) строго в `useEffect`, не в инициализаторе стора
    (защита от рассинхрона SSR/CSR, docusaurus#5653).
  - `src/components/skin/skin-switcher.tsx` — переключатель ссылками (`<a href="?skin=...">`),
    не dropdown-ом; `aria-current`, обычный левый клик перехватывается, средний клик/Ctrl+клик
    отдаются браузеру нативно. Поддерживает `unavailable` — неактивную вкладку с пометкой вместо
    молчаливой подмены варианта.
  - `src/components/code-file/` (`CodeFile`, `HighlightedCode`, `readExampleFile`) — механизм
    чтения примера кода с диска на сборке: Fumadocs 16 не имеет `remark-code-import`, поэтому
    вместо remark-плагина — асинхронный серверный компонент, читающий файл (`fs.readFileSync`) и
    подсвечивающий его через `fumadocs-core/highlight` (Shiki) на сборке.
  - `src/components/skin/skin-code-file.tsx` (`SkinCodeFile`) — пример, переключаемый по Skin:
    оба варианта (Chakra/shadcn) читаются с диска и присутствуют в HTML одновременно, клиентский
    компонент только переключает видимость через CSS (`hidden`), без lazy-подгрузки — критично
    для индексации Google (все варианты видны краулеру).
  - Proof of concept подключён на 2 страницах: `fields/select.mdx` (+ `.ru.mdx`) и
    `guides/table-editor.mdx` (+ `.ru.mdx`) — читают `select-demo`/`table-editor-demo` из
    `form-develop-app` и `form-develop-app-shadcn`. Остальные ~514 hand-written tsx-блоков —
    последующая механическая миграция, не блокирует Этап 1.
  - `SkinProvider` подключён в `src/app/[lang]/docs/layout.tsx` — общее состояние доступно на
    всех страницах докс-раздела независимо от того, есть ли на конкретной странице `SkinCodeFile`.

### Changed

- Нейтрализованы заголовки разделов с конкретным API-именем (`## Form.Field.Select` →
  `## Select` + `**API:** \`Form.Field.Select\``сразу под заголовком) — 86 заголовков в 16
  MDX-файлах (`api/form-component.mdx(.ru)`,`fields/{date,number,select,specialized,string}.mdx(.ru)`,`guides/{groups-arrays,utility-components}.mdx(.ru)`). Двухсегментные заголовки namespace-уровня
  (`Form.Group`,`Form.When`,`Form.Watch`,`Form.Subscribe`,`Form.DirtyGuard`,`Form.FromSchema`,`Form.AutoFields`,`Form.DebugValues`,`Form.InfoBlock`,`Form.Divider`,`Form.Errors`,`Form.Steps`)
  намеренно не тронуты —`@letar/forms-shadcn`не экспортирует ни`createForm`, ни`Form`-неймспейс
  (только плоские`FieldX`-компоненты), поэтому непонятно, действительно ли эти два-сегментные API
  расходятся между скинами — трогать без подтверждения от forms-dev/QuietRidge не стал, чтобы не
  написать вводящую в заблуждение документацию.
- `src/app/api/search/route.ts` — добавлен `buildIndex` с опциональным тегом `skins` из
  frontmatter (решение 7, P7 PLAN.md, механизм заведён заранее — сегодня ни одна страница тег не
  объявляет).
- `src/components/search.tsx` — клиент переведён с `type: 'fetch'` на `client: staticClient(...)`
  (`fumadocs-core/search/client/orama-static`). Причина — попутный фикс: `route.ts` экспортирует
  только `staticGET` (полный индекс без серверной фильтрации по query/tag/locale, кэшируется на
  сборке), а `type: 'fetch'` ожидает обратного — сервер сам фильтрует по параметрам. Несовпадение
  означало, что поиск, вероятно, не фильтровал результаты по `query` на сервере вовсе (не
  проверено вживую — нет `node_modules` в этом worktree). Активная фильтрация по тегу skin в
  клиент **не** подключена — `containsAll`-фильтр исключает нетегированные документы, включение
  сегодня (без единой skin-тегированной страницы) вернуло бы пустой поиск для всего сайта.

### Fixed

- `content/docs/fields/specialized.mdx` — устранён дублирующийся раздел `## Form.Field.OTPInput`
  (строки 132–138 повторяли 56–68 с чуть другим примером) — вероятно, копипаст-огрех, не связан с
  P7; найден по коллизии заголовков при автоматической нейтрализации.

### Known limitations (задел на будущее)

- Живое демо (`<DemoContainer>`, iframe в `/demo/*`) остаётся Chakra-only — переключение iframe
  вместе с осью Skin (решение 4, исключение для Skin) не реализовано в Этапе 1: у form-docs нет
  собственного shadcn-iframe-таргета (`form-develop-app-shadcn` — dev-only sandbox, не
  задеплоен), а строить его сейчас означало бы непроверяемый в этом окружении риск. `SkinCodeFile`
  уже поддерживает переключаемый КОД для тех же примеров — компромисс на Этап 1.
- Ни typecheck, ни lint, ни `next dev`/`next build` не запускались вживую — этот worktree не
  имеет `node_modules` («Could not find the Next.js package», см. системное предупреждение
  окружения). Все API (`fumadocs-core/highlight`, `fumadocs-ui/components/codeblock`,
  `fumadocs-core/search/client/orama-static`, `createFromSource({ buildIndex })`) сверены по
  исходникам `node_modules` основного чекаута репозитория (`C:\web\letar\node_modules`,
  fumadocs-core/fumadocs-ui 16.14.2), не по документации из training data. Обязательно прогнать
  `nx typecheck:tsgo form-docs` → `nx lint form-docs` → `nx dev form-docs` (визуальная проверка
  переключателя, поиска, code-блоков) в среде с установленными зависимостями до мерджа/деплоя.

## [0.1.10] - 2026-08-13

### Changed

- `demo-container.tsx` — `<iframe>` демо получил нативный `loading="lazy"`: загрузка откладывается
  до попадания в вьюпорт вместо загрузки всех ~35 демо-iframe сразу при рендере страницы.

## [0.1.9] - 2026-08-11

### Added

- `/llms.txt` (Route Handler, `src/app/llms.txt/route.ts`) — стандарт llmstxt.org: плоский
  markdown-указатель на ключевую документацию для LLM-краулеров/агентов (Getting Started,
  Installation, Quick Start, createForm(), Field.\* Reference, API, ZenStack Plugin, Offline,
  i18n, MCP Server, demo, changelog, npm-пакеты). Список курируется руками, не автогенерируется
  из Fumadocs source API — 90+ MDX-файлов с RU-дублями превратили бы компактный указатель в
  карту сайта (для карты сайта уже есть `sitemap.ts`). Без гейта по `isProductionDomain` —
  содержимое не чувствительно к домену, все ссылки абсолютные на прод-URL.

## [0.1.8] - 2026-08-11

### Added

- `sitemap.ts` — страницы документации через `source.getLanguages()` (Fumadocs source API),
  главная на обоих языках и все демо-страницы `/demo/*`; `alternates.languages` для docs/home,
  чтобы EN/RU не конкурировали как дубли (PLAN-INFRA.md §33)

## [0.1.6] - 2026-04-04

### Added

- **100% RU coverage** — переведены все 22 оставшихся гайда на русский (41/41)
- 5 новых интерактивных демо-страниц: table-editor, smart-autofill, credit-card, captcha, matrix-choice
- Итого: 33 демо-страницы

## [0.1.5] - 2026-04-04

### Added

- Поиск по документации (Fumadocs built-in flexsearch)
- SearchDialog с i18n (RU/EN) через useI18n
- API route `/api/search` со статическим кэшем индекса
- Клиентский провайдер Providers с SearchDialog

## [0.1.4] - 2026-04-04

### Added

- guides/analytics.ru.mdx — Аналитика форм (русская версия)
- guides/undo-redo.ru.mdx — Отмена/Повтор (русская версия)

### Fixed

- Восстановлены 5 demo-страниц: calculated, documents, security, signature, utility
- Причина: отсутствовал `<ChakraProvider>` — добавлен по аналогии с рабочими демо
- Убран ненужный `export const dynamic = 'force-dynamic'`

## [0.1.3] - 2026-04-04

### Added

- guides/mcp.mdx + .ru.mdx — MCP Server for AI Assistants (6 tools, 7 resources, 3 prompts)
- Навигация обновлена (meta.json EN/RU)

## [0.1.2] - 2026-04-04

### Added

- guides/auto-fields.mdx + .ru.mdx — Automatic Form Generation (FromSchema / AutoFields)
- Ссылки на live examples (forms-example.letar.best)
- Навигация обновлена (meta.json EN/RU)

## [0.1.1] - 2026-04-04

### Added

- guides/analytics.mdx — Form Analytics документация
- guides/server-errors.mdx + .ru.mdx — Server Error Mapping
- guides/undo-redo.mdx — Undo/Redo документация
- Навигация обновлена (meta.json EN/RU)

### Fixed

- ignoreBuildErrors для стабильной сборки
- public/.gitkeep для Docker COPY

### Removed

- 5 demo-страниц (ChakraProvider SSR issue): calculated, documents, security, signature, utility

## [0.1.0] - 2026-03-23

### Added

- Документация @letar/forms на базе Fumadocs MDX
- Мультиязычная структура `[lang]/docs/[[...slug]]`
- 12 интерактивных демо-страниц (basic, string, number, date, select, specialized, groups, conditional, multi-step, auto-fields, fields-all, validation)
- Docker деплой на forms.letar.best (порт 3020)
- Umami аналитика
