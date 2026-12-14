# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [Unreleased]

## [0.1.41] - 2026-12-14

- FX-024. В примере зависимых полей можно сравнить цепочку, разветвление, цикл и неизвестную связь в списке и на диаграмме.

- FX-023. В витрине истории можно восстановить отдельное поле после перестановки строк, сравнить его с сохранённым значением и проверить защиту снимка.

- FX-022. В примере документов можно разобрать вставленные реквизиты, выбрать БИК, сохранить ручные правки и повторить сценарий.

- FX-021. Витрина показывает расписание с перерывом, ночную смену, исправление пересечения и итог недели со скрытыми днями.

- FX-020. В примере вычисляемых полей можно переключать единицы массы и габаритов и проверять базовые значения и объём.

- FX-019. В примере российских документов можно проверить госномер, изменить регион и посмотреть каноническое значение.

- FX-018. Витрина показывает подтверждение банковских и адресных подсказок, защиту ручного ввода и отмену группы.

- FX-015. В примере серверных ошибок можно перейти к полю получателя с клавиатуры и проверить поведение после удаления поля.

- FM-097. Витрины используют общий пример банковских реквизитов и обработчик справочника.

- FM-064. В демо реквизитов можно переключиться на справочник БИК Банка России.

- FM-063. В демо документов добавлены поиск филиала и проверка реквизитов на учебных данных.

- Мобильная навигация, ссылки на исходники и руководства, подсказка формата паспорта.

## [0.1.40] - 2026-12-14

- Вынесены схема и группы каталога полей. Добавлены проверки полноты каталога и скрытия чувствительных значений в обоих предпросмотрах (FX-012).

## [0.1.39] - 2026-12-14

- В каталоге полей фокус после выбора результата поиска остаётся на самом поле. Повторный выбор не добавляет лишний переход в историю браузера (FX-011).
- В WebKit клавиша Tab проходит по ссылкам каталога. Галерея восстанавливает переход к рецепту после перезагрузки. В примерах регистрации, черновика, очереди и ошибок сервера ввод доступен после подключения обработчиков.

## [0.1.38] - 2026-12-14

- Добавлен сквозной E2E-прогон витрины в обеих системных темах (FX-010).

## [0.1.37] - 2026-12-14

- Черновик показывает сохранение, восстановление и отказ хранилища (FX-009).

## [0.1.36] - 2026-12-14

- Офлайн-демо показывает сохранение, обработку и фактический итог очереди (FX-008).

## [0.1.35] - 2026-12-14

- Демо серверных ошибок показывает временный сбой и повтор с теми же данными (FX-007).

## [0.1.34] - 2026-12-14

- Отладчик показывает ошибки, посещение, изменение и отправку (FX-006).

## [0.1.33] - 2026-12-14

- Рецепты подтверждают успешную локальную отправку рядом с кнопкой (FX-005).

## [0.1.32] - 2026-12-14

- Пять основных рецептов вынесены в галерею (FX-004).

## [0.1.31] - 2026-12-14

- В каталоге появился сворачиваемый предпросмотр группы и маскирование чувствительных полей (FX-003).

## [0.1.30] - 2026-12-14

- Добавлены поиск по полям и переход к найденному элементу (FX-002).

## [0.1.29] - 2026-12-14

- Добавлены клавиатурные переходы между группами каталога полей (FX-001).

## [0.1.28] - 2026-11-22

### Added

- Пример `/examples/plain-text`: ввод обычного текста, отмена/повтор и атомарная вставка тире (FM-032).

### Changed

- PlainText: readOnly/disabled сохраняют общую историю приложения неизменной (приёмка FM-032).

- `/examples/dirty-guard`: объяснение управления диалогом с клавиатуры и поведения без submit (FM-026).

## [0.1.27] - 2026-10-01

### Changed

- `next.config`: в `transpilePackages` добавлен `@letar/chakra-provider` — выравнивание списка с
  импортами и `paths` tsconfig (гейт `transpile-packages`). Дрейф соглашения, сборку не ломал —
  `.claude/docs/transpile-packages-array-presence-not-content.md`.

## [0.1.26] - 2026-09-24

### Added

- `examples/create-option`: `onCreate` у `Form.Field.Select` и `Form.Field.Combobox` — создание записи
  справочника прямо из поля (пункт «+ Add…», путь с `null`), ссылка в сайдбаре (группа FIELDS).

## [0.1.25] - 2026-09-24

### Changed

- Корневой провайдер: `ChakraProvider` заменён на `RootChakraProvider` из `@letar/chakra-provider`, снаружи — `EmotionRegistry` из `@letar/chakra-provider/next`: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Защита от плавающей ошибки гидратации React #418. Режим цвета не менялся (`ColorModeProvider` не добавлялся).

## [0.1.24] - 2026-09-21

### Added

- `examples/server-errors`: пример «Отказ Server Action значением — ActionFailure» и вариант в списке
  форматов (`@letar/forms` 2.15.0).

## [0.1.23] - 2026-09-21

### Added

- `examples/multi-step`: `Form.Steps.Navigation` получил `prevProps`/`nextProps`/`submitProps` с
  `data-assist-id` (`@letar/forms` 2.14.22).

## [0.1.22] - 2026-09-19

### Added

- `examples/zenstack`: поле «Price» получило `@meta("form.tooltip.*")` в `schema.zmodel` — (?)-подсказка
  из сгенерированной схемы (`@letar/zenstack-form-plugin` 4.1.0), пересобран `Product.form.ts`.

## [0.1.21] - 2026-09-14

### Added

- `examples/server-errors`: секция «useFormServerAction — та же связка в один вызов» — живая
  форма (`formRef` + `useFormServerAction`) рядом с существующим explorer `mapServerErrors()`.
  `taken@example.com` имитирует Prisma P2002 → ошибка на поле `email`; любой другой email —
  успех. `@letar/forms-react` v0.9.0/`@letar/forms` v2.14.13.

## [0.1.20] - 2026-09-09

### Added

- `examples/all-fields`: примеры `minorUnitScale` на `Form.Field.Currency`/`Form.Field.Percentage`
  (копейки↔рубли, базисные пункты↔%).

## [0.1.19] - 2026-09-09

### Fixed

- `/examples/undo-redo` был текстовой заглушкой — описывал шаги подключения
  (`const history = useFormHistory(form)`), но ничего не рендерил. Подключён реальный
  `useFormHistory` + `HistoryControls` через дочерний компонент с `useDeclarativeForm()`;
  Ctrl+Z/Ctrl+Y и кнопки undo/redo теперь действительно работают.

## [0.1.18] - 2026-09-09

### Changed

- `README.md` полностью переписан: старые команды ссылались на несуществующий standalone-репозиторий
  (`git clone .../form-example.git`) — заменены на реальный monorepo-воркфлоу (`nx dev
  form-example`, `nx run form-example:zenstack:generate`/`db:push`/`db:seed`). Список примеров
  расширен с устаревших 16 до всех 46, сгруппирован по тем же 6 категориям, что и сайдбар.

## [0.1.17] - 2026-09-09

### Changed

- `nav.tsx` — сайдбар разбит на 6 категорий (BASICS / LAYOUT / FIELDS / GENERATION / PATTERNS /
  ADVANCED) вместо одного плоского списка на 46 ссылок.

## [0.1.16] - 2026-09-09

### Changed

- `/examples/offline` переведён с самодельной имитации (`navigator.onLine` + локальный `useState`
  для очереди) на реальный `@letar/forms/offline`: `useOfflineForm` + `useSyncQueue` (настоящая
  IndexedDB-очередь), `FormOfflineIndicator`/`FormSyncStatus`. Добавлена кнопка "Simulate Offline"
  — библиотека не даёт форсировать offline-статус программно, поэтому симуляция маршрутизирует
  submit напрямую в `addAction` того же singleton-стора очереди, не подделывая индикаторы.

## [0.1.15] - 2026-09-09

### Added

- `/examples/recipes` — три новые карточки: Profile Edit (name/bio/website/publicProfile),
  Checkout (адрес доставки + `Form.Field.CreditCard`), Feedback (`Form.Field.Likert` + comment +
  wouldRecommend). Всего 7 готовых паттернов форм на странице.

## [0.1.14] - 2026-09-08

### Added

- Новая страница `/examples/mcp-demo` — статичный walkthrough генерации формы через
  `@letar/form-mcp` (`list_fields`/`generate_form`) с живым эквивалентом на текущем API. Пункт
  "MCP Demo" добавлен в навигацию.

## [0.1.13] - 2026-09-08

### Added

- Новая страница `/examples/schedule` — showcase `Form.Field.Schedule` (недельный редактор
  рабочих часов): форма расписания инструктора и демо кастомизации (`days`, `dayNames`,
  `showCopyToWeekdays`). Пункт "Schedule" добавлен в навигацию.

## [0.1.12] - 2026-09-09

### Fixed

- `nav.tsx`/`server-errors/page.tsx`: убран запрещённый проп `as=` (Chakra UI v3) — `asChild` +
  нативный элемент.
- Реальная причина hydration mismatch на всех страницах — не `as=`, а известный баг Turbopack +
  Chakra `ChakraProvider`'s `<Global>`. Фикс — `--webpack` в `dev`/`build` (`project.json`), по
  образцу `auth-hub`/`aira-web`/`dashboard`. Подробности — `PLAN_COMPLETED.md`.

## [0.1.11] - 2026-09-09

### Fixed

- `package.json`: `@letar/forms-core` не был объявлен ни в `dependencies`, ни в
  `nx.implicitDependencies`, хотя реально импортируется — граф Nx не видел это ребро. Добавлен
  в `dependencies` (`workspace:*`).

## [0.1.10] - 2026-09-08

### Added

- `examples/edit-intent` — пример `Form.Field.EditIntent` для внешних пользователей (замена
  API-ключа без передачи старого значения клиенту). Пункт добавлен в навигацию.

## [0.1.9] - 2026-09-04

### Changed

- `schema.zmodel` мигрирован на Фазу 3 `zenstack-form-plugin` (v3.0.0): все 32 comment-директивы
  `@form.*` конвертированы в field-атрибуты `@meta("form.*", …)` через
  `scripts/codemods/codemod-form-directives.mjs`, ноль элементов на ручную проверку. Сгенерированный
  `form-schemas/*.form.ts` байт-в-байт идентичен версии до миграции — переход семантически
  нейтрален. Витрина намеренно не содержит примеров старого comment-синтаксиса (в отличие от
  `form-develop-app`) — она показывает внешним пользователям только рекомендуемый `@meta`-синтаксис.

## [0.1.8] - 2026-09-04

### Added

- Новая модель `Event` (`schema.zmodel`) с `@@validate(endsAt > startsAt, "End date must be after
  start date", ["endsAt"])` — демонстрация Фазы 2 миграции `zenstack-form-plugin` (v2.5.0) на
  кросс-полевую валидацию. Миграция `20260904144257_event_cross_field_validate`.
- `examples/zenstack` — вторая форма на странице (`EventCreateFormSchema`): попытка поставить
  дату окончания раньше даты начала даёт ошибку, привязанную к полю `endsAt` через `path`-аргумент
  `@@validate`.

## [0.1.7] - 2026-09-04

### Added

- `examples/zenstack` — `Product.sku`/`Product.website` теперь демонстрируют Фазу 1 миграции
  `zenstack-form-plugin` (v2.4.0) на нативные ZModel-атрибуты: `@startsWith`/`@trim`/`@upper` на
  `sku`, `@url` на `website`. Валидация целиком приходит из `schema.zmodel`, ни строчки ручного
  Zod на этой странице.

## [0.1.6] - 2026-09-02

### Fixed

- `robots.ts` уже использовал `@letar/seo` (`isProductionDomain()`) корректно, но
  `NEXT_PUBLIC_BASE_URL` не была проброшена ни в один из compose-файлов и env — гейт был
  no-op, staging (`form-example-stage.s3.letar.best`) индексировался наравне с продом. Добавлена
  переменная в `docker-compose.staging.yml`/`docker-compose.production.yml` и
  `.env.staging.enc`/`.env.docker.enc` (§33 `PLAN-INFRA-2.md`).

## [0.1.5] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [0.1.4] - 2026-09-01

### Fixed

- `@letar/demo-protection` резолвился только через `nx.implicitDependencies`, не был в
  `dependencies` — под изолированным линковщиком bun это тихо ронял `typecheck:tsgo` с
  `TS2307: Cannot find module '@letar/demo-protection'`. Добавлен в `dependencies`.

## [0.1.2] - 2026-08-20

### Fixed

- Все 42 examples-страницы получили настоящий `<h1>` — Chakra `Heading` рендерит `<h2>` по
  умолчанию, ни одна страница не имела `<h1>` в DOM. Root cause 5 упавших e2e-спеков (§18.7 M2:
  `basic`/`conditional`/`groups`/`multi-step`/`validation`, все проверяют
  `getByRole('heading', {level: 1})`). Добавлен общий `PageH1` (`asChild` + нативный `<h1>`).

## [0.1.1] - 2026-04-04

### Improved

- Обновлён PLAN.md — цели синхронизированы с библиотекой v0.84.2 (56 полей)
- 42 демо-страницы покрывают все основные паттерны

## [0.1.0] - 2026-03-23

### Added

- Showcase приложение @letar/forms
- 11 демо-страниц (basic, all-fields, validation, conditional, multi-step, groups, auto-fields, zenstack, theming, i18n, offline)
- ZenStack интеграция с `schema.zmodel` и `@form.*` директивами
- Docker деплой на forms-example.letar.best (порт 3022)
