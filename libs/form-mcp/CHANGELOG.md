# Changelog — @letar/form-mcp

## [Unreleased]

## [3.1.0] - 2026-12-14

- FM-103. `get_field_props` описывает параметры Chakra Address и Schedule, форматы адреса и область копирования расписания.

- FM-063. Добавлены параметры и пример Form.Document.BankDetails.

## [3.0.0] - 2026-12-14

### Несовместимое изменение (breaking change)

`generate_form` отклоняет произвольные типы полей и код в `validation`.
Выберите тип из входной схемы инструмента, например `String`, `Number` или `Select`.
Для собственного компонента замените поле в полученном TSX. Оставьте в `validation` только
поддерживаемые вызовы с литералами. Вынесите функции, регулярные выражения и проверки
между полями в Zod-схему приложения. При встраивании формы передайте обработчик `onSubmit`.

- FM-005. В описании Combobox уточнены загрузка подписи по ID и поддержка обоих загрузчиков в React shadcn.

- Примеры `crud-create`, `crud-edit` и `FileUpload` (вариант `in-form`) используют декларативный API и проверяются вместе с генератором.

- `generate_form` возвращает TSX для декларативного `Form` и передаёт поля в обработчик `onSubmit`.
  Режим `withSchema: false` возвращает форму без Zod-схемы. Допустимые типы полей перечислены в схеме MCP-инструмента.
  Параметр `validation` поддерживает цепочки известных методов Zod с литеральными аргументами.

## 2.7.0 (2026-11-21)

- Реестр `PlainText`: optional подпуть, регистрация `extraFields`, peer-зависимости
  и пропсы редактора обычного текста/истории. Поле доступно в списке текстовых полей.

## 2.6.0 (2026-10-20)

### Added

- `get_field_props` и `get_field_example` для `RichText`, `DataGrid`, `TableEditor` возвращают `registration`:
  подпуть (`@letar/forms/rich-text`, `/data-grid`, `/table-editor`), строку импорта, запись для
  `createForm({ extraFields })` и опциональные peer-зависимости. С `@letar/forms` 3.0.0 этих полей нет в ядре.

### Changed

- Паттерн `undo-redo` использует `Form.Field.Textarea` вместо `Form.Field.RichText` (поле больше не в ядре).

## 2.5.4 (2026-10-19)

### Changed

- Пакет — только CLI (`form-mcp`): из `package.json` убраны `main`, `types` и `exports["."]`, указывавшие на
  несуществующий `index.js`. В tarball добавлен `LICENSE`. `publishConfig.tag` — `next`.

## 2.5.3 (2026-10-13)

### Added

- `get_field_props('Number')`: проп `hideControls` (`@letar/forms` >= 2.39.0), поведение степперов на сенсорном указателе.

## 2.5.2 (2026-10-13)

### Changed

- Паттерн server-errors: упомянут `parseActionInput` (проверка входа Server Action схемой, отказ — `ActionFailure`).

## 2.5.1 (2026-09-27)

### Changed

- `get_directives('relation')`: описана `form.relation.descriptionField` — вторая строка опции в Select и Combobox
  (нужны `@letar/forms` >= 2.30.0 и `RelationFieldProvider`), пример и вывод обновлены.

## 2.5.0 (2026-09-27)

### Added

- `get_directives('dependsOn')` и паттерн `dependent-select` (страна → город, компания → сотрудник): свойства
  `dependsOn`/`depsReady`/`clearOnParentChange`/`disableWhenParentEmpty`/`placeholderWhenDisabled`, `deps` в загрузчиках
  (`@letar/forms` 2.27.0, `@letar/zenstack-form-plugin` 4.4.0).
- `get_field_props` знает свойства зависимых полей у `Select` и `Combobox`; `CascadingSelect` помечен устаревшим.

## 2.4.0 (2026-09-26)

### Added

- `get_directives('fieldType')` и паттерн `reference-select`: автоподбор компонента реестра по имени модели/enum без
  ключа руками (`@letar/forms` 2.26.0, `@letar/zenstack-form-plugin` 4.3.0) — подсказка `ui.registryName`, только
  `Select.*`, отказ — любой `form.fieldType`; тип `FormRegistryUnregistered` для ревью кандидатов.

## 2.3.0 (2026-09-26)

### Added

- `get_directives('fieldType')`: ключ реестра `createForm` (`Select.<Имя>` / `Combobox.<Имя>` / `Listbox.<Имя>`) —
  `@letar/forms` 2.25.0, `@letar/zenstack-form-plugin` 4.2.0; `FormRegistryCheck` для проверки ключей typecheck'ом.
- `get_form_pattern('reference-select')` — справочник по ключу из схемы (createForm + `form.fieldType`).
- `get_form_pattern('reference-zenstack')` — справочник из ZenStack/TanStack Query: `useZenStackOptions`,
  оптимистичный `onCreate` с `ctx.optimistic` (`@letar/forms` 2.24.0, `@letar/forms-query` 0.2.0).

### Fixed

- `get_directives('relation')`: пример вывода не содержит `fieldType` — плагин пишет `fieldProps: { relation }` и тип
  поля сам не выбирает.

## 2.2.1 (2026-09-26)

### Changed

- `get_form_pattern('declarative')`: комментарий про `createForm({ dirtyGuard: true })` и
  `dirtyGuard={false}` (`@letar/forms` 2.18.0).

## 2.2.0 (2026-09-21)

### Changed

- `get_form_pattern('server-errors')`: пример дополнен отказом Server Action значением
  (`catchActionFailure` / `UserFacingError` на сервере, `useFormServerAction.run` на клиенте) —
  `@letar/forms` 2.15.0. Причина в описании: в production Next.js стирает текст брошенной ошибки.

## 2.1.0 (2026-09-19)

### Added

- `get_directives`: директива `@form.tooltip` (`form.tooltip.<title|description|impact|example>`) —
  (?)-подсказка поля → `ui.tooltip`, синхронно с `@letar/zenstack-form-plugin` 4.1.0.

## 2.0.0 (2026-09-16)

### Breaking

- Миграция `@modelcontextprotocol/sdk` v1 → v2 (раскол апстрима на отдельные пакеты
  `@modelcontextprotocol/server`/`client`/`core`). `package.publish.json` теперь требует
  `@modelcontextprotocol/server@^2.0.0` и `zod@^4.2.0` вместо `@modelcontextprotocol/sdk@^1.29.0`
  и `zod@^3.24.0` — внешние потребители пакета обязаны обновить обе зависимости синхронно.
  `.tool()`/`.resource()` внутри сервера переведены на `.registerTool()`/`.registerResource()`
  (кодмод `@modelcontextprotocol/codemod v1-to-v2`), публичный контракт MCP-инструментов не
  менялся.

## 1.2.0 (2026-09-05)

### Removed (следом за zenstack-form-plugin v4.0.0)

- Поле `legacyExample` убрано из `DirectiveInfo` и всех записей `KNOWN_DIRECTIVES` —
  legacy comment-синтаксис `@form.*` больше не существует в плагине вообще (Фаза 4), показывать
  его как «deprecated, но рабочий» было бы неверно. `get_directives` больше не упоминает его
  в описании инструмента.
- `name`-ключ директив (`@form.title` и т.п.) сохранён как есть — это внутренний id для lookup'а
  `get_directives`, не пример синтаксиса ZModel, менять не нужно.

## 1.1.0 (2026-09-04)

### Changed

- `directive-registry.ts` (Priority 0 миграции на Фазу 3 `zenstack-form-plugin` v3.0.0):
  `@meta("form.<key>", value)` — основной синтаксис, поле `example` теперь показывает его вместо
  comment-директивы; старый `/// @form.*` — в новом поле `legacyExample`, помечен как
  deprecated-но-рабочий. Новое поле `metaKey` — плоский dot-path для `@meta` (напр. `form.title`,
  `form.props.<dotpath>`, `form.relation.<dotpath>`).
- `form.props`/`form.relation` — объектный литерал в `@meta` ломает `zenstack generate` целиком
  (`ObjectExpr` не поддержан upstream), описание директивы и пример теперь показывают плоский
  dot-path (`@meta("form.props.min", 1)`), не объект.
- `get_directives` — описание MCP-инструмента и `docs`-запись `zenstack` обновлены: упоминают
  `@meta` как основной синтаксис.

## 1.0.3 (2026-08-11)

### Fixed

- **`field-registry.ts` терял 7 российских документных полей.** `CATEGORY_MAP` ждал ключ секции
  `'Российские документы'`, а реальный заголовок в `libs/forms/docs/fields.md` — `## Документные
  поля (Россия)`. Несовпадение строк — секция целиком пропускалась парсером, `list_fields`,
  `get_field_props`, `get_field_example` (все три работают через общий `fieldRegistry`) не знали
  про `INN`/`KPP`/`OGRN`/`BIK`/`BankAccount`/`SNILS`/`Passport`.
- **`FieldCity` отсутствовал в `docs/fields.md` целиком** — не было баги парсера, поле просто не
  было задокументировано, хотя экспортируется из `@letar/forms` (`Form.Field.City`, DaData
  автодополнение города). Добавлена строка в таблицу «Специализированные».
- Уточнён счётчик «N типов полей» в шапке `fields.md`: 56 → 57 (добавление City сделало
  предыдущее число неверным).

### Fixed

- **`build:npm` мог опубликовать пакет со старой версией.** `dist/package.json` копировался
  голым `cp` из `package.publish.json`, у которого было собственное поле `version`, независимое
  от `libs/form-mcp/package.json` (внутренний, `private: true`, `0.1.0` — никогда не
  синхронизировался с реально опубликованной `1.0.1`). Тот же класс ошибки, что уже чинили в
  `@letar/forms`. Фикс — `version` убрано из `package.publish.json` вовсе, `package.json`
  синхронизирован с последней опубликованной версией и стал источником истины,
  `dist/package.json` теперь собирает `scripts/write-publish-package-json.mjs`.

## 1.0.0 (2026-03-31)

### Features

- 6 MCP tools: list_fields, get_field_props, get_field_example, get_form_pattern, get_directives, generate_form
- 7 MCP resources: form-docs:// URIs for all documentation sections
- 3 MCP prompts: create-form, add-field, migrate-form
- `createFormMcpServer()` factory with configurable docsPath
- Bundled docs from @letar/forms for npm distribution
- Support for Claude Code, Cursor, VS Code (Copilot)
