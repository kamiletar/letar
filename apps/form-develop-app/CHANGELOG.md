# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## Unreleased

- FM-092. В `/undo-redo-demo#history-compare` можно выбрать версию, восстановить поле после перестановки строк и проверить зависимую валидацию.

- FM-075. В `/schedule-intervals-demo` можно редактировать ночную смену, проверить конфликт на границе недели и увидеть отправленный график.

- FM-084. В `/calculated-demo` добавлены масса и габариты с пересчётом единиц и проверкой точности.

- FM-069. В `/masked-demo` можно проверить формат госномера, замену цифры региона, очистку и отправленное значение.

- FM-071. В `/provider-autofill-demo` можно проверить смену учебного источника, применение выбранных значений и ручной режим без провайдера.

- FM-091. В `/steps-demo` можно проверить многошаговую сводку, вернуться к полю и отправить форму явным подтверждением.
- FM-111. Там же визитка получателя обновляется сразу и показывает разрешённые поля одной строки.

- FM-102. В `/persistence-demo` можно посмотреть статус локального черновика на двух языках и проверить повтор записи после сбоя.

- FM-101. В `/error-navigation-demo` можно перейти к ошибке в строке или в поле даты на другом шаге.

- FM-067. В расписании локализованы подписи и предупреждение о неверном интервале. Его можно проверить в `/fields-demo`.

- FM-099. В `/fields-demo` можно проверить, что копирование в видимый вторник сохраняет часы скрытой среды.

- FM-100. В `/undo-redo-demo` можно отменить правку заголовка и проверить, что введённый пароль остаётся прежним.

- FM-066. В `/advanced-demo` строковый адрес сохраняет ручной ввод, а структурированный использует локальные подсказки для проверки без ключа API.

- PlainText: readOnly/disabled не вызывают внешнюю историю через нативную отмену (приёмка FM-032).

- `/dirty-guard-demo`: подсказки по Tab/Shift+Tab, Escape и возврату фокуса; действия окна не отправляют форму (FM-026).

- `/plain-text`: редактор plain text с undo/redo, вставкой тире и просмотром сохранённой строки (FM-032).

- Сценарий `/persistence-demo`: повторный reload после восстановления и явный выбор в диалоге (FM-027).

## [0.1.27] - 2026-10-13

### Added

- `/confirm-dialog-select`: `Combobox` и `Autocomplete` рядом с `Select` в `ConfirmDialog` (FM-015).

## [0.1.26] - 2026-10-13

### Added

- Страница `/confirm-dialog-select`: `Form.Field.Select` внутри `ConfirmDialog` (FM-014).

## [0.1.25] - 2026-10-13

### Added

- Страница `/steps-indicator-mobile`: индикатор из четырёх шагов на узком экране (FM-013).

## [0.1.24] - 2026-09-27

### Added

- Модели `PolicyCountry`/`PolicyCity`/`PolicyAddress` и скрипт `scripts/check-policy-relation-field.ts`: рантайм-проверка
  политики доступа с полем связи (`city.countryId == countryId`). `create` с нарушением отклоняется, правка `cityId`
  проходила без `@@deny('post-update', …)` — оно в схеме.
- E2E `dependent-select-demo`: перестановка строки массива с клавиатуры (`KeyboardSensor`).

## [0.1.23] - 2026-09-24

### Added

- Страница `/create-option-demo`: `onCreate` у `Form.Field.Select` и `Form.Field.Combobox` (статические
  опции и async `useQuery`), путь с `null`, текущее значение формы на странице.

## [0.1.22] - 2026-09-24

### Fixed

- Реестр кеша Emotion (`EmotionRegistry` из `@letar/chakra-provider/next`) в корневом провайдере: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Инлайн-стиль позднего потокового сегмента ломал гидратацию (плавающая ошибка React #418).

## [0.1.21] - 2026-09-21

### Added

- `server-errors-demo`: живой пример «Отказ Server Action значением — ActionFailure» (`@letar/forms`
  2.15.0): `taken` — отказ под полем и в общем блоке, `locked` — только в общем блоке; в таблицу
  разбора добавлен вариант `ActionFailure (поле)`.

## [0.1.20] - 2026-09-21

### Added

- `steps-demo`: у `Form.Steps.Navigation` заданы `prevProps`/`nextProps`/`submitProps` с
  `data-assist-id` (`@letar/forms` 2.14.22). Проверено вживую: на шагах 1–2 в DOM `prev` и `next`,
  на последнем `next` исчезает и `submit` встаёт на кнопку «Create Account» (`type="submit"`).

## [0.1.19] - 2026-09-19

### Added

- `meta-syntax-demo`: поле «Имя» получило `@meta("form.tooltip.*")` в `schema.zmodel` — (?)-подсказка
  рядом с лейблом, сгенерированная `@letar/zenstack-form-plugin` 4.1.0 (`ui.tooltip`).

## [0.1.18] - 2026-09-19

### Changed

- `filters-state-demo`: комментарий у `useFormUrlSync` — значения из URL применяются после маунта
  (`@letar/forms` 2.14.20), первый рендер отдаёт `defaults` и совпадает с SSR. Проверка руками:
  открыть `/filters-state-demo?category=…` полной навигацией — гидратационных ошибок в консоли нет.

## [0.1.17] - 2026-09-15

### Added

- `filters-state-demo`: поле «Создано с» (`Form.Field.Date`, схема без `z.date()`) добавлено в
  `Form.UrlSync` — демонстрирует фикс `@letar/forms` 2.14.17 (`FieldDate` коммитит строку
  `YYYY-MM-DD`, если схема реально не требует `Date`).

## [0.1.16] - 2026-09-14

### Added

- `server-errors-demo`: секция «useFormServerAction — та же связка в один вызов» —
  живой пример `useFormServerAction` (`@letar/forms-react` v0.9.0, реэкспорт `@letar/forms`
  v2.14.13) поверх `formRef` + существующего примера `mapServerErrors`/`applyServerErrors` на
  той же странице. Форма с полем `email`: `taken@example.com` имитирует Prisma P2002 → ошибка на
  поле + error-toast; любой другой email — успех + success-toast. Показывает `pending`.

## [0.1.15] - 2026-09-13

### Added

- `select-demo`: секция «Grouped Select (getGroup)» — демонстрирует новую группировку опций
  `Form.Field.Select` (`@letar/forms` v2.14.7), опции разбиты на Frontend/Backend/Mobile.

## [0.1.14] - 2026-09-12

### Fixed

- `numeric-demo`: подтверждено вручную (rAF-раса контролируемого `NumberInput.Root`) — быстрое
  удаление цифр (`Backspace` подряд) в `Form.Field.Currency`/`Form.Field.Percentage` больше не
  ломает форматирование и не сбрасывает значение. Фикс в `@letar/forms` v2.14.3, демо-страница
  без изменений кода.

## [0.1.13] - 2026-09-09

### Added

- `numeric-demo`: примеры `minorUnitScale` на `Form.Field.Currency`/`Form.Field.Percentage`
  (копейки↔рубли, базисные пункты↔%).

## [0.1.12] - 2026-09-09

### Fixed

- `package.json`: `@letar/forms-core` не был объявлен ни в `dependencies`, ни в
  `nx.implicitDependencies`, хотя реально импортируется — граф Nx не видел это ребро. Добавлен
  в `dependencies` (`workspace:*`).

## [0.1.11] - 2026-09-08

### Added

- `edit-intent-demo`: демо `Form.Field.EditIntent` (`@letar/forms-core/edit-intent`) — сценарий
  редактирования существующего секрета (маска → «Заменить» → ввод → submit
  `{ isEdited: true, value }`) и сценарий создания нового секрета (поле сразу в edit mode).
  Ссылка добавлена на главную.

## [0.1.10] - 2026-09-08

### Added

- `slug-demo`: демо `Form.Field.Slug` (v2.12.0) — сценарий создания (живое зеркалирование
  `slugify(name)` в слаг) и сценарий редактирования (синхронизация выключена по умолчанию,
  восстановление кнопкой «↺»). Ссылка добавлена на главную.

## [0.1.9] - 2026-09-05

### Fixed

- `meta-syntax-demo`: `MetaSyntaxDemo.legacyNote` переведён на `@meta` — legacy comment-синтаксис
  `@form.*` убран из `zenstack-form-plugin` целиком (v4.0.0), поле тихо теряло title без фикса.
  Текст демо-страницы обновлён под реальность после удаления парсера.

## [0.1.8] - 2026-09-05

### Added

- `filters-state-demo`: чипы активных фильтров с крестиком-сбросом на каждый (`ActiveFilterChips`,
  использует новую `getActiveUrlSyncFields` из `@letar/forms` v2.10.0) — демонстрация «Заповеди
  №18 студии». Обновлён и пример кода на странице.

## [0.1.7] - 2026-09-04

### Added

- `schema.zmodel`: кастомный `message`-текст ошибки на native-атрибутах `website` (`@url`) и
  `authorPhone` (`@phone`); новое поле `Recipe.rating Int? @gte(1, "Оценка — от 1 до 5") @lte(5,
  "Оценка — от 1 до 5")` — демонстрирует message-i18n на `Int`-поле (leading-offset от `.int()`,
  найденный и починенный в этой же сессии в `zenstack-form-plugin` v3.1.0).
- Проверено живьём через реально сгенерированную `RecipeCreateFormSchema` — невалидные значения
  дают заданный кастомный текст, не дефолтное сообщение Zod. Полное решение —
  `libs/forms/PLAN.md` («`message`-i18n — разбор блокера», секция результатов).

## [0.1.6] - 2026-09-04

### Added

- `meta-syntax-demo` — демо-страница Фазы 3 миграции `zenstack-form-plugin` (v3.0.0):
  `@meta("form.*", …)` как основной синтаксис вместо comment-директив `@form.*`. Модель
  `MetaSyntaxDemo` в `schema.zmodel`, поле `legacyNote` намеренно оставлено на старом
  `@form.title`-синтаксисе для демонстрации живой обратной совместимости и deprecation-warning.
- `schema.zmodel` мигрирован кодмодом `scripts/codemods/codemod-form-directives.mjs`:
  30 директив конвертированы, 2 случая ручной проверки (мёртвая позиционная форма
  `@form.relation("Category", "name")` — переведена на `@meta("form.relation.model", …)`
  `@meta("form.relation.labelField", …)`, чем заодно починен никогда не работавший
  relation-select для `Recipe.category`).
- `meta-syntax-demo.spec.ts` — 6 e2e тестов: рендер полей, `@meta`-лейбл/placeholder,
  `@meta("form.description", …)` побеждает legacy на одном поле, legacy-синтаксис продолжает
  рендериться, `form.exclude` скрывает поле, валидный сабмит.

## [0.1.5] - 2026-09-04

### Added

- `cross-field-validation-demo` — демо-страница Фазы 2 миграции `zenstack-form-plugin` (v2.5.0) на
  кросс-полевую валидацию `@@validate`. Использует реально сгенерированный `BookingCreateFormSchema`
  (не ручной Zod), демонстрирует проверку `endsAt > startsAt` с ошибкой, привязанной к полю
  `endsAt` через `path`-аргумент.
- `schema.zmodel` — новая модель `Booking` (`title`, `startsAt`, `endsAt`) с
  `@@validate(endsAt > startsAt, "Дата окончания раньше начала", ["endsAt"])`.

## [0.1.4] - 2026-09-04

### Added

- `native-attributes-demo` — демо-страница Фазы 1 миграции `zenstack-form-plugin` (v2.4.0) на
  нативные ZModel-атрибуты валидации. Использует реально сгенерированный `RecipeCreateFormSchema`
  (не ручной Zod), показывает `@startsWith`/`@url`/`@phone`/`@date`/`@trim`/`@lower` в действии.
- `schema.zmodel` (модель `Recipe`) — новые поля `slug`, `website`, `authorPhone`, `publishedOn`,
  `internalNote` для демонстрации 11 новых нативных атрибутов и исключения поля через `@omit`.

## [0.1.3] - 2026-08-26

### Fixed

- `nx build` падал на пререндере `/controlled-state-demo` и `/filters-state-demo`: пять API
  `@letar/forms` (`Form.Subscribe`, `Form.UrlSync`, `useActiveFiltersCount`,
  `useTypedFormContext`, `useTypedFormSubscribe`) читали TanStack-контекст, который декларативный
  `<Form>` не устанавливает — баг библиотеки (`@letar/forms` 2.7.6), не демо-страниц.
  `controlled-state-demo` дополнительно переведён на паттерн `useDeclarativeForm() +
  form.Subscribe` (тот же, что уже использовался в `FormDebugValues`).

## Unreleased (2026-08-10)

- `advanced-demo`: `initialData.addressSimple` заполнено непустым значением (было `''`) — этот
  путь раньше не проверялся живьём и маскировал React-warning «Cannot update a component while
  rendering a different component» в `Form.Field.Address` (пофикшен в `@letar/forms` 2.0.1).
  Оставлено заполненным как регрессионная демонстрация; e2e (`advanced-demo.spec.ts`) не задет —
  тесты используют `.fill()`, который переопределяет значение.

## [0.1.0] - 2026-04-04

### Added

- **analytics-demo** — useFormAnalytics + AnalyticsPanel
- **server-errors-demo** — mapServerErrors интерактивный тестер
- **undo-redo-demo** — useFormHistory с Ctrl+Z/Y
- **calculated-demo** — демо-страница вычисляемых полей
- **utility-demo** — демо-страница утилитарных компонентов
- 40 demo-страниц для всех компонентов @letar/forms
- **autofill-demo** — демо-страница Smart Autofill с инспектором autocomplete атрибутов в DOM
- **field-change-demo** — демо-страница для `onFieldChange` prop и `Form.Watch` компонента
  - Пример 1: автогенерация slug через транслитерацию (onFieldChange)
  - Пример 2: country → currency + greeting (Form.Watch)
  - Лог изменений для визуальной отладки

## [0.1.0] - 2026-01-03

### Added

- **Фаза 15:** Unit тесты FormFromSchema (15), FormWithApi (12), deprecated cleanup, error.tsx/not-found.tsx
- **Фаза 14:** i18n для ошибок валидации — FormI18nProvider, createFormErrorMap(), /i18n-demo
- **Фаза 13:** ZenStack интеграция — withUIMeta(), @letar/zenstack-form-plugin, RelationFieldProvider, /relation-demo
- **Фаза 12:** Генерация из Zod — Form.FromSchema, Form.AutoFields, Form.Field.Auto, /auto-fields-demo
- **Фаза 11:** Автоматические constraints из Zod — getZodConstraints(), /constraints-demo
- **Фаза 10:** Controlled state — Form без onSubmit, form.Subscribe, /controlled-state-demo
- **Фаза 9:** Рефакторинг библиотеки — createField API, useDebounce, 20+ компонентов через factory
- **Фаза 8:** Form.Steps анимации, validateOn, disabled/readOnly props
- **Фаза 7:** Оффлайн формы — useOfflineForm, Form.OfflineIndicator, Form.SyncStatus, /offline-demo
- **Фаза 6:** NumberInput, Currency, Percentage, Phone, MaskedInput, Address, Duration, DateTimePicker, PasswordStrength, OTPInput
- **Фаза 5:** DateRange, Tags, Autocomplete
- **Фаза 4:** FileUpload (3 варианта), RichText (Tiptap), Form.When, Form.Steps
- **Фаза 3:** localStorage Persistence, Form.Button.Reset, Form.DirtyGuard
- **Фаза 2.5:** Combobox, Listbox, CheckboxCard, RadioCard, SegmentedGroup, ColorPicker, Editable, Schedule, PinInput, Slider, Rating
- **Фаза 2:** Декларативный compound component API, CRUD рецепты, Zod валидация
- **Фаза 1:** Песочница для разработки @letar/forms
- 25 демо-страниц для всех типов полей и фич
- 21 E2E тестовый файл (example, form-submit, fields-demo, persistence, steps, when, rich-text, file-upload, и др.)
