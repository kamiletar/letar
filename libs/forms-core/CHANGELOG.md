# Changelog

Все значимые изменения в библиотеке @letar/forms-core документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 0.33.1 — 2026-12-27

- Обновлены зависимости `@tanstack/table-core` до `9.3.8` (LT-522).

## [Unreleased]

## [0.33.0] - 2026-12-14

- FM-110. В `validators/ru` добавлены нормализация и проверка номера вида `А123ВС77` с регионом из двух или трёх цифр.

- FM-062. Для проверки корсчёта используются пятый и шестой разряды БИК.

## [0.32.0] - 2026-12-14

- FM-025. Поиск и ленивый справочник городов доступны из `@letar/forms-core/address`.

- FM-044. У `processAll(handler, actionType?)` появился фильтр до отправки. Общий экземпляр очереди
  резервирует записи на время обработки и последовательно записывает изменения в IndexedDB.

## [0.31.0] - 2026-10-19

### Добавлено

- `camelCaseToLabel` в `@letar/forms-core/utils` — подпись из идентификатора. Понимает `camelCase`,
  `SCREAMING_SNAKE` (значения enum: `DRAFT` → «Draft», `IN_PROGRESS` → «In Progress»), `snake_case` и `kebab-case`;
  аббревиатура внутри camelCase остаётся целой (`userID` → «User ID»).

## [0.30.1] - 2026-10-19

### Изменено

- Подготовка к публикации в npm: `publishConfig.tag` — `next`; диапазон `zod` — `^4.0.0` (был `>=4.0.0`).
  Код пакета не менялся.

## [0.30.0] - 2026-10-13

### Добавлено

- `UIKitNumberInputProps.hideControls` — скрыть степперы числового поля; скин без степперов проп
  принимает и игнорирует (паритет с `hideControls` у `Field.Number` в Chakra-скине, FM-022).

## [0.29.1] - 2026-10-13

### Исправлено

- Офлайн-очередь: `OfflineSubmitErrorCode` (`'sensitive-fields-offline'`), `OfflineSubmitResult.errorCode`,
  `UseOfflineFormOptions.hasSensitiveFields`, второй аргумент `code` у `onError`/`onSyncError`. Форма с
  чувствительными полями не ставится в очередь без сети (FM-006).

## [0.29.0] - 2026-10-13

### Добавлено

- `parseActionInput(schema, input, fallbackMessage)` (`@letar/forms-core/server-errors`) — проверка
  входа Server Action: успех возвращает данные, первая ошибка схемы — `ActionFailure` (текст из
  схемы, поле — первый сегмент пути, нет текста — `fallbackMessage`). Схема описана структурно
  (`ActionInputSchema`, метод `safeParse`), зависимости от zod в ядре нет.

## [0.28.0] - 2026-09-27

### Добавлено

- `interpolate(template, params)` (`@letar/forms-core/i18n`) — общий примитив поздней интерполяции
  `{key}` в статичных builtin-словарях `forms-react`, где значение параметра известно только в
  момент рендера/события (label неудачного settle, метка родителя заблокированного поля, размер
  файла), а не при резолве шаблона через `resolveStaticFormText`. Заменяет собой независимо
  повторявшийся во всех трёх пакетах (`forms`, `forms-shadcn`) приём `template.replace('{key}',
  value)`, включая цепочку из двух `.replace()` у `dependentCleared` и плюрализацию у
  `minCharsHint`. Дополнительно предупреждает в консоль, если после подстановки в шаблоне остался
  незаменённый `{...}` — раньше несовпадение имени плейсхолдера в словаре и в `.replace()` было
  тихой ошибкой без единого предупреждения.

## [0.27.0] - 2026-09-27

### Добавлено

- `moveListboxActiveIndex(options, activeIndex, direction)`/`createListboxTypeAhead(getText)` —
  framework-free клавиатурная навигация кастомного listbox-попапа (стрелки/Home/End с пропуском
  `disabled`-опций, type-ahead по первой букве с накоплением и циклом по повторным совпадениям).
  Экспорт из `@letar/forms-core/uikit`. Первый потребитель — `forms-vue`/`forms-angular` (headless-скины были без вообще какого-либо поп-ап движка).

## [0.26.1] - 2026-09-27

### Добавлено

- `clearable` у `UIKitComboboxProps` — кнопка очистки рядом с полем ввода (реализует скин).

## [0.26.0] - 2026-09-27

### Добавлено

- `description` у `UIKitSelectOption` — вторая строка опции в выпадающем списке (не в триггере и не в поле ввода).
- `getOptionDescriptionText(option)` — строковое описание (строка или число, иначе `''`) и `getOptionSearchText(option)` —
  текст для поиска: `getOptionText`, перевод строки и описание. Экспорт из `@letar/forms-core/uikit`.
- `relationMeta({ descriptionField })` пишет `fieldProps.relation.descriptionField`.

## [0.25.0] - 2026-09-27

### Added

- `getFieldMeta(schema, path).nullable` — схема поля принимает `null` (`.nullable()`, под `.optional()`/`.default()`,
  в паттерне `.nullable().or(z.literal(''))`); одиночный `.optional()` не считается.
- `resolveEmptyValue(schema, path, valueType)` — пустое значение поля выбора при очистке: `null` у nullable-схемы, иначе
  `''` (`0` у числового). Экспорт `isNullableSchema`.

## [0.24.0] - 2026-09-27

### Added

- Основа зависимых полей: реестр `createDependentsRegistry` (очистка дочернего по правке
  родителя, `suppress`, обнаружение циклов), `FieldDeps`, `resolveDependsOn`, `serializeDeps`, `isEmptyDepValue`,
  `buildDeps`, `areDepsReady`, `getValueAtPath`.
- `LoadContext.deps` во всех загрузчиках, `SelectionActionContext.deps`, `SettleErrorInfo.deps`.
- `UIKitSelectProps.describedBy` — связь подсказки заблокированного зависимого поля с триггером.

## [0.23.0] - 2026-09-26

### Added

- `FieldUIMeta.registryName` (`@letar/forms-core/schema`): имя модели/enum, под которым автоформа ищет компонент
  `Select.<Имя>` в реестре `createForm` (пишет `zenstack-form-plugin` ≥ 4.3.0).

## [0.22.0] - 2026-09-26

### Added

- `FieldRegistryType` и `parseFieldRegistryType` (`@letar/forms-core/schema`): ссылка на компонент реестра `createForm`
  в `ui.fieldType` (`Select.<Имя>` / `Combobox.<Имя>` / `Listbox.<Имя>`); `FieldRegistryType` входит в тип `fieldType`
  метаданных.

## [0.21.0] - 2026-09-26

### Added

- Оптимистичный режим (`@letar/forms-core/uikit`): `SelectionActionContext` (`optimistic(preview)`), `SettleErrorInfo`,
  `SettleErrorReason`, `pending` у `UIKitSelectOption` и в состоянии рендера опции, `createPendingRegistry` (реестр
  ожидающих действий формы: `add`, `subscribe`, `getSnapshot`, `settleAll`, `submitWhenSettled`).
- `CreateOptionHandler`/`UpdateOptionHandler` получают вторым аргументом `ctx`.

## [0.20.0] - 2026-09-26

### Added

- Контракт асинхронных источников (`@letar/forms-core/uikit`): `LoadContext`, `LoadOptionsFn`, `LoadSelectedFn`,
  `OptionsSourceProps`.
- `UIKitComboboxProps.onOpenChange` — список открыт/закрыт (поле стартует асинхронную загрузку при первом открытии).

## [0.19.0] - 2026-09-26

### Added

- `UIKitSelectProps.loading`, `UIKitSelectProps.loadingMessage` — состояние загрузки опций у Select.

## [0.18.0] - 2026-09-26

### Added

- **`uikit`: поиск внутри Select.** `SELECT_SEARCH_THRESHOLD = 9`, `resolveSearchable` (порог и гистерезис — пока запрос
  непустой, поле поиска не пропадает), `createSearchMatcher`/`filterSelectionOptions` (совпадение по исходной ИЛИ
  исправленной раскладке), `matchesSearchQuery` (без регистра, диакритики, `ё` ≡ `е`). Типы `SelectSearchable`,
  `SelectSearchSettings`, `UIKitSelectSearch`; `UIKitSelectProps.search`.
- **`correctKeyboardLayout`, `detectLayout`** перенесены из `@letar/fuzzy-search` (тот реэкспортирует их отсюда);
  карта раскладки дополнена клавишами `,` и `.` («б» и «ю»).

### Changed

- `emptyContent` переехал из `UIKitComboboxProps` в `UIKitSelectionSlotProps` (доступен и у Select).

## [0.17.0] - 2026-09-26

### Added

- **`uikit`: правка записи из списка.** Типы `UpdatedOption`, `UpdateOptionHandler`, `OptionOverlayEntry`,
  `SelectionActionKind`, `UIKitSelectControl`, `UIKitSelectionSlotProps` (`renderOptionActions`,
  `controlActions`, `listFooter`, `controlRef`, `onEditHotkey`, `editHotkeyHint`); у `UIKitSelectOption` —
  `editable`, у Select — `readOnly`, у Combobox — `emptyContent`. Чистые функции `isOptionEditable`,
  `upsertOptionOverlay`, `pruneOptionOverlay`, `applyOptionOverlay` (локальное наложение правок, сброс
  только по положительному сигналу от приложения).

## [0.16.0] - 2026-09-26

### Added

- **`uikit`: `getOptionText`** (textValue → строковый/числовой label → `String(value)`),
  `isNodeLabelWithoutText`, тип `UIKitOptionRenderState`. `UIKitSelectOption<TNode, TData>` получил
  `textValue` и `data`; `UIKitSelectProps` — `renderOption`/`renderValue`, `UIKitComboboxProps` — `renderOption`.
  `CreatedOption<TData>` и `CreateOptionHandler<TData>` несут `data`. `getOptionLabel` делегирует
  `getOptionText` (для данных без `textValue` результат прежний).

## [0.15.0] - 2026-09-24

### Added

- **`uikit`: контракт creatable-options** — `CREATE_OPTION_VALUE`, `isCreateOptionValue`,
  `mergeCreatedOptions`, `shouldOfferCreate`, типы `CreatedOption`, `CreateOptionHandler`. Общая
  основа `onCreate` у Select/Combobox в Chakra- и shadcn-скинах.

## [0.14.0] - 2026-09-23

### Added

- **`catchActionFailure` (`./server-errors`): распознаёт нарушение внешнего ключа (`23503`),**
  не только unique (`23505`). Раньше FK-нарушение (типичный случай — удаление записи, ещё
  используемой другими) пробрасывалось дальше вместе с реальными неполадками, и в production
  Next.js стирал текст ошибки — клиент видел generic-сообщение вместо причины отказа. Новая ветка: `isFkViolation(error)` →
  `ActionFailure` с текстом «Нельзя удалить — есть связанные записи» (или своим текстом из новой
  опции `fkMessages`, ключ — часть имени ограничения `…_<ключ>_fkey`, по аналогии с
  `uniqueMessages`). Экспортирована и `isFkViolation` отдельно. Найдено при аудите
  delete-экшенов продуктового приложения.

## [0.13.2] - 2026-09-23

### Fixed

- **`createSyncQueueStore` (`./offline`): бейдж очереди не обновлялся после постановки/провала
  действия в офлайн-режиме.** `add()` и `processAll()` (ветка неуспеха) мутировали массив `queue`
  на месте (`push`/индексное присваивание) вместо пересборки новой ссылки. `useSyncExternalStore`,
  на котором построены `useSyncQueue`/`FormSyncStatus`, сравнивает снапшоты через `Object.is` —
  та же ссылка после мутации означает «ничего не изменилось» для React, даже когда
  `notifyListeners()` вызван. Найдено живьём в продуктовом приложении (офлайн-приёмка): бейдж показывал «Отправлено» сразу после постановки действия в очередь вместо «Не
  отправлено: N». Данные в IndexedDB были корректны всегда — баг чисто в реактивности индикатора.

## [0.13.1] - 2026-09-22

### Added

- **`resolveStaticFormText(i18n, key, resolveBuiltin, params?)`** (`./i18n`, рядом с
  `resolveTranslation`, который переиспользует внутри) — общая лестница резолва статичного
  UI-текста форм: перевод приложения по ключу → встроенный дефолт по фактической `locale` →
  встроенный дефолт по `DEFAULT_STATIC_TEXT_LOCALE` (`'en'`), если `FormI18nProvider` в дереве
  нет вовсе. `resolveBuiltin(locale)` сам решает, что значит «встроенный дефолт» — словарь ru/en
  с плюрализацией или фиксированный fallback-текст из пропов без своего словаря. Заменила три
  независимо написанные копии в `@letar/forms` (`Form.Errors`, `minChars`-подсказка,
  `form-persistence`).

## [0.13.0] - 2026-09-21

### Added

- **`@letar/forms-core/server-errors`: отказ Server Action значением** (вынесено из пилота в продуктовом приложении). В production Next.js стирает текст ошибки, брошенной из Server
  Action (код 441), поэтому ожидаемый отказ возвращается значением, а клиент бросает его обратно:
  - `ActionFailure` = `{ success: false; error: string; field?: string }` и фабрика
    `actionFailure(error, field?)`; `isActionFailure` требует явный маркер `success: false`,
    поэтому успех с полем `error` (частичный успех) отказом не считается;
  - `unwrapActionResult(result)` — значение отказа → `ActionFailureError`, успех как есть;
  - `catchActionFailure(work, { uniqueMessages?, locale? })` — серверная сторона: ловит
    `UserFacingError` и нарушение unique (`23505`), остальное пробрасывает;
  - `isDbErrorCode` / `isUniqueViolation` — SQLSTATE из `dbErrorCode` (ZenStack v3) и `cause.code`
    (исходная pg-ошибка), от ORM не зависят; Prisma-код `P2002` не входит (его разбирает
    `parsePrismaError`);
  - `uniqueFieldsFromConstraint` — поле из имени ограничения **только когда оно однозначно**
    (`Table_field_key`); составной ключ, `@@map` и `@map` с подчёркиванием дают пустой список;
  - `parseActionFailureError` — парсер `ActionFailureError` в цепочке `mapServerErrors`, строго
    перед `parseErrorObject`.
- `ActionResultError.field` и `parseActionResultError`: строковая `error` с `field` раскладывается и
  под поле, и в общий блок формы (текст остаётся в `formErrors` — в пошаговой форме поле может быть
  на другом шаге). Без `field` поведение прежнее.

## [0.12.6] - 2026-09-15

### Changed

- **`resolveTranslation` получил опцию `matchMode?: 'exact' | 'prefix'`** — четвёртая копия
  паттерна, приватный `tryTranslate` в `create-form-error-map.ts`, объединена с общим
  примитивом вместо того чтобы оставаться отдельно (см. `[0.12.5]` ниже, где объединение было
  сознательно отложено). `'exact'` (по умолчанию) — прежнее поведение `resolveTranslation`,
  не меняет три существующих места вызова. `'prefix'` — дополнительно отклоняет результат,
  лишь начинающийся с `key` (не только буквально равный ему); включён только в
  `createFormErrorMap`, где `key` — не самодостаточный путь перевода, а один из двух
  кандидатов при построении по частям (`{prefix}.{code}.{origin}` → `{prefix}.{code}`).
  Поведение `createFormErrorMap` не изменилось — тот же набор тестов
  (`create-form-error-map.spec.ts`) зелёный без изменений.

## [0.12.5] - 2026-09-15

### Added

- **`resolveTranslation(t, key, params?)`** (`@letar/forms-core/i18n`) — общий примитив паттерна
  «попробовать `t()`, откатиться на fallback, если перевод пустой/равен ключу/`t` бросил
  исключение» (next-intl сигналит отсутствие перевода возвратом самого ключа). Раньше был
  реализован независимо и почти дословно в трёх местах: `combinedT` и `getLocalizedValue`
  (`@letar/forms-react`), `resolveDefaultErrorsTitle` (`@letar/forms`). Извлечён без изменения
  поведения ни одного из трёх — источники встроенных словарей (`createBuiltinTranslateFunction`,
  локальный `Record`) и дефолты по-прежнему решаются на месте вызова.

### Internal

- `create-form-error-map.ts` не тронут — его приватный `tryTranslate` содержит дополнительную
  проверку `result.startsWith(key)`, которой нет ни в одном из трёх унифицированных мест, и
  унификация с ним не входила в задачу.

## [0.12.4] - 2026-09-14

### Fixed

- **`applyServerErrors` не показывал field-level ошибку визуально** — писал сообщение напрямую
  в плоский `meta.errors` поля, а TanStack Form (`@tanstack/form-core`) держит `meta.errors` как
  ПРОИЗВОДНОЕ значение, пересчитываемое из `meta.errorMap` при каждом обновлении стора
  (`Object.values(errorMap)...`, `FormApi.js`) — в том числе при самом вызове `setFieldMeta`.
  Прямой push переживал ровно до следующего пересчёта (на живой странице — тот же тик), поэтому
  ошибка исчезала до того, как пользователь успевал её увидеть, хотя `mapServerErrors` отработал
  верно. Найдено живой проверкой в браузере (`form-develop-app` → `server-errors-demo`), не
  unit-тестами — мок формы в спеке (`setFieldMeta: vi.fn()`) не воспроизводит реальный
  пересчёт TanStack Form. Теперь пишет в `errorMap.onServer` — штатный ключ
  `ValidationErrorMap` именно для внешне применяемых (не-валидаторных) ошибок
  (`getErrorMapKey('server') === 'onServer'` в `@tanstack/form-core`), не занятый обычными
  циклами `onMount`/`onChange`/`onBlur`/`onSubmit`.
- Затрагивает ВСЕХ потребителей `applyServerErrors`, не только новый `useFormServerAction`
  (`@letar/forms-react` 0.9.0) — в том числе формы авторизации
  (`sign-in`/`sign-up`/`forgot-password`/`reset-password`) в приложениях монорепо,
  которые вызывали `applyServerErrors` напрямую и несли тот же латентный баг.
