# @letar/forms-shadcn

shadcn/ui-скин `@letar/forms` — beta, реализация `UIKit`-контракта из `@letar/forms-core` на
прямых Radix-примитивах + `cva`/`tailwind-merge` (не `shadcn` CLI).

Композиционный слой (`createField`, `FieldWrapper`, `FieldErrorBoundary`) не отличается от
Chakra-скина — оба используют `createFieldPrimitives` из `@letar/forms-react`, каждый со своей
реализацией `UIKit`. Ни `forms-core`, ни `forms-react` не потребовалось менять при подключении
второй реализации — это и есть проверка архитектуры.

## Требования потребителя

Tailwind 4 в приложении (сканирование контента через `@source`) — скин не самодостаточен без
него.

## CSS-переменные для потребителей

`shadcnUIKit` рассчитан на набор CSS-переменных shadcn/ui (`--background`, `--foreground`,
`--border`, `--input`, `--ring`, `--primary`, `--secondary`, `--muted`, `--accent`,
`--destructive`, `--popover`, `--card` и их `-foreground`-пары, light/dark через `oklch`) —
пакет их не определяет сам, только потребляет через `@theme inline`. Набор стандартный для shadcn/ui: подойдёт `globals.css`,
сгенерированный `shadcn` CLI для вашего проекта с Tailwind 4.

## Установка

В проекте React с Tailwind 4 установите пакет и совместимые версии слоёв форм из npm.

```bash
npm install @letar/forms-shadcn@next @letar/forms-core@next @letar/forms-react@0.26.2
```

Требуются `@letar/forms-core` версии не ниже 0.32.0 и `@letar/forms-react` версии не ниже 0.26.0
в пределах ветки 0.x. npm устанавливает обязательные peer-зависимости, включая Radix,
`lucide-react`, TanStack Table 9 и Tiptap 3. Сборщик разрешает зависимости всех экспортируемых
полей при сборке, а `FieldDataGrid` и `FieldRichText` загружают свои реализации при рендере.

Добавьте в CSS приложения путь от этого файла до установленного пакета, чтобы Tailwind
собрал классы из его JavaScript. Пример для файла CSS в корне проекта:

```css
@import "tailwindcss";
@source "./node_modules/@letar/forms-shadcn";
```

[Документация Letar Forms](https://forms.letar.best) · [Исходный код и примеры в репозитории](https://github.com/kamiletar/letar/tree/main/libs/forms-shadcn)

```tsx
import {
  FieldAddress,
  FieldAuto,
  FieldAutocomplete,
  FieldCalculated,
  FieldCascadingSelect,
  FieldCheckbox,
  FieldCheckboxCard,
  FieldCity,
  FieldColorPicker,
  FieldCombobox,
  FieldCurrency,
  FieldDataGrid,
  FieldDate,
  FieldDateRange,
  FieldDateTimePicker,
  FieldDuration,
  FieldEditable,
  FieldFileUpload,
  FieldHidden,
  FieldImageChoice,
  FieldLikert,
  FieldListbox,
  FieldMatrixChoice,
  FieldNativeSelect,
  FieldNumber,
  FieldNumberInput,
  FieldOTPInput,
  FieldPassword,
  FieldPasswordStrength,
  FieldPercentage,
  FieldPhone,
  FieldPinInput,
  FieldRadioCard,
  FieldRadioGroup,
  FieldRating,
  FieldSchedule,
  FieldSegmentGroup,
  FieldSelect,
  FieldSlider,
  FieldString,
  FieldSwitch,
  FieldTags,
  FieldTextarea,
  FieldTime,
  FieldYesNo,
} from '@letar/forms-shadcn'
```

## `Form` и `createForm()`

`Form` связывает поля и отправку с общим состоянием TanStack Form. `initialValue` задаёт начальные
данные, `onSubmit` получает текущие значения и может вернуть промис. Необязательная Zod-схема
проверяет данные при отправке и предоставляет полям метаданные.

```tsx
'use client'

import { Form } from '@letar/forms-shadcn'
import { z } from 'zod/v4'

const schema = z.object({ name: z.string().min(2, 'Введите имя') })

export function ContactForm({ onSave }: { onSave: (data: { name: string }) => Promise<void> }) {
  return (
    <Form schema={schema} initialValue={{ name: '' }} onSubmit={onSave} className="space-y-4">
      <Form.Field.String name="name" label="Имя" />
      <Form.Button.Submit>Сохранить</Form.Button.Submit>
    </Form>
  )
}
```

Для полей и провайдера адресов приложения создайте компонент на уровне модуля:
`const AppForm = createForm({ extraFields: { AddressSearch }, addressProvider })`. Поле доступно
как `AppForm.Field.AddressSearch`. Провайдер по умолчанию можно переопределить пропсом
`addressProvider` конкретной формы. Самостоятельные экспорты `FieldString`, `FormSteps` и другие
также работают внутри формы.

## Поля (56 из 56 портировано с `@letar/forms`)

Плюс `FormSteps` и `FieldTableEditor` — compound-компоненты форм-уровня, не `createField()`-поля
(см. разделы ниже).

**Паритет с Chakra-скином закрыт.** Девять полей (`FieldMaskedInput`,
`FieldCreditCard`, `FieldINN`, `FieldKPP`, `FieldOGRN`, `FieldSNILS`, `FieldPassport`, `FieldBIK`,
`FieldBankAccount`/`FieldCorrAccount`) до этого оставались в backlog — Chakra-версия использовала
`use-mask-input` (WebKit-баг, мутация DOM в обход React, поймано на `FieldPhone`), тащить ту же
зависимость в новый скин смысла не было. Собственный движок масок `@letar/forms-core/mask`
(`MaskController`, `useMaskField`) снял блокировку: документные поля — тонкая фабрика
`createDocumentField` (аналог Chakra-версии) поверх сырого `<input>` в обход `shadcnUIKit.Input` —
`useMaskField('live')` отдаёт неконтролируемый инпут (`ref`+`defaultValue`, DOM-контроллер пишет
через `setRangeText`), а контракт `UIKitInputProps` требует `value`/`onChange`, поэтому Chakra- и
shadcn-версии одинаково обходят свой UIKit именно для этой группы полей, стилизуя `NATIVE_INPUT_CLASS`
напрямую. `FieldCreditCard` — не через `useMaskField` вовсе (локальный `useState` + чистые
форматтеры `@letar/forms-core/credit-card`), портирован на голые `<input>`/Tailwind без изменения
логики.

| Поле                                                                                                            | Radix-примитив                                            |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `FieldString`                                                                                                   | нативный `<input>`                                        |
| `FieldCheckbox`                                                                                                 | `@radix-ui/react-checkbox`                                |
| `FieldSelect`                                                                                                   | `@radix-ui/react-select`                                  |
| `FieldTextarea`                                                                                                 | нативный `<textarea>`                                     |
| `FieldNumber`                                                                                                   | нативный `<input type="number">`                          |
| `FieldNumberInput`                                                                                              | нативный `<input type="number">` + степпер                |
| `FieldRadioGroup`                                                                                               | `@radix-ui/react-radio-group`                             |
| `FieldSegmentGroup`                                                                                             | `@radix-ui/react-toggle-group`                            |
| `FieldDate`                                                                                                     | нативный `<input type="date">`                            |
| `FieldNativeSelect`                                                                                             | нативный `<select>`                                       |
| `FieldSwitch`                                                                                                   | `@radix-ui/react-switch`                                  |
| `FieldSlider`                                                                                                   | `@radix-ui/react-slider`                                  |
| `FieldPassword`                                                                                                 | нативный `<input>` + toggle-кнопка                        |
| `FieldPasswordStrength`                                                                                         | `<input>` + прогресс-бар + чеклист требований             |
| `FieldCombobox`                                                                                                 | `@radix-ui/react-popover` (beta)                          |
| `FieldPinInput`                                                                                                 | нативные `<input maxLength=1>`                            |
| `FieldHidden`                                                                                                   | без DOM (синхронизация значения)                          |
| `FieldRating`                                                                                                   | звёзды-кнопки (`lucide-react`)                            |
| `FieldTags`                                                                                                     | нативный `<input>` + чипы                                 |
| `FieldAddress`                                                                                                  | `@radix-ui/react-popover` (beta)                          |
| `FieldDateRange`                                                                                                | два нативных `<input type="date">`                        |
| `FieldDuration`                                                                                                 | `NumberInput` ×1 или ×2 (HH:MM)                           |
| `FieldDateTimePicker`                                                                                           | `<input type="date">` + `<input type="time">`             |
| `FieldPhone`                                                                                                    | нативный `<input type="tel">` + маска                     |
| `FieldCurrency`                                                                                                 | `NumberInput` + символ валюты рядом                       |
| `FieldPercentage`                                                                                               | `NumberInput` + `%` рядом                                 |
| `FieldAutocomplete`                                                                                             | `@radix-ui/react-popover` (beta)                          |
| `FieldListbox`                                                                                                  | обычные кнопки, без Radix                                 |
| `FieldRadioCard`                                                                                                | обычные кнопки, без Radix                                 |
| `FieldCheckboxCard`                                                                                             | обычные кнопки, без Radix                                 |
| `FieldCity`                                                                                                     | `@radix-ui/react-popover` (beta)                          |
| `FieldOTPInput`                                                                                                 | нативные `<input>` (числовой)                             |
| `FieldEditable`                                                                                                 | нативный `<input>`/`<textarea>`                           |
| `FieldColorPicker`                                                                                              | нативный `<input type="color">` (beta)                    |
| `FieldSignature`                                                                                                | `<canvas>` + typed mode (без Radix)                       |
| `FieldFileUpload`                                                                                               | нативный `<input type="file">` (без Radix)                |
| `FieldTableEditor`                                                                                              | native `<table>` (без Radix, compound)                    |
| `FieldRichText`                                                                                                 | Tiptap, native `<button>`-тулбар (без Radix)              |
| `FieldYesNo`                                                                                                    | обычные кнопки, без Radix                                 |
| `FieldTime`                                                                                                     | нативный `<input type="time">`                            |
| `FieldCascadingSelect`                                                                                          | `shadcnUIKit.Select` + `form.Subscribe`                   |
| `FieldImageChoice`                                                                                              | обычные кнопки + `<img>`, без Radix                       |
| `FieldSchedule`                                                                                                 | `@radix-ui/react-switch` + `<input type="time">` ×7       |
| `FieldLikert`                                                                                                   | обычные кнопки, без Radix                                 |
| `FieldMatrixChoice`                                                                                             | native `<table>`, без Radix                               |
| `FieldDataGrid`                                                                                                 | `@tanstack/react-table` (lazy), native `<table>`          |
| `FieldCalculated`                                                                                               | без DOM-примитива, только текст (readOnly)                |
| `FieldAuto`                                                                                                     | диспетчер на другие поля по Zod-типу                      |
| `FieldMaskedInput`                                                                                              | нативный `<input>` + движок масок (без Radix)             |
| `FieldINN`/`FieldKPP`/`FieldOGRN`/`FieldSNILS`/`FieldPassport`/`FieldBIK`/`FieldBankAccount`/`FieldCorrAccount` | нативный `<input>` + движок масок (`createDocumentField`) |
| `FieldCreditCard`                                                                                               | нативные `<input>` ×3, без Radix (compound)               |

Для `FieldCombobox` укажите статичные `options` или передайте `loadOptions` для поиска по запросу.
Если в форме сохранён только ID и выбранного варианта нет в текущей выдаче, используйте
`loadSelected` для загрузки подписи.

`FieldPinInput` — без вставки кода из буфера одним действием, только
посимвольный ввод с автопереходом. `FieldTags` — только Enter добавляет тег, без вставки со
множественным разделителем. `FieldAddress` — переиспользует тот же Popover-примитив, что
`FieldCombobox`, с async-подгрузкой из `AddressProvider` (`@letar/forms-core/address`); без
клавиатурной навигации стрелками по списку и без визуального спиннера в инпуте. `FieldDateRange`
— пресеты рядом кнопок вместо выпадающего меню (нет `@radix-ui/react-dropdown-menu` в
peer-зависимостях, не нужна ради 7 текстовых пунктов). `FieldCurrency`/`FieldPercentage` — без
живого Intl-форматирования значения внутри инпута при вводе, символ рядом с полем.
`FieldAutocomplete` — переиспользует тот же Combobox-примитив, но всегда принимает произвольный
текст (`allowCustomValue`); только статичные `suggestions`, без `useQuery`. `FieldListbox` — все
опции видны сразу, ряд кнопок с `aria-selected` вместо выпадающего списка. `FieldRadioCard`/
`FieldCheckboxCard` — карточки (label/description/icon) вместо мелких кружков/квадратов,
`role="radio"`/`role="checkbox"` на обычных кнопках; без `keyboardNavigation` (циклическая
навигация стрелками у `FieldRadioCard`). В режиме провайдера `FieldCity` записывает название
из выбранной подсказки. `FieldOTPInput` переиспользует
`shadcnUIKit.PinInput`, только числовой ввод (`type="alphanumeric"` не поддержан). `FieldEditable`
— без `showControls` (Edit/Cancel/Submit-кнопок), только режимы активации `click`/`none`.
`FieldColorPicker` — системный color picker браузера вместо полного Ark UI `ColorPicker.Root`.
`FieldSignature` — canvas-рисование + typed mode, переключатель режимов — обычные кнопки (не
Radix), логика геометрии штрихов/SVG-сборки портирована из Chakra-версии как есть.
`FieldFileUpload` — три варианта (`button`/`dropzone`/`input`), скрытый нативный
`<input type="file">` + `onDragOver`/`onDrop` на дропзоне вместо Radix/Ark UI `FileUpload.Root`
(нет такого примитива в контракте); превью изображений — `URL.createObjectURL`, не
`FileUpload.ItemPreviewImage`. Security-проверка (`processFileWithSecurity`) — общая
framework-free утилита с Chakra-версией, без изменений.

`FieldRichText` — Tiptap-редактор (`StarterKit`+`Underline`+`Link`+`Placeholder`), портирован из
Chakra-версии без изменений домена (extensions, `onUpdate`, синхронизация `value`); без
`imageUpload`/`ImagePopover` (загрузка изображений на сервер не портирована) и без Popover-формы
для ссылки (`window.prompt`) — см. отдельный раздел ниже.

`FieldTime` — нативный `<input type="time">` в обход `UIKitInputProps` (не пропускает
`min`/`max`/`step`), тот же приём `NATIVE_INPUT_CLASS`, что у `FieldDateRange`.

`FieldCascadingSelect` — не `createField()`-поле (как `FormSteps`/`FieldTableEditor`), компонует
`form.Subscribe` напрямую: рендер зависит от значения ДРУГОГО поля (`dependsOn`), не только от
своего. Портирован из Chakra-версии без изменений логики (загрузка опций по значению родителя,
сброс при смене родителя, disable пока родитель пуст). Beta: без generic-параметров
`<TParent, TValue>` (только `string`), без визуального спиннера загрузки (только disabled-state
на время `loadOptions`).

`FieldImageChoice` — grid карточек с изображениями (`role="radio"`/`role="checkbox"` на обычных
кнопках), портирован из Chakra-версии без изменений логики single/multiple selection. Beta:
`columns` — фиксированное число колонок через inline `gridTemplateColumns`, без Chakra
`SimpleGrid`-responsive (`base=1, sm=2, md=columns`).

`FieldSchedule` — редактор недельного расписания: toggle дня (`@radix-ui/react-switch`, тот же
примитив, что `FieldSwitch`), время open/close (нативные `<input type="time">`,
`NATIVE_INPUT_CLASS`), копирование понедельника на будни, предупреждение при `close <= open`.
Портирован из Chakra-версии без изменений логики.

`FieldLikert` — шкала Лайкерта, `role="radio"` в `role="radiogroup"`, тот же подход, что
`FieldYesNo`/`FieldRadioCard`. Портирован из Chakra-версии без изменений логики. Beta: один
горизонтальный ряд с `flex-wrap` на все брейкпоинты, без раздельного мобильного вертикального
вида (Chakra-версия рендерила два независимых DOM-дерева, переключаемых `display: none`).

`FieldMatrixChoice` — таблица «вопрос × вариант ответа» (native `<table>`), radio/checkbox/rating
варианты, портирован из Chakra-версии без изменений логики (per-row required-подсветка). Beta:
одна разметка на все брейкпоинты (без мобильных карточек), без стрелочной клавиатурной
навигации по ячейкам.

`FieldDataGrid` — большая таблица на `@tanstack/react-table` (сортировка, текстовая фильтрация,
пагинация, инлайн-редактирование, CSV-экспорт, bulk-удаление выбранных строк). Реализация вынесена
в `field-data-grid-impl.tsx` и подгружается через `lazy()` + dynamic `import()` — тот же паттерн,
что у `FieldRichText`: пакет резолвит `@tanstack/react-table` только при реальном рендере поля, не
для любого импорта из `@letar/forms-shadcn`. Beta-упрощения относительно Chakra-версии: без
виртуализации (`@tanstack/react-virtual` — второй тяжёлый peer, не тянем ради первого прохода, тот
же принцип, что у `FieldTableEditor`), без resize/drag-reorder колонок, без auto-резолва колонок
из schema (`columns` обязателен явно), тип редактируемой ячейки определяется рантайм-типом
значения (`typeof`), не Zod-схемой.

`FieldCalculated` — вычисляемое поле формы, значение readonly (пересчитывается автоматически из
других полей и синхронизируется в form state через `field.handleChange`). `useComputedValue`
(`useSyncExternalStore` на `form.store` + защита от циклических зависимостей) — framework-free,
портирован из Chakra-версии дословно, общий для обоих скинов. `useDebounce` переиспользован из
`@letar/forms-react` (был уже публичным экспортом).

`FieldAuto` — автоопределение типа поля из Zod-схемы (`traverseSchema` + поиск по dot-path),
диспетчеризация на уже существующие поля пакета (`FieldString`/`FieldTextarea`/`FieldNumber`/
`FieldCheckbox`/`FieldSwitch`/`FieldDate`/`FieldNativeSelect`). Beta: без `renderFieldByType` —
диспетчеризации по `meta.fieldType` на ~50 типов полей (в Chakra-версии позволяет
`.meta({ ui: { fieldType: 'richText' } })` явно переопределить компонент) — только базовый
Zod-тип (string/number/boolean/date/enum) определяет поле, тот же fallback-путь, что
`renderFieldByType` использовал бы в отсутствие явного `fieldType`.

`FieldINN`/`FieldKPP`/`FieldOGRN`/`FieldSNILS`/`FieldPassport`/`FieldBIK`/`FieldBankAccount`/
`FieldCorrAccount` — фабрика `createDocumentField` (`fields/document-field-base.tsx`), маска +
иконка + контрольная сумма (`@letar/forms-core/validators/ru`), 1:1 конфиги с Chakra-версией.
`FieldMaskedInput` — прямой доступ к движку масок с произвольной маской, `formatDescription`
обязателен по WCAG 3.3.2. `FieldCreditCard` — compound-компонент (номер/срок/CVC), auto-tab между
подполями, Luhn на blur, smart-expiry — см. `fields/credit-card/`.

`FieldYesNo` — два кликабельных блока (`role="radio"` в `role="radiogroup"`), тот же подход, что
`FieldRadioCard`/`FieldListbox`; портирован из Chakra-версии без изменений логики, значение —
`boolean`. `variant="thumbs"`/`"emoji"` добавляют эмодзи-иконки поверх текста кнопок.

`FieldNumberInput` — тот же `shadcnUIKit.NumberInput`, что у `FieldNumber`, плюс видимые
степпер-кнопки (increment/decrement, `lucide-react` иконки), поверх инпута абсолютным
позиционированием. Beta: без `formatOptions` (Intl-форматирование внутри инпута),
`allowMouseWheel`, `clampValueOnBlur` — клампинг min/max только при клике по степперу.

`FieldPasswordStrength` — портирован из Chakra-версии без изменений логики расчёта силы пароля
(доля выполненных требований × 100, требования: `minLength:8`/`uppercase`/`lowercase`/`number`/
`special`). Полоса прогресса — свой `<div>` с шириной в процентах, не Chakra `Progress.Root`
(нет такого примитива в UIKit-контракте).

## `FieldCity` — справочник или провайдер

`source="dictionary"` открывает встроенный справочник городов России. Данные загружаются
при открытии списка или восстановлении подписи выбранного города. Поиск учитывает название
и регион после запятой. В начальной выдаче до 20 городов, количество задаёт `limit`.
Для одноимённых городов сохраняется название с регионом. `allowOther={false}` ограничивает
выбор справочником, а `otherLabel` задаёт подпись пункта добавления собственного названия.

`source="provider"` выбирает подсказки адресного провайдера. Без явного `source` приоритет
у пропса `provider`, затем у провайдера формы и `token`. Если ни один из них не задан,
поле открывает справочник.

## `FormSteps` — мультистеп (beta, не Field)

```tsx
import { FieldString, FormSteps } from '@letar/forms-shadcn'
<FormSteps>
  <FormSteps.Indicator showDescriptions />
  <FormSteps.Step title="Личное" description="Как к вам обращаться">
    <FieldString name="firstName" label="Имя" required />
  </FormSteps.Step>
  <FormSteps.Step title="Контакты">
    <FieldString name="email" label="Email" />
  </FormSteps.Step>
  <FormSteps.CompletedContent>Готово!</FormSteps.CompletedContent>
  <FormSteps.Navigation />
</FormSteps>
```

`FormSteps` — не `createField()`-поле, а compound-компонент форм-уровня (та же категория, что
`Form.Steps` у Chakra-версии): работает поверх `useDeclarativeForm()` из `@letar/forms-react`
напрямую. В корневой форме доступен как `Form.Steps` или отдельный `FormSteps`. Навигация,
валидация текущего шага и localStorage-персистенция (`stepPersistence`) портированы из
Chakra-версии без изменений — framework-free логика. UI (индикатор с прогрессом, кнопки
Назад/Далее/Отправить) — нативная разметка вместо Chakra `Steps.Root`.

`FormSteps.Navigation` принимает `prevProps`/`nextProps`/`submitProps`/`skipProps` — `data-*`, `aria-*` и прочие
атрибуты нативной `<button>` (`data-assist-id`, `data-testid`); `onClick`/`disabled`/`type`/`className`
задаёт компонент. `nextProps` действует на «Далее», на последнем шаге вместо него — `submitProps`.

**Beta-упрощения:** без интеграции с `Form.When` (условное скрытие полей от валидации на шаге —
в Chakra-версии это `hiddenFields`), без пропа `segment` (авто-обёртка `Form.Group` — модуля
`FormGroupDeclarative` в `@letar/forms-react` ещё нет) и без анимаций перехода между шагами
(`framer-motion` не добавлен как peer-зависимость — не оправдана для первого прохода).

## `FieldTableEditor` — инлайн-таблица (beta, не `createField()`-поле)

```tsx
import { FieldTableEditor } from '@letar/forms-shadcn'

<FieldTableEditor
  name="items"
  label="Позиции заказа"
  sortable
  selectable
  columns={[
    { name: 'product', label: 'Товар', width: '50%' },
    { name: 'qty', label: 'Кол-во', width: '15%', align: 'right' },
    { name: 'price', label: 'Цена', width: '15%', align: 'right' },
    {
      name: 'total',
      label: 'Итого',
      computed: (row) => (Number(row.qty) || 0) * (Number(row.price) || 0),
      format: (v) => `${Number(v).toLocaleString('ru-RU')} ₽`,
    },
  ]}
  addLabel="Добавить позицию"
  footer={[{ column: 'total', aggregate: 'sum', label: 'Итого:' }]}
/>
```

`FieldTableEditor` — не `createField()`-поле, а compound-компонент, компонующий
`form.Field(mode="array")` напрямую (та же категория, что `Form.Field.TableEditor` у
Chakra-версии). Инлайн-редактируемая таблица для array-полей: каждая ячейка — отдельный
`form.Field`, per-cell Zod-валидация автоматическая. Портирована из `@letar/forms` без изменений
в логике — `use-table-columns`/`use-table-navigation` и утилиты `@letar/forms-core/table`/
`@letar/forms-core/schema` framework-free, общие с Chakra-скином; отличается только разметка
(native `<table>` + Tailwind вместо Chakra `Table.Root`).

Поддерживает: авто-колонки из Zod schema (или кастомные `columns` с `computed`/`format`),
footer-агрегаты (`sum`/`avg`/`count`/`min`/`max`), copy-paste из Excel/Sheets (TSV через
`onPaste`), keyboard-навигацию (Tab/Shift+Tab/Enter/Escape/стрелки между ячейками),
чекбокс-выбор строк с bulk-delete, мобильный вид карточками (ниже брейкпоинта `md`),
`minRows`/`maxRows` (override `.min()`/`.max()` схемы).

**Beta-упрощение:** `sortable` — нативный HTML5 drag&drop (`draggable` на `<tr>` +
`onDragStart`/`onDragOver`/`onDrop`), не `@dnd-kit/sortable` — тот же принцип, что у `FormSteps`
без `framer-motion`: не тянуть новый peer-зависимость ради одной фичи в первом проходе.
Функционально эквивалентно (перетаскивание строк работает и вызывает `moveRow`), но без
keyboard-DnD и анимации перестроения списка при перетаскивании.

## `FieldRichText` — WYSIWYG-редактор (beta)

```tsx
import { FieldRichText } from '@letar/forms-shadcn'

<FieldRichText
  name="content"
  label="Содержимое"
  minHeight="200px"
  toolbarButtons={['bold', 'italic', 'underline', 'link', 'bulletList', 'orderedList']}
/>
```

Tiptap-редактор (`StarterKit` + `Underline` + `Link` + `Placeholder`), портирован из
`@letar/forms` без изменений домена: те же extensions, `onUpdate` → `field.handleChange`
(`outputFormat: 'html'` — по умолчанию, или `'json'` для `editor.getJSON()`), синхронизация
`value` при внешнем изменении без прыжка курсора (`setContent(..., { emitUpdate: false })` только
если контент реально отличается). Отличается только обвязка — native `<button>`-тулбар вместо
Chakra `IconButton`/`HStack`, Tailwind arbitrary-selector'ы (`[&_.tiptap_h1]:...`) вместо
Chakra `css`-пропа для стилизации заголовков/списков/цитат/кода/ссылок внутри редактора, и
`content-[attr(data-placeholder)]` вместо `_before`-стиля для placeholder.

**Beta-упрощения:**

- без `imageUpload`/`ImagePopover` — вставка изображений с загрузкой на сервер (Chakra-версия
  принимает `imageUpload: { endpoint, category?, maxSize?, acceptTypes? }`) не портирована:
  требует app-specific upload endpoint, не framework-free логика для первого прохода;
- кнопка `link` — `window.prompt('URL ссылки')` вместо Popover-формы с полем ввода и кнопкой
  «удалить ссылку» (Chakra `LinkPopover`). Тот же фолбэк уже существовал в Chakra
  `TOOLBAR_CONFIG.link.action` как запасной вариант без отдельного Popover-компонента — здесь он
  стал основным путём, не запасным.

## `shadcnUIKit`

Реализует `UIKitCorePrimitives` (`FieldRoot`/`FieldLabel`/`FieldError`/`Input`/`Checkbox`/`Select`)

- `ErrorFallback`/`NumberInput`/`RadioGroup`/`SegmentGroup`/`NativeSelect`/`Combobox`/`PinInput`
  из extended-набора. Остальные extended-примитивы (`Button`, `Tooltip` и т.д.) появятся по мере
  миграции полей, которым они нужны.
- `Textarea`, дата-инпут, `Switch`, `Slider`, `Rating`, `Tags` намеренно НЕ вошли в UIKit-примитив
  — этих примитивов нет и в самом контракте `forms-core` (`UIKitExtendedPrimitives`), тот же
  паттерн, что у Chakra-скина: поле рисует свою разметку напрямую внутри skin-agnostic
  `FieldWrapper`, а не через `UIKit`.

## Известные упрощения beta

- Tooltip у `FieldLabel` — нативный `title`, не полноценный Radix Tooltip с попапом (пакет уже
  установлен, доведём при миграции полей, где это важнее).
- Нет группировки опций в `Select` (`groupOptions` из `forms-core/uikit` не подключена) — не
  нужна для 2 демо-опций, подключим вместе с полем, которому это действительно требуется.
- В `FieldCombobox` нет группировки. Для асинхронного поиска используйте `loadOptions`.
- `FieldPinInput` — без вставки кода из буфера одним действием на первую ячейку.
- `FieldTags` — только Enter добавляет тег, без кастомного `delimiter`/`addOnPaste`.
