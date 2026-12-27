# Changelog

Все значимые изменения в библиотеке @letar/forms документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 3.2.2 — 2026-12-27

- Обновлены зависимости `@tanstack/react-table` до `9.3.8` (LT-522).

## [Unreleased]

## [3.2.1] - 2026-12-17

- `Form.Field.Select` добавляет имя и выбранное значение в `FormData`, сохраняет выбор при поиске, восстанавливает исходное значение после нативного сброса и передаёт подсказки и ошибки видимому полю. Список внутри нативного диалога остаётся доступен в модальном окне.

## [3.2.0] - 2026-12-14

- FM-092. История формы сравнивает выбранное поле с сохранённым, восстанавливает его из снимка по стабильному ключу и повторно валидирует указанные зависимости.

- FM-075. В Chakra `ScheduleIntervalsField` через `extraFields` редактирует перерывы, полные сутки и ночные смены. При пересечении поле отмечает оба интервала и блокирует отправку.

- FM-069. `Form.Document.PlateNumber` сохраняет канонический номер, показывает формат и сохраняет каретку при редактировании региона.

- FM-071. В Chakra-панели `ProviderAutofillReview` можно сравнить предложения банка или адреса, применить выбранную группу и восстановить прежние значения.

- FM-105. Добавлен внутренний расчёт предложений автозаполнения с проверкой источника, версии и правок полей.

- FM-102. Локальный черновик сообщает об ожидании, успешной записи и сбое. В Chakra Form можно включить статус с повтором последнего снимка.

- FM-101. В `Form.Errors` можно перейти от сообщения к контролу на скрытом шаге, вкладке или в диалоге через `resolveFieldNavigation`.

- FM-067. `Form.Field.Schedule` локализует предупреждение о неверном интервале и связывает его с обоими полями времени. Переключатели получили имена и видимый фокус.

- FM-099. Копирование расписания из понедельника меняет только видимые будни. Подпись сообщает день или область действия.

- FM-100. История формы исключает чувствительные поля из снимков и восстановления, включая старые записи из `sessionStorage` и вложенные пути.

- FM-066. `Form.Field.Address` сохраняет ручной ввод сразу, удаляет данные прежней подсказки при правке и закрывает подсказки при сбросе.

- FM-064. Добавлен getBankDirectory для загрузки и обновления справочника БИК Банка России.

- FM-063. Добавлен Form.Document.BankDetails для физлиц, ИП и организаций с проверкой счетов по БИК и подключаемым справочником.

## [3.1.3] - 2026-12-14

- FM-059. В `Form.Field.DateTimePicker` можно сначала ввести время, включая полночь. До выбора даты время остаётся в поле и не попадает в данные формы. Сброс очищает черновик.

- FM-058. Сравнение, редактор таблицы, подпись, банковская карта и ошибки документов учитывают язык формы. Сохранены явные подписи, пользовательские сообщения валидации и прежний язык без провайдера.

## [3.1.2] - 2026-12-14

- FM-052. Публичный тип `Form.Field.OTPInput` включает выбор алфавита и маскирование, как и `createForm`.

- FM-010. При редактировании середины номера `Field.Phone` сохраняет позицию ввода после форматирования.

- FM-044. Формы без `offline` не запускают синхронизацию. `useOfflineForm` отправляет и считает
  только ожидающие действия своего типа. Требуется сборка `@letar/forms-core` с FM-044.
- FM-043. `Field.City` работает без глобального `process` и поддерживает подстановку ключа DaData при сборке.

- Проверенный пример регистрации для React 19, актуальные ссылки и материалы статей для API 3.x.

- FM-092. История формы сравнивает выбранное поле с сохранённым, восстанавливает его из снимка по стабильному ключу и повторно валидирует указанные зависимости.

- FM-075. В Chakra `ScheduleIntervalsField` через `extraFields` редактирует перерывы, полные сутки и ночные смены. При пересечении поле отмечает оба интервала и блокирует отправку.

- FM-069. `Form.Document.PlateNumber` сохраняет канонический номер, показывает формат и сохраняет каретку при редактировании региона.

- FM-071. В Chakra-панели `ProviderAutofillReview` можно сравнить предложения банка или адреса, применить выбранную группу и восстановить прежние значения.

- FM-105. Добавлен внутренний расчёт предложений автозаполнения с проверкой источника, версии и правок полей.

- FM-102. Локальный черновик сообщает об ожидании, успешной записи и сбое. В Chakra Form можно включить статус с повтором последнего снимка.

- FM-101. В `Form.Errors` можно перейти от сообщения к контролу на скрытом шаге, вкладке или в диалоге через `resolveFieldNavigation`.

- FM-067. `Form.Field.Schedule` локализует предупреждение о неверном интервале и связывает его с обоими полями времени. Переключатели получили имена и видимый фокус.

- FM-099. Копирование расписания из понедельника меняет только видимые будни. Подпись сообщает день или область действия.

- FM-100. История формы исключает чувствительные поля из снимков и восстановления, включая старые записи из `sessionStorage` и вложенные пути.

- FM-066. `Form.Field.Address` сохраняет ручной ввод сразу, удаляет данные прежней подсказки при правке и закрывает подсказки при сбросе.

- FM-064. Добавлен getBankDirectory для загрузки и обновления справочника БИК Банка России.

- FM-063. Добавлен Form.Document.BankDetails для физлиц, ИП и организаций с проверкой счетов по БИК и подключаемым справочником.

## [3.1.3] - 2026-12-14

- FM-059. В `Form.Field.DateTimePicker` можно сначала ввести время, включая полночь. До выбора даты время остаётся в поле и не попадает в данные формы. Сброс очищает черновик.

- FM-058. Сравнение, редактор таблицы, подпись, банковская карта и ошибки документов учитывают язык формы. Сохранены явные подписи, пользовательские сообщения валидации и прежний язык без провайдера.

## [3.1.2] - 2026-12-14

- FM-052. Публичный тип `Form.Field.OTPInput` включает выбор алфавита и маскирование, как и `createForm`.

- FM-010. При редактировании середины номера `Field.Phone` сохраняет позицию ввода после форматирования.

- FM-044. Формы без `offline` не запускают синхронизацию. `useOfflineForm` отправляет и считает
  только ожидающие действия своего типа. Требуется сборка `@letar/forms-core` с FM-044.
- FM-043. `Field.City` работает без глобального `process` и поддерживает подстановку ключа DaData при сборке.

- Проверенный пример регистрации для React 19, актуальные ссылки и материалы статей для API 3.x.

### Fixed

- `Form.Field.MaskedInput` и `createForm` используют общий тип. Подсказка `formatDescription`, массивы и функции маски теперь принимаются обоими API.
- У Chakra `Form.Field.DateTimePicker` вводы даты и времени получили уникальные идентификаторы
  и отдельные доступные имена. Обе части связаны с общей подсказкой или ошибкой (FM-034).

## [3.1.1] - 2026-11-22

### Fixed

- **PlainText:** `readOnly` и `disabled` не вызывают внешний `onKeyboardHistory`
  через нативный `beforeinput`; общая история приложения остаётся неизменной.

- **`Form.DirtyGuard` не отправляет форму при выборе «Остаться» или «Уйти».** Обе кнопки
  имеют `type="button"`. Диалог объявляет заголовок и описание, фокусирует «Остаться»,
  удерживает Tab/Shift+Tab внутри, отменяет уход по Escape и возвращает фокус к ссылке.
  Поведение работает без Chakra-провайдера; `beforeunload`, i18n и ручная защита сохранены (FM-026).

## [3.1.0] - 2026-11-21

### Added

- Optional `@letar/forms/plain-text`: `FieldPlainText` и controlled `PlainTextEditor`.
  Строковое значение сохраняет переносы/пробелы, clipboard принимает только текст,
  composition не публикуется до завершения. История ProseMirror сохраняет выделение;
  handle предоставляет undo/redo, атомарную вставку, baseline и transaction hooks.
  Core не импортирует новые optional peers. Документация, реестр и три демо обновлены.

## [3.0.2] - 2026-10-23

### Fixed

- **`Form.Steps.Indicator`: исправлено critical-нарушение доступности `aria-required-children`.** Обёртки вкладок имеют презентационную роль без `aria-current`; текущий шаг объявляется через `aria-selected`. В режимах `linear` и `clickable={false}` индикатор сохраняет отключённые вкладки и связи с панелями. Клавиатурная навигация и проверка полей при переходе сохранены.

## [3.0.1] - 2026-10-22

### Fixed

- **`AppForm.Field.Auto` принимает пропсы специализированного поля**, как рантайм-компонент `FieldAuto`. Строгая типизация 3.0.0 сузила тип до `{ name, label? }`, и в потребителях typecheck падал на `onComplete`, `autoComplete`, `showRequirements`.

## [3.0.0] - 2026-10-20

Лёгкое ядро. RichText, DataGrid, TableEditor и перетаскивание в списках вынесены из ядра в подпути. Обязательных
peer-зависимостей теперь шесть (`react`, `@chakra-ui/react`, `@tanstack/react-form`, `framer-motion`, `react-icons`,
`zod`), остальные опциональны. Переход с 2.x — [docs/MIGRATION-3.md](./docs/MIGRATION-3.md).

### BREAKING

- **`Form.Field.RichText`, `Form.Field.DataGrid`, `Form.Field.TableEditor` убраны из ядра.** Подключаются через
  `createForm({ extraFields: { RichText: FieldRichText, … } })`, импорт из `@letar/forms/rich-text`,
  `/data-grid`, `/table-editor`. Ключ совпадает с именем поля.
- **`AppForm.Field` строгий:** индексная сигнатура снята, `AppForm.Field.<незарегистрированное>` — ошибка
  typecheck. Раньше любое имя компилировалось. У `AppForm.Field` остались встроенные поля и поля из `extraFields`;
  `Auto`, `EditIntent`, `CascadingSelect`, `City`, `Signature`, `Hidden`, `Calculated` теперь перечислены явно.
- **`fieldType: 'richText'` без регистрации** рисует `Textarea` и один раз на поле пишет предупреждение в
  dev-консоль (раньше рисовался встроенный редактор).
- **Проп `sortable` у `Form.Group.List` и `Form.Group.List.Button.DragHandle` убраны.** Замена —
  `SortableGroupList` из `@letar/forms/sortable`.
- **Из корня `@letar/forms` убраны экспорты:** `FieldRichText`, `RichTextFieldProps`, `ToolbarButton`,
  `FieldDataGrid`, `FieldTableEditor`, `TableEditorContext`, `useTableEditorContext`, табличные типы
  (`TableColumnDef`, `DataGridColumnDef`, …), `DragHandle`, `SortableItem`, `SortableWrapper`,
  `useSortableItemContext`. Они доступны из подпутей `rich-text`, `data-grid`, `table-editor`, `sortable`.
- **Peer-зависимости:** `@tiptap/*`, `@tanstack/react-table`, `@tanstack/react-virtual`, `@dnd-kit/*`,
  `@uiw/react-json-view`, `idb-keyval` — только опциональные. `next-intl` убран из peer.

### Изменено

- Подпути `rich-text` и `table-editor` дополнены экспортами, которые раньше жили в корне (тулбар и
  `ImageUploadConfig`; табличные типы); `sortable` — `DragHandle`, `SortableItem`, `SortableWrapper`,
  `useSortableItemContext`.

## [2.42.0] - 2026-10-20

Подготовка к лёгкому ядру: тяжёлые поля получают отдельные точки входа и подключаются в `createForm`. Всё старое
работает как раньше, меняются только `Form.DebugValues` и Turnstile. Тяжёлое уйдёт из ядра в 3.0.0.

### Добавлено

- **Подпути для тяжёлых полей и инструментов:** `@letar/forms/rich-text` (`FieldRichText`), `@letar/forms/data-grid`
  (`FieldDataGrid`), `@letar/forms/table-editor` (`FieldTableEditor`, `TableEditorContext`, `useTableEditorContext`),
  `@letar/forms/sortable` (`SortableGroupList`), `@letar/forms/debug` (`FormDebugJsonView`). Каждому нужны свои
  пакеты (`@tiptap/*`, `@tanstack/react-table`, `@dnd-kit/*`, `@uiw/react-json-view`).
- **`Field` в реестре `createForm`.** Автоформа (`fieldType: 'richText'`) берёт поле из `extraFields` по ключу
  `RichText`; без регистрации работает встроенное. Ключ в `extraFields` обязан совпадать с именем поля:
  `createForm({ extraFields: { RichText: FieldRichText } })`.
- **`createForm` типизирует `extraFields`:** новый дженерик `TExtraFields`, `AppForm.Field.RichText` получает пропсы
  зарегистрированного компонента. Индексная сигнатура `AppForm.Field.<любое имя>` пока остаётся (уйдёт в 3.0.0).
- **`SortableGroupList`** — `Form.Group.List` с перетаскиванием без пропа `sortable`. Внутри — `Button.Add`, `Button.Remove`,
  `Button.DragHandle`.

### Изменено

- **`Form.DebugValues` и проп `debug` рисуют простой `<pre>` с JSON** вместо дерева `@uiw/react-json-view`. Проп
  `collapsed` в нём игнорируется. Интерактивное дерево осталось как `FormDebugJsonView` в `@letar/forms/debug`.
- **Turnstile не нужен `@marsidev/react-turnstile`:** провайдер сам грузит `challenges.cloudflare.com/turnstile/v0/api.js`
  (один раз на страницу) и рисует виджет через `window.turnstile.render`. Пропсы `TurnstileProvider` те же. Peer
  `@marsidev/react-turnstile` убран.

### Исправлено

- Декларативные формы автоматически показывают ошибки отправки без обязательного middleware.
  Отказ сохраняет значения и локальный черновик, повторная отправка доступна без изменения текста.
  Кастомные сообщения ошибок сохраняются; DOM submit не создаёт необработанное отклонение Promise (FM-028).

## [2.41.2] - 2026-10-19

### Исправлено

- **Проект без `@dnd-kit/*`, `@tiptap/*`, `@tanstack/react-table`, `@tanstack/react-virtual`, `@marsidev/react-turnstile` и
  `@uiw/react-json-view` не собирался: «Module not found» (Next.js/Turbopack), `MISSING_EXPORT` (Vite).** Все они
  были объявлены необязательными peer-зависимостями, но бандлер разрешает импорты всех файлов пакета, включая
  лениво подгружаемые чанки (`RichText`, `DataGrid`), а главная точка входа импортирует `@dnd-kit/*` и
  `@uiw/react-json-view` статически. npm необязательные peer не ставит, поэтому сборка падала у любого потребителя,
  который их не добавил сам. Теперь это обычные peer-зависимости: npm ставит их сам. Необязательными остаются только
  `next-intl` (только типы) и `idb-keyval` (встроен в бандл `@letar/forms-core`).
- Диапазон peer `@uiw/react-json-view` — `>=2.0.0-alpha.0`: стабильной 2.x у пакета нет, `>=2.0.0` не находил ни одной
  версии, и установка падала с `ETARGET`.
- Нашла проверка `scripts/check-npm-package-integrity.mjs` и smoke-проект `scripts/npm-smoke.mjs`.

## [2.41.1] - 2026-10-19

### Исправлено

Три визуальных дефекта на странице примера ZenStack (форма Product из `schema.zmodel`), у всех трёх корень в библиотеке:

- **Значения enum в списке — «D R A F T».** `camelCaseToLabel` вставлял пробел перед каждой заглавной буквой, поэтому
  `DRAFT` превращался в «D R A F T». Теперь значение в `SCREAMING_SNAKE` даёт «Draft», `IN_PROGRESS` — «In Progress»;
  реализация общая, в `@letar/forms-core` 0.31.0. Затрагивало `Form.Field.Auto`/`Form.AutoFields` и `Form.FromSchema`
  по любому enum.
- **`Field.Rating`: подпись стояла в одной строке со звёздами и была крупнее остальных.** Подпись теперь над звёздами,
  размером и весом как у `Field.Slider`.
- **Звёздочка обязательности слипалась с подписью («Tags\*»)** у `Field.Tags`, `Field.Combobox`, `Field.ColorPicker` и
  других полей, где подпись — не `Field.Label`. `SelectionFieldLabel` сам кладёт между текстом и звёздочкой отступ, не
  завися от `display` внешней подписи (иначе у `Field.Select` зазор удвоился бы). `Field.ColorPicker` теперь использует
  его же вместо собственной копии разметки.

## [2.41.0] - 2026-10-19

Подготовка к публикации в npm (FM-003, этап 1).

### Изменено

- **`@letar/forms-core` и `@letar/forms-react` теперь отдельные npm-пакеты** и ставятся как `dependencies`
  (`^`-диапазон), а не вшиваются в бандл и типы. Раньше в опубликованном пакете оказалась бы вторая копия ядра.
- `@letar/format-utils` вшит в пакет (в npm его нет): `Field.Slug` работает без отдельной установки.
- **`Form.DirtyGuard` не зависит от `next/navigation`.** После подтверждения выхода повторяется клик по перехваченной
  ссылке: `<Link>` Next.js обработает его как мягкую навигацию, обычный `<a>` — браузер; если ссылка успела исчезнуть
  из DOM, используется `window.location.assign`. Пакет больше не требует Next.js и работает во Vite.
- В `peerDependencies` (опционально) добавлены `idb-keyval` и `@tiptap/*` (`>=3.0.0`) — для офлайн-режима и
  `Field.RichText`. `zod` теперь `^4.0.0` (код импортирует `zod/v4`).
- В клиентских бандлах сохраняется директива `'use client'` (серверный компонент Next.js App Router теперь может
  отрендерить поле); серверные точки входа (`server-errors`, `captcha/server`, `validators/ru`) собираются без неё.

### Добавлено

- Точка входа `@letar/forms/captcha/server` (`verifyCaptcha`) объявлена в `exports`.

### Примечание

- `@letar/forms/testing` — только внутри монорепо, в npm-пакет не входит.

## [2.40.1] - 2026-10-18

### Исправлено

- Локальный черновик остаётся после восстановления до успешной отправки или явного отказа; повторная перезагрузка снова предлагает восстановление (FM-027).
- Последний ввод сбрасывается в localStorage при `pagehide` и размонтировании, а `debounceMs: 0` записывает синхронно. Исключённые и зарегистрированные чувствительные поля не попадают в аварийную запись.
- Диалог восстановления требует явного выбора: Escape и нажатие вне окна не удаляют копию. Применение восстановленных полей не запускает цикл эффектов.

## [2.40.0] - 2026-10-15

### Добавлено

- **`Form.Field.City` — режим словаря (FM-024).** Встроенный справочник ~1100 городов России с регионом
  (Wikidata, CC0), без внешнего API: закрытый список с поиском по вводу (регистр и ё/е не важны, сначала
  совпадения с начала названия, крупные города выше, `Мск`/`СПб`), пункт «Другой город» для городов вне
  справочника (`allowOther`). Построен на `Form.Field.Combobox` (`loadOptions`), справочник грузится лениво.
  Значение — строка с названием; одноимённые города различаются регионом (`'Советск, Калининградская область'`).
- Пропсы `source` (`dictionary` | `provider`), `allowOther`, `otherLabel`, `limit`, `countries`.
- `matchCity(text)` / `matchCityIn` / `searchCities` / `loadCities` и типы `CityEntry`, `CityMatch` — сопоставление
  старых свободных значений со справочником.
- `@meta("form.type", "city")` рисуется `Form.AutoFields`/`Form.Field.Auto`.
- `scripts/build-city-dataset.mjs` — пересборка справочника из Wikidata.

### Изменено

- Без настроенного провайдера (проп, `createForm`, `token`, `NEXT_PUBLIC_DADATA_API_KEY`) `Form.Field.City` теперь
  показывает справочник, а не голый текстовый ввод. Прежний режим — `source="provider"`.

## [2.39.3] - 2026-10-13

### Изменено

- Цели касания ≥44×44 px на `@media (pointer: coarse)` (FM-021): степперы `Form.Field.Duration` (оба формата) встают
  в ряд по 44×44, как у `Field.Number`. В формате HH:MM поля часов и минут на сенсорном указателе расширяются
  с 80 до 144 px (иначе отступ под две кнопки съедал цифры); пара с двоеточием занимает ~310 px, на 392 px
  помещается без горизонтального скролла. На мыши вид прежний.

## [2.39.2] - 2026-10-13

### Исправлено

- **Безопасность (FM-006):** форма с чувствительными полями (секрет `Form.Field.EditIntent`) при отправке без
  сети больше не пишет значения в офлайн-очередь IndexedDB открытым текстом. Сабмит возвращает отказ:
  `Form` зовёт `middleware.onError` с `OfflineSensitiveFieldsError` и `offline.onSyncError(message, code)`, не
  сбрасывается и не бросает исключение. Текст — ключ `formOffline.sensitiveFieldsOffline`, встроенные ru/en.
  Раньше без сети отправка «успешно» уходила в очередь вместе с секретом. Раздел в `docs/offline.md`.
- Analytics проверен: события не несут значений полей, утечки нет.

## [2.39.1] - 2026-10-13

### Изменено

- Цели касания ≥44×44 px на `@media (pointer: coarse)` (FM-020): кнопка показа пароля в `Form.Field.Password`
  (была 36×32); степперы `NumberInput`, `Currency` и `Percentage` встают в ряд, как у `Field.Number`.
  На мыши вид прежний. Общие стили — `numberTouchControlsCss` и `touchIconButtonCss` в `form-fields/base/touch-targets.ts`.
- `Form.Field.Duration` не менялся: у его степперов ширина 80 px, цели не проверены.

## [2.39.0] - 2026-10-13

### Добавлено

- `Form.Field.Number`: проп `hideControls` скрывает степперы «+/−», остаётся поле ввода с `inputMode="decimal"`.
  Для значений без шага (метры участка, вес).

### Изменено

- `Form.Field.Number` на сенсорном указателе (`@media (pointer: coarse)`): степперы встают в ряд, каждый 44×44 px
  (раньше 23×19), поле получает высоту 44 px. На мыши вид прежний (FM-019).
- `Form.Field.NumberInput`, `Currency` и `Percentage` не менялись: у них степперы остаются узкой колонкой.

## [2.38.2] - 2026-10-13

### Исправлено

- `Form.Field.CascadingSelect` внутри модального диалога: опции были под `aria-hidden` диалога.
  Список монтируется при открытии (`lazyMount`, `unmountOnExit`). Меню пресетов `Form.Field.DateRange`
  в диалоге работало и раньше (Menu лениво монтируется по умолчанию) — добавлен закрепляющий тест (FM-016).

## [2.38.1] - 2026-10-13

### Исправлено

- `Form.Field.Combobox` и `Form.Field.Autocomplete` внутри модального диалога: опции были под
  `aria-hidden` диалога и не находились по роли `option`. Список монтируется при открытии
  (`lazyMount`, `unmountOnExit`), как у `Select`; тест `field-combobox-in-dialog.spec.tsx` (FM-015).

## [2.38.0] - 2026-10-13

### Добавлено

- `parseActionInput(schema, input, fallbackMessage)` и тип `ActionInputSchema` в
  `@letar/forms/server-errors`: проверка входа Server Action схемой, ошибка — `ActionFailure`.
  Заменяет локальные копии `safeParse` + `actionFailure` в приложениях. Раздел в
  `docs/server-errors.md`.

## [2.37.1] - 2026-10-13

### Исправлено

- `Form.Field.Select` внутри модального диалога (`ConfirmDialog`, `Dialog`): опции списка были под
  `aria-hidden` диалога и не находились по роли `option`. Список монтируется при открытии
  (`lazyMount`, `unmountOnExit`), выбор мышью и клавиатурой покрыт тестом `field-select-in-dialog.spec.tsx`.

## [2.37.0] - 2026-10-13

### Исправлено

- `Form.Steps.Indicator`: на узком экране (360 px) четыре шага с подписями растягивали страницу вбок
  (`scrollWidth` 678 против `clientWidth` 360). Подписи и описания шагов теперь скрываются ниже `md`.

### Добавлено

- Проп `collapseLabelsBelow` у `Form.Steps.Indicator` (`'sm' | 'md' | 'lg' | 'xl' | false`).
- Демо `form-develop-app` `/steps-indicator-mobile` с четырьмя шагами.

### Изменения поведения

- Ниже `md` индикатор показывает только номера шагов, название шага — в `aria-label` кнопки
  (`Steps.Trigger`). Прежний вид на любой ширине — `collapseLabelsBelow={false}`. На `≥ md` ничего
  не изменилось.

## [2.36.1] - 2026-09-27

### Изменено

- `ImagePopover`, `field-combobox.tsx`/`field-select.tsx` (Select/Combobox) и
  `use-dependent-select-field.ts` переведены с ручного `template.replace('{key}', value)` на общий
  `interpolate()` из `@letar/forms-core/i18n` (≥ 0.28.0) — без изменения поведения, только замена
  повторявшегося приёма интерполяции builtin-строк на общий примитив.

## [2.36.0] - 2026-09-27

### Added

- `LinkPopover`/`ImagePopover` (`libs/forms/.../text/{link-popover,image-popover}.tsx`) полностью
  подключены к i18n: placeholder инпута ссылки, кнопки Remove/Cancel/Apply, дропзона и её подпись
  под лимитом размера, состояния Loading/Try again, сообщения об ошибках (`errorNotImage`,
  `errorSizeExceeded`, `errorGeneric`, `errorUrlMissing`) — через новые словари `formLinkPopover.*`/
  `formImagePopover.*` (`@letar/forms-react` ≥ 0.26.0). До этого из словаря был подключён только
  `aria-label` кнопки-триггера (2.35.0/2.35.1) — содержимое самих попапов оставалось захардкожено
  по-английски независимо от `FormI18nProvider`/locale.

## [2.35.1] - 2026-09-27

### Fixed

- `ImagePopover` (`image-popover.tsx`, `handleUpload`) — сообщение об ошибке превышения размера
  файла было грамматически битым (`` `Size fileа не must превышать ${maxSizeMB}MB` `` — смесь
  английских слов с русскими окончаниями и обратным порядком). Заменено на
  `` `File size must not exceed ${maxSizeMB}MB` `` — at parity с остальными хардкоженными
  строками файла (`'File must be an image'`, `'Upload error'` и т.д.), которые пока не подключены
  к словарю `formToolbar.*` (см. 2.35.0 — из словаря у `ImagePopover` только `aria-label` кнопки).

## [2.35.0] - 2026-09-27

### Added

- `LinkPopover`/`ImagePopover` тулбара `Form.Field.RichText` (Chakra-скин) подключены к словарю
  `formToolbar.*` (`@letar/forms-react` ≥ 0.25.0): `aria-label` кнопки link (переключается между
  `formToolbar.linkAdd`/`formToolbar.linkRemove` по `isActive`) и кнопки image (`formToolbar.image`,
  тот же ключ, что уже резолвился для остального тулбара). До этого обе кнопки — особый случай
  рендера (`field-rich-text-impl.tsx` подменяет их на отдельные компоненты вместо обычной
  `IconButton` из `TOOLBAR_CONFIG`) — оставались вне подключения словаря из 2.33.0/0.23.0:
  `link-popover.tsx` смешивал английский и русский текст в одной строке (`'Remove ссылку'`), а
  `image-popover.tsx` был захардкожен по-английски независимо от locale.

## [2.34.0] - 2026-09-27

### Added

- Требования к паролю, подписи силы («Weak/Medium/Good/Strong» + подпись «Strength») и aria-label
  кнопки-глаза `Form.Field.PasswordStrength` — из общего словаря `formPasswordStrength.*`
  (`@letar/forms-react` ≥ 0.24.0, один словарь на Chakra- и shadcn-скин): без `FormI18nProvider` —
  английский (контракт скина), `locale="ru"` — русский. `REQUIREMENT_LABELS` (модульный
  константный объект) заменён на `strings.requirementLabels` из хука `usePasswordStrengthStrings()`.
  Placeholder не тронут — у него уже был свой ключ `formField.passwordStrength.placeholder`.

## [2.33.0] - 2026-09-27

### Added

- Подписи кнопок тулбара `Form.Field.RichText` — из общего словаря `formToolbar.*`
  (`@letar/forms-react` ≥ 0.23.0, один словарь на Chakra- и shadcn-скин): без `FormI18nProvider` —
  английский (контракт скина), с провайдером — перевод приложения или встроенный по `locale`.
  `TOOLBAR_CONFIG.label` (готовый текст) заменён на `TOOLBAR_CONFIG.labelKey` (ключ словаря). Заодно
  выровнена внутренняя непоследовательность конфига: до словаря `underline`/`code`/`heading1-3`/`link`
  были захардкожены по-русски, а `bold`/`italic`/`strike`/`bulletList`/`orderedList`/`blockquote`/
  `undo`/`redo`/`image` — по-английски (исторический артефакт разных сессий); английские значения
  словаря выровнены под этот же список кнопок.

## [2.32.1] - 2026-09-27

### Изменено

- Словарь встроенных строк выбора (`formSelection.*`, `resolveSelectionString`, `useSelectionString`) перенесён в
  `@letar/forms-react` — его делит с shadcn-скином; `selection-field-strings.ts` стал реэкспортом. Поведение Chakra-полей
  не изменилось. Требует `@letar/forms-react` ≥ 0.20.0.

## [2.32.0] - 2026-09-27

### Исправлено

- Зависимое поле (`dependsOn`): подсказка «Сначала выберите «…»» и объявление очистки называют родителя его видимой
  подписью (`label`), потом `ui.title` схемы, потом именем поля — раньше при пустом `ui.title` в подсказке стояло имя
  пути (`countryId`). Требует `@letar/forms-react` ≥ 0.19.0.

## [2.31.0] - 2026-09-27

### Добавлено

- `description` у опции `Listbox`: вторая строка под подписью пункта (сосед `ItemText`, как у `Select`/`Combobox`).

## [2.30.0] - 2026-09-27

### Добавлено

- **Вторая строка опции — `description` у `Select` и `Combobox`.** Рисуется под подписью только в выпадающем списке;
  в триггере и в поле после выбора остаётся подпись. Для `Combobox` с `useQuery` — `getDescription={(item) => …}`.
  Строковое описание ищет локальный поиск (`Select` — `searchable`, статичный `Combobox`); `searchInDescription={false}`
  оставляет поиск только по тексту. Со своим `renderOption` пункт рисует приложение.
- **`form.relation.descriptionField` из схемы.** `Form.AutoFields`/`SchemaFieldWithRelations` берут вторую строку
  из записи справочника (`option.data[descriptionField]`); `descriptionField` в `RelationConfig` сильнее.
  `relationMeta({ descriptionField })` — то же из TS-схемы. Пример — `docs/fields.md`, «Вторая строка опции».
- Типы `DescribedOptionFlag`, `SelectFieldOption` и `ComboboxFieldOption` получили `description`.

## [2.29.0] - 2026-09-27

### Добавлено

- `getOptionText(option)` — публичный экспорт из `@letar/forms` (раньше был только в `@letar/forms-core/uikit`). Строка
  для окна правки в `onUpdate`, где `option.label` — `ReactNode`: `textValue`, иначе строковая или числовая подпись,
  иначе `String(value)`. Пример — `docs/fields.md`, раздел «Правка записи из поля».

### Исправлено

- `FileUploadFieldProps` (Chakra) получил проп `placeholder`: компонент его читал (`variant="input"`), но в типе его не было, и `<Form.Field.FileUpload placeholder=…>` не проходил typecheck.

## [2.28.0] - 2026-09-27

### Изменения поведения

- **Очистка `Field.Select` и `Field.Combobox` пишет `null`, если схема поля nullable** (`.nullable()`, в том числе
  `.nullable().optional()` и `.nullable().or(z.literal(''))`), — и собственной кнопкой очистки, и автоочисткой
  зависимого поля. Раньше писалась пустая строка (у числового Select — `0`). Что это меняет для потребителей:
  - значение поля после очистки — `null`, а не `''`/`0`: код, который в `onChange`/`Form.Watch`/`onSubmit`
    сравнивает с `''` или проверяет `=== 0`, надо перевести на `== null`/`!value`;
  - на сервере внешний ключ теперь получает `null` (раньше `''` не проходил как id) — это и есть цель изменения;
  - у формы без `schema` и у не-nullable полей (включая одиночный `.optional()`) ничего не меняется: `''`, у числового
    Select `0`.
- `Field.Select`: кнопка очистки не показывается у заблокированного (`disabled`) и `readOnly` поля — раньше
  показывалась (только shadcn-скин, см. его CHANGELOG).

### Fixed

- `Field.CascadingSelect` (`@deprecated`): умолчание `initialOptions = []` создавало новый массив на каждом рендере и
  перезапускало загрузку при любой перерисовке внешнего компонента; теперь общая константа. Свой `initialOptions`
  inline-массивом по-прежнему перезапускает запрос — выноси его за компонент.

### Added

- `resolveEmptyValue(schema, path, valueType)` и `nullable` в `getFieldMeta` — в `@letar/forms-core/schema`.

## [2.27.0] - 2026-09-27

### Added

- **Зависимые (каскадные) селекты — этап З.** `dependsOn` (строка или массив имён, ведущий `/` — от корня формы),
  `depsReady`, `clearOnParentChange`, `disableWhenParentEmpty`, `placeholderWhenDisabled` у обычных
  `Form.Field.Select` и `Form.Field.Combobox`. Значения родителей приходят как `deps` в `loadOptions`, `loadSelected`,
  `useQuery(search, deps)`, `useSelected(value, deps)`, `useOptions(deps)`, `options(deps)`, `onCreate`, `onUpdate`
  и `onSettleError`. Дочернее поле очищается только по **правке** родителя (выбор, `handleChange`, `setFieldValue`);
  гидратация, `reset(values)`, `UrlSync`, `useUrlPrefill` и восстановление черновика ничего не очищают. Пока родители не
  готовы, поле заблокировано с видимой подсказкой (`aria-describedby`), запрос не уходит; очистка объявляется
  вежливой live-областью. Смена родителя отменяет запрос прежнего и скрывает его опции.
- `useFieldDeps`, тип `FieldDeps`, `dependents.suppress(fn)` в `useDeclarativeForm()` — записать родителя и ребёнка
  разом без очистки.
- Корень формы (`Form`, `Form` с `api`) ведёт реестр зависимостей и form-level листенер; строки `Form.Group.List`
  наследуют реестр.

### Changed

- `Form.Field.Combobox`: внешняя смена значения (восстановление черновика, `reset`, `setFieldValue`) обновляет
  подпись в поле ввода; раньше подпись выставлялась один раз при монтировании.

### Deprecated

- `Form.Field.CascadingSelect` — `@deprecated`, поведение не менялось. Для новых форм — `dependsOn` у
  `Field.Select`/`Field.Combobox`.

### Изменения поведения

- Очистка зависимого поля пишет пустое значение поля (`''`), как его кнопка очистки; для nullable-схемы `null` —
  в очереди (`PLAN.md` §14, вопрос 50).

## [2.26.0] - 2026-09-26

### Added

- **Автоподбор компонента реестра по имени модели/enum** (этап Ж): поле с подсказкой `ui.registryName` (её пишет
  `@letar/zenstack-form-plugin` ≥ 4.3.0 для FK и enum-полей) рисуется компонентом `Select.<Имя>` из реестра
  `createForm`, если он зарегистрирован; иначе — как раньше, без ошибки и предупреждения. Работает в
  `Form.AutoFields` и `Form.Field.Auto`. Подбираются только `Select.*`.
- `FormRegistryUnregistered<typeof AppForm, FormSelectCandidate>` — кандидаты автоподбора без компонента (справка для
  ревью, в `FormRegistryCheck` не входят).

### Изменения поведения

- После обновления `forms` **и перегенерации схем** существующий `Select.X` в реестре, имя которого совпало с моделью
  или enum FK/enum-поля автоформы, рисуется вместо базового поля. Отказ — любой `form.fieldType` на поле.
  Без перегенерации ничего не меняется (подсказки в сгенерированной схеме нет).

## [2.25.0] - 2026-09-26

### Added

- **Ключ реестра `createForm` в схеме** (этап Е): `@meta("form.fieldType", "Select.WorkCategory")` — `Form.AutoFields` и
  `Form.Field.Auto` рисуют компонент из `extraSelects`/`lazySelects`/`extraComboboxes`/`lazyComboboxes`/`extraListboxes`
  инстанса. Грамматика `^(Select|Combobox|Listbox)\.[A-Z][A-Za-z0-9]*$`; `form.props.*` доходят до компонента.
  Ключи выпускает `@letar/zenstack-form-plugin` 4.2.0 (`form-registry-keys.ts`).
- `createForm` — generic: ключи реестра выводятся из `extra*`/`lazy*`; `FormRegistryCheck<typeof AppForm,
  FormSelectKey, FormComboboxKey>` роняет typecheck на незарегистрированном ключе; `useFormRegistry()`.
- `RegistryField`, `FormRegistryContext` (экспорт из `@letar/forms`).

### Изменения поведения

- Неизвестный `fieldType` в схеме: в dev/test — `console.warn` (вместо тихого текстового поля). Неизвестный ключ
  реестра: dev/test — исключение со списком доступных ключей, production — один `console.error` на ключ и базовый
  `Select`. Ключ и `form.relation.*` на одном поле — побеждает ключ (dev-предупреждение).
- Ключи реестра требуют `@letar/forms` ≥ 2.25.0: со старой версией они молча рисуются текстовым полем.

## [2.24.0] - 2026-09-26

### Added

- **Оптимистичный режим `Form.Field.Select` и `Form.Field.Combobox`** (тред `forms-select-render-onupdate`, этап Д):
  второй аргумент `onCreate(search, ctx)` / `onUpdate(option, ctx)` — `ctx.optimistic({ label, value?, data? })`.
  Вызов сообщает «окно приложения закрыто, действие ушло на сервер»: поле сразу показывает и выбирает новую запись
  (приглушена, спиннер, `aria-busy`), освобождает `pending` и ждёт подтверждения. Временный id в значение формы не
  попадает. Резолв с записью — подтверждение (замена на настоящую), `null`/reject/тайм-аут — откат и сообщение.
- **`onSettleError(info)`** и **`settleTimeout`** (30 с) у обоих полей: причина (`rejected` / `declined` / `timeout`),
  превью и ошибка. Без `onSettleError` поле показывает своё сообщение под собой (`role="status"`, ключ i18n
  `formSelection.settleError`).
- **`pending` у опций** (`option.pending`, `getPending` у Combobox с `useQuery`): запись ещё не подтверждена сервером —
  видна, приглушена, не выбирается и не правится. Пока собственный оптимистичный `create` поля в полёте, `pending`-опции
  приложения скрыты (это почти всегда та же запись).
- **Реестр ожидания формы**: `submit()` в контексте формы, `useFormPendingRegistry`/`useFormPendingSnapshot`/
  `useFormSubmit`. `Form.Button.Submit` показывает загрузку, пока отправка ждёт подтверждений; `DirtyGuard` считает
  ожидающее действие несохранёнными изменениями.

### Изменения поведения

- **Отправка формы ждёт подтверждения оптимистичных действий.** Пока действие ждёт сервера, `handleSubmit` откладывается
  до его завершения; отказ отменяет отправку. Форма без оптимистичных действий ведёт себя как раньше (реестр пуст —
  `handleSubmit()` в том же тике).
- **Обработчики `onCreate`/`onUpdate` получают второй аргумент.** Обработчики, ждущие ровно один аргумент, работают как
  раньше; тесты приложений с точной проверкой `toHaveBeenCalledWith(search)` нужно дополнить вторым аргументом
  (`expect.anything()`).
- Прямой вызов `form.handleSubmit()` в обход `submit()` при ожидающем действии даёт dev-предупреждение.

## [2.23.0] - 2026-09-26

### Added

- **Промис-путь у `Form.Field.Combobox`** (тред `forms-select-render-onupdate`, этап Г): `loadOptions(search, { signal })`
  вместо хука `useQuery` — server action, `fetch`, SDK. Запрос уходит через `debounce` после `minChars` (`minChars: 0` —
  с пустой строкой при первом открытии списка), новый запрос отменяет прошлый, применяется только последний, прошлая
  выдача остаётся на экране со спиннером. При ошибке — сообщение и «Повторить» (Enter в поле — тоже), автоповторов нет;
  `onLoadError` — для лога. После подтверждённого `onCreate`/`onUpdate` текущий поиск запрашивается заново.
- **`loadSelected(value, { signal })`** — пара `useSelected` для промис-пути: запись текущего значения, которой нет в
  выдаче (подпись в поле, `data` для карандаша/F2). `initialLabel` сильнее; кэш на экземпляр поля, сбрасывается после
  `onUpdate` этой записи.
- **`loading` у статичных `options` Combobox**: спиннер в поле и «Loading...» в пустом списке, пока справочник грузится.
- **Ровно один источник опций в типах** — `ComboboxFieldProps` = общие пропсы & (`options` | `useQuery` | `loadOptions`);
  второй источник рядом — ошибка TS (`?: never`), в dev при обходе через `any` — одно предупреждение в консоль.
- **Пакет [`@letar/forms-query`](../forms-query/README.md)** — TanStack Query для Select/Combobox (`fromSearchQuery`,
  `fromSelectedQuery`, `useQueryOptions`, `useLoaderQuery`, `useInvalidateAfter`, `/zenstack`). Ядро форм от TanStack
  Query по-прежнему не зависит.

### Fixed

- Combobox со статичными `options`, пришедшими позже монтирования, показывает подпись выбранного значения.

## [2.22.0] - 2026-09-26

### Added

- **`loading` у `Form.Field.Select`** (тред `forms-select-render-onupdate`, этап Б/В): спиннер в поле, «Загрузка…» в
  пустом списке и, пока у выбранного значения нет опции, в кнопке вместо placeholder.
- **`useSelected` у `Form.Field.Combobox`**: догрузка записи текущего значения по id (хук, например `useFindUnique*`).
  Даёт подпись в инпуте без `initialLabel` (тот сильнее), `data` для карандаша/F2 и `onUpdate`; в список выдачи запись
  не попадает.
- **`RelationFieldProvider`**: запись справочника целиком — в `option.data`; `RelationConfig.fieldProps` — общие
  пропсы полей модели (собственные `fieldProps` поля сильнее). С `fieldType: 'combobox'` опции провайдера становятся
  статичными `options` Combobox; служебный ключ `relation` в поле больше не передаётся.
- Демо `/zenstack-option-demo` (`form-develop-app`) на настоящих хуках ZenStack + e2e.

### Fixed

- `Combobox` со статичными `options`, пришедшими после монтирования (справочник загрузился позже значения): подпись
  выбранного значения появляется, когда опция пришла (раньше инициализация закрывалась на первом рендере).

## [2.21.0] - 2026-09-26

### Added

- **Поиск внутри Select** (тред `forms-select-render-onupdate`, этап В). Проп `searchable`: `'auto'` (по умолчанию) —
  поле поиска в открытом списке появляется с 10-й опции, `false` — выключить, `true` — всегда, объект
  `{ threshold, placeholder, emptyMessage, filter }` — `'auto'` со своими настройками. Ищет по тексту опции без
  регистра и диакритики, `ё` ≡ `е`, и с учётом раскладки: «ghbdtn» находит «Привет». Выбранное значение остаётся в
  кнопке, пока список отфильтрован; первая подходящая опция подсвечена (Enter выбирает её); закрытие сбрасывает поиск.
  Смена числа опций 9↔10 в рантайме не перемонтирует поле. `renderEmpty({ search })` — своё «ничего не найдено»;
  `onCreate(search)` получает текст поиска, пункт «+ Добавить "…"» идёт после фильтра. i18n-ключи
  `formSelection.search.placeholder`, `formSelection.search.aria`. Типы `SelectSearchable`, `SelectSearchSettings`.
- **`Form.Field.Combobox`: статичные опции ищутся с учётом раскладки** («ghbdtn» → «Привет»; латинская опция —
  по латинскому запросу).

### Изменения поведения

- ⚠️ У `Form.Field.Select` с 10+ опциями в выпадающем списке появляется поле поиска с автофокусом (на устройствах с
  `pointer: coarse` фокус в поле не переходит). Печать после открытия фильтрует список, а не прыгает typeahead-ом.
  Выключается `searchable={false}`. У открытого списка Content получает роль `dialog`, а `listbox` — это `Select.List`;
  `getByRole('listbox')`/`getByRole('option')` в e2e находят то же.

## [2.20.0] - 2026-09-26

### Added

- **Правка записи из поля Select/Combobox** (тред `forms-select-render-onupdate`, этап Б). Проп
  `onUpdate(option) → Promise<{ label, value, data? } | null>`: карандаш у каждого пункта и у выбранного
  значения (соседом триггера, не внутри `<button>`); `editable: false` у опции (у Combobox с `useQuery` —
  `getEditable`) прячет карандаш. Тот же `value` — правка подписи (форма не dirty), другой — замена записи,
  выбранное переезжает. Правка накладывается на `options` приложения, пока оно не перезапросит список.
  F2 (Fn+F2) на подсвеченном пункте и на значении. Слоты `Form.Field.Select.EditButton`/`.CreateButton`
  (и то же у Combobox) — для своего `renderOption`/`listFooter`; принимают `asChild`. Проп `createItem={false}`
  убирает служебный пункт «+ Добавить…», `listFooter` — свой низ списка. У Combobox: `renderEmpty` — пустой
  результат = сообщение + пункт «+ Добавить "…"». Единый конвейер `onCreate`/`onUpdate` (`pending`,
  закрытие списка, возврат фокуса на триггер). i18n-ключи `formSelection.editOption`, `formSelection.editHotkeyHint`.
  Типы `EditableOptionFlag`, `SelectionSlotComponents`.

### Fixed

- Типы: `Form.Field.Select` в `createForm()`/`Form` объявлен generic — `TData` выводится из `options`
  (в 2.19.0 `option.data` в `renderOption` оставалась `unknown`).
- ⚠️ Со своим `renderOption` карандаш по умолчанию не рисуется — ставьте `<Form.Field.Select.EditButton />` сами.

## [2.19.0] - 2026-09-26

### Added

- **Свой рендер опций Select/Combobox** (тред `forms-select-render-onupdate`, этап А). У опции —
  `textValue` и типизированное `data` (`TData` выводится из `options`); у `Form.Field.Select` —
  `renderOption(option, { selected, disabled })` и `renderValue(option)`; у `Form.Field.Combobox` —
  `renderOption` и `getTextValue` (`option.data` = элемент `useQuery`). `onCreate` может вернуть `data`.
  Служебный пункт «+ Добавить…» через `renderOption` не проходит. Типы `OptionRenderState`,
  `SelectFieldOption`, `ComboboxFieldOption`.
- Dev-предупреждение (один раз на поле): у опции нестроковый `label` без `textValue`.

### Changed

- ⚠️ **Изменение поведения.** Нестроковый `label` больше не сплющивается в строку: пункт Select
  рисует узел, подпись в триггере — `textValue` (иначе `value`). Раньше пункты с узлом в `label`
  показывали `value`. Строковые `label` работают как раньше.
- `FieldSelect`/`FieldCombobox` — generic-сигнатуры `<TData>`; коллекция Chakra строится по `getOptionText`.

## [2.18.0] - 2026-09-26

### Added

- **`dirtyGuard` — защита от потери данных по умолчанию** (приложение-потребитель). Опция `createForm({ dirtyGuard: true | { …тексты } })` включает
  `Form.DirtyGuard` автоматически на всех формах инстанса; проп `dirtyGuard` на форме перебивает её
  (`false` — выключить логин/фильтры, `true`/объект — включить точечно). Умолчание — выключено.
  Ручной `<Form.DirtyGuard />` при включённой автозащите не даёт дубля окна и `beforeunload`
  (автоматическая уступает ему); `dirtyGuard={false}` ручной компонент не отключает.
- Экспорт `DirtyGuardConfig`, `DirtyGuardOptions`, `resolveDirtyGuardConfig`.

## [2.17.1] - 2026-09-24

### Added

- **i18n для `Form.DirtyGuard`** (приложение-потребитель). Тексты окна и
  `beforeunload` (`dialogTitle`, `dialogDescription`, `confirmText`, `cancelText`, `message`) резолвятся
  через общую лестницу `resolveStaticFormText`: проп → перевод приложения по ключу
  `formDirtyGuard.<проп>` → встроенный словарь ru/en по `locale` → английский без провайдера. Обёртка с
  русскими пропсами больше не нужна; пропсы остаются переопределением.

### Fixed

- Тип `Form.DirtyGuard` базового `Form` не знал про `dialogTitle`/`dialogDescription`/`confirmText`/
  `cancelText` (в `createForm()` они были) — теперь оба типа берутся из `DirtyGuardProps`.

### Docs

- `docs/form-level.md`: раздел `Form.DirtyGuard` с таблицей пропсов и ограничениями (программный
  `router.push` и «Назад» не ловятся — причины и обход).
- `docs/fields.md`: обёртка над Select/Combobox должна пробрасывать `onCreate`/`createLabel`.

## [2.17.0] - 2026-09-24

### Added

- **`onCreate` у `Form.Field.Select` и `Form.Field.Combobox` — создать запись справочника, не уходя
  из формы** (приложение-потребитель). В конец списка добавляется пункт
  «+ Добавить…» (Combobox: «+ Добавить "<текст поиска>"», только когда точного совпадения нет).
  Приложение открывает своё окно создания и возвращает `{ label, value }` — опция добавляется и
  выбирается — или `null` (ничего не меняется). Служебный пункт в данные формы не попадает,
  повторный выбор до завершения игнорируется, ошибки `onCreate` не глотаются. Опция приложения
  с тем же значением побеждает созданную — дубля нет. Глагол — проп `createLabel` или ключ
  `formSelection.createOption`. Контракт — `@letar/forms-core/uikit` 0.15.0.

## [2.16.13] - 2026-09-24

### Fixed

- **Устаревший черновик `persistence` оставался в `localStorage`, когда значения формы вернулись
  к исходным, и форма предлагала «Восстановить сохранённые данные?» на данных, равных исходным**
  (приложение-потребитель). Сценарий: правка → черновик записан → сабмит
  упал с серверной ошибкой (черновик остаётся правильно) → поле возвращено как было →
  перемонтирование формы → ложное окно. Две причины, обе закрыты в `useFormFeatures`:
  1. при равенстве значений исходным запись пропускалась (`return`), но ранее записанный
     черновик не удалялся — теперь удаляется (если он есть, принят пользователем и не в процессе
     восстановления; пока открыто окно восстановления, шум стора черновик не трогает);
  2. при монтировании черновик, равный исходным значениям, не сравнивался с ними — теперь
     удаляется молча, окно не открывается.
     Для сравнения baseline, живые значения и загруженный черновик приводятся к одному виду
     (`toSnapshot`: без `sensitivePaths` и без `excludeFields`), иначе при заданных `excludeFields`
     черновик никогда не совпал бы со значениями формы. Тесты —
     `use-form-features-stale-draft.spec.tsx` (4 из 6 красные до фикса).

## [2.16.12] - 2026-09-23

### Fixed

- **`Field.Select` (Chakra-скин) не показывал выбранную опцию с пустым значением** — фильтр с
  первой опцией `{ value: '', label: 'Все категории' }` при значении `''` рисовал пустой
  триггер. Адаптер превращал `''` в «ничего не выбрано» (`value ? [value] : []`). Теперь `''`
  считается выбранным значением, если такая опция есть в списке, и пустым — если нет (прежнее
  поведение с `placeholder` сохранено). Тест — `field-select.spec.tsx`.

## [2.16.11] - 2026-09-23

### Fixed

- **`Form.When` внутри `Form.Steps` терял скрытое условием required-поле из `hiddenFields`,
  и `validateCurrentStep` продолжал требовать его на кнопке «Далее», хотя пользователь его не
  видел** — расследование началось с гипотезы о том же классе бага, что в 2.16.9 (кастомный
  nullary-компонент, `extractFieldNames` не видит поля внутри `<CompanyFields />`). Гипотеза не
  подтвердилась юнит-тестом: пока поле скрыто, оно просто не смонтировано, `FormStepsStep` не
  включает его в `stepInfo.fieldNames` вовсе (see 2.16.9's `FormStepsFieldRegistryContext`) —
  этот путь уже работал. Реальный баг оказался в СОСЕДНЕМ, более распространённом сценарии —
  ПРЯМОЕ поле внутри `Form.When` (`<Form.When ...><Form.Field.String name="companyName" />
  </Form.When>`, без обёртки в компонент): `extractFieldNames` на уровне `Form.Steps.Step`
  статически видит такое поле независимо от видимости, поэтому единственное, что должно
  исключать его из валидации, — `hiddenFields`, управляемый эффектом `FormWhenContent`
  (`form-when.tsx`). Корень: `fieldNames` пересчитывался в НОВЫЙ массив на каждый посторонний
  ре-рендер (`children` — нестабильная JSX-ссылка), а `stepsContext` (значение
  `useContext(FormStepsContext)`) тоже меняет ссылку, пока регистрируются соседние
  `Form.Steps.Step` — эффект с обоими в зависимостях перезапускался на каждое такое чужое
  срабатывание, и его cleanup-функция безусловно вызывала `showFieldsForValidation` при
  `!shouldRender`, "рассекречивая" уже скрытое поле; асимметрия `isFirstMount`/`prevShouldRender`
  не давала повторно скрыть его на следующем проходе эффекта. Итог — `hiddenFields` пустел уже
  после первого постороннего ре-рендера. Фикс — стабилизация `fieldNames` по содержимому (тот же
  приём, что `fieldNamesRef` в `form-steps-step.tsx`) плюс переход с cleanup-based "отмены" на
  идемпотентную синхронизацию через `isHiddenRef`; восстановление hidden-состояния на настоящий
  unmount вынесено в отдельный эффект с пустым массивом зависимостей. ⚠️ Финальный сабмит формы
  по-прежнему валидируется по ПОЛНОЙ
  Zod-схеме независимо от `hiddenFields` (`hiddenFields` влияет только на `validateCurrentStep`,
  навигацию между шагами) — это осознанный контракт, не задетый этим фиксом: если поле может
  остаться скрытым до конца визарда, делайте его `.optional()`/условно обязательным в самой
  схеме (`.superRefine()`), а не полагайтесь на то, что `Form.When` ослабит required. Юнит-тесты —
  `form-when.spec.tsx` (5 новых кейсов: скрытое/видимое поле, с обёрткой и без, плюс тест,
  фиксирующий текущий контракт финального сабмита).

## [2.16.10] - 2026-09-23

### Fixed

- **`usePostSubmitResetGuard` не ловил откат значений на re-render со стабильным `initialValue`**
  (например вызванный `clearSavedData()`'ов `setState` внутри `useFormPersistence`) — открытый
  вопрос от 2.16.8, задокументированный в `letar-forms-post-submit-reset-stale-initialvalue.md`.
  Корень: `form.reset(dataToSubmit)` без опций перезаписывает `this.options.defaultValues`
  (`@tanstack/form-core`) на `dataToSubmit` — на КАЖДОМ следующем рендере TanStack Form
  сравнивает текущий проп `initialValue` с этим перезаписанным значением, а не с прошлым
  рендером React, и при расхождении тихо откатывает `state.values`, пока форма не touched. Фикс —
  `form.reset(dataToSubmit, { keepDefaultValues: true })` в `commitPostSubmitReset`: снимает
  dirty-состояние, не трогая `this.options.defaultValues` — рассинхрон с пропом `initialValue`
  никогда не возникает, откату неоткуда взяться. Корректирующий `useEffect` в
  `usePostSubmitResetGuard` оставлен как защита от края (эффект переведён с зависимости от смены
  ссылки `initialValue` на перепроверку на каждом рендере). Новый интеграционный тест на реальном
  `<Form>` — `post-submit-reset-persistence-stable-initialvalue.spec.tsx`.

## [2.16.9] - 2026-09-23

### Fixed

- **`Form.Steps.Navigation` пропускала «Далее» без валидации, если поля шага были вынесены в
  отдельный компонент** (`function BasicFields() { return <Form.Field.String name="name" /> }`,
  затем `<Form.Steps.Step><BasicFields /></Form.Steps.Step>`) — этот паттерн используют все
  wizard-формы приложения-потребителя (дом, работа, материал, программа финансирования) и onboarding
  другого приложения-потребителя. `FormStepsStep` вычислял `fieldNames` шага статическим обходом JSX
  `children` (`extractFieldNames`), который не разворачивает кастомные компоненты без их
  вызова — `fieldNames` шага оказывался пустым, и `validateCurrentStep`
  (`@letar/forms-react`) считал шаг непроверяемым, пропуская переход без единой ошибки даже
  при пустых required-полях. Воспроизведено вживую в приложении-потребителе: «Дома» → «Добавить дом» →
  клик «Далее» на пустых «Название»/«Slug» переводил на шаг «Классификация» без ошибок.
  Добавлена динамическая регистрация полей через `FormStepsFieldRegistryContext`
  (`@letar/forms-react` 0.11.2) — каждое смонтированное поле сообщает свой `fullPath`
  напрямую, `FormStepsStep` объединяет эти пути со статическим списком
  (`mergeFieldNames`). Юнит-тест — `form-steps.spec.tsx`.

## [2.16.8] - 2026-09-23

### Fixed

- **Черновик persistence воскресал сразу после успешного сабмита** — `handleSubmit()` чистил
  черновик (`clearSavedData()`), но библиотека сама следом вызывает `form.reset(dataToSubmit)`
  (`usePostSubmitResetGuard`). Уведомление стора от этого `reset()` не совпадало с
  baseline-снимком, взятым один раз при монтировании (`subscribeToFormChanges`), guard
  пропускал его как «настоящую правку» и debounced-запись писала только что отправленные
  данные обратно в тот же localStorage-ключ. Если форма не размонтировалась сразу после сабмита
  (незавершённая навигация) — при следующем открытии показывался ложный диалог восстановления
  на данных, которые уже сохранены на сервере. Добавлен `updateBaselineAfterClear()` в
  `use-form-features.ts` — обновляет baseline сразу после `clearSavedData()`.

## [2.16.7] - 2026-09-23

### Fixed

- **`Field.Percentage`/`Field.Currency` не давали отключить `clampValueOnBlur`** —
  `NumberInput.Root` получал булев проп жёстко (`clampValueOnBlur` без значения, то есть всегда
  `true`), в отличие от `Field.NumberInput`, где `componentProps.clampValueOnBlur ?? true` уже
  позволял потребителю переопределить дефолт. С зажатым min/max поле нельзя было очистить через
  blur без стороннего workaround (`setFieldValue(name, undefined)` в обход blur) — найдено в
  приложения-потребителя при работе с материалами (поле процента/цены, которое должно уметь оставаться
  пустым). Добавлен проп `clampValueOnBlur?: boolean` (default `true`, обратной совместимости не
  нарушает) в `PercentageFieldProps`/`CurrencyFieldProps`, оба поля теперь читают
  `componentProps.clampValueOnBlur ?? true` тем же способом, что `Field.NumberInput`.

## [2.16.6] - 2026-09-22

### Fixed

- **Оставшиеся жёстко зашитые по-английски дефолты `placeholder` в семи специализированных
  полях** — тот же класс проблемы, что и у Combobox/Autocomplete в 2.16.4, но за пределами
  `form-fields/selection/`: `Field.Address` (`'Start typing address...'`), `Field.City`
  (`'Enter city'`), `Field.Signature` (`'Sign here'`), `Field.Editable` (`'Click to edit'`),
  `Field.PasswordStrength` (`'Enter password'`), `Field.RichText` (`'Start typing...'`) и
  единственный формат `Field.Duration` (`format="minutes"`, юнит-подпись `'min'`). Приоритет
  сохранён: явный проп `placeholder` или `resolved.placeholder` из schema meta остаются сильнее
  — новый резолвер вызывается только когда ни то ни другое не задано.
  Новый общий словарь — `field-default-strings.ts` (`form-fields/base/`, ключи
  `formField.<field>.placeholder`) поверх той же лестницы `resolveStaticFormText`
  (`@letar/forms-core/i18n`), что уже используют `selection-field-strings.ts`/`min-chars-hint.ts`/
  заголовок `Form.Errors` — отдельный файл, не расширение `selection-field-strings.ts`: эти поля
  не относятся к Combobox/Autocomplete и не разделяют с ними родителя.
  `Field.Address`/`Field.City`/`Field.Signature`/`Field.PasswordStrength` уже вызывали
  `useFieldState`, хук резолва добавлен туда же (правило то же, что у `useMinCharsHint`/
  `useSelectionString` — вызывать до `render`, не внутри него). `Field.Editable`/`Field.Duration`
  своего `useFieldState` не имели — заведён с нуля. `Field.RichText` — исключение: обычный
  компонент, минующий `createField`/render-колбэк, поэтому хук вызван прямо в его теле.
  Покрыт `field-default-strings.spec.ts` по образцу `selection-field-strings.spec.ts`.

## [2.16.5] - 2026-09-22

### Changed

- **Сведена в один резолвер лестница «перевод приложения → встроенный словарь по locale →
  английский/дефолт из пропов»**, которая была написана в библиотеке независимо трижды (заголовок
  `Form.Errors`, подсказка `minChars` из 2.16.3, тексты диалога `form-persistence`) и каждый раз
  чуть иначе — например, `form-persistence` не проверял `i18n.enabled` перед вызовом `t()`
  (безвредно: при выключенном `i18n` `t` — функция-тождество, значит `resolveTranslation` и так
  отбраковывает результат по `result === key`, но лестница дублировалась текстуально).
  Общий примитив — `resolveStaticFormText` (`@letar/forms-core/i18n`, рядом с `resolveTranslation`
  — framework-free, без React-зависимостей): принимает контекст `useFormI18n()`, ключ перевода,
  колбэк `resolveBuiltin(locale)` за встроенным дефолтом (словарь ru/en с плюрализацией — как у
  `minCharsHint`, либо просто fallback-текст из пропов без своего словаря — как у
  `form-persistence`) и опциональные `params` для интерполяции.
  Поведение всех трёх мест сохранено бит-в-бит, включая контракт «без `FormI18nProvider` в дереве
  — английский/дефолт из пропов, это не ошибка конфигурации»
  (`.claude/docs/letar-forms-missing-i18nprovider-english-hints.md`). Новый резолвер сразу же
  использован и в параллельно готовившейся локализации дефолтов `placeholder`/`loadingMessage`/
  `emptyMessage` Combobox/Autocomplete (`selection-field-strings.ts`, см. 2.16.4) — четвёртой
  независимой копии лестницы не появилось.
  Покрыт `resolve-static-text.spec.ts` в `@letar/forms-core`; существующие
  `min-chars-hint.spec.ts` и `form-errors.spec.tsx` остались зелёными без правок ожиданий.

## [2.16.4] - 2026-09-22

### Fixed

- **Дефолты `placeholder`/`loadingMessage`/`emptyMessage` в `Form.Field.Combobox` /
  `Form.Field.Autocomplete` были жёстко зашиты по-английски** (`'Search...'`, `'Start typing...'`,
  `'Loading...'`, `'Nothing found'`, `'No suggestions'`) — тот же класс проблемы, что и у подсказки
  `minChars` в 2.16.3, только для дефолтов, переопределяемых пропами. Приоритет сохранён: явный
  проп (`placeholder`/`loadingMessage`/`emptyMessage`) или `placeholder` из schema meta
  (`resolved.placeholder`, уже проходит через `useResolvedFieldProps`) остаются сильнее — резолвер
  вступает только когда ни то ни другое не задано. Порядок дефолта: перевод приложения по ключу
  (`formSelection.combobox.*`/`formSelection.autocomplete.*`, если `FormI18nProvider` получил `t`)
  → встроенный словарь ru/en по `locale` → английский текст. Без `FormI18nProvider` в дереве —
  английский, как раньше.
  Резолвер — `declarative/form-fields/selection/selection-field-strings.ts`
  (`resolveSelectionString` + хук `useSelectionString`), построен на общей лестнице
  `resolveStaticFormText` (`@letar/forms-core/i18n`), покрыт `selection-field-strings.spec.ts`.

## [2.16.3] - 2026-09-22

### Fixed

- **Подсказка о минимальной длине запроса в `Form.Field.Combobox` / `Form.Field.Autocomplete`
  была жёстко зашита по-английски** (найдено в русском интерфейсе приложения: сотрудник не понял,
  почему список поставщиков пуст, — под полем стояло `Enter at least 1 characters`). Текст пустого
  состояния больше не литерал в JSX, а резолвится как заголовок `Form.Errors`: перевод приложения
  по ключу `formSelection.minCharsHint` (параметр интерполяции `minChars`, если `FormI18nProvider`
  получил `t`) → встроенный словарь ru/en по `locale` → английский текст. Без `FormI18nProvider`
  в дереве поведение прежнее — английский, провайдер остаётся опциональным.
  Существительное склоняется через `Intl.PluralRules` теми же формами, что у constraint hints
  («Введите минимум 1 символ» / «2 символа» / «5 символов», `Enter at least 1 character`) —
  прежний литерал давал `1 characters` на дефолтном `minChars: 1`.
  Резолвер вынесен в `declarative/form-fields/selection/min-chars-hint.ts`
  (`resolveMinCharsHint` + хук `useMinCharsHint`), покрыт `min-chars-hint.spec.ts`.

## [2.16.2] - 2026-09-22

### Changed

- **Внутренний рефакторинг: дедуп `extractFieldNames`** — рекурсивный обход `children` для сбора
  имён полей (namespace через `Form.Group`, пропуск рекурсии в `Form.Group.List`) был byte-for-byte
  продублирован в `form-when.tsx` и `form-steps/form-steps-step.tsx`. Вынесен в общий
  `declarative/extract-field-names.ts`, оба места импортируют его. Чисто внутреннее изменение, без
  изменения публичного API и поведения, покрыто существующими тестами `src/lib/declarative`.

## [2.16.1] - 2026-09-22

### Changed

- **Внутренний рефакторинг `form-steps.tsx`** — `countDeclaredSteps`, `hasCompletedContentChild`
  и `assignDeclaredIndices` (три отдельные рекурсии по дереву `children` с одинаковой формой
  обхода) сведены к общему `walkStepsTree(children, visitor)`. Чисто внутреннее изменение, без
  изменения публичного API и поведения — оба документированных инварианта (синхронный `count` на
  первом рендере, отсутствие вспышки пустого контента до прохода эффектов) сохранены бит-в-бит,
  покрыто существующими тестами `form-steps.spec.tsx` и e2e `steps-demo.spec.ts`.

## [2.16.0] - 2026-09-22

### Fixed

- **`Form.Steps.CompletedContent` был недостижим обычной навигацией** (#1922, тред
  `form-steps-completed-content-unreachable`): `FormStepsNavigation` на последнем реальном шаге
  всегда рендерила Submit вместо Continue, а `goToNext()` (`@letar/forms-react` 0.11.0) не пускал
  `currentStep` дальше `stepCount - 1` — экран `CompletedContent` был физически недостижим кликами,
  только через `skipToEnd()`. Теперь `Form.Steps` определяет присутствие
  `<Form.Steps.CompletedContent>` в дереве (`hasCompletedContent` в контексте) и меняет поведение
  последнего шага только когда он есть: сначала Continue переводит в состояние "завершено"
  (`isCompleted`), Submit появляется уже там. Формы без `CompletedContent` не меняются — старое
  поведение (Submit сразу на последнем шаге) сохранено бит-в-бит.
- **Расследован (не исправлен, т.к. не был реальным багом) предполагаемый баг `[data-part="trigger"]`**
  из того же треда: на странице `steps-demo` линейная форма рендерится с `linear` → в
  `FormStepsIndicator` `isClickable=false` → `Steps.Trigger` для неё вообще не монтируется. Ручная
  проверка через document-wide `[data-part="trigger"]` молча матчила чужой, нетронутый виджет —
  триггер ВТОРОЙ (non-linear) формы на странице, который естественно не менялся. `[data-part="indicator"]`
  и в Chakra Steps, и в `@zag-js/steps` (единственная версия 1.43.3, дублей нет — `bun why` проверен)
  обновляется корректно и синхронно с `currentStep`; классический паттерн unscoped-локатора,
  описанный в `e2e-testing.md`. Библиотека не менялась, e2e-тест причёсан.

## [2.15.3] - 2026-09-22

### Fixed

- **`Form.Field.FileUpload` (image-варианты `button`/`dropzone`) крашился при выборе файла** —
  `FileImageList` оборачивала превью в обычный `<HStack>` вместо `<FileUpload.ItemGroup>`
  (в отличие от соседнего `FileList`, который делал это правильно). Ark-UI требует контекст
  `FileUploadItemGroupPropsProvider` для рендера `FileUpload.Item` — без него `ContextError`
  ловится `FieldErrorBoundary` и подменяет **всё поле целиком** (включая кнопку/дропзону) на
  fallback. Найдено при работе над `form-develop-app-e2e` (`file-upload-demo.spec.ts`) — баг
  ломал любой `accept="image/*"` upload с уже выбранным файлом, не только демо-страницу.

## [2.15.2] - 2026-09-22

### Fixed

- **`Form.Errors` показывает подпись поля вместо сырого ключа** (#1866): сводка ошибок резолвит `.meta({ ui: { title } })`
  из Zod-схемы, доступной в контексте формы (`schema`-проп `<Form>`), тем же `getFieldMeta`, что
  уже используют колонки таблиц. Без схемы в контексте или без `ui.title` у конкретного поля
  сводка показывает только текст ошибки — сырой технический ключ (`consentAccepted`,
  `email`) больше не примешивается к сообщению вообще, ни в каком виде.

## [2.15.1] - 2026-09-22

### Fixed

- `useFormServerAction.run` сужает тип результата до `Exclude<TData, ActionFailure>` (реализация и
  разбор — в `@letar/forms-react` 0.10.1).

## [2.15.0] - 2026-09-21

### Added

- **Отказ Server Action значением** — реэкспорт из `@letar/forms-core` (реализация и разбор — в его
  CHANGELOG 0.13.0): `actionFailure`, `ActionFailure`, `unwrapActionResult`, `catchActionFailure`,
  `UserFacingError`, `ActionFailureError`, `isActionFailure`, `isDbErrorCode`, `isUniqueViolation`,
  `parseActionFailureError`, `uniqueFieldsFromConstraint` — из `@letar/forms/server-errors` (подпуть
  без React, для Server Action) и, кроме серверных хелперов, из `@letar/forms`.
- `useActionFormErrors` и обновлённый `useFormServerAction` (см. `@letar/forms-react` 0.10.0).
- `docs/server-errors.md`: раздел «Отказ Server Action значением — `ActionFailure`» — почему бросать
  из Server Action нельзя, серверная и клиентская сторона, маркер, какое поле выводится из имени
  ограничения и почему не всегда.

## [2.14.22] - 2026-09-21

### Added

- **`Form.Steps.Navigation` — пропсы отдельных кнопок: `prevProps`, `nextProps`, `submitProps`,
  `skipProps`** (запрос приложения-потребителя). Позволяют
  повесить на кнопки «Назад»/«Далее»/«Отправить»/«Пропустить» `data-*` (например
  `data-assist-id` для подсказок наставника или `data-testid`), `aria-*` и прочие атрибуты Chakra
  `Button`. `data-*` пишется литералом без `as` — тип `FormStepsNavigationButtonProps` содержит
  сигнатуру `data-${string}`. Служебные `onClick`/`disabled`/`loading`/`type` из этих пропсов
  исключены из типа и в рантайме перекрываются собственными: навигацию по шагам через них не
  сломать. «Далее» и «Отправить» — две разные кнопки: `nextProps` не переезжает на последний
  шаг, там действует `submitProps`. Тип `FormStepsNavigationButtonProps` экспортируется.
  Пропсы добавлены и в `@letar/forms-shadcn` 0.38.0, `@letar/forms-vue` 0.16.0,
  `@letar/forms-vue-shadcn` 0.17.0 (у `@letar/forms-angular` компонента шагов нет).

## [2.14.21] - 2026-09-19

### Fixed

- **`useUrlPrefill` — первый клиентский рендер расходился с SSR** (тот же дефект, что был у
  `useFormUrlSync` в 2.14.20). Хук читал `window.location.search` внутри `useMemo`, поэтому
  гидратационный рендер уже видел значения из URL, а SSR — нет. Теперь SSR и первый клиентский
  рендер отдают `{}`, значения из URL применяются `useEffect` после маунта (читается один раз:
  при `cleanUrl` повторное чтение нашло бы уже очищенный адрес). Явный `options.searchParams`
  детерминирован и по-прежнему считается синхронно. Порядок эффектов сохраняет параметры до
  чтения: очистка срабатывает только на рендере, где результат уже применён. Whitelist
  (`fields`), `generatePrefillUrl` и `extractParams` не менялись. Цена — короткая вспышка пустых
  значений на полной навигации. Тесты: `use-url-prefill-hydration.spec.tsx` (SSR + `hydrateRoot`,
  `cleanUrl` true/false, `searchParams`, внутри `<Form>`).

## [2.14.20] - 2026-09-19

### Fixed

- **`useFormUrlSync` — первый клиентский рендер расходился с SSR.** Хук читал
  `window.location.search` синхронно в рендере: SSR отдавал `defaults`, а гидратационный рендер
  уже значения из URL. Результат — recoverable hydration error, а значение Select/Combobox на
  полной навигации (`/page?billable=billable`) «чинилось» лишь отложенным ре-рендером (на prod
  могло не починиться вовсе). Теперь первый рендер всегда отдаёт `defaults`, значения из URL
  применяются `useEffect` после маунта. В state хранятся только переопределения из URL, поэтому
  изменение `defaults` между рендерами по-прежнему подхватывается; без фильтров в URL лишнего
  ре-рендера нет. Цена — короткая (доли кадра) вспышка дефолта на полной навигации. `readUrlValues`
  и `Form.UrlSync` не менялись. Найдено в приложении-потребителе. Разбор —
  `.claude/docs/letar-forms-urlsync-window-read-in-render-hydration.md`.
  Тесты: согласованность с SSR (`renderToString` + `hydrateRoot`), UrlSync не стирает параметр,
  подхват изменённых `defaults`.

## [2.14.19] - 2026-09-15

### Fixed

- **`Field.FileUpload` — дефолтные тексты были захардкожены по-английски.** `dropzoneLabel`
  ("Drag and drop files here"), `buttonText` ("Upload file"), `placeholder` ("Select file(s)")
  и счётчик файлов в `variant="input"` ("N files") не проходили через `FormI18nProvider` (тот
  локализует только сообщения валидации и подписи опций select) и не совпадали с остальным
  RU-first монорепо. Дефолты переведены на русский — единственное место в `form-fields` с
  захардкоженным английским текстом, остальные компоненты уже были на русском. Переопределение
  через явные пропы `dropzoneLabel`/`buttonText`/`resolved.placeholder` работает как раньше.
  Найдено в приложении-потребителе (кнопка «Upload file» в русской форме).

## [2.14.18] - 2026-09-15

### Fixed

- **`Form.Field.Auto` с `meta.ui.fieldType` терял произвольные props (напр. `onComplete` у
  PinInput).** Ветка рендера через `renderFieldByType` передавала только явно перечисленное
  подмножество props (`label`/`placeholder`/`helperText`/`required`/`disabled`/`readOnly`),
  в отличие от fallback-ветки по `zodType`, спредящей `{...baseProps}` целиком. Любой проп
  сверх списка терялся молча — без ошибки, без предупреждения, привязка значения к форме
  продолжала работать. Теперь остаточные props сливаются в `fieldProps` (приоритетнее
  `meta.ui.fieldProps` из схемы). `AutoFieldProps` получил index signature для типизированного
  приёма таких props. Найдено на auth-hub (`verify-email-code.tsx` — автосабмит по завершении
  ввода кода не срабатывал). Разбор —
  [.claude/docs/letar-forms-field-auto-fieldtype-drops-extra-props.md](../../.claude/docs/letar-forms-field-auto-fieldtype-drops-extra-props.md).

## [2.14.17] - 2026-09-15

### Fixed

- **`Form.Field.Date` несовместим с `Form.UrlSync`.** Компонент коммитил `new Date(raw)`
  безусловно, даже когда у формы вообще нет `schema` (типичный `Form.UrlSync`-фильтр по дате) —
  `Form.UrlSync` сравнивал результат со строковым `defaults` через строгое `===`, поле навсегда
  считалось «активным», в URL уезжал `Date.toString()` вместо `YYYY-MM-DD`. Теперь `FieldDate`
  коммитит `Date` только если `resolved.constraints.schemaType === 'date'` (реальный
  `z.date()`/`z.coerce.date()` в схеме поля) — во всех остальных случаях (нет схемы, схема не
  `z.date()`) коммитит строку `YYYY-MM-DD`. Обратная совместимость для существующих
  `z.date()`-форм сохранена. Разбор —
  [.claude/docs/letar-forms-field-date-urlsync-date-object.md](../../.claude/docs/letar-forms-field-date-urlsync-date-object.md).
- Запрошено letar-dev (тред agent-mail `forms-date-urlsync`), найдено при миграции
  owner/time фильтров приложения-потребителя на `@letar/forms`.

## [2.14.16] - 2026-09-15

### Changed

- `resolveDefaultErrorsTitle` (`Form.Errors`) теперь использует общий `resolveTranslation` из
  `@letar/forms-core/i18n` вместо собственной копии try/catch-логики «перевод пустой или равен
  ключу» — поведение заголовка по умолчанию не изменилось.

## [2.14.15] - 2026-09-15

### Deprecated

- **`Form.Field.NativeSelect` помечен `@deprecated`** — используй `Form.Field.Select` вместо
  него, он закрывает те же случаи (включая мобильный UX) собственным стилем библиотеки. Заодно
  убрана рекомендация «для мобильного UX используй NativeSelect» из docstring `Field.Select` —
  она указывала в обратную сторону. Добавлен semgrep-гейт
  `letar-forms-native-select-deprecated` (WARNING, не блокирует коммит — существующих
  использований в монорепо сотни, принудительной миграции нет). Правило зафиксировано в
  `.claude/rules/forms.md` § «Не делай».

## [2.14.14] - 2026-09-15

### Fixed

- **`Form.Errors`/`AppForm.Errors` — дефолтный заголовок больше не захардкожен на английском.**
  Раньше `title = 'Please fix the following errors:'` не резолвился через `FormI18nProvider`
  (тот покрывал только подсказки полей, не этот компонент) — русскоязычные приложения получали
  смешение языков («Please fix the following errors: Invalid email or password»), подтверждено
  живой проверкой формы входа в приложении-потребителе. Теперь без явного `title`-пропа резолвится: перевод
  приложения по ключу `formErrors.title` (если `FormI18nProvider` получил `t`) → встроенный
  словарь по `locale` (ru/en) → прежний английский текст, если провайдера в дереве нет вовсе.
  Явный `title`-проп по-прежнему побеждает всегда. Правку в приложениях-потребителях делать не нужно — дефолт локализуется сам.

## [2.14.13] - 2026-09-14

### Added

- **`useFormServerAction`** реэкспортирован из `@letar/forms-react` v0.9.0 — облегчённая обёртка
  над существующей связкой `formRef`+`middleware.onError`+`mapServerErrors`/`applyServerErrors`,
  документирована в `docs/server-errors.md` §«useFormServerAction — та же связка в один вызов».
  Реализация — в `forms-react` (framework-free относительно UI-скина), здесь только реэкспорт под
  публичный путь `@letar/forms`. Закрывает backlog-запрос приложения-потребителя (аудит форм нашёл
  самопальный `useServerActionForm`, 63 потребителя без field-level мэппинга ошибок).

## [2.14.12] - 2026-09-14

### Docs

- **`docs/server-errors.md` — новый раздел «Better Auth — throw-bridge».** Документирует
  канонический мост между `authClient.*` (возвращает `{ data, error }`, не бросает) и
  контрактом `@letar/forms` (`onSubmit` обязан бросать). Найдено приложением-потребителем: паттерн
  `if (result.error) throw new Error(...)` продублирован в 4 auth-формах. Решение — только
  документация; экспортируемый хелпер в `@letar/auth` (по образцу `ResendCapableAuthClient`)
  откладывается до третьего независимого потребителя.

## [2.14.11] - 2026-09-14

### Fixed

- **Неполный набор subpath-paths `@letar/forms-core` в `tsconfig.spec.json`** — библиотека
  импортирует не только `.`/`validators/ru`/`schema`/`server-errors`/`utils`/`security`/
  `offline`/`captcha`/`analytics`/`testing`, но и остальные подпути из `forms-core/package.json`
  (`credit-card`, `edit-intent`, `phone`, `mask`, `field-widgets`, `table`, `address`, `i18n`,
  `uikit`) — их не было в `paths`. Тот же класс ловушки, что описан в
  `.claude/rules/libs.md` § «Потребителю нужны `paths` и на транзитивные `@letar/*`, и на все их
  подпути»: пока внутренний слой не использовал недостающий подпуть — не всплывало.

## [2.14.10] - 2026-09-14

### Changed

- **Мок Canvas 2D API вынесен в `@letar/forms-core/testing` (`mockCanvas2D`)** — блок,
  добавленный в 2.14.9, был дословно продублирован в `libs/forms-shadcn/vitest.setup.ts`
  (0.37.1). `vitest.setup.ts` теперь вызывает `mockCanvas2D()` вместо инлайна; поведение не
  изменилось. `forms-vue`/`forms-vue-shadcn`/`forms-angular` держат свои per-spec `beforeEach`
  стабы (`app-form.stage5.spec.ts` ×2, `app-form.stage-g.spec.ts`) — не переведены: другая форма
  (минимальный `vi.fn()`-стаб, не глобальный setup) и другой набор методов, перенос не упрощает
  код.

## [2.14.9] - 2026-09-14

### Fixed

- **Флаки-таймаут `field-signature.spec.tsx` (`getContext(2d) возвращает контекст`)** — jsdom
  резолвит canvas-контекст через нативный пакет `canvas` (.node-аддон + DLL cairo/pango). При
  test isolation vitest переинициализирует аддон в каждом из 109 spec-файлов заново, и под
  нагрузкой первая загрузка иногда превышает 5с — падал не рендер подписи, а сама загрузка
  нативного модуля. Тесты `FieldSignature` проверяют только отсутствие исключений и форму data
  URI, реальный рендеринг пикселей не нужен — добавлен детерминированный no-op мок Canvas 2D API
  в `vitest.setup.ts`. Попутно ускорило прогон файла (24s → 6s), полный набор — без роста
  (799/799 тестов, ~100s).

## [2.14.8] - 2026-09-14

### Changed

- **Дедуп группировки опций по полю `group`** — `use-grouped-options.ts` (Combobox/Listbox) и
  Chakra `Select`-примитив (`uikit-chakra.tsx`) держали две независимые копии одной и той же
  логики построения `Map<string, T[]>` (вторая появилась в 2.14.7 при реализации `getGroup` на
  `Form.Field.Select`, поскольку `Select` работает на `UIKitSelectOption`, а не на
  `GroupableOption`). Обе теперь переиспользуют `groupOptions`/`getOptionLabel` из
  `@letar/forms-core/uikit` (framework-free, уже существовали в форм-ядре) — Chakra-специфичной
  осталась только сборка `createListCollection`. Публичный API (`useGroupedOptions`,
  `getOptionLabel` из `base/index.ts`) не изменился, поведение группировки не меняется.

## [2.14.7] - 2026-09-13

### Added

- **`Form.Field.Select` — группировка опций через `getGroup`** (msg 1533/1547, `forms-select-optgroup`,
  от приложения-потребителя). Симметрично `Form.Field.Combobox.getGroup`, но для статичного массива
  `options`: `<Form.Field.Select options={categories} getGroup={(opt) => opt.parentLabel} />`
  рендерит опции секциями (`optgroup`-подобная разметка UIKit `Select`-контракта). Без пропа
  поведение не меняется — плоский список, как раньше. Реализовано на уровне `UIKit`-контракта
  (`UIKitSelectOption.group` в `@letar/forms-core` v0.12.2) — доступно только Chakra-скину
  (`@letar/forms`), `forms-shadcn`-скину группировка Select пока не перенесена.

## [2.14.6] - 2026-09-12

### Added

- **`useAsyncActionQuery`/`createAsyncActionQuery`** реэкспортированы из `@letar/forms-react`
  v0.8.0 — адаптер плоской async-функции (server action, `@fuzzy`/`@fullText` full-text search)
  под `useQuery`-проп `Form.Field.Combobox`. Закрывает трёхкратный дубль
  (`forms-async-combobox-generator` backlog): `useQuery={createAsyncActionQuery(action)}` вместо
  ручного хука с `useState`/`useEffect`/cancel-flag на каждый комбобокс. Синхронные источники
  (ZenStack `useFindManyX` и т.п.) по-прежнему подключаются напрямую, без адаптера — см. README.

## [2.14.5] - 2026-09-12

### Fixed

- `Form.Field.Currency` — клавиша `Home` в поле, не получавшем `min`/`max` (ни явным пропом, ни
  из Zod-констрейнтов `.min()`/`.max()`), записывала в значение поля `Number.MIN_SAFE_INTEGER`
  (`-9007199254740991`) вместо перемещения курсора в начало текста. Это не парсинг-баг:
  `@zag-js/number-input` перехватывает `Home`/`End` как «прыжок к min/max» (та же логика, что у
  `<input type=range>`) и вызывает `event.preventDefault()` безусловно — а машина подставляет
  `Number.MIN_SAFE_INTEGER`/`Number.MAX_SAFE_INTEGER` как дефолт для незаданных `min`/`max`.
  `Form.Field.Currency` не читал `min`/`max` из `resolved.constraints.number` (в отличие от уже
  корректного `Form.Field.Number`), поэтому `z.number().min(0)` в схеме никак не попадал в
  `NumberInput.Root`. Фикс — тот же паттерн приоритета `props > constraints`, что у
  `Form.Field.Number`. `Form.Field.Percentage` бага не имел — уже хардкодил `min=0, max=100`.

## [2.14.4] - 2026-09-12

### Added

- `Form.Field.Combobox` (`ComboboxFieldProps`) — новый проп `initialSearchValue`: предзаполняет
  поисковый инпут (и запускает начальный `useQuery`-поиск) на монтировании без ввода пользователя.
  Для случаев, когда контекст уже подсказывает запрос — например название позиции из
  импортированного документа, которое нужно подставить как затравку поиска по каталогу
  (запрос владельца, приложение-потребитель, 2026-09-12). Приоритет отдаётся уже
  выбранному значению поля — если `fieldValue` заполнен, затравка не подменяет отображаемую
  подпись выбранной опции.

## [2.14.3] - 2026-09-12

### Fixed

- **`Form.Field.Currency`/`Form.Field.Percentage`/`Form.Field.Number` — полностью контролируемый
  `NumberInput.Root` (Chakra/Ark поверх `@zag-js/number-input`) ронял форматирование или сбрасывал
  значение при быстром вводе (несколько `Backspace` подряд)** — регрессия, найденная и
  зарепорченная приложением-потребителем (msg 1523/1525): у `Field.Currency` "5 000 000,00 ₽" после
  удаления цифры превращалось в искажённую строку с разъехавшимися разрядами, в худшем случае
  значение схлопывалось до "0". Причина — `useBindable` из `@zag-js/react` в контролируемом
  режиме (`value` задан всегда) всегда отдаёт внешний React-проп напрямую, а фактическая запись в
  DOM (`syncInputElement`) отложена на `requestAnimationFrame`; при быстром вводе React ещё не
  успевает закоммитить новый проп, и raf перезаписывает поле устаревшим значением. Проверка по
  всем трём числовым полям (`Field.Number`/`Field.Percentage` используют тот же
  `NumberInput.Root`+`formatOptions` паттерн) подтвердила системность — `Field.Number` симптом не
  проявлял заметно только из-за `useGrouping: false`.
  Фикс — `NumberInput.Root` переведён на неконтролируемый режим (`defaultValue`, без `value`);
  новый общий хук `useUncontrolledNumberSync` (`form-fields/base/use-uncontrolled-number-sync.ts`)
  пробрасывает внешнее изменение значения поля (`form.reset()`, программный `setFieldValue`)
  обратно через remount по `key`, отличая его от изменений, вызванных собственным
  `onValueChange` поля (сравнением с последним значением, которое поле само отправило наружу, а
  не boolean-флагом — flag ошибочно взводился и на реформатирование строки при blur без реального
  изменения числа).
- Регресс-тесты на удаление цифры из отформатированного значения и на `Form.Button.Reset` после
  редактирования — во всех трёх числовых полях.

## [2.14.2] - 2026-09-09

### Fixed

- `Form.Field.String` не передавал `resolved.tooltip` в `chakraUIKit.FieldLabel` — единственное
  из полей формы, рендерящее лейбл напрямую через `chakraUIKit.FieldLabel` вместо `FieldWrapper`
  (который сам достаёт `tooltip` из `resolved`). Значок «?» и весь тултип с `@meta("form.*.
  tooltip", ...)` тихо не показывался, хотя мета в схеме была задана — обнаружено на поле
  `House.name` в приложении-потребителе, где тултип у соседнего `slug` (`Form.Field.Slug`, не `.String`)
  работал, а у `name` — нет.
- Контраст текста `impact` в `FieldTooltip` (`base/field-tooltip.tsx`): `Tooltip.Content` в
  Chakra v3 всегда рисуется на `bg.inverted` (белый в тёмной теме страницы, тёмный в светлой —
  контраст с текущей темой, не с ней самой). Обычный `color="green.fg"` — семантический токен для
  обычной, не инвертированной поверхности: в тёмной теме резолвился в светло-зелёный и на белом
  фоне тултипа был почти нечитаем. Заменено на `{ _light: 'green.300', _dark: 'green.700' }` —
  инвертировано той же логикой, что и сама поверхность тултипа.

## [2.14.1] - 2026-09-09

### Added

- Регресс-тест на `Form.Field.Currency`: `minorUnitScale` резолвится из
  `@meta("form.props.minorUnitScale", value)` схемы без JSX-пропа, и явный проп побеждает
  значение из схемы (`props > meta`). Само поведение — фикс `@letar/forms-react` v0.7.0
  (`useResolvedFieldProps`/`createField`), здесь только подтверждение через `Form` этого скина.

## [2.14.0] - 2026-09-09

### Fixed

- **`FormFieldComponents['Currency'/'Percentage']` (`form-compound-types.ts`) — ручной
  упрощённый тип пропсов `Form.Field.Currency`/`Form.Field.Percentage` не включал
  `minorUnitScale` (и `Percentage` — `decimalScale`), хотя рантайм давно принимал оба пропа.
  Найдено при попытке добавить пример `minorUnitScale` в демо `form-develop-app`/`form-docs`/
  `form-example` — все три упали typecheck'ом на голом `Form.Field.Currency` (не через
  `createForm()`, там типы берутся из настоящего `CurrencyFieldProps`). Вероятная причина, почему
  ни v2.13.0 (`Currency.minorUnitScale`), ни исходный запрос приложения-потребителя не добрались до
  демо-приложений — правка казалась "не компилируется", хотя баг был в типе, не в демо.

### Added

- **`Form.Field.Percentage` — проп `minorUnitScale`** (от приложения-потребителя, зеркало
  `Currency.minorUnitScale` из v2.13.0, только для базисных пунктов вместо копеек). Хранение
  значения поля в minor units (б.п., целое число), при этом поле показывает и принимает major
  units (%). По умолчанию `1` — без scale, поведение не меняется.
  ```tsx
  <Form.Field.Percentage name="annualRateBps" label="Ставка" minorUnitScale={100} />
  ```
  Заодно синхронизировано с `forms-shadcn` (v0.37.0) — там `minorUnitScale` добавлен и на
  `Field.Currency` (не было вовсе), и на `Field.Percentage`.

## [2.13.4] - 2026-09-09

### Fixed

- **`createForm()` не переносил ещё 9 top-level компонентов `Form.*` на app-specific инстанс**
  (от приложения-потребителя, тот же класс бага, что и `Document` в v2.13.3, начали с `Subscribe`).
  `Object.assign` в `create-form.tsx` переносил не весь набор экспортов `Form` — не хватало
  `Subscribe`, `Watch`, `InfoBlock`, `Divider`, `OfflineIndicator`, `SyncStatus`, `Builder`,
  `FromTemplate`. Отдельно `DebugValues` был перенесён в рантайме, но отсутствовал в типе
  `ExtendedForm` — на TS-уровне был недоступен на инстансе, хотя работал. Добавлен регресс-тест
  на весь список top-level компонентов разом, чтобы следующий добавленный в `Form.*` компонент
  не повторил ту же ошибку молча.

## [2.13.3] - 2026-09-09

### Fixed

- **`createForm()` не переносил группу `Document.*` на app-specific инстанс** (от приложения-потребителя,
  найдено при аудите specialized-fields). `Object.assign` в `create-form.tsx` переносил
  `Group`/`Field`/`Button`/`Select`/`Combobox`/`Listbox`/`Steps`, но не `Document` — `Document.INN`
  и т.п. были доступны только через базовый `Form.Document`, не через инстанс `createForm()`.
  Добавлено в объединение и в тип `ExtendedForm`.

## [2.13.2] - 2026-09-09

### Fixed

- **Helper/error-слот под полем (`FieldError`/`Chakra.Field.HelperText`, аналогично в
  `forms-shadcn`) не резервировал высоту, если у поля нет ни ошибки, ни `helperText`** — поля в
  одной строке `SimpleGrid`/ряда получали разную высоту в зависимости от того, есть ли у соседа
  helper/error текст ("скачущая" сетка). Фикс — вместо `null` слот теперь всегда рендерит
  пустой `Field.HelperText`/`<p>` того же размера, скрытый через `visibility: hidden`/`invisible`
  (`aria-hidden`, не читается скринридером) — контент не виден, но место в layout занято.

## [2.13.1] - 2026-09-09

### Fixed

- **`Form.Group.List`/`Form.Field.TableEditor` (sortable-режим) — hydration mismatch на
  `aria-describedby`** (root cause и патч — от `form-example-dev`). `SortableWrapper` рендерил
  `<DndContext>` без явного `id` — `@dnd-kit/core` брал номер из module-level счётчика
  `useUniqueId`, не детерминированного между SSR и клиентской гидратацией, отсюда расхождение
  `aria-describedby=DndDescribedBy-N`. Фикс — обязательный проп `id` на `SortableWrapper`,
  прокидывается вызывающей стороной как уже вычисляемый детерминированный `fullPath` пути поля.
  ⚠️ **Breaking для прямых потребителей `SortableWrapper`** (не через `Form.Group.List`/
  `Form.Field.TableEditor` — они уже передают `id` сами): проп `id` теперь обязателен.

## [2.13.0] - 2026-09-09

### Added

- **`Form.Field.Currency` — проп `minorUnitScale`** (от приложения-потребителя, backlog, паттерн — три
  приложения, минимум 9 мест с одним и тем же дублированием). Хранение значения поля в minor
  units (копейки/центы, целое число — типовой паттерн `*Kopecks`-полей ZenStack-моделей), при
  этом поле показывает и принимает major units (рубли). По умолчанию `1` — без scale, поведение
  не меняется. Value-transform по аналогии с `Form.Field.Slug`: `displayedValue =
  storedValue / minorUnitScale`, обратно — `Math.round(displayed * minorUnitScale)` (округление
  только при `scale !== 1` — иначе портит существующие дробные значения плавающей точкой).
  ```tsx
  <Form.Field.Currency name="priceKopecks" label="Цена" minorUnitScale={100} />
  ```

## [2.12.3] - 2026-09-09

### Fixed

- **`Form.Field.Number`/`NumberInput`/`Currency`/`Percentage` не распознавали запятую как
  десятичный разделитель ни при какой локали** (от приложения-потребителя, backlog). Причина в две
  части: (1) ни одно из полей не передавало `locale` в `NumberInput.Root` — zag-js использовал
  жёстко зашитый `en-US`; (2) даже с `locale`, `Form.Field.Number`/`NumberInput` без явного
  `formatOptions` заставляют `@zag-js/number-input` парсить значение через голый `parseFloat`
  (см. `number-input.utils.ts`: `if (!prop("formatOptions")) return parseFloat(value)`) — locale
  в этой ветке вообще не участвует, поэтому первой правки одной было недостаточно (проверено
  тестом: `"234,65"` парсилось как `234`, обрезаясь на запятой). Фикс — оба поля теперь всегда
  передают `formatOptions` (по умолчанию `{ useGrouping: false, maximumFractionDigits: 20 }`,
  что при отсутствии `FormI18nProvider` даёт тот же вид, что раньше давал голый
  `value.toString()`), включая locale-aware парсинг через `@internationalized/number`.
  `Form.Field.Currency`/`Percentage` уже задавали свой `formatOptions` — им не хватало только
  `locale`. Требует `<FormI18nProvider locale="ru">` в дереве провайдеров — без него используется
  `en-US` (десятичная точка), как и раньше.

## [2.12.2] - 2026-09-08

### Fixed

- **`Form.Steps.Step` показывал пустой контент вспышкой при первом монтировании** — тот же
  класс проблемы, что и v2.12.1 (там был пофикшен `Steps.Root count`), но со стороны отдельного
  `Form.Steps.Step`: он рендерил `null`, пока СОБСТВЕННЫЙ `useEffect` регистрации не присваивал
  ему индекс (`indexRef.current < 0` до первого прохода эффектов). На медленной dev-сборке (или
  при монтировании внутри `Tabs.Content`, где все панели монтируются сразу, просто скрыты через
  `hidden`) окно между первым коммитом и первым проходом эффектов растягивалось до заметной
  вспышки пустой формы — воспроизведено живьём в приложении-потребителе
  (`/admin/houses/<id>?tab=form`, прямая навигация/refresh): индикатор и поля пустые 1-2с,
  затем сами появляются. v2.12.1 не могло это закрыть — `Steps.Root count` было верным сразу,
  но контент КОНКРЕТНОГО шага всё равно ждал свой эффект.
  Фикс — `assignDeclaredIndices()` (`form-steps.tsx`): клонирует дерево `children`, назначая
  каждому `Form.Steps.Step` без `when` синхронный `__declaredIndex` по позиции в разметке (тот
  же принцип, что `countDeclaredSteps` для `count` в v2.12.1). `Form.Steps.Step` инициализирует
  `indexRef` этим значением вместо `-1` и синхронно клеймит его в `claimedIndicesRef` в теле
  рендера — эффект регистрации по-прежнему отрабатывает штатно, просто не переопределяет уже
  заклеймленный индекс. Шаги с `when` не затронуты (индекс/видимость по-прежнему асинхронные —
  не могут быть синхронными по построению, значение поля неизвестно до маунта).

## [2.12.1] - 2026-09-08

### Fixed

- **`Form.Steps` не регистрировал ни одного шага, будучи вложенным в Chakra `Tabs.Content`**
  (`.chakra-steps__trigger`/`.chakra-steps__content` — 0, `--percent: NaN%`). Причина —
  `Steps.Root` (Chakra/Ark UI, `@zag-js/steps`-машина) монтировался с `count={stepCount}`, а
  `stepCount` растёт `0 → N` только через несколько ре-рендеров (двухфазная async-регистрация
  каждого `Form.Steps.Step` через собственный `useEffect` и общий `claimedIndicesRef`). Внутри
  `Tabs.Content` `zag-js`-машина не пересчитывала внутренний прогресс/видимость шагов при этом
  позднем изменении `count` — снаружи табов та же гонка была безобидна чисто по времени
  монтирования. Фикс — синхронный верхний предел числа шагов по дереву `children`
  (`countDeclaredSteps()`), переданный в `Steps.Root` как `effectiveStepCount =
  Math.max(stepCount, declaredStepCount)` уже на первом рендере; все остальные использования
  `stepCount` (навигация, контекст) не изменены.

  Найдено приложением-потребителем (msg 1315, urgent — редактирование дома через `?tab=form`).

## [2.12.0] - 2026-09-08

### Added

- **`Form.Field.Slug`** — текстовое поле URL-слага, зеркалящее `slugify(values[source])` соседнего
  поля (обычно «Название») на каждый ввод, пока пользователь не отредактирует слаг руками —
  первая же ручная правка выключает синхронизацию навсегда для этой формы сессии. На форме
  редактирования (слаг уже непустой на монтировании — у записи опубликованный адрес)
  синхронизация по умолчанию выключена, чтобы правка названия не меняла молча уже используемый
  внешними ссылками URL; включить — проп `syncOnEdit`. Кнопка «↺» рядом с полем появляется, когда
  синхронизация выключена, и позволяет вернуть её вручную. Транслитерация — `slugify()` из
  `@letar/format-utils` (ГОСТ 7.79-2000) по умолчанию, переопределяется пропом `slugify`.

  ```tsx
  <Form.Field.String name="name" label="Название" />
  <Form.Field.Slug name="slug" source="name" label="URL" />
  ```

  Запрошено приложением-потребителем (msg 1304/1307, urgent — форма дома, первый экран админки).

## [2.11.5] - 2026-09-08

### Fixed

- **`Field.Combobox` с непустым `initialValue`/`defaultValues` рендерился с пустым инпутом** —
  `Combobox.Root` контролируем по `inputValue` отдельно от `value`, а `inputValue` (из
  `useAsyncSearch`) всегда стартовал пустой строкой независимо от того, что значение уже выбрано.
  Значение при этом было выставлено верно (сабмит без касания поля сохранял его), но пользователь
  видел пустое обязательное поле с плейсхолдером. `useFieldState` теперь синхронизирует
  `inputValue` с текущим значением поля на монтировании через `useStore(form.store, ...)` (тот же
  паттерн, что в `field-city.tsx`/`field-address.tsx`): для статических `options` — поиском
  подходящей опции по `value`; для `useQuery`-варианта — через новый проп `initialLabel` (label
  для текущего значения не всегда доступен на монтировании, т.к. асинхронный поиск ещё не
  выполнялся). Найдено при живой проверке формы состава дома в приложении-потребителе.

## [2.11.4] - 2026-09-08

### Fixed

- **Кнопка «Очистить черновик» (`ClearDraftButton` из `useFormPersistence`) оставалась
  захардкожена на английском ("Clear draft")** — вне скоупа фикса локализации диалога
  восстановления черновика из 2.11.3. Дефолт `clearDraftButtonText` переведён на русский
  ("Очистить черновик"), переопределение резолвится через `FormI18nProvider`/`useFormI18n`
  по ключу `formPersistence.clearDraftButton`, тем же `localizeOrFallback`-паттерном, что и
  остальные строки диалога.

## [2.11.3] - 2026-09-08

### Fixed

- **Диалог восстановления черновика (`useFormPersistence`/`FormWithPersistence`) был захардкожен
  на английском** — "Restore saved data?", "You have unsaved changes from a previous session.",
  "Start fresh"/"Restore". Дефолты `dialogTitle`/`dialogDescription`/`restoreButtonText`/
  `discardButtonText` переведены на русский, а сам диалог (`form-persistence.tsx`) теперь читает
  переопределения через уже существующий `FormI18nProvider`/`useFormI18n` (`@letar/forms-react`)
  по ключам `formPersistence.restoreDialog.{title,description,restoreButton,discardButton}` —
  если провайдер не подключён или перевод под ключом не задан, остаётся русский дефолт компонента.
  Найдено при живой проверке пилота `Form.Steps` на форме дома в приложении-потребителе.

## [2.11.2] - 2026-09-08

### Fixed

- **`Form.Steps.Indicator` навсегда оставался пустым, если все `Form.Steps.Step` регистрировались
  одним батчем при монтировании** (типичный случай — статичный набор шагов без условного `when`).
  `form-steps.tsx`: `sortedStepsRef.current` синхронизировался с реальным `sortedSteps`-state
  внутри `useEffect` без массива зависимостей — такой эффект коммитится на один рендер позже, чем
  пересчитывается `contextValue` (её `useMemo` зависит от `stepCount`, который меняется в ТОМ ЖЕ
  рендере, где все шаги регистрируются). `FormStepsContext.Provider` уведомляет потребителей
  (включая `FormStepsIndicator`) синхронно в этот же проход рендера — геттер `steps` успевал
  прочитать ref до его обновления и застревал на пустом массиве, если следующего рендера,
  который довёл бы ref до актуального значения, не случалось (стабильный `stepCount` без
  дальнейших изменений — обычное конечное состояние). При этом `Steps.Root`/`Steps.Content`
  (сам контент шага) работали правильно с самого начала — баг был изолирован в `Indicator`.
  Фикс — синхронная запись в ref в теле рендера вместо `useEffect` (тот же паттерн, что уже
  используется в `form-steps-step.tsx` для `fieldNamesRef`/`iconRef`, с `oxlint-disable-next-line
  react/refs`). Найдено и исправлено в ходе пилота `Form.Steps` на форме дома в приложении-потребителе.

## [2.11.1] - 2026-09-07

### Fixed

- **`@tanstack/react-table` рассинхрон версии ломал `next build` у потребителей `Form.Table`/
  `field-data-grid`** — `libs/forms/package.json` держал собственный `^9.1.2` в `dependencies`,
  корень монорепо уже был на `^9.2.4`. Код (`field-data-grid.tsx`, `create-form.tsx`) написан под
  API v9.2.4 (`getIsAllPageRowsSelected`, `getFilterValue`/`setFilterValue`,
  `getCanSort`/`getToggleSortingHandler`, `getSize`/`getResizeHandler`, `previousPage`/`nextPage`,
  `size` в `ColumnDef`, `onSortingChange` в `TableOptions`). `nx typecheck:tsgo` этого не видел
  (другой чекер), а собственный TS-чекер `next build` — видел, у любого потребителя без
  `typescript.ignoreBuildErrors`. Версия синхронизирована с корневой (`^9.2.4`), подтверждено
  чистым `nx build form-develop-app` (`/data-grid-demo`, `/table-editor-demo`) без обхода.
  Обходы у `label-printer-desktop`/`animatrona-player` (`ignoreBuildErrors: true`) теперь можно
  снимать — не их зона, сообщено отдельно.

## [2.11.0] - 2026-09-06

### Added

- **`welcomeScreen` в `ConversationalMode`** (`libs/forms/src/lib/declarative/conversational/conversational-mode.tsx`)
  — проп был объявлен и задокументирован (в JSDoc и в `apps/form-docs`), но никогда не рендерился;
  реализован фактически. Показывается один раз перед первым полем как отдельный шаг (не влияет на
  индекс/прогресс `useConversationalState`), закрывается кнопкой (новый проп `startLabel`, дефолт
  `'Начать'`) или клавишей Enter. 5 новых тестов в `conversational-mode.spec.tsx`.

## [2.10.0] - 2026-09-05

### Added

- **`getActiveUrlSyncFields`** (`libs/forms/src/lib/declarative/use-form-url-sync.ts`) — публичная
  функция-хелпер, возвращает список полей `Form.UrlSync`/`useFormUrlSync`, чьё значение отличается
  от дефолта, вместе со значением. Переиспользует тот же дифф (`isDefaultValue`, теперь тоже
  экспортирован), что `Form.UrlSync` использует перед записью в URL — не дублирует его логику.
  Запрошено под внутреннюю заповедь студии про фильтры: видимая кнопка
  «Сбросить всё» и крестик на отдельном чипе фильтра. Для голого счётчика по-прежнему
  `useActiveFiltersCount`. 6 новых тестов в `use-form-url-sync.spec.ts`.

## [2.9.0] - 2026-09-04

### Added

- **Security-инфраструктура `EditIntentValue<T>`** (`libs/forms/PLAN.md` backlog, частично
  закрыто). `Form.Field.EditIntent` теперь регистрирует своё значение как чувствительное в
  реестре `SensitiveFieldsProvider` (`@letar/forms-react`, монтируется `Form`/`FormRoot`
  автоматически) — через новый проп `sensitive?: boolean` (`@default true`). Три существующих
  потребителя снимка формы прогоняют его через `redactAtPaths`/`omitAtPaths`
  (`@letar/forms-core/security`) перед тем, как значение покинет форму:
  - **`Form.DebugValues`** — маскирует значение плейсхолдером (`••••••••`) в JSON-инспекторе
    вместо показа реального секрета.
  - **`useFormPersistence`** (через `useFormFeatures`) — вырезает значение из снимка перед
    записью в `localStorage`.
  - **`Form.UrlSync`** — пропускает чувствительные поля из whitelist при синхронизации с URL
    (defense-in-depth, в дополнение к тому, что секреты туда обычно и не кладут).

  Аналитика и offline-очередь пока не подключены — см. `libs/forms/PLAN.md` для оставшегося
  объёма.

## [2.8.2] - 2026-09-04

### Fixed

- **`Form.When` теряло фокус при скрытии условного блока.** `FormWhenContent` размонтировал
  `children` при `shouldRender → false` без управления фокусом — если `document.activeElement`
  был внутри скрываемого блока (например, ввод в условном поле триггерил `Form.Watch`, который
  менял управляющее условие и прятал сам блок вместе с полем), фокус безусловно падал на
  `<body>`, и клавиатурный/скринридер-пользователь терял место в форме.

  Фикс — постоянный невидимый фокусируемый якорь (`tabIndex={-1}`, визуально скрыт), рендерящийся
  независимо от `shouldRender` и переживающий размонтирование блока. Факт «фокус был внутри»
  отслеживается через `document`-level `focusin` (а не `focusout` на контейнере — снятие
  сфокусированного узла с DOM само по себе синхронно генерирует blur/focusout, и это неотличимо
  от «пользователь ушёл сам»), поэтому детекция не зависит от порядка commit/removal React. Если
  перед скрытием фокус реально был внутри блока — он переносится на якорь; если был снаружи
  (например, пользователь сам кликнул по другому полю) — фокус не трогается вообще.

  Затронут только `libs/forms` (React/Chakra-скин) — аналогичного `Form.When` в
  `forms-shadcn`/`forms-vue`/`forms-angular` нет.

## [2.8.1] - 2026-08-28

### Fixed

- **Экспорты `fieldContext`/`formContext`/`useFieldContext`/`useFormContext` стали видимы для
  webpack.** Раньше они объявлялись одной деструктуризацией
  (`export const { fieldContext, ... } = createFormHookContexts()`), и webpack не видел в этом
  файле их имена: реэкспорт из `src/index.ts` давал четыре предупреждения
  `export 'fieldContext' (reexported as 'fieldContext') was not found in './lib/context'`
  (`possible exports` перечисляли только два function-объявления), а в рантайме под webpack все
  четыре значения приезжали `undefined`. Сборку это не роняло, поэтому дефект был виден только
  чтением лога — и однажды был ошибочно принят за причину «падения сборки auth-hub» (сборка на
  самом деле проходила, `exit=0`). Проверено в обе стороны: деструктуризация — 4 предупреждения,
  отдельные экспорты — ноль.

  Обобщать это как «webpack не разбирает деструктурирующий export» нельзя: тот же паттерн в
  `lib/form-hook.ts` (`export const { useAppForm, withForm } = createFormHook(...)`) и в
  `lib/declarative/form-fields/base/primitives.ts` предупреждений не даёт при таком же
  реэкспорте. Отличие проблемного файла — расширение `.tsx`; причина не подтверждена, поэтому
  остальные файлы намеренно не тронуты. Turbopack корректен в обоих вариантах, так что
  расхождение проявляется только на приложениях с `next build --webpack` — на 2026-08-28
  такое одно, `auth-hub`.

  Публичный API не изменился: те же четыре имени, те же типы.

## [2.8.0] - 2026-08-26

### Added

- **`Form.Field.EditIntent`** — явная замена значения без передачи старого клиенту (API key/
  Client Secret и т.п.). View mode показывает только безопасный `displayValue` (маска вида
  `************P9x4`) и кнопку «Заменить»; клик атомарно переводит поле в edit mode
  (`{isEdited: true, value: emptyValue}`) и монтирует дочернее поле с переводом фокуса в него.
  «Отмена» атомарно возвращает `{isEdited: false, value: null}`, дочерний ввод размонтируется.
  `isEdited` — пользовательский intent, а не производная от `isDirty`: старый secret намеренно
  неизвестен клиенту, сравнивать значения не с чем. Value-контракт `EditIntentValue<T>` и
  `editIntentValueSchema()` — новый подпуть `@letar/forms-core/edit-intent`
  (`@letar/forms-core` 0.9.3 → 0.10.0). Headless view/edit/focus-логика — новый
  `useEditIntentField` в `@letar/forms-react` (0.3.3 → 0.4.0), подписывается на значение
  реактивно через `useStore(form.store, ...)` внутри `useFieldState` — вызов хука напрямую в
  render-prop `<form.Field>` невозможен (TanStack Form зовёт `children` из собственного
  `useMemo`, хуки там запрещены). Тот же паттерн и хук использует `@letar/forms-shadcn`
  (0.33.6 → 0.34.0) — скины отличаются только вёрсткой. `FromSchema`/`AutoFields` распознают
  meta `fieldType: 'editIntent'` только с явно заданными `fieldProps.innerField`
  (`'Password'` | `'String'`) и `fieldProps.displayValue` — без обоих полей предупреждение в
  dev-консоли и `Form.Field.String`-фоллбек, автоугадывание типа по union-схеме намеренно не
  реализовано (составное значение секрета не должно определяться эвристикой).
  ⚠️ **Security-контур неполный**: `sensitive` (по умолчанию `true`) — только маркер на проп,
  общего автоматического redaction-слоя (persistence/URL sync/analytics/DebugValues/offline
  queue) в библиотеке сегодня нет ни для одного поля — потребитель обязан вручную исключать
  `${name}.value` из `useFormPersistence({ excludeFields })`/`Form.UrlSync`/аналитики. Запрошено
  владельцем монорепо (Kami) напрямую, backlog `libs/forms/PLAN.md` [2026-08-23]. Тесты — схема
  (`edit-intent-value.spec.ts`), headless-хук (`use-edit-intent-field.spec.tsx` в forms-react),
  UI (Chakra `field-edit-intent.spec.tsx` 7 тестов, shadcn `field-edit-intent.spec.tsx` 5 тестов).

## [2.7.8] - 2026-08-26

### Fixed

- **`Form.Field.Select` терял `ui.options` для enum-поля, обёрнутого в `.nullable().optional()`**
  (`@letar/forms-core` 0.9.2 → 0.9.3). Zod v4 хранит `.meta()` в глобальном registry, ключуясь по
  идентичности объекта схемы — `ZodOptional`/`ZodNullable` создают новую обёртку, и `.meta()` на
  ней не видит мету, повешенную на внутреннюю enum-схему. Именно так генерирует схему
  `@letar/zenstack-form-plugin` для nullable enum-полей модели. Значение сохранялось и
  отправлялось корректно, но `<select>` рендерился без единого `<option>`, дропдаун был пуст.
  Найдено в сгенерированной схеме приложения-потребителя (поле `mood`). Фикс —
  `getFieldMeta` (`schema-meta.ts`) и `traverseSchema`'s `getUIMeta` (`schema-traversal.ts`)
  теперь пробуют `.meta()` на обёртке, а если пусто — на развёрнутой через
  `unwrapSchemaWithRequired` внутренней схеме; порядок сохраняет уже работавший случай
  `z.string().default('x').meta(...)`, где мета на самой обёртке. Регресс-тесты —
  `schema-meta.spec.ts` (новый файл), `schema-traversal.spec.ts`.
- **`Form.Field.Checkbox` — кликабельная область ~20px вместо 44×44 (WCAG 2.5.5).**
  `chakraUIKit.Checkbox` не задавал `minH` на `Checkbox.Root` — реальная кликабельная зона
  равнялась высоте квадратика чекбокса. Фикс — `minH="2.75rem"` + `alignItems="center"`
  (тот же токен-значение, что уже использует `libs/ui/src/lib/touch-link.tsx`). Регресс-тест —
  `field-checkbox.spec.tsx` блок «touch target».

## [2.7.7] - 2026-08-26

### Added

- **Regression-тесты на пять API из фикса 2.7.6** (`Form.Subscribe`, `Form.UrlSync`,
  `useActiveFiltersCount`, `useTypedFormContext`, `useTypedFormSubscribe`) — каждый рендерится
  внутри настоящего декларативного `<Form>` (не мок-контекст) и проверяет реакцию на изменение
  поля. Раньше ни один тест не рендерил эти API внутри `<Form>`, поэтому баг ловился только на
  SSG-пререндере `form-develop-app`, не на CI/unit-тестах.

## [2.7.6] - 2026-08-26

### Fixed

- **`Form.Subscribe`, `Form.UrlSync`, `useActiveFiltersCount`, `useTypedFormContext`,
  `useTypedFormSubscribe` падали при первом рендере внутри декларативного `<Form>`.** Все пятеро
  читали `useFormContext()` из `createFormHookContexts()` (TanStack) — этот контекст
  устанавливает только `form.AppForm`, а декларативный `<Form>` (`FormSimple`/`FormWithApi`) его
  не рендерит: он прокидывает форму через собственный `DeclarativeFormContext`
  (`useDeclarativeForm()`). Ошибка: `` `formContext` only works when within a `formComponent`
  passed to `createFormHook` ``. На SSG-страницах (`form-develop-app`) это валило
  `next build` целиком. Найдено на `/filters-state-demo` и `/controlled-state-demo`
  (`form-develop-app`) — обе страницы используют затронутые API официально задокументированным
  способом. Фикс — все пятеро переведены на `useDeclarativeForm()`.

## [2.7.5] - 2026-08-25

### Added

- **Таргет `eager-jsx-check`, подключён к `lint`.** Regex-гейт против регресса бага из v2.7.4
  ниже (JSX, создаваемый на верхнем уровне модуля) — теперь ловится автоматически при каждом
  `nx lint`, не только ручным grep перед релизом. Общая логика — новая plain-JS библиотека
  `@letar/eager-jsx-check` (по образцу `@letar/theme-check`), подключена также к
  `@letar/forms-react` и `@letar/forms-shadcn`. При первом прогоне на `forms-shadcn` нашёл ту же
  ошибку, ещё не портированную из этой библиотеки (см. `@letar/forms-shadcn` v0.33.6).

## [2.7.4] - 2026-08-25

### Fixed

- **Баг: `nx db:seed <app>` падал `ReferenceError: React is not defined` в любом приложении,
  чей `schema.zmodel`/`seed.ts` транзитивно импортирует `@letar/forms` с RichText-полем.**
  Несколько модулей библиотеки создавали JSX-элемент (иконку) прямо на верхнем уровне модуля —
  `<Skeleton .../>` в `lazy-component.tsx` (аргумент `createLazyComponent`), `<LuBold />` и
  аналоги в `toolbar-config.tsx` (`TOOLBAR_CONFIG`), `<LuFileText />` и аналоги в документных
  полях (`createDocumentField({ icon: <LuX /> })`). Next.js всегда собирает JSX через automatic
  runtime независимо от `tsconfig`, поэтому в приложении это не проявлялось. `tsx` (используется
  `prisma/seed.ts`) резолвит JSX-трансформ по `tsconfig` вызывающего приложения — а Next.js
  пресет (`tsconfig.next-app.json`) держит `"jsx": "preserve"` (Next сам решает трансформ, tsx
  так не умеет), и esbuild в этом случае транспилирует JSX в classic
  `React.createElement(...)` — без `import React` в модуле это падает ещё на этапе импорта, до
  всякого рендера. Фикс — не создавать JSX-элемент eagerly: `createLazyComponent` (`@letar/forms-react`
  и Chakra-обёртка `@letar/forms`) принимает `fallback` как фабрику (`() => ReactNode`), а иконки
  в `ToolbarButtonConfig`/`DocumentFieldConfig` — как ссылку на компонент (`ComponentType`),
  инстанцируемую в `render`. Разбор —
  [letar-forms-lazy-component-eager-jsx-seed-crash.md](/.claude/docs/letar-forms-lazy-component-eager-jsx-seed-crash.md).

## [2.7.3] - 2026-08-21

### Fixed

- **Баг (`@letar/forms-core`): `isOptionalSchema`/`unwrapSchemaWithRequired` не видели паттерн
  `z.email().optional().or(z.literal(''))`.** `.or()` оборачивает `ZodOptional` в `ZodUnion`,
  поэтому верхний уровень схемы становится `'union'`, а не `'optional'` — резолвер считал поле
  обязательным, хотя пустая строка проходит валидацию. Паттерн распространён для опциональных
  email/url-полей (найден в двух приложениях-потребителях).
  Union теперь считается optional, если ровно одна ветка сама optional/nullable, а все
  остальные — литералы (единственный случай, когда пустое значение гарантированно валидно
  независимо от выбранной ветки). `z.enum(...)` не задет — отдельный zod-type `'enum'`, не
  `'union'`.
- Дублирующая copy-paste реализация required-резолвера в `schema-traversal.ts`
  (используется генерацией авто-полей для Vue/Angular/shadcn-скинов) переведена на общую
  `unwrapSchemaWithRequired` вместо повтора той же логики.
- Тесты: `libs/forms-core/src/lib/schema/zod-utils.spec.ts` (новый),
  `schema-traversal.spec.ts` (кейс на тот же паттерн).

## [2.7.2] - 2026-08-20

### Changed

- **`createLazyComponent` — общая логика вынесена в `@letar/forms-react`.** Устранено
  дублирование с `@letar/forms-shadcn` (`FieldDataGrid`/`FieldRichText`), где та же логика
  (mounted-гейт + Suspense) была скопирована руками. Здесь оставлен только Chakra `Skeleton`
  fallback, обёртка вокруг `createLazyComponent` из `@letar/forms-react`. Публичный API не
  изменился.

## [2.7.1] - 2026-08-20

### Fixed

- **Баг: `Form.Field.TableEditor`/`DataGrid` (и любое другое ленивое поле — `RichText`,
  `extraSelects`/`extraComboboxes`/`extraListboxes` из `createForm`) могли навсегда застрять в
  нераскрытом SSR-стриминг Suspense-boundary.** `createLazyComponent` монтировал `<Suspense>`
  вокруг `React.lazy()`-компонента сразу, в том числе на сервере — React отдавал реальную разметку
  в осиротевший скрытый `<div hidden id="S:N">` в конце `<body>`, а на месте поля оставлял
  нераскрытый `<template id="B:N">`. Раскрытие такого boundary React делает встроенным
  `$RC`/`$RB`/`$RV` reveal-script, который батчит swap через `requestAnimationFrame` — если rAF не
  тикает (свёрнутая/фоновая/скрытая вкладка, типичное состояние headless-браузера в e2e), boundary
  виснет навсегда: DOM формально валиден, computed CSS корректен, ошибок в консоли нет, но
  элементы имеют нулевой `getBoundingClientRect()`/`offsetParent: null`.
- **Фикс:** `LazyWrapper` теперь монтирует `<Suspense>` только после клиентского маунта (гейт
  `mounted` через `useState`+`useEffect`) — на сервере рендерится только `Skeleton`-заглушка без
  какого-либо Suspense-boundary. Ленивый импорт запускается и раскрывается целиком на клиенте
  обычным React-коммитом, не через HTML-патчинг SSR-стрима — зависимость от `requestAnimationFrame`
  исчезает полностью.
- Регресс-тест — `lazy-component.spec.tsx`: SSR-рендер (`renderToString`) не содержит содержимого
  ленивого компонента и не создаёт Suspense-плейсхолдер; клиентский рендер раскрывает содержимое
  после маунта.
- Найдено на `apps/form-example/src/app/examples/table-editor/page.tsx` (5 падающих e2e,
  `table-editor.spec.ts`, §18.7 M2 паттерн Б). Делегировано через agent-mail, тред
  `form-example-table-editor-suspense-bug`.

## [2.7.0] - 2026-08-19

### Added

- **`Form.Field.DataGrid` — редактирование enum/boolean-колонок.** `EditableCell` рендерил
  текстовый/числовой `<Input>` для любого `fieldType`, включая `enum` и `boolean` — значение
  можно было ввести только строкой, без выбора из допустимых вариантов и без чекбокса.
  Добавлено ветвление по образцу `EditingCell` из `TableEditor` (`table-cell.tsx`):
  `NativeSelect.Root`/`NativeSelect.Field` для `enum` (список берётся из `enumValues` резолвленной
  колонки, проброшен как новый проп `EditableCell.enumValues`), нативный `<input
  type="checkbox">` для `boolean`. Оба варианта коммитят значение сразу на `onChange`, как и в
  `TableEditor` — не ждут `blur`.

## [2.6.1] - 2026-08-19

### Changed

- **Дедуп коэрсии значения ячейки таблицы (`Number(localValue) || 0`).** Логика дублировалась в
  трёх местах `table-cell.tsx` (`TableEditor`) и двух местах `field-data-grid.tsx` (`DataGrid`).
  Вынесена в `useEditableCellValue` (`libs/forms/src/lib/declarative/form-fields/table/use-editable-cell-value.ts`)
  — общий `localValue`-стейт + `coerce()` по `fieldType`, используется обоими компонентами.
  Публичный контракт не менялся.
- **Аудит `field-data-grid.tsx` (`EditableCell`) на баг из v2.6.0** (клавиатурная навигация теряла
  значение при размонтировании инпута без `blur`, см. запись ниже про `TableEditor`) — сейчас не
  воспроизводится: `DataGrid` не имеет внешней клавиатурной навигации между ячейками, коммит идёт
  только изнутри инпута (`blur`/`Enter`). Если такая навигация появится — использовать тот же
  паттерн `commitEditingCellRef` (`TableEditorContextValue`), что уже есть в `TableEditor`.

## [2.6.0] - 2026-08-19

### Fixed

- **`Form.Field.TableEditor` — клавиатурная навигация (Tab/Enter/стрелки) теряла введённое
  значение.** Коммит ячейки был завязан только на нативный DOM `blur`
  (`EditingCell.onBlur` → `field.handleChange`), а `use-table-navigation.ts` выходил из ячейки
  через `setEditingCell(null)` напрямую — `<Input>` размонтировался без `blur`. Добавлен
  `commitEditingCellRef` в `TableEditorContextValue`: `EditingCell` регистрирует функцию коммита,
  навигация вызывает её перед сменой ячейки на Tab/Enter/стрелках. `Escape` намеренно НЕ коммитит —
  это отмена редактирования, а не сохранение (симметрично `field-data-grid.tsx`). Регресс-тесты —
  `table-keyboard-commit.spec.tsx`.
- **`Form.Field.Date` отдавал `string` в `onSubmit`, даже когда схема поля — `z.coerce.date()`.**
  `FieldDate` автоселектится `resolveFieldType()` только для схем с `zodType === 'date'`
  (`z.date()`/`z.coerce.date()`), но коммитил сырую строку из `<input type=date>` без обратного
  приведения к `Date` — выведенный TS-тип поля (`Date`) расходился с рантайм-значением
  (`string`), `values.field.toISOString()` падал в рантайме, `typecheck:tsgo` этого не ловил.
  Теперь `onChange` коммитит `new Date(raw)` (или `undefined` при пустом значении). Разбор —
  [letar-forms-field-date-runtime-string.md](/.claude/docs/letar-forms-field-date-runtime-string.md).
- **Post-submit `formApi.reset(dataToSubmit)` мог откатить поле к устаревшему `initialValue`.**
  `reset()` снимает `state.isTouched`; на следующем рендере TanStack Form (`useForm`'s layout
  effect → `FormApi.update()`) синхронизирует `state.values` с ЛЮБЫМ `defaultValues`, который
  родитель передал в `useAppForm`, если форма не touched — если `initialValue` вычисляется как
  статический дефолт, а не «то, что реально было отправлено», пользователь визуально терял только
  что сделанный выбор. Добавлен `usePostSubmitResetGuard` (`FormSimple`/`FormWithApi`) — запоминает
  отправленное значение и восстанавливает его один раз, если следующий рендер разошёлся. Разбор —
  [letar-forms-post-submit-reset-stale-initialvalue.md](/.claude/docs/letar-forms-post-submit-reset-stale-initialvalue.md).

## [2.5.3] - 2026-08-19

### Fixed

- **`Form.Field.Number`/`Form.Field.NumberInput` — select-on-focus вместо конкатенации с ведущим
  `0`.** Пустое числовое поле показывало `"0"`, и ввод без ручного выделения (Ctrl+A/triple-click)
  давал `"01500"` вместо `"1500"` — стандартное поведение нативного `<input type=number>`. Готового
  пропа в zag.js NumberInput под это нет. Добавлен `onFocus={(e) => e.currentTarget.select()}` на
  `NumberInput.Input` в обоих компонентах (`field-number.tsx`, `field-number-input.tsx`).

## [2.5.2] - 2026-08-17

### Changed

- **`use-table-columns.ts` — резолв колонок из schema вынесен в `resolveTableColumns()`
  (`@letar/forms-core/table`).** Та же логика дублировалась почти дословно в `@letar/forms-shadcn`,
  `@letar/forms-angular`, `@letar/forms-vue`. `useTableColumns` теперь тонкая `useMemo`-обёртка
  над общей функцией. Публичный контракт не изменился.

## [2.5.1] - 2026-08-17

### Changed

- **`fieldDataGridFeatures` вынесен в `@letar/forms-core/table` (`createDataGridTableFeatures()`).**
  `field-data-grid.tsx` больше не держит собственную конфигурацию `tableFeatures({...stockFeatures,
  ...})` — она дублировалась почти дословно в `@letar/forms-shadcn` и `@letar/forms-angular` после
  миграции на `react-table`/`table-core` v9 (см. `2.5.0`). Публичный контракт `Form.Field.DataGrid`
  не изменился.

### Added

- Тесты для `Form.Field.DataGrid` (`field-data-grid.spec.tsx`) — рендер, сортировка, текстовый
  фильтр (регистрация через `filterFns`), пагинация, `rowSelection` (включая indeterminate
  чекбокс «выбрать всё» и bulk-удаление), рендер `virtualized` без падения. Раньше компонент был
  прикрыт только typecheck.

## [2.5.0] - 2026-08-17

### Changed

- **`@tanstack/react-table` `8.21.3` → `9.1.2` (полная миграция, не shim).** Затронут только
  внутренний движок `field-data-grid.tsx` (`Form.Field.DataGrid`): `useReactTable` → `useTable`,
  обязательный `features: tableFeatures({...})` (используется `stockFeatures` — весь набор фич
  v8, минус ручной подбор per-feature), row model factories (`sortedRowModel`/`filteredRowModel`/
  `paginatedRowModel`) регистрируются в `tableFeatures()`, а не как опции `useTable`. Строковый
  `filterFn: 'auto'` теперь требует явной регистрации через `filterFns` — без неё в v9 молча
  резолвится в no-op (не ошибка типов, поведенческий баг), зарегистрирован полный реестр
  `filterFns`. Виртуализация: переключатель v8 «не передавать `getPaginationRowModel`» заменён на
  `manualPagination: virtualized` — в v9 row model factories статичны на инстанс таблицы, не
  передаются условно per-render. Публичный контракт (`DataGridColumnDef`, `Form.Field.DataGrid`
  props) не изменился — потребители библиотеки ничего не меняют.

## [2.4.3] - 2026-08-13

### Fixed

- **`useFormHistory`: гидратационный мисматч при `persist: true`** — `sessionStorage`
  читался прямо в инициализаторе `useState` вместо `useEffect`. На SSR-странице это тот же
  класс бага, что уже чинили в `useLocalStorage`: сервер и первый клиентский рендер должны
  совпадать, реальное значение из `sessionStorage` подставляется только после гидратации
  (см. `.claude/docs/ssr-hydration-persisted-state.md`). Живых вызовов с `persist: true` в
  SSR-контексте в монорепо не найдено — фикс превентивный.

## [2.4.2] - 2026-08-13

### Added

- Внутренняя compile-time проверка `assertSameKeys` (`src/lib/declarative/assert-same-keys.ts`) —
  ловит рассинхрон набора ключей между реализацией `FormField`/`FormDocument`/`FormButton`/
  `ListButton` и ручными типами в `form-compound-types.ts`, которые каст `as unknown as
  FormComponent` иначе не проверяет. Не влияет на публичный API.

## [2.4.1] - 2026-08-12

### Changed

- **Серверный код перенесён под `src/server/`** — `src/lib/captcha/verify.ts` →
  `src/server/captcha/verify.ts`, `src/lib/server-errors/*` → `src/server/server-errors/*`. Даёт
  реальную защиту `no-restricted-imports` (React/Chakra) для этих файлов — раньше правило
  матчило только `**/src/server/**` и их не видело. `exports["./server-errors"]` в
  `package.json` физически указывает на новый путь, имя экспорта не изменилось. Новый подпуть
  `exports["./captcha/server"]` — `verifyCaptcha` раньше был доступен только из корневого
  барreля без явного subpath, хотя документация уже (ошибочно) ссылалась на несуществующий
  `@letar/forms/captcha` — исправлено на `@letar/forms/captcha/server` везде. `paths` обновлены
  в 19 приложениях-потребителях. Публичный API не изменился — только физическое расположение.

## [2.4.0] - 2026-08-12

### Added

- `useFormPersistence`/`persistence` (проп `<Form>`) — новая опция `excludeFields: string[]`.
  Поля из списка (пароль, номер карты, CVV, срок действия) никогда не попадают в снимок
  localStorage — вычищаются перед сериализацией (shallow omit), при восстановлении просто
  отсутствуют в `savedData`, форма их не перезаписывает. Зафиксировано как обязательное правило
  в `.claude/rules/forms.md` (принцип [Ководство §188](https://www.artlebedev.ru/kovodstvo/sections/188/)).
- `useFormPersistence` задокументирован в `libs/forms/README.md` (новый раздел «Черновики форм»)
  — раньше был только JSDoc в самом файле, на практике не подключался, потому что про него не
  вспоминали.

## [2.3.1] - 2026-08-12

### Fixed

- **`FormComponent['Document']` (тип, на который кастуется `Form`) не содержал три поля из
  Этапа 5** (`ForeignPassport`, `DepartmentCode`, `BirthCertificate`) — рантайм-объект
  `FormDocument` их содержал, но ручной интерфейс в `form-compound-types.ts` не обновили при их
  добавлении в 2.3.0. Следствие: TS-потребители `@letar/forms` не могли написать
  `<Form.Document.ForeignPassport />` — `TS2339`. Найдено при обновлении демо-страницы
  `apps/form-develop-app/documents-demo`. Заодно убран фантомный `OGRNIP` — типовая запись без
  соответствующего поля (никогда не было реализовано).

### Added

- Гайд по движку масок в `apps/form-docs` (`docs/guides/masks`, en+ru): модель токенов,
  режимы форматирования (`live`/`blur`/`off`), критерий «когда маска не нужна» (переменная
  длина), обязательные a11y-требования `Form.Field.MaskedInput`.
- `libs/form-mcp` — регрессионный тест против реального `libs/forms/docs/fields.md`
  (`field-registry.integration.spec.ts`), закрывающий класс инцидента «49 vs 56 полей» из
  бэклога: `list_fields`/`get_field_props`/`get_field_example` уже читали данные из markdown
  корректно (код не менялся), тест — только страховка от будущего рассинхрона.
- Демо документных полей (`apps/form-example/examples/documents`,
  `apps/form-develop-app/documents-demo`) дополнены пятью полями Этапа 5/6:
  `CorrAccount`, `Passport`, `ForeignPassport`, `DepartmentCode`, `BirthCertificate`.
- `libs/forms/README.md` — раздел «Маски ввода» со ссылкой на `MASK_ENGINE.md`.

Закрывает Фазу 8, Этап 7 (документация/MCP) — PLAN.md.

### Changed

- **`FieldPhone`/`FieldCreditCard` — форматтеры переведены на общий движок
  `@letar/forms-core/mask`** (закрывает хвост Фазы 8, Этапа 4). `formatPhoneNumber` и
  `formatCardNumber`/`formatExpiry` (`@letar/forms-core`, 0.6.0→0.6.1) теперь раскладывают
  цифры по слотам маски через `format()` вместо собственных ручных циклов — устранена
  дублирующая логика. Поведение не изменилось (все pre-existing тесты прошли без правок), UI
  компонентов не тронут. **Живой DOM-контроллер движка (`useMaskField`) сознательно не
  используется** ни для телефона (trunk-префикс `8` требует ретроактивной перетрактовки уже
  принятой цифры — несовместимо с посимвольным DOM-заполнением слотов), ни для банковской
  карты (compound-компонент с авто-переходом между полями и smart-expiry — не задача
  маскирования). Известная нерешённая проблема: каретка при редактировании середины номера
  телефона по-прежнему прыгает в конец (MASK_ENGINE.md §4) — требует того же DOM-контроллера,
  который несовместим с trunk-логикой.

## [2.3.0] - 2026-08-12

### Added

- **Фаза 8, Этап 5 — три новых документных поля** (MASK_ENGINE.md §7.1):
  `Form.Document.ForeignPassport` (загранпаспорт, `99 9999999`), `Form.Document.DepartmentCode`
  (код подразделения, `999-999`) — оба на движке `@letar/forms-core/mask`; и
  `Form.Document.BirthCertificate` (свидетельство о рождении) — **без маски** (переменная длина
  римской части серии, критерий §5.3), свободный ввод с нормализацией гомоглифов и разделителей
  на потере фокуса (`|||`→`III`, позиционное разведение латиница/кириллица `X`/`Х`).
- Три новых `zRu`-валидатора: `zRu.foreignPassport()`, `zRu.departmentCode()`,
  `zRu.birthCertificate()` (+ `normalizeBirthCertificate` для прямого использования).

## [2.0.5] - 2026-08-12

### Fixed

- **`document-fields.spec.ts` не тестировал реальные документные поля** — все 8
  `describe`-блоков (ИНН, БИК, ОГРН, СНИЛС, КПП, паспорт, расчётный/корр. счёт) держали
  собственные локальные копии `validate`, местами разошедшиеся с продовым кодом: ИНН-12 и
  СНИЛС вообще не проверяли контрольную сумму (`return undefined // Упрощённая проверка`),
  ОГРН считал контрольную сумму заново через `BigInt(...) % 11n` вместо `validateOgrn`, КПП —
  своей регуляркой вместо `validateKpp`. Ни один компонент (`FieldINN`, `FieldSNILS` и т.д.) не
  импортировался и не рендерился — реальное поведение полей (маска, рендер, отображение
  ошибки) не было покрыто вовсе.
  - Переписан в `document-fields.spec.tsx` (сменил расширение — тестам нужен JSX):
    рендерит настоящие `Form.Document.*` через `@testing-library/react` +
    `@testing-library/user-event`, значения для валидных/невалидных случаев проверены напрямую
    через `validateInn10`/`validateInn12`/`validateOgrn`/`validateSnils`/`validateBik`/
    `validateKpp` из `@letar/forms-core/validators/ru` (те же контрольные значения, что и в
    `libs/forms-core/.../validators/ru/__tests__/*.spec.ts`).
  - ⚠️ Найдено при вводе: маска `*` (любой символ, `Form.Document.KPP`) заполняет
    незаполненные позиции placeholder-символом уже при фокусе — `value` всегда 9 символов,
    поэтому короткий ввод не отличить от невалидного формата через `length`-проверку. Тест на
    длину заменён на ввод заведомо невалидного 9-символьного значения (`ABCD01001`, буквы в
    первых 4 позициях).
  - `FieldPassport`/`FieldBankAccount`/`FieldCorrAccount` не импортируют реальные
    `validatePassport`/`validateBankAccountWithBik` (сами поля их не вызывают — только проверка
    длины/префикса) — тесты проверяют фактическое поведение компонента, не выдуманную
    интеграцию с валидатором, которого там нет.
- **`field-masked-input.spec.tsx` проверял только рендер, не маскирование** — добавлена
  проверка реального форматирования через `use-mask-input` (посимвольный ввод с цифровой и
  буквенной маской, отклонение символов вне маски, форматирование начального значения по
  фокусу).

## [2.0.4] - 2026-08-12

### Fixed

- **`Form.Field.Phone` терял цифру при вводе номера с ведущей `8`.** Самый привычный для России
  способ набора (`89185568172`) давал `+7 (891) 855-68-17` вместо `+7 (918) 556-81-72`: восьмёрка
  занимала первую позицию кода региона, а последняя цифра молча отбрасывалась. Ошибки при этом не
  показывалось — маска выглядела полностью заполненной, поэтому подмену нельзя было заметить.
  Затрагивало и Chakra-, и shadcn-скин (общий форматтер `@letar/forms-core/phone`).
  - Исправлено в `formatPhoneNumber`: междугородний префикс снимается по таблице
    `TRUNK_PREFIXES` (`'7' → '8'`, покрывает РФ и Казахстан).
  - ⚠️ Префикс снимается **только при переполнении маски**, а не по первой же цифре — иначе
    пострадали бы коды регионов, которые сами начинаются с восьмёрки (812 Санкт-Петербург,
    843 Казань, 861 Краснодар, 8482 Тольятти). Отличить `8`-префикс от `8`-в-коде можно только
    по общему числу цифр.
  - 7 новых тестов в `format-phone.spec.ts`, включая регресс-защиту на питерский номер и на
    страну без trunk-префикса (США: `8005551234` → `+1 (800) 555-1234`).
  - Проверено в браузере на `form-develop-app`: `89185568172` → `+7 (918) 556-81-72`,
    `8123456789` → `+7 (812) 345-67-89`.
  - Найдено при исследовательской сессии по mask-движку, разбор — [MASK_ENGINE.md](./MASK_ENGINE.md) §4.

## [2.0.3] - 2026-08-11

### Changed

- **Изолированы тяжёлые peer-deps четырёх полей через `lazy()` + dynamic `import()`** — паттерн
  `Form.Captcha` (`captcha-field.tsx`) применён к `FieldRichText`, `FieldMaskedInput`,
  `Form.Document.*` (`createDocumentField`) и `FieldDataGrid`/`FieldTableEditor`. До этого
  форма с двумя простыми полями (например строка + пароль) требовала резолва `@tiptap/*` в
  графе сборки — `FieldRichText` и `FieldMaskedInput` лежали в одном tsup-entry `fields/text`,
  что `use-mask-input` для `Form.Document.*` резолвился для ЛЮБОГО потребителя `@letar/forms`
  (реэкспорт из корневого barrel `lib/declarative/index.ts`), а `@tanstack/react-table`/
  `@tanstack/react-virtual` — для любого потребителя `FieldTableEditor`, даже не использующего
  `FieldDataGrid` (общий барrel `form-fields/table/index.ts`).
  - `FieldRichText`: реализация вынесена в `field-rich-text-impl.tsx`, экспорт —
    `createLazyComponent()` (общий хелпер `lazy-component.tsx`, ранее использовался только в
    `createForm`'s `extraSelects`/`extraComboboxes`).
  - `FieldDataGrid`/`FieldTableEditor`: та же обёртка в `form-fields/table/index.ts`.
  - `FieldMaskedInput`/`createDocumentField`: компонент лёгкий (обычный `Input`), поэтому вместо
    `React.lazy`+`Suspense` — точечный dynamic `import('use-mask-input')` внутри ref-колбэка
    (маска применяется на первый рендер асинхронно, без визуальной задержки самого поля).
  - Публичный API не изменился — импорт `Form.Field.RichText`/`Form.Field.DataGrid`/
    `Form.Field.TableEditor`/`Form.Document.*` тот же, пропсы те же.
  - Тесты, синхронно проверявшие DOM сразу после `render()` (`field-rich-text.spec.tsx`,
    `table-selection.spec.tsx`), переведены на `waitFor`/`findBy` — резолв ленивого чанка
    занимает как минимум один микротаск.

## [2.0.2] - 2026-08-10

### Changed

- **`FormSteps`: логика навигации/состояния/персистенции шагов (`use-step-state.ts`,
  `use-step-navigation.ts`, `use-step-persistence.ts`) переехала в `@letar/forms-react`
  (0.2.1) — было продублировано почти дословно в `@letar/forms-shadcn` при портировании
  `FormSteps` на shadcn-скин (0.16.0). Единственное реальное отличие между версиями —
  `hiddenFields`-интеграция с `Form.When`, которой нет в shadcn-скине — сохранено:
  `hiddenFields` в `useStepNavigation` теперь опциональный параметр (по умолчанию пустое
  множество), `useStepState` по-прежнему всегда несёт `hiddenFields`/`hideFieldsFromValidation`/
  `showFieldsForValidation` — скины без Form.When просто их не используют. Публичный API
  `@letar/forms` не изменился: `StepInfo`/`StepDirection` из `form-steps-context.tsx`
  реэкспортируются из `@letar/forms-react`, `index.ts` пакета — без изменений.

## [2.0.1] - 2026-08-10

### Fixed

- **`FieldAddress`/`FieldCity`: убран React-warning «Cannot update a component while rendering a
  different component» на непустых `defaultValues`.** Тот же баг, что был найден и исправлен в
  `@letar/forms-shadcn` 0.13.2 (симметричный код в Chakra-версии, не унаследован, обнаружен
  отдельно) — синхронный `setInputValue()` в теле `render()` переехал в `useEffect` на верхнем
  уровне `useFieldState`, куда теперь прокидывается `form`/`fullPath` через новый параметр
  `@letar/forms-react`'s `useFieldState` (CHANGELOG `@letar/forms-react` 0.2.0). Поведение полей
  не изменилось.

## [2.0.0] - 2026-08-10

### Breaking

- **`BaseFieldProps`, публично экспортируемый из `@letar/forms`, теперь другой тип.** Старый
  легаси-тип (`src/lib/types.ts`, минимальный набор полей старого `ChakraFormField`-API:
  `label?: string`, без `tooltip`/`asyncValidate`) переименован в `LegacyFieldProps`. Имя
  `BaseFieldProps` освобождено под реальный тип, от которого фактически наследуются все
  56 полей библиотеки (`label?: ReactNode`, `tooltip`, `asyncValidate` и т.д.) — он и раньше
  использовался внутри (`StringFieldProps extends BaseFieldProps` и т.д.), но публично не
  экспортировался под этим именем, из-за чего `BaseFieldProps` и реальные field-props типы были
  структурно несовместимы (нельзя было присвоить `StringFieldProps` в `BaseFieldProps`).
  Потребители, импортирующие `BaseFieldProps` напрямую из `@letar/forms` для типизации старого
  `ChakraFormField`-API — используйте `LegacyFieldProps`. Проверено: ни одно приложение
  монорепо не импортирует `BaseFieldProps` из `@letar/forms` напрямую.

## [1.6.0] - 2026-08-09

### Changed

- **Композиционный слой вынесен в `@letar/forms-react` (Фаза 7.3, шаги 3-4).** `createField`,
  `FieldWrapper`, `FieldErrorBoundary`, контекст формы, `FormGroup`, хуки поля
  (`useResolvedFieldProps`, `useAsyncFieldValidation`, `useAsyncSearch`, `useDebounce`),
  React-часть i18n и не зависящие от UI типы (`BaseFieldProps`, `DeclarativeFormContextValue`)
  переехали в новый пакет — React и TanStack Form там есть, UI-библиотеки нет. `@letar/forms`
  стал тонким потребителем: связывает слой со своим `chakraUIKit` одной строкой в
  `form-fields/base/primitives.ts`.
- **Публичный API не изменился.** Все старые пути импорта работают: на местах переехавших
  модулей оставлены реэкспорт-шимы, поэтому ни одно из 56 полей не правилось. Проверено на
  потребителях (`form-develop-app`, `form-docs`, `dashboard`, `form-example`, `archetest`,
  `grandslamcup`, `mandala`, `kami`, `auth-hub`, `animatrona*`, `label-printer-desktop` и шесть
  приватных приложений) — `typecheck:tsgo` зелёный.
- **Ядро не зависит от нового слоя.** `type:core` теперь не зависит ни от `type:ui`, ни от
  `type:core-react`; у самого `forms-react` своя линт-граница против UI-библиотек. Обе проверены
  негативной пробой.

### Fixed

- **Потребители получили полный набор `paths` на подпути `@letar/forms-core`.** Было прописано
  9 подпутей из 15 — недостающие (`/uikit`, `/i18n`, `/address`, `/table`, `/phone`,
  `/credit-card`) всплыли сразу, как только композиционный слой начал их импортировать.
  Дописаны во все 17 приложений-потребителей, чтобы следующее такое использование не ломало их
  заново.

- **Починена публикация типов: `.d.ts` больше не ссылаются на внутренние `@letar/*`.**
  `noExternal` инлайнит внутренние пакеты только в JS-бандл — декларации собирает отдельный
  проход, и в `dist/*.d.ts` оставались импорты `@letar/forms-core/...`, которых в npm нет
  (дефект существовал с Фазы 7.1, `forms-react` его только унаследовал). Причина того, что
  флаг `dts: { resolve: [...] }` выглядел неработающим: tsup строит `external` для dts-прохода
  как `dependencies + peerDependencies`, всё оттуда rollup помечает внешним **до** плагинов, и
  резолвер не вызывается вовсе. `@letar/forms-core`/`@letar/forms-react` переехали в
  `devDependencies` — это внутренние слои, а не npm-пакеты, потребитель их не устанавливает.
  Проверено установкой `npm pack`-тарбола в чистый проект вне монорепо: `tsc --noEmit` зелёный,
  негативный контроль (`name={42}`) даёт `TS2322` — типы настоящие, а не `any`.

### Known issues

- **Два разных `BaseFieldProps` в библиотеке.** Наружу из `@letar/forms` экспортируется legacy-тип
  из `src/lib/types.ts` (`label?: string`, без `tooltip`/`asyncValidate`) — он существует с первого
  коммита и относится к старому API `ChakraFormField`. Поля же используют другой `BaseFieldProps`
  (из `@letar/forms-react`, `label?: ReactNode`). Присвоение `StringFieldProps` → `BaseFieldProps`
  у внешнего потребителя не проходит. Не регресс, но переименование публичного типа — breaking
  change, поэтому вынесено отдельным решением.

## [1.5.0] - 2026-08-09

### Changed

- **UIKit-контракт расширен и доведён до композиционного слоя (Фаза 7.3, шаги 1-2).** Аудит
  перед стартом shadcn-скина показал, что Этап 4 Фазы 7.1 закрыл только слой контролов: сборка
  формы ниже уровня поля по-прежнему импортировала Chakra напрямую, в обход контракта. Найдено
  9 таких точек; закрыты пять из них — `FieldWrapper`, `FieldErrorBoundary`, `FieldLabel` и обе
  кнопки массива (`Form.Group.List.Button.Add`/`.Remove`) теперь рендерят через
  `chakraUIKit`, а не через собственные импорты Chakra.
- **Стилевые детали убраны из контракта в адаптер.** Два места протаскивали конкретные
  Chakra-токены сквозь границу: `FieldWrapper` красил рамку через `css`-проп
  (`borderColor: 'blue.200'`), кнопка удаления несла `colorPalette="red"`. Заменены на
  семантику — `validating?: boolean` у `FieldRoot` и `tone: 'danger'` у кнопок; как это
  выглядит, решает реализация контракта.
- **`useGroupedOptions` расслоён.** Хук смешивал чистую группировку опций с построением
  `createListCollection` — рантайм-структуры Ark UI. Логика группировки вынесена в
  `@letar/forms-core/uikit` (`groupOptions`, `hasGroups`, `getOptionLabel` — framework-free,
  12 тестов), построение коллекции остаётся деталью Chakra-адаптера. Это была протечка на
  уровне **данных**, а не рендера: shadcn-скин не имеет `createListCollection` вовсе, и
  подменить её примитивом UIKit было невозможно.

### Added

- Новые примитивы контракта: `Tooltip`, `RequiredIndicator`, `ErrorFallback`, расширенные
  `Button`/`IconButton` (`type`/`variant`/`size`/`tone`), тип `UIKitTone`.
- `libs/forms-core/src/lib/uikit/group-options.ts` + 12 тестов.
- Тесты на `FieldErrorBoundary` (4) — компонент не был покрыт вовсе, хотя именно он решает,
  увидит ли пользователь сломанное поле или потерю всей формы.

### Notes

- Публичный API `@letar/forms` не изменился — правки внутренние.
- Оставшиеся точки связанности композиционного слоя (`create-field.tsx` с его дефолтным
  `FieldError`-хелпером, `field-tooltip.tsx`, `selection-field-label.tsx`) ждут решения по
  размещению React-слоя — см. `PLAN.md`, Фаза 7.3.

## [1.4.9] - 2026-08-09

### Fixed

- **`build:npm` мог опубликовать пакет со старой версией.** `dist/package.json` копировался
  голым `cp` из `package.publish.json`, у которого было собственное поле `version`, независимое
  от `libs/forms/package.json` — на момент находки разошлись на два минора (`1.2.0` против
  `1.4.8`). Тот же класс ошибки, что и рассинхрон `paths`/vitest-alias/tsconfig — вручную
  синхронизируемое поле рано или поздно расходится. Фикс — `version` убрано из
  `package.publish.json` вовсе, `dist/package.json` теперь собирает
  `scripts/write-publish-package-json.mjs` (мёржит шаблон `package.publish.json` с актуальной
  версией из `package.json`), рассинхрон структурно невозможен.

## [1.4.8] - 2026-08-09

### Fixed

- **`build:npm` был сломан — публикация на npm не проходила.** `tsconfig.publish.json` не
  обновлялся вместе с ростом subpath-экспортов `forms-core` за Фазу 7.1 (`paths` покрывал 8 из
  15, `rootDir: "src"` исключал `forms-core` из программы) — отдельный проход
  `tsc --project tsconfig.publish.json` в `build:npm` падал на 80 ошибках TS6059/TS6307,
  `.d.ts` не генерировались вовсе. Найдено диагностикой Фазы 7.2 (standalone-проверка вне
  монорепо — TS-потребитель получал `TS7016: Could not find a declaration file`).
  Фикс — декларации теперь генерирует сам `tsup` (`dts: true`) синхронно со списком `entry`,
  отдельный `tsc`-проход убран из `build:npm`; `composite`/`outDir`/`rootDir` в
  `tsconfig.publish.json` больше не нужны (они принадлежали tsc-project-build режиму).
  Рассинхрон `paths` со списком subpath-экспортов `forms-core` теперь структурно невозможен —
  тот же принцип, что и у vitest-alias фикса в 1.4.7.

## [1.4.7] - 2026-08-09

### Changed

- **UIKit-контракт `forms-core` + пруф на 3 полях (Фаза 7.1, Этап 4) — завершает расслоение
  ядра.** Новый subpath `@letar/forms-core/uikit` — типы-only интерфейс (~20 примитивов из
  аудита связанности 2026-07-05), описывающий, что полю нужно от UI-библиотеки: `FieldRoot`,
  `FieldLabel`, `FieldError`, `Input`, `Checkbox`, `Select` реализованы и используются;
  `NumberInput`, `NativeSelect`, `Combobox`, `RadioGroup`, `SegmentGroup`, `PinInput` и layout
  (`Box`/`HStack`/`VStack`/`Text`/`Button`/`IconButton`) — типизированы, но пока без адаптера
  (не мигрировали поля). `Form.Field.String`, `Form.Field.Checkbox`, `Form.Field.Select`
  переведены на потребление контракта через `chakraUIKit` (`libs/forms`) вместо прямого импорта
  Chakra — это единственное место, где контракт связывается с конкретной UI-библиотекой; будущий
  `forms-shadcn` реализует тот же контракт без изменений в самих полях. Публичный API
  `@letar/forms` не изменился, 750/750 тестов зелёные.
- **Fix:** `libs/forms/vitest.config.ts` резолвил `@letar/forms-core/*` через ручной
  per-subpath alias-список, рассинхронизировавшийся при добавлении нового subpath (падало 66/98
  тестов, см. 1.4.6). Заменено на программную генерацию из `forms-core/package.json` → `exports`
  — рассинхрон теперь структурно невозможен. Попутно найден и исправлен второй баг того же
  участка: `rollup-plugin-alias` матчит объектные алиасы по префиксу, и ключ `@letar/forms-core`
  без подпути обязан сортироваться после всех подпутей — иначе перехватывает `/schema`, `/utils`
  и т.д. раньше их собственной записи.

## [1.4.6] - 2026-08-09

### Changed

- **Внутренний рефакторинг (Фаза 7.1, Этап 3в-3г) — без изменений публичного API и поведения.**
  Chakra/React-free утилиты `credit-card` (luhn, detectBrand, formatExpiry, formatCardNumber,
  creditCardSchema), `format-phone`, `table-utils` (+ чистые типы из `table-types`), DaData
  address provider и `create-form-error-map` вынесены в `@letar/forms-core` (dependency-free
  ядро). Все прежние пути импорта (`@letar/forms`, `@letar/forms/i18n`, локальные `./providers`,
  `./table-types`/`./table-utils`) продолжают работать — реэкспорт-шимы.

## [1.4.5] - 2026-08-09

### Added

- **Провайдер Yandex SmartCaptcha для `Form.Captcha`.** Запрошено для приложения-потребителя (152-ФЗ —
  Turnstile/reCAPTCHA/hCaptcha отправляют IP и телеметрию браузера на зарубежные серверы,
  SmartCaptcha хранит данные в РФ). `provider="smartcaptcha"` + новый файл
  `captcha/providers/smartcaptcha.tsx` (лениво грузит `smartcaptcha.cloud.yandex.ru/captcha.js`,
  тот же паттерн explicit-render, что у `hcaptcha.tsx`). Серверная верификация через
  `verifyCaptcha({ provider: 'smartcaptcha', ... })` — нормализует нестандартный формат ответа
  SmartCaptcha (`{status, message, host}` вместо `{success, 'error-codes', hostname}`) и другие
  имена полей запроса (`secret`+`token`+`ip` вместо `secret`+`response`+`remoteip`) под общий
  `CaptchaVerifyResult`, прозрачно для потребителя.

## [1.4.4] - 2026-08-09

### Fixed

- **`Form.Field.Phone` не работал в WebKit при посимвольном вводе.** Компонент использовал
  `use-mask-input` (imask) — библиотека мутирует DOM-элемент напрямую в обход React, и это
  конфликтовало с controlled `value` конкретно при быстром посимвольном вводе в WebKit
  (Chromium/Firefox проходили). Найдено в e2e-тесте приложения-потребителя —
  все 4 теста падали на шаге ввода телефона (`--project=webkit`). Фикс — маска теперь
  форматируется чистым JS на каждый `onChange` (новый `specialized/utils/format-phone.ts`),
  без сторонних DOM-мутирующих библиотек — тот же паттерн, что уже используется в
  `credit-card-field.tsx`. Добавлен регрессионный тест на посимвольный ввод через
  `userEvent.type` в `field-phone.spec.tsx`.

## [1.4.3] - 2026-07-22

### Fixed

- **Утечка подписки `form.store` при рассинхроне версий `@tanstack/store`.** В установленной у части
  приложений версии (`@tanstack/store@^0.11.0`, тянется транзитивно через `@tanstack/form-core@1.33.x`)
  `subscribe()` возвращает объект `{ unsubscribe }`, а не bare-функцию (как в `0.7.x`/`0.9.x`). Три
  места в `libs/declarative/` (`form-subscribe.tsx`, `use-active-filters-count.ts`,
  `use-form-url-sync.ts`) и одно в `libs/history/use-form-history.ts` вызывали/возвращали результат
  `subscribe()` так, будто это всегда функция — `as any`-каст скрывал ошибку типов, но в рантайме
  cleanup либо не вызывался (подписка утекала на каждый mount/unmount), либо кидал
  `TypeError: ... is not a function`. `form-steps-step.tsx` был асимметричен в обратную сторону —
  предполагал только объектную форму. Найдено при разборе краша вкладки браузера в `apps/mandala`
  (см. `apps/mandala/PLAN_COMPLETED.md`), где точно такой же баг сидел в двух компонентах
  `@letar/admin-ui` (`SlugField`/`SeoField`, коммит `a5893e7c`). Все 6 мест приведены к одному
  безопасному паттерну (проверка `typeof subscription === 'function'`).
- **Новый `useFormStoreSubscribe(form, callback, deps)`** (`libs/forms/src/lib/utils/`, экспортирован
  из корневого `index.ts`) — общий хелпер для подписки на `form.store` внутри `useEffect`, инкапсулирует
  проверку формы возврата `subscribe()`. Один источник правды вместо копипасты этой проверки по коду;
  используется в `use-active-filters-count.ts`. Остальные затронутые файлы оставлены с инлайн-фиксом —
  у них есть дополнительная логика в cleanup (debounce-таймеры), не покрываемая общим хелпером.

## [1.4.2] - 2026-07-16

### Fixed

- **GET-утечка данных в URL до hydration:** `method="post"` на корневом `<form>` в `FormSimple` и
  `FormWithApi` (`src/lib/declarative/form-root/`). Без гидрации React форма сабмитится нативным
  GET — чувствительные поля (пароли и т.п.) попадают в URL/history/Referer/access-логи. Найдено
  кросс-приложенческим аудитом логин-форм монорепо. Чисто аддитивный атрибут, без breaking changes.

## [1.4.0] - 2026-05-22 — Form as State Manager

### Added

- **`Form.Subscribe`** — компонент подписки на значения формы с опциональным debounce:
  - `<Form.Subscribe>{(values, state) => ...}</Form.Subscribe>` — немедленная подписка (live preview)
  - `<Form.Subscribe debounce={300}>{(filters) => ...}</Form.Subscribe>` — debounced (фильтры → API-запросы)
  - `state.isDirty` / `state.isSubmitting` доступны в render prop
- **`Form.UrlSync`** — renderless-компонент двусторонней синхронизации формы с URL-параметрами:
  - Размещается внутри `<Form>`, подписывается на изменения, пишет в URL с debounce
  - Пропускает поля с дефолтными значениями — URL остаётся чистым
  - Сохраняет сторонние параметры (`utm_*`, `ref`, etc.)
  - Поддержка Next.js `router.replace` через проп `router`
- **`useFormUrlSync(options)`** — хук для чтения initial values из URL при маунте:
  - Умная типизация: `number` → `Number()`, `boolean` → `=== 'true'`, `string[]` → повторяющиеся params
  - Whitelist полей — защита от инъекций через URL
- **`readUrlValues(fields, defaults, searchParams?)`** — чистая функция (тестируема без React)
- **`useFormRef()`** — создаёт ref для доступа к инстансу формы снаружи дерева `<Form>`:
  - Передаётся как `<Form formRef={ref}>` → `ref.current.reset()`, `ref.current.setFieldValue()` и др.
- **`useActiveFiltersCount(defaults)`** — возвращает количество полей, отличающихся от дефолтов:
  - Поддерживает массивы (сравнение без учёта порядка), объекты, примитивы
  - Используется для бейджей «Фильтры (3)»
- **`onSubmit` теперь опциональный** — `<Form initialValue={...}>` без `onSubmit` работает как state-контейнер
- **`formRef` prop** на `<Form>` — передаёт инстанс TanStack Form во внешний ref после инициализации

### Documentation

- Новая статья [`libs/forms/articles/14-forms-as-state.md`](./articles/14-forms-as-state.md)
- Новый docs-гайд [`guides/filters-state.mdx`](../../apps/form-docs/content/docs/guides/filters-state.mdx) (EN + RU)
- Обновлены `MAPPING.md` и `PLAN.md`

## [1.3.0] - 2026-04-10 — Testing Utilities + URL Prefill

### Added

- **@letar/forms/testing** — новый entry point с хелперами для тестирования форм:
  - `renderForm()` — рендер в ChakraProvider + привязанные хелперы
  - `fillField()` — заполнение полей по data-field-name (text, number, checkbox)
  - `submitForm()` — поиск и клик кнопки сабмита
  - `expectFieldError()` / `expectNoFieldError()` / `expectFieldValue()` — ассерты
  - `goToStep()` / `expectActiveStep()` — мультистеп хелперы
  - `addItem()` / `removeItem()` / `expectItemCount()` — массивы
  - `renderComparison()` / `renderReadOnlyView()` — утилитарные компоненты
  - `TestWrapper` — централизованный ChakraProvider wrapper
- **useUrlPrefill()** — хук для автозаполнения формы из URL-параметров (whitelist, маппинг, массивы, вложенные объекты, cleanUrl)
- **generatePrefillUrl()** — генерация маркетинговых ссылок с предзаполненными параметрами

### Documentation

- Обновлены GitHub READMEs: letar-forms (56 fields, новые фичи), zenstack-form-plugin (бейджи), letar-form-mcp (56 fields)
- Добавлены MDX guides (EN+RU) и демо-страницы в form-docs для testing-utilities и url-prefill
- Добавлены примеры в form-example с навигацией

## [0.84.3] - 2026-04-04 — Fix: TableEditor checkbox selection

### Fixed

- **TableEditor selectable** — клик по чекбоксу одной строки выделял все строки. Причина: Chakra Checkbox без уникального `id` и `Checkbox.Indicator` внутри `Checkbox.Control` вызывал коллизии label-input привязок. Добавлены уникальные `id` и `Checkbox.Indicator`.

### Added

- **table-selection.spec.tsx** — 3 unit-теста для проверки изолированного выделения строк

## [0.84.2] - 2026-04-04 — Аудит документации: 56 полей задокументированы

### Added

- **docs/analytics.md** — полная документация аналитики форм (useFormAnalytics, 4 адаптера, AnalyticsPanel, события)
- **docs/fields.md** — добавлены 17 недокументированных полей: Document (7), Survey (3), YesNo, TableEditor, DataGrid, Hidden, Calculated, Signature, CreditCard
- **docs/form-level.md** — добавлены секции: Captcha, Analytics.Panel, History.Controls, Comparison, ReadOnlyView, Skeleton, DependsOn
- **docs/api-reference.md** — добавлены: useFormHistory, useFormAnalytics, useFormAutosave, mapServerErrors, applyServerErrors, deepEqual, safeStringify

### Improved

- **README.md** — обновлён счётчик полей: "50+" → "56"
- **docs/fields.md** — обновлён счётчик: "40 типов" → "56 типов", добавлены 6 новых категорий полей

## [0.84.1] - 2026-04-04 — Аудит качества: unit-тесты ядра и документных полей

### Added

- **create-form.spec.tsx** — 10 unit-тестов для фабрики createForm (extraSelects, extraComboboxes, extraListboxes, extraFields, комбинирование)
- **form-autosave.spec.ts** — 12 unit-тестов для useFormAutosave (saveNow, loadDraft, localStorage fallback, callbacks, HTTP метод, draftId)
- **document-fields.spec.ts** — 27 unit-тестов для валидации документных полей (ИНН, БИК, ОГРН, СНИЛС, КПП, паспорт, р/с, корр. счёт)

### Improved

- **TESTING_PLAN.md** — актуализированы метрики (109 файлов, 1074 теста; убраны завышенные планируемые числа)
- Метрики: 112 тестовых файлов, 1074 теста (было 109/1020)

## [0.84.0] - 2026-04-04 — P3 тесты + документация DX-фич

### Added

- **5 unit-тестов P3**: creditCardSchema, KPP validator, table-utils (6 функций), captcha verify (3 провайдера), useConversationalState
- **5 MDX guides** (form-docs): comparison, depends-on, readonly-view, form-skeleton, debug-values
- **4 demo pages** (form-docs): comparison, depends-on, debug-values, form-templates
- **3 example pages** (form-example): comparison, depends-on, debug-values

### Improved

- Навигация form-example: +3 ссылки (Comparison Diff, DependsOn, Debug Values)
- meta.json form-docs: +5 guide slugs
- Метрики: 109 тестовых файлов, 1020 тестов (было 104/951)

## [0.83.0] - 2026-04-04 — DragHandle, SVG export, async validation Spinner

### Added

- **Signature SVG Export** — новый проп `exportFormat: 'png' | 'svg'` для поля подписи
  - Draw mode: запись stroke-координат → SVG `<path>` элементы
  - Typed mode: SVG `<text>` элемент с курсивным шрифтом
  - Векторный формат для печати без потери качества
  - XSS-защита через `escapeXml()` для typed mode
  - По умолчанию `'png'` — полная обратная совместимость
  - 10 unit-тестов для SVG утилит

### Improved

- **TableEditor DragHandle** — заменён текстовый ⋮ на полноценный `DragHandle` компонент из @dnd-kit с keyboard support, aria-label и grab/grabbing курсором
- **Async Validation Spinner** — заменён текст "⟳ Проверяю..." на Chakra `Spinner` компонент + синяя рамка на input при валидации (`data-validating` атрибут)

## [0.82.0] - 2026-04-04 — P2 тесты, lint/typecheck фиксы, E2E инфраструктура

### Fixed

- **honeypot.tsx** — tabIndex вынесен из style в JSX prop (TS2353)
- **field-file-upload.tsx** — добавлен generic FileUploadFieldState в createField (TS2322/TS2349)
- **field-signature.tsx** — placeholder/disabled из resolved вместо componentProps (TS2339)
- **rate-limiter.ts** — убрана неиспользуемая переменная attemptVersion (TS6133)
- **map-server-errors.ts** — `==` → `===` (eqeqeq)

### Tests

- 8 новых P2 unit-тестовых файлов: SegmentedGroup, Tags, CheckboxCard, RadioCard, Schedule, Address, RichText, City
- 828 тестов в 81 файле (100% проходят)
- E2E инфраструктура: form-example-e2e с Playwright (5 тестов: basic, validation, multi-step, conditional, groups)

## [0.81.0] - 2026-04-04 — Баг-фиксы, типобезопасность, тестовое покрытие

### Fixed

- **AbortController в FieldAddress** — отмена in-flight запросов при новом вводе и unmount, устранён race condition
- **deepEqual()** — замена JSON.stringify на корректное глубокое сравнение в FormComparison и RelationFieldProvider
- **safeStringify()** — безопасная сериализация объектов с circular refs в FormComparison и FormReadOnlyView

### Improved

- **Типобезопасность** — RelationConfig: `any` → `unknown`, убраны eslint-disable комментарии

### Tests

- 8 новых тестовых файлов: deepEqual, safeStringify, Rating, PinInput, OTPInput, ColorPicker, Editable, NumberInput, Autocomplete, Listbox
- 802 теста в 73 файлах (100% проходят)

## [0.80.0] - 2026-04-04 — DX фичи: Analytics, History, ServerErrors, ReadOnly, Skeleton, Comparison, DependsOn

### Added

- **mapServerErrors()** — автоматический маппинг серверных ошибок на поля формы
  - Автодетект формата: Prisma P2002/P2003/P2025/P2014, ZenStack policy/db-query, Zod flatten, ActionResult
  - `applyServerErrors(form, mapped)` для TanStack Form
  - Кастомный fieldMap для constraint → поле маппинга
  - Locale: ru/en, subpath `@letar/forms/server-errors`
  - 24 unit-теста, bench: 10M+ ops/sec
- **useFormHistory()** — Undo/Redo для форм (Ctrl+Z/Ctrl+Y)
  - Debounced structuredClone снапшоты
  - Keyboard shortcuts (Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y)
  - HistoryControls — визуальные кнопки ↩/↪
  - Persist в sessionStorage (опционально)
- **Form.Analytics** — встроенная field-level аналитика форм
  - useFormAnalytics() — focus/blur/error/correction/abandon/complete
  - AnalyticsPanel — dev-only live-панель
  - 4 адаптера: Umami, Яндекс Метрика, GA4, PostHog
  - Subpath `@letar/forms/analytics`, bench: 25M+ ops/sec
- **FormReadOnlyView** — отображение данных формы в режиме чтения
  - Автоматические labels из Zod .meta({ ui: { title } })
  - exclude/include, compact mode, кастомные formatters
- **FormSkeleton** — loading state из Zod-схемы
  - Автоопределение количества полей из schema
  - showSubmit, configurable fieldHeight/gap
- **FormComparison** — diff-view (было → стало)
  - Подсветка изменённых полей, onlyChanged mode
  - Labels из Zod .meta(), exclude, кастомные labels
- **FormDependsOn** — каскадный рендеринг по значению поля
  - cases map: значение → children, fallback

### Tests

- 59 новых unit/render тестов + 13 E2E + 16 бенчмарков

## [0.78.0] - 2026-04-03 — Captcha + CreditCard (Фазы 29-30)

### Added

- **Form.Captcha** — CAPTCHA для защиты форм (Cloudflare Turnstile, Google reCAPTCHA, hCaptcha)
  - Провайдер-абстракция с lazy loading
  - Серверная верификация через `verifyCaptcha()`
  - Интеграция с `createForm({ captcha: {...} })`
- **Form.Field.CreditCard** — ввод данных банковской карты
  - Авто-форматирование номера (4-4-4-4 / 4-6-5 для Amex)
  - Определение бренда по BIN (Visa, MC, Amex, МИР, JCB, Discover, UnionPay, Maestro)
  - Luhn валидация, MM/YY expiry
  - Готовая Zod-схема `creditCardSchema()`
  - SVG иконки брендов (inline)
  - Accessibility: role="group", aria-label, inputMode="numeric"

### Dependencies

- `@marsidev/react-turnstile` — peer dependency для Turnstile

## [0.77.0] - 2026-04-03

### Improved

- **DataGrid** — column reordering: drag заголовки колонок для изменения порядка
- **DataGrid** — diff highlighting: изменённые ячейки подсвечиваются жёлтым
- **MatrixChoice** — keyboard навигация: стрелки для перемещения между ячейками, Enter/Space для выбора

## [0.76.0] - 2026-04-03

### Improved

- **DataGrid** — виртуализация 1000+ строк через @tanstack/react-virtual (`virtualized` prop)
  - Автоматический scroll-container с фиксированной высотой
  - Пагинация автоматически отключается при виртуализации
  - overscan: 10 строк для плавной прокрутки
- **DataGrid** — column resizing: drag границы колонок (`columnResizing` prop)
  - Визуальный индикатор resize при перетаскивании
- **DataGrid** — расширенные фильтры уже поддерживают text (range, select, date — через кастомные filterFn)
- **MatrixChoice** — подсветка незаполненных строк красным при required + ошибке валидации
- **Async Validation** — loading indicator "Проверяю..." в FieldError при isValidating
- **TableEditor** — DnD сортировка строк через SortableWrapper (@dnd-kit)
- **TableEditor** — responsive mobile card view (карточки на sm breakpoints)

## [0.75.0] - 2026-04-03

### Added

- **`Form.Field.DataGrid`** — редактируемая таблица данных на TanStack Table (Фаза 16.2)
  - TanStack Table v8 под капотом
  - Сортировка по клику на заголовок (↑↓)
  - Текстовые фильтры по колонкам
  - Пагинация (кнопки Назад/Далее, номер страницы)
  - Inline editing: клик по ячейке → Input
  - Row-level save (`onRowSave` callback)
  - Чекбокс-выбор строк + bulk delete
  - Diff от TableEditor: DataGrid — для существующих данных с фильтрацией/сортировкой/пагинацией

### Changed

- Убраны из плана Фаза 16.3 (Spreadsheet) и 16.4 (Bulk Entry) — нишевые, избыточные

## [0.74.0] - 2026-04-03

### Added

- **Conversational Mode** — Typeform-стиль: одно поле за раз с анимацией
  - `ConversationalMode` компонент-обёртка для полей формы
  - Анимация fade-in-up при переходе между полями
  - Progress bar и номер вопроса ("Вопрос 3 из 7")
  - Enter → следующее поле, Alt+стрелки для навигации
  - Кнопки Назад/Далее/Отправить
  - Welcome screen и Completed screen
  - `useConversationalState` хук для кастомного UI
  - Keyboard-first UX

## [0.73.0] - 2026-04-03

### Added

- **Autosave to Server** — серверное автосохранение форм
  - `useFormAutosave(form, config)` хук: периодическое POST/PUT с debounce
  - `AutosaveIndicator` компонент: статус "Сохраняю..." / "Сохранено" / "Ошибка"
  - Fallback на localStorage при отсутствии сети
  - Восстановление черновиков: `loadDraft()` (сервер → localStorage)
  - Не отправляет если данные не изменились
  - AbortController-совместимый

## [0.72.0] - 2026-04-03

### Added

- **Form Templates** — 10 готовых шаблонов форм для быстрого старта
  - `Form.FromTemplate` — компонент автоматической генерации формы из шаблона
  - **Auth:** loginForm, registerForm, forgotPasswordForm
  - **Feedback:** contactForm, feedbackForm
  - **Survey:** npsForm
  - **Business:** companyRegistration (ИНН, КПП, ОГРН, реквизиты)
  - **E-commerce:** orderForm (клиент, адрес, товары)
  - **Profile:** profileForm (имя, email, телефон)
  - **Address:** addressForm (страна, город, улица, дом, индекс)
  - Headless: `templates.xxx.schema` + `templates.xxx.defaultValues`
  - Override: `exclude`, `fields` для кастомизации
  - `FormTemplate<T>` интерфейс для создания собственных шаблонов

## [0.71.0] - 2026-04-03

### Added

- **Async Validation** — асинхронная валидация полей через props или Zod `.meta()`
  - `asyncValidate` prop на любом поле: `<Form.Field.String asyncValidate={checkEmail} />`
  - Декларативно через `.meta({ asyncValidate, asyncDebounce, asyncTrigger })`
  - Debounce (по умолчанию 500мс), AbortController для отмены предыдущего запроса
  - Кэширование результатов (не перепроверяет уже валидированные значения)
  - Offline-safe: пропускает async-валидацию при отсутствии сети
  - Триггер: `onBlur` (по умолчанию) или `onChange`
  - Интеграция через TanStack Form `validators.onBlurAsync`/`onChangeAsync`
  - `useAsyncFieldValidation` хук для кастомного использования

## [0.70.0] - 2026-04-03

### Added

- **`Form.Field.ImageChoice`** — выбор из картинок (grid карточек с изображениями)
  - Single/multiple selection, hover + selected overlay
  - Responsive grid (1→2→N колонок)
- **`Form.Field.Likert`** — шкала Лайкерта (5-7 точек с текстовыми якорями)
  - Горизонтальная шкала (десктоп), вертикальный список (мобайл)
  - Опциональная нумерация точек
- **`Form.Field.YesNo`** — бинарный выбор (два больших блока)
  - Варианты: `buttons`, `thumbs` (👍👎), `emoji` (😊😞)
  - Зелёный/красный highlight при выборе

## [0.69.0] - 2026-04-03

### Added

- **`Form.Field.MatrixChoice`** — матричный выбор для опросников и NPS-форм
  - Таблица "вопрос × вариант ответа" (как в Google Forms, SurveyMonkey)
  - 3 варианта: `radio` (одиночный), `checkbox` (множественный), `rating` (звёзды)
  - Responsive: на мобильных — карточки вместо таблицы
  - Row hover highlight, keyboard navigation
  - Значение: `Record<string, string | string[]>`

## [0.68.0] - 2026-04-03

### Added

- **`Form.Field.TableEditor`** — инлайн-редактируемая таблица для array-полей
  - Авто-колонки из Zod schema `.meta({ ui: { title } })` или кастомные через `columns` prop
  - Клик по ячейке → inline editing (Input, NativeSelect, Checkbox в зависимости от типа)
  - Tab/Enter навигация между ячейками, Enter в последней → новая строка
  - Escape → выход из редактирования
  - Стрелки вверх/вниз для перемещения между строками
  - Computed columns — вычисляемые readonly колонки
  - Footer aggregates — SUM, AVG, COUNT, MIN, MAX по колонкам
  - Copy-paste из Excel/Sheets (парсинг TSV через Clipboard API)
  - Чекбокс-выбор строк + массовое удаление
  - Cell-level Zod валидация (ошибки прямо в ячейке)
  - Пустое состояние с placeholder текстом
  - `sortable`, `selectable`, `clipboard`, `striped` props
  - Хуки: `useTableColumns`, `useTableNavigation`, `useTableClipboard`, `useTableEditorContext`
  - Утилиты: `parseTSV`, `buildTSV`, `coerceValue`, `computeAggregate`, `formatCellValue`

## [0.67.0] - 2026-04-03

### Added

- **Russian Documents** — `zRu` Zod-валидаторы + `Form.Document.*` UI-компоненты
  - **Валидаторы** (`@letar/forms/validators/ru`): zRu.inn(), zRu.kpp(), zRu.ogrn(), zRu.ogrnip(), zRu.bik(), zRu.bankAccount(), zRu.corrAccount(), zRu.snils(), zRu.passport()
  - Контрольные суммы: ИНН (взвешенная mod 11), ОГРН (mod 11), ОГРНИП (mod 13), СНИЛС (mod 101), банковский счёт (контрольный ключ с БИК)
  - Варианты ИНН: `zRu.inn.legal()` (10 цифр), `zRu.inn.individual()` (12 цифр)
  - Transform: автоматическая очистка от пробелов/дефисов
  - **UI-компоненты** (`Form.Document.*`): INN, KPP, OGRN, BIK, BankAccount, CorrAccount, SNILS, Passport
  - Маска ввода (use-mask-input), иконки, realtime-валидация контрольных сумм
  - `createDocumentField` — фабрика для кастомных документных полей
  - Subpath export: `@letar/forms/validators/ru` для headless использования
- 46 unit-тестов для валидаторов

## [0.66.0] - 2026-04-03

### Added

- **`Form.Field.Signature`** — поле цифровой подписи
  - Draw mode: рисование мышью и пальцем (touch) на Canvas
  - Typed mode: ввод имени курсивным шрифтом, отрисовка на Canvas
  - Переключение режимов через SegmentedControl (Draw / Type)
  - Кнопка очистки подписи
  - Placeholder поверх пустого canvas
  - Responsive: canvas адаптируется к ширине контейнера
  - Touch support: `touchAction: none` для предотвращения scroll
  - Accessibility: `role="img"`, `aria-label`, Tab focus, typed mode как keyboard fallback
  - Dark mode support через props `strokeColor`/`backgroundColor`
  - Значение: data URI строка (image/png base64)
  - Props: `width`, `height`, `strokeColor`, `strokeWidth`, `backgroundColor`, `clearLabel`, `placeholder`, `allowTyped`, `typedFont`
- 7 unit-тестов для FieldSignature

## [0.65.0] - 2026-04-03

### Added

- **Security Patterns** — три механизма защиты форм
  - **Honeypot** — ловушка для ботов: `<Form honeypot={true}>`, скрытое поле блокирует submit ботов
  - **Rate Limiting** — клиентский лимит: `<Form rateLimit={{ maxSubmits: 3, windowMs: 60000 }}>`, обратный отсчёт, sessionStorage persistence
  - **Secure File Upload** — расширение FileUpload: `<Form.Field.FileUpload security={{ ... }}>`:
    - `maxSize` — проверка размера ('10MB', '500KB')
    - `allowedTypes` — проверка MIME по magic bytes (не по расширению)
    - `stripMetadata` — удаление EXIF через Canvas API
    - `renameFile` — замена имени на UUID (защита от path traversal)
- `parseFileSize()`, `validateMimeType()`, `sanitizeFileName()` — утилиты безопасности
- `useRateLimit()` — хук клиентского rate limiting
- `FileSecurityConfig`, `RateLimitConfig` — типы конфигурации
- 21 unit-тест для security модуля

## [0.64.0] - 2026-04-03

### Added

- **`Form.Field.Calculated`** — вычисляемое поле формы с автоматическим пересчётом
  - `compute(values)` — функция вычисления значения из всех полей формы
  - `format(value)` — форматирование отображения (например, `1 500 ₽`)
  - `deps` — список зависимых полей для оптимизации пересчёта
  - `debounce` — дебаунс вычислений для тяжёлых формул
  - `hidden` — скрытый режим (вычисляет без отображения, как Hidden)
  - Защита от циклических зависимостей (runtime detection)
  - Работает внутри `Form.Group` (group-aware paths)
  - Значение readonly, сохраняется в form state при submit
- `useComputedValue` — хук реактивного вычисления (подписка на form.store)
- 8 unit-тестов для FieldCalculated
- Демо-страница calculated-demo в form-develop-app

## [0.63.0] - 2026-04-03

### Added

- **`Form.InfoBlock`** — информационный блок внутри формы (info/warning/error/success/tip), на базе Chakra Alert
  - Props: `variant`, `title`, `appearance`, `size`
  - Интеграция с `Form.When` для условного отображения
- **`Form.Divider`** — разделитель секций формы с опциональной меткой и иконкой, на базе Chakra Separator
  - Props: `label`, `icon`, `variant` (solid/dashed/dotted), `size`, `colorPalette`
- **`Form.Field.Hidden`** — скрытое поле формы (не рендерится в DOM, только в form state)
  - Реактивная синхронизация `value` prop с form state
  - Полезно для UTM-меток, referral кодов, внутренних ID
- 10 unit-тестов для новых компонентов

## [0.62.0] - 2026-04-03

### Added

- **Smart Autofill** — автоматическое проставление HTML `autocomplete` атрибутов по имени поля (+30% конверсии, WCAG 1.3.5)
  - 30+ маппингов: email, phone, firstName, lastName, password, address, city, zip, country, company, username...
  - Override через `.meta({ ui: { autocomplete: '...' } })` или prop `autoComplete`
  - Приоритет: prop > meta > авто-определение
  - Поддержка dot-path (address.city → autocomplete="address-level2")
  - `autocomplete` в `FieldUIMeta` для ZenStack-генерации
- Поле `autocomplete` в `ResolvedFieldProps` — доступно всем field-компонентам
- 22 unit-теста для маппинга autocomplete

## [0.61.0] - 2026-04-03

### Added

- **`onFieldChange` prop** на `<Form>` — реактивные побочные эффекты при изменении полей (автогенерация slug, пересчёт итогов, синхронизация зависимых полей)
- **`<Form.Watch>`** — renderless compound component для отслеживания изменений поля внутри формы (group-aware, резолвит пути относительно `Form.Group`)
- **`FieldChangeApi`** — интерфейс с `setFieldValue`, `getFieldValue`, `getValues` для callbacks
- **`useFieldChangeListeners`** — хук подписки на изменения полей через `form.store.subscribe()` с `Object.is` сравнением
- 7 unit-тестов для нового функционала

### Fixed

- `FormRoot` теперь прокидывает `middleware` и `addressProvider` в `FormSimple`/`FormWithApi` (ранее терялись)

## [1.1.0] - 2026-04-01

### Added

- **size-limit** CI: bundle size проверка перед каждым npm publish (20 KB brotli full)
- **Категорийные entry points**: `@letar/forms/fields/{text,number,datetime,selection,boolean,specialized}`
- **Бенчмарк ре-рендеров**: 10 полей, ввод в одно → 0 лишних рендеров у остальных
- **FieldErrorBoundary**: ErrorBoundary для каждого field-компонента (fallback при ошибке рендеринга)
- **Type-тесты**: DeepKeys, DeepValue, useTypedFormSubscribe (vitest expectTypeOf)
- `loadingText` prop в `Form.Button.Submit` для кастомного текста при загрузке
- `City` и `sortable` в FormFieldComponents/FormGroupListComponent типах

### Fixed

- Race condition в Form.Steps — все шаги получали index=0
- Число полей "49" → "40" во всех 12 статьях и README

### Changed

- tsup entry points расширены с 3 до 9 (code splitting для categories)
- Bundle Size секция в README с актуальными метриками
- `package.publish.json` exports map с 6 category entry points

## [0.58.0] - 2026-03-31

### Added

- Pluggable `AddressProvider` interface for `Form.Field.Address` and `Form.Field.City`
- `createDaDataProvider()` — built-in DaData provider (Russia)
- `createForm({ addressProvider })` — set address provider once for all fields
- Provider resolution: field prop → createForm context → token fallback → env
- `addressProvider` prop on `Form` root component
- `CityFieldProps` exported from types
- `README.en.md`: Address Provider + createForm sections

### Changed

- All JSDoc, comments, runtime errors translated to English (118 files, ~3000 lines)
- Default UI strings: "Save", "Reset", "Unsaved changes", "Leave", "Stay", etc.
- `AddressValue.data` generalized to `Record<string, unknown>` (was DaData-specific)
- `AddressFieldProps.token` is now optional (use `provider` instead)
- `DaDataSuggestion` marked as deprecated
- `build:npm` copies `README.en.md` as `README.md` + `README.ru.md` for npm

## [0.56.0] - 2026-03-23

### Added

- `Form.DebugValues` — интерактивный JSON-инспектор значений формы (скрыт в production)
- `debug` prop на `Form` для автоматического отображения DebugValues
- Инфраструктура публикации `@letar/forms` на npm

### Fixed

- Совместимость с `@tanstack/store` 0.9+ (Subscription API)
- Исправлен баг `destroy` в `form-steps`

## [0.54.1] - 2026-01-05

### Fixed

- `FieldNumber`: для опциональных полей не передаём min/max в NumberInput когда значение пустое — убрана красная рамка для пустых опциональных полей

## [0.54.0] - 2026-01-03

### Added

- `form-from-schema.spec.tsx` — unit тесты для `FormFromSchema` (~15 тестов)
- `form-with-api.spec.tsx` — unit тесты для `FormWithApi` (~12 тестов)
- Покрытие тестами всех критичных компонентов схемогенерации

### Changed

- Deprecated type aliases централизованы в `form-fields/index.ts`
- Удалены локальные deprecated экспорты из 7 selection компонентов
- `field-select.tsx` использует `BaseOption<string | number>[]` вместо `SelectOption`

### Improved

- Общее покрытие тестами: +27 unit тестов
- Обратная совместимость сохранена через централизованный реэкспорт deprecated типов

## [0.53.0] - 2025-12-31

### Added

- Оптимизация производительности форм
- Улучшенная мемоизация в form-fields

## [0.51.0] - 2025-12-24

### Added

- `useAsyncSearch` — общий хук для async поиска с debounce (Combobox, Autocomplete)
- `AsyncQueryFn`, `AsyncQueryResult` — типы для async запросов
- Persistence TTL — опция `ttl` для времени жизни черновика
- `ClearDraftButton` — компонент кнопки очистки черновика
- `savedAt` — timestamp сохранения черновика в `FormPersistenceResult`

### Changed

- `FieldCombobox` и `FieldAutocomplete` используют `useAsyncSearch` вместо дублирования логики
- `useFormPersistence` теперь сохраняет данные в новом формате с метаданными (version, savedAt)
- Обратная совместимость со старым форматом сохранённых данных

## [0.50.0] - 2025-12-24

### Added

- `SelectionFieldLabel` — общий компонент для label+tooltip в selection полях
- `useGroupedOptions` — хук группировки опций (Combobox, Listbox, Select)
- `getOptionLabel` — утилита для получения label опции
- `zod-utils.ts` — централизованные функции `unwrapSchema`, `unwrapSchemaWithRequired`
- `LinkPopover` — модальное окно для ввода URL вместо `window.prompt()`
- Защита от циклических схем в `schema-traversal` (WeakSet + MAX_DEPTH=20)
- `SWITCH_STYLES` константы в `field-schedule.tsx`

### Changed

- `extractConstraints` рефакторинг с generic handler pattern
- `FormSteps` декомпозиция на хуки: `useStepState`, `useStepPersistence`, `useStepNavigation`
- Selection поля используют общие компоненты вместо дублирования

### Fixed

- `field-rich-text`: добавлен try/catch для JSON.parse

### Removed

- ~500 строк дублирующегося кода

## [0.49.0] и ранее

История изменений до v0.50.0 не документировалась.
