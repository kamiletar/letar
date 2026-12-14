# Changelog

Все значимые изменения в библиотеке @letar/forms-shadcn документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [0.59.1] - 2026-12-14

- Команда установки в README теперь использует версии из `latest` без привязки к `@next`.

## [0.59.0] - 2026-12-14

### Добавлено

- Публичные `Form` и `createForm()` для shadcn, включая начальные значения, проверку схемы,
  `Form.Field`, `Form.Button.Submit` и поля приложения.
- `Field.City` с ленивым справочником российских городов, выбором источника через `source`
  и возможностью ограничить список или добавить своё название.

### Исправлено

- Метки `Field.String`, `Field.Combobox` и `Field.City` связаны с нативными полями ввода.
- npm-сборка сохраняет директиву `use client`, типы полей, добавленных через `createForm()`, и
  публичный тип `cn`. Манифест включает зависимости, необходимые потребительскому сборщику.

## [0.58.2] - 2026-10-19

### Исправлено

- **Fix:** `camelCaseToLabel` делегирует общей реализации из `@letar/forms-core/utils` (≥ 0.31.0): значение enum `DRAFT` больше не превращается в «D R A F T», `IN_PROGRESS` → «In Progress», `userID` → «User ID». Публичный экспорт сохранён.
- Заголовки колонок `Field.DataGrid` по умолчанию строятся той же функцией.

## [0.58.1] - 2026-09-27

### Изменено

- `field-combobox.tsx`/`field-select.tsx` переведены с ручного `template.replace('{label}', value)`
  на общий `interpolate()` из `@letar/forms-core/i18n` (≥ 0.28.0) — без изменения поведения,
  та же строка `settleError`, что и в Chakra-скине.

## [0.58.0] - 2026-09-27

### Добавлено

- Требования к паролю, подписи силы и `aria-label` кнопки-глаза `Form.Field.PasswordStrength`
  подключены к общему словарю `formPasswordStrength.*` (`@letar/forms-react` ≥ 0.24.0, тот же
  словарь, что у Chakra-скина): без `FormI18nProvider` — русский (прежний хардкод), `locale="en"` —
  английский, как у Chakra-версии. Кнопка-глаза сохранила прежнее поведение (один статичный
  `aria-label` независимо от видимости пароля) — отдельный ключ `togglePasswordVisibility`, не
  унифицирован с динамическим `showPassword`/`hidePassword` у Chakra, чтобы перевод не менял
  поведение кнопки.

## [0.57.0] - 2026-09-27

### Добавлено

- Подписи кнопок тулбара `Form.Field.RichText` подключены к общему словарю `formToolbar.*`
  (`@letar/forms-react` ≥ 0.23.0, тот же словарь, что у Chakra-скина): без `FormI18nProvider` —
  русский (прежний хардкод), `locale="en"` — английский, как у Chakra-версии. `TOOLBAR_CONFIG.label`
  заменён на `TOOLBAR_CONFIG.labelKey`.

## [0.56.0] - 2026-09-27

### Добавлено

- i18n placeholder-хардкодов пяти полей — через новый словарь `formFieldPlaceholder.*` (`@letar/forms-react` ≥ 0.22.0):
  `Form.Field.Address` («Начните вводить адрес...» / «Start typing address...»), `Form.Field.City` («Введите город...» /
  «Enter city»), `Form.Field.PasswordStrength` («Введите пароль» / «Enter password»), `Form.Field.RichText`
  («Начните вводить...» / «Start typing...», атрибут `data-placeholder` пустого параграфа Tiptap), `Form.Field.Editable`
  (фолбэк превью при пустом значении и без явного `placeholder`: «Нажмите для редактирования» / «Click to edit»). Без
  `FormI18nProvider` остаётся русский (прежний хардкод скина); `locale="en"` даёт английские строки, как у
  Chakra-версии; `t` приложения сильнее словаря.

## [0.55.0] - 2026-09-27

### Добавлено

- i18n `Form.Field.Autocomplete`: placeholder («Начните вводить...» / «Start typing...») идёт через общий словарь
  `formSelection.*` (ключ `formSelection.autocomplete.placeholder`, был захардкожен, хотя ключ в словаре уже
  существовал).
- i18n `Form.Field.Signature`: подписи вкладок «Рисовать»/«Ввести текст», placeholder поверх пустого canvas,
  placeholder текстового ввода typed-режима, `aria-label` области подписи — через новый словарь `formSignature.*`
  (`@letar/forms-react` ≥ 0.21.0). Кнопка очистки — через уже существующий общий `formSelection.clear`. Без
  `FormI18nProvider` остаётся русский; `locale="en"` даёт английские строки, как у Chakra-версии поля.

## [0.54.0] - 2026-09-27

### Добавлено

- i18n встроенных строк Select/Combobox: «Поиск...», «Поиск по списку», «Ничего не найдено», «Очистить», «Загрузка...»,
  «Добавить», «Изменить», «F2 — изменить запись», «Не удалось загрузить»/«Повторить», «Не удалось сохранить «…»» идут через
  общий словарь `formSelection.*` из `@letar/forms-react` (тот же механизм, что у Chakra). Без `FormI18nProvider` остаётся
  русский; `locale="en"` даёт английские строки, `t` приложения сильнее словаря. Требует `@letar/forms-react` ≥ 0.20.0.

### Изменено

- Подсказка зависимого поля берётся из общего словаря: английский текст теперь как у Chakra («Select “X” first»).

## [0.53.0] - 2026-09-27

### Добавлено

- `description` у опции `Listbox`: вторая строка под подписью пункта.

## [0.52.0] - 2026-09-27

### Изменено

- Зависимое поле: подсказка блокировки и объявление очистки называют родителя его видимой подписью (`label`), потом
  `ui.title` схемы, потом именем поля. Требует `@letar/forms-react` ≥ 0.19.0.
- `Combobox` без значения: недонабранный текст стирается при закрытии списка (как у Chakra) — раньше оставался в поле.

## [0.51.0] - 2026-09-27

### Добавлено

- **`Select`: поле поиска в списке** (`searchable`, паритет с `@letar/forms`). `'auto'` — с 10-й опции, `true`/`false`,
  объект (`threshold`, `placeholder`, `emptyMessage`, `filter`); без учёта регистра и диакритики, «ё» ≡ «е», поправка
  на раскладку («ghbdtn» → «Привет»). `searchInDescription` (по умолчанию `true`) ищет и по строковому `description`.
  Со включённым поиском Select рисуется на Popover (`SearchableSelect`): фокус в поле поиска, подсвеченный пункт
  через `aria-activedescendant`, стрелки — подсветка, Enter — выбор, Escape и Tab закрывают, F2 правит запись.
  Без поиска остаётся Radix Select — оба его дефекта (пустое значение от скрытого `<select>`, `value={undefined}`)
  в версии на Popover не воспроизводятся: нативного `<select>` там нет.
- «+ Добавить "<текст>"» у Select с поиском: пункт подписывается запросом, `onCreate` получает его без пробелов по
  краям; при точном совпадении с записью пункт не предлагается.

### Изменено

- ⚠️ `Select` с 10+ опциями теперь показывает поле поиска по умолчанию (`searchable: 'auto'`); прежнее поведение —
  `searchable={false}`. Предупреждение про `searchable` в консоли убрано (`resetSelectSearchWarning` удалён).

## [0.50.0] - 2026-09-27

### Добавлено

- `clearable` у `Combobox`: кнопка «Очистить» (по умолчанию — когда поле не обязательное); пишет `null` у nullable-схемы,
  иначе `''`.

### Исправлено

- `Select`: оптимистичный `onCreate` при уже выбранном значении обнулял значение формы — Radix сам звал
  `onValueChange('')`; примитив теперь игнорирует пустую строку.
- `Select`: после «Очистить» у nullable триггер показывал прежнее значение (`value={undefined}` → неконтролируемый режим).
- `Combobox`: стёртый вручную текст оставлял поле пустым при живом значении — после закрытия списка возвращается подпись
  выбранного. Клик по полю ввода больше не закрывает открытый список; F2 при открытом списке без подсвеченного пункта
  правит выбранное значение.

## [0.49.0] - 2026-09-27

### Добавлено

- **Вторая строка опции — `description` у `Select` и `Combobox`**, как в Chakra-скине: под подписью в списке, не в
  триггере и не в поле после выбора. `getDescription` для записей `loadOptions`; локальный поиск статичного `Combobox`
  ищет и по строковому описанию, `searchInDescription={false}` отключает. Со своим `renderOption` пункт рисует
  приложение.

## [0.48.0] - 2026-09-27

### Added

- `getOptionText(option)` — публичный экспорт (из `@letar/forms-core/uikit`): текст опции для окна правки в
  `onUpdate`, где `option.label` — `ReactNode`.

## [0.47.0] - 2026-09-27

### Изменения поведения

- **Очистка `Field.Select`/`Field.Combobox` пишет `null` для nullable-схемы** — паритет с `@letar/forms` 2.28.0;
  у не-nullable полей по-прежнему `''` (числовой Select — `0`). Код, сравнивающий значение с `''`/`0` после очистки,
  надо перевести на `== null`/`!value`.
- Кнопка очистки `Select` — настоящая `<button aria-label="Очистить">` рядом с триггером, а не `span role="button"`
  внутри него (вложенная интерактивная роль невалидна); у заблокированного и `readOnly` поля её нет.

### Added

- **Клавиатурная навигация `Field.Combobox`**: стрелки двигают подсветку (заблокированные пункты пропускаются, по
  кругу), Enter выбирает подсвеченный пункт (без подсветки — не перехватывается), Escape закрывает список, F2 правит
  запись (`onUpdate`): подсвеченный пункт при открытом списке, выбранное значение при закрытом. `aria-activedescendant`,
  `aria-controls`, `role="listbox"`.

### Fixed

- `Field.Combobox`: внешняя смена значения (восстановление черновика, `reset`, `setFieldValue`) обновляет подпись в
  поле ввода; раньше подпись выставлялась один раз при монтировании.

## [0.46.0] - 2026-09-27

### Added

- **`dependsOn` у `Field.Select` и `Field.Combobox`** — паритет с `@letar/forms` 2.27.0: `deps` в загрузчиках и
  действиях, блокировка с подсказкой и `aria-describedby`, очистка по правке родителя, live-область (встроенный словарь
  ru/en). Корня формы у shadcn-скина нет — приложение подключает реестр зависимостей по образцу `TestForm`.

### Deprecated

- `Field.CascadingSelect` — `@deprecated`, поведение не менялось.

## [0.45.0] - 2026-09-26

### Added

- **Оптимистичный режим `Field.Select` и `Field.Combobox`** — паритет с `@letar/forms` 2.24.0: `ctx.optimistic(...)`
  вторым аргументом `onCreate`/`onUpdate`, `onSettleError`, `settleTimeout`, `getPending`, `pending` у опций (приглушена,
  спиннер, `aria-busy`, не выбирается), встроенное сообщение об отказе (`role="status"`).

### Changed

- Автоотправка `Field.OtpInput` и навигация шагов идут через `submit()` контекста формы (ждут подтверждений).
- Обработчики `onCreate`/`onUpdate` получают второй аргумент `ctx`.

## [0.44.0] - 2026-09-26

### Added

- **Промис-путь у `Field.Combobox`** — паритет с `@letar/forms` 2.23.0: `loadOptions`, `loadSelected`, `onLoadError`,
  `debounce`, `getLabel`/`getValue`; спиннер в поле, прошлая выдача при новом запросе, «Не удалось загрузить» и
  «Повторить». `loading` у статичных `options`. Ровно один источник опций — в типах.
- Выбор опции подставляет её подпись в поле ввода; подпись выбранного значения показывается при монтировании
  (`initialLabel`, статичные `options` или `loadSelected`), список при этом не фильтруется по ней.

## [0.43.0] - 2026-09-26

### Added

- **`loading` у `Field.Select`** — паритет с `@letar/forms` 2.22.0: спиннер, «Загрузка...» в пустом списке и в кнопке
  вместо placeholder, пока у значения нет опции.

## [0.42.0] - 2026-09-26

### Added

- **`searchable` у `Field.Select`** — паритет API с `@letar/forms` 2.21.0. ⚠️ Поля поиска в этом скине нет (фокусная
  модель Radix Select конфликтует с полем ввода): `'auto'`/`false` ничего не делают, `true` и объект — одно
  предупреждение в консоли (dev/test). Нужен поиск — `Field.Combobox`.
- `Field.Combobox`: статичные опции ищутся с учётом раскладки («ghbdtn» → «Привет»), `ё` ≡ `е`.

## [0.41.0] - 2026-09-26

### Added

- **`onUpdate`, `createItem`, `listFooter`, `EditButton`/`CreateButton` у `Field.Select` и `Field.Combobox`,
  `renderEmpty` у Combobox** (паритет с `@letar/forms` 2.20.0). Карандаш у пункта и у значения; F2 у Select
  (Radix `onKeyDown` пункта и триггера). У Combobox клавиатурной навигации по списку нет — карандаш только мышью.
  Пустой результат Combobox: сообщение + пункт «+ Добавить "…"». `SelectOption.editable`.

## [0.40.0] - 2026-09-26

### Added

- **`renderOption`/`renderValue`/`textValue`/`data` у `Field.Select`, `renderOption` у `Field.Combobox`**
  (паритет с `@letar/forms` 2.19.0). `SelectOption<TData>`, `OptionRenderState`. Подпись триггера
  Select — `renderValue` либо текст опции (Radix иначе копирует узел из `ItemText`); typeahead — по `textValue`.

### Fixed

- Фильтр и проверка дубля `onCreate` в `Field.Combobox` шли по `String(label)` — для узла это
  `[object Object]`; теперь по `getOptionText`.

## [0.39.0] - 2026-09-24

### Added

- **`onCreate`/`createLabel` у `Field.Select` и `Field.Combobox`** (паритет с `@letar/forms`
  2.17.0): пункт «+ Добавить…» в конце списка, `{ label, value }` — опция создаётся и
  выбирается, `null` — без изменений.

### Fixed

- **`Field.Select` с опцией `value: ''` («Все категории»)**: Radix трактует `''` как «сброс», и
  триггер показывал placeholder вместо подписи опции — значение маппится в служебный токен внутри
  поля и возвращается в `''` наружу.

## [0.38.0] - 2026-09-21

### Added

- **`FormSteps.Navigation` — пропсы кнопок `prevProps`/`nextProps`/`submitProps`/`skipProps`**
  (паритет с `@letar/forms` 2.14.22). `data-*` и остальные атрибуты нативной `<button>` без `as`;
  `onClick`/`disabled`/`type`/`className` исключены из типа и перекрываются компонентом.
  Экспортируется `FormStepsNavigationButtonProps`.

## [0.37.2] - 2026-09-14

### Changed

- **Мок Canvas 2D API вынесен в `@letar/forms-core/testing` (`mockCanvas2D`)** — дедуп с
  `@letar/forms` 2.14.10: `vitest.setup.ts` теперь вызывает общую функцию вместо своей копии
  блока из 0.37.1. Поведение не изменилось.

## [0.37.1] - 2026-09-14

### Fixed

- **Мок Canvas 2D API в `vitest.setup.ts`** — `FieldSignature` вызывает `canvas.getContext('2d')`
  уже при монтировании (`initCanvas` в `useEffect`), и все 5 тестов `field-signature.spec.tsx`
  грузили настоящий нативный `.node`-аддон пакета `canvas` (peer dependency jsdom) без мока. Тот
  же класс флаки, что был найден и исправлен в `@letar/forms` (2.14.9): при test isolation аддон
  переинициализируется в каждом spec-файле заново, под нагрузкой первая загрузка иногда превышает
  таймаут. Найдено превентивным аудитом сестринских библиотек (флаки не воспроизведён в 3
  прогонах, но механизм идентичен — подтверждено, что jsdom реально резолвит `getContext('2d')`
  в настоящий контекст, не `null`). Детерминированный no-op мок скопирован из
  тестового окружения `@letar/forms`.

## [0.37.0] - 2026-09-09

### Added

- **`Field.Currency`/`Field.Percentage` — проп `minorUnitScale`.** Паритет с Chakra-скином
  (`@letar/forms` v2.13.0/v2.14.0) — Currency в shadcn-скине не имел этого пропа вовсе, только
  Chakra-версия. Хранение значения в minor units (копейки/базисные пункты), отображение в major
  units (рубли/%). По умолчанию `1` — без scale, поведение не меняется.
  ```tsx
  <Form.Field.Currency name="priceKopecks" minorUnitScale={100} />
  <Form.Field.Percentage name="annualRateBps" minorUnitScale={100} />
  ```

## [0.36.1] - 2026-09-09

### Fixed

- **Helper/error-слот (`uikit/primitives/field-error.tsx`) не резервировал высоту без ошибки/
  `helperText`** — тот же фикс, что в Chakra-скине: вместо `null` слот рендерит пустой `<p>` того же
  класса, скрытый через `invisible`/`aria-hidden` — место в layout сохраняется.

## [0.36.0] - 2026-09-09

### Fixed

- **`shadcnUIKit.NumberInput` — русская запятая как десятичный разделитель.** Под `FormI18nProvider locale="ru"`
  ввод `234,65` в числовых полях (`Form.Field.Number`, `NumberInput`, `Currency`, `Percentage`)
  раньше не парсился вовсе. Причина архитектурно глубже, чем «тот же паттерн, что у Chakra-скина» —
  примитив рендерил нативный `<input type="number">`, а HTML5 value sanitization algorithm сбрасывает
  `.value` в `""` для любой строки с запятой ещё **до** того, как она долетает до `onChange`; JS-нормализация
  готового `e.target.value` физически не может восстановить то, что браузер уже отбросил.
  Фикс — `shadcnUIKit.NumberInput` (`uikit/primitives/number-input.tsx`) переведён на
  `type="text"` + вручную выставленные `role="spinbutton"`/`aria-value*` (тот же ARIA-контракт,
  что и у `@zag-js/number-input`, на котором построен Chakra-скин), разбор десятичного
  разделителя — через нативный `Intl.NumberFormat(locale).formatToParts(1.1)`, без новой
  зависимости (beta-упрощение библиотеки сохранено — не подключали `@internationalized/number`).
  Новый `locale?: string` проброшен во всех четырёх числовых полях
  (`FieldNumber`/`FieldNumberInput`/`FieldCurrency`/`FieldPercentage`) через `useFieldState` →
  `useFormI18n()?.locale`, контракт расширен в `UIKitNumberInputProps`
  (`@letar/forms-core/uikit`, 0.12.0 → без mismatch, поле опциональное).
  Регресс-тесты (en-US точка / ru запятая / ru точка тоже работает) добавлены во все четыре
  spec-файла полей, по образцу уже существующих тестов Chakra-скина.

## [0.35.1] - 2026-09-08

### Added

- **`FieldEditIntent` — тесты на итоговый контракт значения** (`field-edit-intent.spec.tsx`,
  секция «итоговый контракт значения (эквивалент submit)»): паритет с Chakra-скином, где такие
  тесты уже были в блоке `describe('submit', ...)`. Использует новый `onFormReady` из
  `@letar/forms-react/testing` (0.6.1) — `TestForm` не имеет кнопки submit (поле-only скин),
  поэтому проверка идёт напрямую по `form.state.values`.

## [0.35.0] - 2026-09-04

### Added

- **`FieldEditIntent` — проброс `sensitive` в реестр чувствительных полей.** `componentProps.sensitive
  ?? true` теперь передаётся в `useEditIntentField` (`@letar/forms-react`, 0.4.0 → 0.5.0) — значение
  регистрируется в `SensitiveFieldsProvider` наравне с Chakra-скином. Сам провайдер монтируется на
  уровне `Form`/`FormRoot` — в этой библиотеке (поля-only скин, без своего root-компонента) менять
  нечего, эффект появляется у форм, построенных на этом скине поверх `@letar/forms`' `FormRoot` или
  собственного эквивалента, когда он появится.

## [0.34.0] - 2026-08-26

### Added

- **`FieldEditIntent`** — shadcn-скин `Form.Field.EditIntent` (`EditIntentValue<T>`). Явная замена значения без передачи старого клиенту (API key/Client
  Secret и т.п.) — view mode с безопасным `displayValue` и кнопкой «Заменить», edit mode с
  дочерним полем и кнопкой «Оставить текущее». Value-контракт и view/edit/focus-логика идентичны
  Chakra-скину — общий headless `useEditIntentField` из `@letar/forms-react` (0.3.3 → 0.4.0),
  отличается только вёрстка (`shadcnUIKit`/tailwind вместо Chakra-примитивов). Тесты —
  `field-edit-intent.spec.tsx` (5 тестов).

## [0.33.6] - 2026-08-25

### Fixed

- **`DocumentFieldConfig.icon`/`ToolbarButtonConfig.icon` — тот же баг eager top-level JSX, что
  уже был закрыт в `@letar/forms` (v2.7.4, тот же день), не был портирован в shadcn-скин.**
  `document-field-base.tsx` (`FieldBankAccount`, `FieldCorrAccount`, `FieldBIK`, `FieldINN`,
  `FieldKPP`, `FieldOGRN`, `FieldPassport`, `FieldSNILS`) и `rich-text-toolbar-config.tsx`
  (`TOOLBAR_CONFIG`) создавали иконку (`icon: <Landmark />` и т.п.) на верхнем уровне модуля —
  под `tsx`/esbuild (`nx db:seed`) падало `ReferenceError: React is not defined`. Найдено
  автоматическим гейтом `eager-jsx-check` (см. ниже) при первом же прогоне. `icon` теперь
  `ComponentType` (ссылка на компонент), инстанцирование — в `render`.

### Added

- **Таргет `eager-jsx-check`, подключён к `lint`.** Regex-гейт против регресса бага из раздела
  выше — `@letar/eager-jsx-check` (новая plain-JS библиотека монорепо, по образцу
  `@letar/theme-check`).

## [0.33.5] - 2026-08-25

### Fixed

- **`FieldDataGrid`/`FieldRichText` — `fallback` объявлялся как готовый JSX-элемент на верхнем
  уровне модуля** (`const fallback = <div .../>`), что исполняется сразу при импорте, до всякого
  рендера. Под `tsx` (Node-скрипты вне Next.js) это падало `ReferenceError: React is not defined`
  — тот же баг, что и в `@letar/forms-react` `createLazyComponent` (v0.3.2). Теперь `fallback` —
  фабрика (`() => <div .../>`), соответствует новой сигнатуре `createLazyComponent`.

## [0.33.4] - 2026-08-20

### Changed

- **`FieldDataGrid`/`FieldRichText` — дублированная логика mounted-гейта заменена общим
  `createLazyComponent` из `@letar/forms-react`.** До этого коммита оба поля вручную повторяли
  тот же mounted-гейт + Suspense, что и `createLazyComponent` в `@letar/forms` (Chakra-скин) —
  теперь оба скина используют одну реализацию. Поведение не изменилось.

## [0.33.3] - 2026-08-20

### Fixed

- **`FieldDataGrid`/`FieldRichText` — зависший серверный Suspense-boundary.** Оба компонента
  монтировали `<Suspense>` вокруг ленивого `lazy()`-импорта сразу, в том числе на сервере — тот
  же баг, что был исправлен в `createLazyComponent` (`@letar/forms`, v2.7.1). Раскрытие серверного
  Suspense-boundary React делает через reveal-script, батчащий DOM-swap через
  `requestAnimationFrame` — в скрытой/фоновой вкладке (типично для headless e2e) rAF не тикает,
  и boundary виснет навсегда без ошибок в консоли. Фикс — тот же mounted-гейт: `<Suspense>`
  монтируется только после клиентского маунта, сервер отдаёт только fallback-заглушку.

## [0.33.2] - 2026-08-17

### Changed

- **`use-table-columns.ts` — резолв колонок из schema вынесен в `resolveTableColumns()`
  (`@letar/forms-core/table`)** — общая логика с `@letar/forms`/`@letar/forms-angular`/
  `@letar/forms-vue`. Публичный контракт не изменился.

## [0.33.1] - 2026-08-17

### Changed

- **`fieldDataGridFeatures` вынесен в `@letar/forms-core/table` (`createDataGridTableFeatures()`).**
  `field-data-grid-impl.tsx` больше не держит собственную конфигурацию `tableFeatures({...})` —
  общий код с `@letar/forms`/`@letar/forms-angular`. Публичный контракт не изменился.

## [0.33.0] - 2026-08-17

### Changed

- **`@tanstack/react-table` `8.21.3` → `9.1.2`.** `field-data-grid-impl.tsx` переведён на
  `useTable` + `tableFeatures({ ...stockFeatures, sortedRowModel, filteredRowModel,
  paginatedRowModel, filterFns })` — тот же паттерн, что в `@letar/forms` (см. её CHANGELOG
  `2.5.0`). `RowSelectionState` теперь `Record<string, true>` (было `Record<string, boolean>`),
  `initialState.pagination` требует `pageIndex` вместе с `pageSize`. Публичный контракт полей не
  меняется. `peerDependencies["@tanstack/react-table"]`: `>=8.0.0` → `>=9.0.0 <10.0.0` — v8/v9
  рантаймово несовместимы, диапазон явно режет v8.

## [0.32.0] - 2026-08-12

### Added

- **Паритет с `@letar/forms` закрыт: 56/56 полей.** Девять полей, отложенных
  из-за `use-mask-input` (WebKit-баг, см. CHANGELOG `@letar/forms`), портированы поверх
  собственного движка масок `@letar/forms-core/mask`: `FieldMaskedInput`, `FieldCreditCard`,
  `FieldINN`, `FieldKPP`, `FieldOGRN`, `FieldSNILS`, `FieldPassport`, `FieldBIK`,
  `FieldBankAccount`/`FieldCorrAccount`.
- **`createDocumentField`** (`fields/document-field-base.tsx`) — фабрика для 8 документных полей,
  аналог Chakra-версии. `useMaskField('live')` отдаёт неконтролируемый `<input>` (`ref`+
  `defaultValue`, DOM — источник истины) — контракт `UIKitInputProps` требует `value`/`onChange`,
  поэтому документные поля рендерят сырой `<input>` в обход `shadcnUIKit.Input`, стилизованный
  `NATIVE_INPUT_CLASS`. Валидаторы контрольных сумм — `@letar/forms-core/validators/ru`, 1:1 с
  Chakra-версией.
- **`FieldCreditCard`** — compound-компонент (номер/срок/CVC), портирован на голые `<input>`/
  Tailwind. Не использует `useMaskField`/`MaskController` — форматтеры `@letar/forms-core/credit-card`
  (`detectBrand`, `formatCardNumber`, `formatExpiry`, `luhn`, `isExpiryValid`) переиспользованы
  1:1, поменялась только разметка (Chakra `Input`/`Flex`/`Group`/`Tooltip` → нативные `<input>` +
  Tailwind, CVC-подсказка — атрибут `title` вместо `Tooltip.Root`, в пакете нет Radix tooltip-примитива).

## [0.31.2] - 2026-08-12

### Changed

- **`PHONE_MASKS` вынесен в `@letar/forms-core/phone`** — раньше словарь масок по 13 странам был
  продублирован дословно в `FieldPhone` этого скина и Chakra-скина (`@letar/forms`). `PhoneCountry`
  теперь тоже реэкспортируется из `@letar/forms-core/phone`, а не объявляется локально в `types.ts`.

## [0.31.1] - 2026-08-12

### Fixed

- **`FieldPhone` терял цифру при вводе номера с ведущей `8`** — исправление в общем форматтере
  `@letar/forms-core/phone`, скин правок не потребовал. Подробности — CHANGELOG `@letar/forms` 2.0.4.

## [0.31.0] - 2026-08-11

### Added

- **Publish-prep** — пакет технически готов к публикации на npm (без реальной публикации): `tsup.config.ts`
  (один entry `.`, все peer'ы `external`, `@letar/forms-core`/`@letar/forms-react` вбандлены через
  `noExternal` + `dts.resolve`), `package.publish.json` (`peerDependenciesMeta` с `optional: true`
  для per-field Radix/`@tiptap/*`/`@tanstack/react-table`), `scripts/write-publish-package-json.mjs`,
  `tsconfig.publish.json`, `LICENSE`. Nx-таргеты `build:npm`/`publish:npm` по образцу `@letar/forms`.
  Проверено: `nx run @letar/forms-shadcn:build:npm` даёт рабочий `dist/` (index.js 167 KB + 2
  lazy-чанка для RichText/DataGrid, декларации 81 KB).

## [0.30.1] - 2026-08-11

### Fixed

- Формулировка "56 из 56 / полный паритет" в README заменена на честные "47 из 56". 56 — верный
  знаменатель (реальный подсчёт по файлам `@letar/forms`, включая `City` и 7 document-полей), но
  числитель ошибочно включал 9 полей, которые фактически не портированы (backlog:
  `FieldMaskedInput`, `FieldCreditCard`, 7 document-полей — ждут исследовательскую сессию по
  замене `use-mask-input`). Найдено при release-ready ревизии: знаменатель не
  занижаем, поправляем числитель и формулировку.

## [0.30.0] - 2026-08-11

### Added

- **`FieldAuto`** — автоопределение типа поля из Zod-схемы, диспетчеризация на существующие поля
  пакета по базовому Zod-типу. Beta: без `renderFieldByType`/`meta.fieldType`-диспетчеризации на
  ~50 типов (Chakra-версия). Последнее из 47 портированных полей `@letar/forms`.

## [0.29.0] - 2026-08-11

### Added

- **`FieldCalculated`** — вычисляемое поле (readonly, автопересчёт из других полей формы).
  `useComputedValue` (framework-free) портирован из Chakra-версии дословно, `useDebounce`
  переиспользован из уже публичного экспорта `@letar/forms-react`. Паритет с `@letar/forms`: 47
  из 56.

## [0.28.0] - 2026-08-11

### Added

- **`FieldDataGrid`** — большая таблица на `@tanstack/react-table` (новый peer-dep, `>=8.0.0`):
  сортировка, текстовая фильтрация, пагинация, инлайн-редактирование, CSV-экспорт, bulk-удаление.
  Реализация изолирована через `lazy()` + dynamic `import()` (`field-data-grid-impl.tsx`) — тот же
  паттерн, что у `FieldRichText`, `@tanstack/react-table` резолвится только при рендере поля.
  Beta: без виртуализации, resize/drag-reorder колонок и auto-резолва из schema. Паритет с
  `@letar/forms`: 46 из 56.

## [0.27.0] - 2026-08-11

### Added

- **`FieldMatrixChoice`** — таблица «вопрос × вариант ответа» (radio/checkbox/rating), портирован
  из Chakra-версии без изменений логики. Beta: одна разметка на все брейкпоинты, без стрелочной
  клавиатурной навигации по ячейкам. Паритет с `@letar/forms`: 45 из 56.

## [0.26.0] - 2026-08-11

### Added

- **`FieldLikert`** — шкала Лайкерта для опросов, портирован из Chakra-версии без изменений
  логики. Beta: один горизонтальный ряд на все брейкпоинты, без раздельного мобильного вида.
  Паритет с `@letar/forms`: 44 из 56.

## [0.25.0] - 2026-08-11

### Added

- **`FieldSchedule`** — редактор недельного расписания (toggle дня, время open/close,
  копирование понедельника на будни, предупреждение при `close <= open`). Портирован из
  Chakra-версии без изменений логики. Паритет с `@letar/forms`: 43 из 56.

## [0.24.0] - 2026-08-11

### Added

- **`FieldImageChoice`** — grid карточек с изображениями (single/multiple selection),
  портирован из Chakra-версии без изменений логики. Beta: фиксированные колонки через inline
  `gridTemplateColumns`, без `SimpleGrid`-responsive. Паритет с `@letar/forms`: 42 из 56.

## [0.23.0] - 2026-08-11

### Added

- **`FieldCascadingSelect`** — каскадный select (страна→город), не `createField()`-поле —
  компонует `form.Subscribe` напрямую. Портирован из Chakra-версии без изменений логики. Beta:
  только `string`-generic, без спиннера загрузки. Паритет с `@letar/forms`: 41 из 56.

## [0.22.0] - 2026-08-11

### Added

- **`FieldTime`** — нативный `<input type="time">` с поддержкой `min`/`max`/`step` (в обход
  `UIKitInputProps`, `NATIVE_INPUT_CLASS`). Паритет с `@letar/forms`: 40 из 56.

## [0.21.0] - 2026-08-11

### Added

- **`FieldPasswordStrength`** — пароль с индикатором силы (прогресс-бар + чеклист требований),
  портирован из Chakra-версии без изменений логики расчёта. Паритет с `@letar/forms`: 39 из 56.

## [0.20.0] - 2026-08-11

### Added

- **`FieldNumberInput`** — числовое поле со степпер-кнопками (increment/decrement) поверх
  `shadcnUIKit.NumberInput`. Beta: без `formatOptions`/`allowMouseWheel`/`clampValueOnBlur`.
  Паритет с `@letar/forms`: 38 из 56.

## [0.19.0] - 2026-08-11

### Added

- **`FieldYesNo`** — бинарный выбор (согласие/подтверждение) двумя кликабельными блоками
  (`role="radio"` в `role="radiogroup"`), тот же паттерн, что `FieldRadioCard`/`FieldListbox`.
  Портирован из Chakra-версии (`field-yes-no.tsx`) без изменений логики. Варианты `variant`:
  `'buttons'` (текст), `'thumbs'` (👍/👎), `'emoji'` (😊/😞). Значение — `boolean`. Продолжение
  паритета с `@letar/forms` (37 из 56 полей).

## [0.18.1] - 2026-08-11

### Changed

- **`FieldRichText` изолирован через `lazy()` + dynamic `import()`.** Пакет пока чистый
  workspace-пакет без tsup/entry-сплиттинга — до этого изменения любой импорт из
  `@letar/forms-shadcn` требовал резолва `@tiptap/*` в графе сборки, даже если реально
  используются только текстовые/числовые поля. Реализация вынесена в
  `field-rich-text-impl.tsx`, `field-rich-text.tsx` стал тонкой `lazy()`-обёрткой (тот же
  паттерн, что применён в `@letar/forms` 2.0.3 к `FieldRichText`/`FieldMaskedInput`/
  `Form.Document.*`/`FieldDataGrid`/`FieldTableEditor`). Публичный API не изменился.

## [0.18.0] - 2026-08-11

### Added

- **`FieldRichText`** — пятое, последнее из приоритетных полей (Signature, FileUpload, Steps,
  Table, RichText) — паритет по этому списку закрыт. WYSIWYG-редактор на Tiptap (`StarterKit` + `Underline` + `Link` +
  `Placeholder`), портирован из `@letar/forms` (Chakra-скин): тот же домен (extensions, `onUpdate`,
  синхронизация `value` при внешнем изменении, `outputFormat: 'html' | 'json'`), другая обвязка —
  native `<button>`-тулбар вместо `IconButton`/`HStack`, Tailwind arbitrary-selector'ы вместо
  Chakra `css`-проп для стилизации содержимого редактора (заголовки/списки/цитаты/код/ссылки) и
  placeholder (`content-[attr(data-placeholder)]`).
  - **Beta-упрощения:** без `imageUpload`/`ImagePopover` (загрузка изображений на сервер — не
    портирована, требует app-specific upload endpoint); кнопка `link` — `window.prompt` вместо
    Popover-формы (тот же фолбэк уже был в Chakra `TOOLBAR_CONFIG.link.action` на случай
    использования без отдельного `LinkPopover`).
  - Новые peer-зависимости: `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`,
    `@tiptap/extension-underline`, `@tiptap/extension-placeholder` (уже установлены в корне
    монорепо как зависимости `@letar/forms`, здесь просто заявлены как peer).
  - Тесты: рендер contenteditable, label, тулбар по умолчанию/ограниченный/скрытый,
    disabled/readOnly, негативный контроль типов `toolbarButtons`. Клик по кнопке форматирования
    проверяется только на отсутствие краша — jsdom не реализует DOM Selection API до состояния,
    нужного ProseMirror, чтобы `toggleBold()` реально применился (аналог находки про
    blur-события в `FieldTableEditor`).

## [0.17.0] - 2026-08-10

### Added

- **`FieldTableEditor`** — четвёртое из приоритетных полей. Инлайн-
  редактируемая таблица для array-полей, портирована из `@letar/forms` (Chakra-скин): та же
  логика (`use-table-columns`, `use-table-navigation`, `@letar/forms-core/table` и
  `@letar/forms-core/schema` утилиты, все без изменений), другая разметка (native `<table>` +
  Tailwind вместо Chakra `Table.Root`). Поддерживает авто-колонки из schema, кастомные колонки
  с `computed`/`format`, footer-агрегаты (sum/avg/count/min/max), copy-paste из Excel/Sheets
  (TSV), keyboard-навигацию (Tab/Enter/Escape/стрелки), чекбокс-выбор строк с bulk-delete,
  мобильный вид карточками (ниже `md`), `minRows`/`maxRows`.
  - **Beta-упрощение:** `sortable` — нативный HTML5 drag&drop (`draggable` +
    `onDragStart`/`onDragOver`/`onDrop`), не `@dnd-kit` — тот же принцип, что у `FormSteps` без
    `framer-motion`: не тянуть новый peer ради одной фичи в первом проходе. Функционально
    эквивалентно (перетаскивание строк работает), но без keyboard-DnD и анимации перестроения,
    которые даёт `@dnd-kit/sortable`.

## [0.16.1] - 2026-08-10

### Changed

- **`FormSteps`: `use-step-state.ts`/`use-step-navigation.ts`/`use-step-persistence.ts`
  удалены из пакета** — та же логика (framework-free, продублирована почти дословно при
  портировании 0.16.0) теперь в `@letar/forms-react` (0.2.1), импортируется оттуда.
  `useStepPersistence` получил параметр `storagePrefix` — `FormStepsRoot` передаёт
  `'form-steps-shadcn:'` явно вместо захардкоженной константы в самом хуке (поведение для
  потребителей не изменилось, ключи localStorage те же). Публичный API `FormSteps` без
  изменений.

## [0.16.0] - 2026-08-10

### Added

- `FormSteps` — мультистеп compound-компонент форм-уровня (beta), третий из приоритетных компонентов. Не `createField()`-поле —
  та же категория, что `Form.Steps` у Chakra-версии: `FormSteps`, `FormSteps.Step`,
  `FormSteps.Indicator`, `FormSteps.Navigation`, `FormSteps.CompletedContent`. Работает поверх
  `useDeclarativeForm()` из `@letar/forms-react` напрямую — не требует `createForm()`/`Form`
  (у `forms-shadcn` его пока нет, backlog). Навигация/валидация/localStorage-персистенция
  портированы из Chakra-версии без изменений — framework-free логика (`use-step-state.ts`,
  `use-step-navigation.ts`, `use-step-persistence.ts`). UI (индикатор, кнопки) — нативная разметка
  вместо Chakra `Steps.Root`/`Button`. Beta: без интеграции с `Form.When` (условное скрытие полей
  от валидации), без `segment` (авто-обёртка `Form.Group` — модуля `FormGroupDeclarative` в
  `forms-react` нет) и без анимаций перехода (`framer-motion` не добавлен как зависимость).

## [0.15.0] - 2026-08-10

### Added

- `FieldFileUpload` — 34-е поле. Значение — `File[]`. Три варианта отображения (`button`,
  `dropzone`, `input`), portировано с Chakra-версии. Beta: без Radix/Ark UI `FileUpload.Root`
  (нет такого примитива в UIKit-контракте) — скрытый нативный `<input type="file">` + drag&drop
  через `onDragOver`/`onDrop` на `variant="dropzone"`; превью изображений через
  `URL.createObjectURL` вместо `FileUpload.ItemPreviewImage`. Security-проверка
  (`processFileWithSecurity` из `@letar/forms-core/security`) портирована как есть —
  framework-free утилита, общая с Chakra-скином. Не входит в UIKit-контракт — тот же принцип,
  что у `Signature`/`Rating`/`Tags`.

## [0.14.0] - 2026-08-10

### Added

- `FieldSignature` — 33-е поле. Canvas-рисование мышью/пальцем + typed mode (текстовый ввод
  курсивом), переключатель режимов — две обычные кнопки (не Radix-примитив). Значение — data URI
  (`image/png` или `image/svg+xml` base64). Логика геометрии штрихов и SVG-сборки портирована из
  Chakra-версии как есть (`escapeXml`/`buildSvgString`/`buildTypedSvgString`), заменена только
  UI-обвязка. Не входит в UIKit-контракт (нет примитива для canvas) — тот же принцип, что у
  `Rating`/`Tags`/`ColorPicker`. Протечек границы `forms-core`/`forms-react` не найдено.

## [0.13.2] - 2026-08-10

### Fixed

- **`FieldAddress`/`FieldCity`: убран React-warning «Cannot update a component while rendering a
  different component» на непустых `defaultValues`.** Инициализация `inputValue` из значения поля
  (сценарий редактирования существующей записи) вызывала `setInputValue()` синхронно в теле
  `render()`, которое исполняется внутри рендера `<form.Field>` — чужого компонента. Перенесена в
  `useEffect` на верхнем уровне `useFieldState`, куда теперь прокидывается `form`/`fullPath` через
  новый параметр `@letar/forms-react`'s `useFieldState` (см. CHANGELOG `@letar/forms-react`
  0.2.0). Значение поля читается реактивно через `useStore(form.store, () =>
  form.getFieldValue(fullPath))`. Поведение полей не изменилось — только устранён консольный
  warning, тесты не менялись.

## [0.13.1] - 2026-08-10

### Changed

- Дедупликация кода, накопившегося за серию из 15 новых полей — без изменения поведения:
  - `useAddressProvider`/`useCityProvider` (идентичная логика резолва `AddressProvider`:
    проп → контекст формы → token-фолбэк) → общий `useResolvedAddressProvider` в
    `lib/utils/use-address-provider.ts`, используется `FieldAddress` и `FieldCity`.
  - `DATE_INPUT_CLASS`/`DATETIME_INPUT_CLASS` (буквально та же строка tailwind-классов, что у
    `shadcnUIKit.Input`) → общий `NATIVE_INPUT_CLASS` в
    `lib/uikit/primitives/native-input-class.ts`, используется `Input`, `FieldDateRange`,
    `FieldDateTimePicker`.
  - `cardClass` (идентичная реализация border+ring/opacity) → общий `lib/utils/card-class.ts`,
    используется `FieldRadioCard` и `FieldCheckboxCard`.

## [0.13.0] - 2026-08-10

### Added

- `FieldOTPInput` — 30-е поле. Переиспользует `shadcnUIKit.PinInput` (тот же примитив, что
  `FieldPinInput`) + таймер повторной отправки. Beta: только числовой ввод
  (`type="alphanumeric"` из Chakra-версии не поддержан).
- `FieldEditable` — 31-е поле. Клик по превью переключает в режим редактирования. Beta: без
  `showControls` (Edit/Cancel/Submit-кнопок), только режимы активации `click`/`none`.
- `FieldColorPicker` — 32-е поле. Нативный `<input type="color">` + hex-инпут + свотчи, вместо
  полного Ark UI `ColorPicker.Root` с областью насыщенности и hue/alpha-слайдерами.

## [0.12.0] - 2026-08-10

### Added

- `FieldCity` — 29-е поле. Тот же `AddressProvider`/`shadcnUIKit.Combobox`-паттерн, что и
  `FieldAddress`, значение — простая строка (имя города), `bounds` ограничивает подсказки
  уровнем city/settlement.

### Known limitations

- `FieldCity`: значение обновляется только через выбор подсказки или полное стирание текста —
  без сохранения набранного вручную текста на `blur` (Chakra-версия это умеет,
  `UIKitComboboxProps` не даёт колбэк `onBlur`).

### Added

- `FieldRadioCard` — 27-е поле. Одиночный выбор карточками (label/description/icon), без
  нового Radix-примитива — кнопки с `role="radio"` в `role="radiogroup"`. Beta: без
  `keyboardNavigation` (циклическая навигация стрелками).
- `FieldCheckboxCard` — 28-е поле. Множественный выбор карточками, тот же визуальный подход,
  `role="checkbox"`/`aria-checked`, значение — массив.

### Added

- `FieldAutocomplete` — 25-е поле. Упрощённая версия `FieldCombobox`, которая всегда принимает
  произвольный текст (`allowCustomValue`), не только значение из списка. Beta: только статичные
  `suggestions`, без `useQuery` (тот же статус, что у `FieldCombobox`).
- `FieldListbox` — 26-е поле. Все опции видны сразу (не выпадающий список) — ряд кнопок с
  `aria-selected`, одиночный или множественный выбор. Группировка через `groupOptions`
  (`@letar/forms-core/uikit`, framework-free).

## [0.9.0] - 2026-08-10

### Added

- `FieldPhone` — 22-е поле. Тот же чистый JS-форматтер маски, что у Chakra-версии
  (`@letar/forms-core/phone`, WebKit-safe с v1.4.4). Флаг страны (`showFlag`) — соседний `<span>`,
  не «приклеенный» бордер (в UIKit-контракте нет примитива для составных инпутов).
- `FieldCurrency` — 23-е поле. `NumberInput` + символ валюты рядом (через
  `Intl.NumberFormat().formatToParts`). Beta-упрощение: без живого форматирования значения
  внутри инпута при вводе.
- `FieldPercentage` — 24-е поле. `NumberInput` + `%` рядом, значение хранится как есть
  (50 = 50%). Тот же beta-принцип, что у `FieldCurrency`.

## [0.8.0] - 2026-08-10

### Added

- `FieldDuration` — 20-е поле. Значение — число минут, формат `HH:MM` (два `NumberInput`) или
  `minutes` (один `NumberInput`), с клампом по `min`/`max`. Полностью на UIKit-контракте — без
  обходов.
- `FieldDateTimePicker` — 21-е поле. Значение — строка ISO (`YYYY-MM-DDTHH:MM:00`), два нативных
  инпута (`type="date"` + `type="time"`) рядом — тот же обход `UIKitInputProps` без `min`/`max`/
  `step`, что у `FieldDateRange`.

## [0.7.0] - 2026-08-10

### Added

- `FieldDateRange` — 19-е поле. Два синхронизированных `<input type="date">` (max начала =
  значение конца и наоборот) + опциональные пресеты (сегодня/вчера/эта-прошлая неделя/этот-прошлый
  месяц/этот год). Beta-упрощение: пресеты — ряд кнопок, а не выпадающее меню
  (`@radix-ui/react-dropdown-menu` не установлена, не нужна ради 7 текстовых пунктов).

## [0.6.0] - 2026-08-10

### Added

- `FieldAddress` — 18-е поле, начало продолжения к паритету с `@letar/forms` (Chakra-скин).
  Переиспользует `shadcnUIKit.Combobox` (Popover + input, тот же примитив, что `FieldCombobox`) с
  async-подгрузкой подсказок из `AddressProvider` (`@letar/forms-core/address`, DaData встроен).
  Beta-упрощения: нет клавиатурной навигации стрелками по списку подсказок (Combobox-примитив
  UIKit её не поддерживает — только клик и Enter/Escape самого Popover) и нет визуального
  спиннера внутри инпута.

### Fixed

- Унаследованный `@nx/enforce-module-boundaries` в `vitest.config.ts` — импорт
  `buildFormsCoreAlias` шёл относительным путём через границу пакета. Общий фикс для
  `forms`/`forms-react`/`forms-shadcn`, новый subpath `@letar/forms-core/testing`.

## [0.5.1] - 2026-08-10

### Added

- Полный цикл документации beta-состояния: этот `CHANGELOG.md`.

## [0.5.0] - 2026-08-09

### Changed

- **`uikit-shadcn.tsx` разбит на отдельные примитивы.** Реализация `UIKit`-контракта
  (`FieldRoot`/`FieldLabel`/`FieldError`/`Input`/`Checkbox`/`Select` + extended-набор) вынесена
  из одного файла в отдельные модули по примитиву — тот же принцип организации, что у
  Chakra-скина (`@letar/forms`). Публичный API не изменился.

## [0.4.2] - 2026-08-09

### Docs

- Зафиксирован триггер выноса shadcn CSS-переменных в отдельный файл: как только появится второй
  потребитель пакета (например, Vue-пруф или демо-приложение), набор переменных из
  демо-приложения переедет в библиотеку как
  `@letar/forms-shadcn/styles.css`.

## [0.4.1] - 2026-08-09

### Added

- `FieldHidden`, `FieldRating`, `FieldTags` — 17-е, 16-е и 15-е поле, план Шага 5 (15–20 полей)
  перевыполнен.

## [0.4.0] - 2026-08-09

### Added

- `FieldPinInput` — посимвольный ввод PIN/OTP с автопереходом между ячейками (без вставки кода
  из буфера одним действием — известное упрощение beta).

## [0.3.0] - 2026-08-09

### Added

- `FieldNativeSelect`, `FieldSwitch`, `FieldSlider`, `FieldPassword`, `FieldCombobox` (beta —
  только статичные `options`, без `useQuery`/группировки).

## [0.2.0] - 2026-08-09

### Added

- `FieldTextarea`, `FieldNumber`, `FieldRadioGroup`, `FieldSegmentGroup`, `FieldDate`.

### Changed

- Тестовый харнесс (`TestForm`) вынесен в `@letar/forms-react/testing` — переиспользуется обоими
  скинами (Chakra и shadcn) вместо дублирования в каждом пакете.

## [0.1.0] - 2026-08-09

### Added

- Каркас `@letar/forms-shadcn` (первый выпуск): `shadcnUIKit` на прямых Radix-примитивах +
  `cva`/`tailwind-merge` (не `shadcn` CLI), первые три поля — `FieldString`, `FieldCheckbox`,
  `FieldSelect`.
- Композиционный слой (`createField`, `FieldWrapper`, `FieldErrorBoundary`) переиспользован из
  `@letar/forms-react` без изменений — вторая реализация `UIKit`-контракта не потребовала правок
  ни в `forms-core`, ни в `forms-react`. Это и есть верификация архитектуры.
