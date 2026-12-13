# @letar/forms-vue

Vue-адаптер для построения форм на `@tanstack/vue-form` с валидацией Zod, HTML-компонентами
и композиционным API. См. [матрицу возможностей Combobox](https://github.com/kamiletar/letar/blob/main/libs/forms/docs/fields.md#combobox-parity).

## Установка

Установите предварительный выпуск из npm. Требуется `@letar/forms-core` версии 0.32.0 или выше в пределах 0.x.

```bash
npm install @letar/forms-vue@next "@letar/forms-core@>=0.32.0 <1" vue @tanstack/vue-form zod
```

Если npm выводит `npm warn install-scripts` для `vue-demi`, это скрипт выбора версии Vue
в зависимости `@tanstack/vue-store`. В проектах **только на Vue 3** для `vue-demi@0.14.10`
подходит поставляемая по умолчанию реализация. Чтобы пропустить этот скрипт, перед установкой
добавьте правило в корневой `package.json` приложения, сохранив остальные правила.

```json
{
  "allowScripts": {
    "vue-demi": false
  }
}
```

Проверено с npm 11.19.1. Правило действует на все версии `vue-demi` в проекте.
При обновлении зависимости пересмотрите его. [Политика скриптов npm](https://docs.npmjs.com/cli/v11/using-npm/config/#strict-allow-scripts).

npm 7 и новее автоматически устанавливает peer-зависимости, включая `@tanstack/vue-table`
для `FieldDataGrid` и Tiptap 3 для `FieldRichText`.

## Быстрый старт

```vue
<script setup lang="ts">
import { AppForm, FieldCheckbox, FieldInput, FieldNumber } from '@letar/forms-vue'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(2).meta({ ui: { title: 'Название', placeholder: 'Введите...' } }),
  rating: z.number().min(0).max(10).meta({ ui: { title: 'Рейтинг' } }),
  agree: z.boolean().meta({ ui: { title: 'Согласен с условиями' } }),
})

function handleSubmit(value: Record<string, unknown>) {
  console.log(value)
}
</script>

<template>
  <AppForm :schema="schema" :initial-value="{ title: '', rating: 5, agree: false }" :on-submit="handleSubmit">
    <FieldInput name="title" />
    <FieldNumber name="rating" />
    <FieldCheckbox name="agree" />
    <button type="submit">Сохранить</button>
  </AppForm>
</template>
```

Метки/плейсхолдеры читаются из той же `.meta({ ui: {...} })` Zod-схемы, что использует React-скин
— это и есть демонстрация общей границы: `@letar/forms-core/schema` не знает, кто её вызывает.

## API

### `<AppForm :schema :initial-value :on-submit>`

Корневой компонент. Заводит `@tanstack/vue-form` через `useForm`, отдаёт `form`+`schema` полям
через `provide`/`inject`. Сабмит — обычный `<form @submit>` с `preventDefault`.

### Поля

Основные поля; полный список — в экспортах пакета.

| Компонент             | Пропсы                                                                                                                                                   | Значение схемы                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `FieldInput`          | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldTextarea`       | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldNumber`         | `name`, `label?`, `placeholder?`, `min?/max?/step?`                                                                                                      | `number`                      |
| `FieldNumberInput`    | `name`, `label?`, `placeholder?`, `min?/max?/step?`                                                                                                      | `number`                      |
| `FieldCheckbox`       | `name`, `label?`                                                                                                                                         | `boolean`                     |
| `FieldSwitch`         | `name`, `label?`                                                                                                                                         | `boolean`                     |
| `FieldSelect`         | `name`, `label?`, `placeholder?`, `options`                                                                                                              | `string`                      |
| `FieldNativeSelect`   | `name`, `label?`, `placeholder?`, `options`                                                                                                              | `string`                      |
| `FieldRadioGroup`     | `name`, `label?`, `options`, `orientation?`                                                                                                              | `string`                      |
| `FieldPassword`       | `name`, `label?`, `placeholder?`, `defaultVisible?`                                                                                                      | `string`                      |
| `FieldHidden`         | `name`, `value?`                                                                                                                                         | любое                         |
| `FieldYesNo`          | `name`, `label?`, `yesLabel?`, `noLabel?`                                                                                                                | `boolean`                     |
| `FieldDate`           | `name`, `label?`, `placeholder?`, `min?/max?`                                                                                                            | `string`                      |
| `FieldTime`           | `name`, `label?`, `placeholder?`, `min?/max?/step?`                                                                                                      | `string`                      |
| `FieldCurrency`       | `name`, `label?`, `placeholder?`, `currency?`                                                                                                            | `number`                      |
| `FieldPercentage`     | `name`, `label?`, `placeholder?`, `min?/max?/step?`                                                                                                      | `number`                      |
| `FieldMaskedInput`    | `name`, `label?`, `mask`, `formatMode?`, `formatDescription`                                                                                             | `string`                      |
| `FieldPassport`       | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldINN`            | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldKPP`            | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldOGRN`           | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldSNILS`          | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldBIK`            | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldBankAccount`    | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldCorrAccount`    | `name`, `label?`                                                                                                                                         | `string`                      |
| `FieldPhone`          | `name`, `label?`, `country?`, `autoUnmask?`                                                                                                              | `string`                      |
| `FieldDateRange`      | `name`, `label?`, `startLabel?/endLabel?`, `min?/max?`, `presets?`, `orientation?`                                                                       | `{start,end}`                 |
| `FieldDateTimePicker` | `name`, `label?`, `minDateTime?/maxDateTime?`, `timeStep?`                                                                                               | `string`                      |
| `FieldDuration`       | `name`, `label?`, `format?`, `min?/max?/step?`                                                                                                           | `number`                      |
| `FieldSlider`         | `name`, `label?`, `min?/max?/step?`, `showValue?`                                                                                                        | `number`                      |
| `FieldRating`         | `name`, `label?`, `count?`                                                                                                                               | `number`                      |
| `FieldCreditCard`     | `name?`, `label?`, `brands?`, `showBrandIcon?`, `layout?`, `disabled?`, `readOnly?`                                                                      | `{number,expiry,cvc}`         |
| `FieldPinInput`       | `name`, `label?`, `count?`, `mask?`, `otp?`, `type?`, `onComplete?`                                                                                      | `string`                      |
| `FieldOTPInput`       | `name`, `label?`, `length?`, `type?`, `mask?`, `autoSubmit?`, `resendTimeout?`, `onResend?`                                                              | `string`                      |
| `FieldColorPicker`    | `name`, `label?`, `swatches?`                                                                                                                            | `string`                      |
| `FieldFileUpload`     | `name`, `label?`, `accept?`, `maxFiles?`, `security?`                                                                                                    | `File[]`                      |
| `FieldSignature`      | `name`, `label?`, `width?`, `height?`, `strokeColor?`, `strokeWidth?`, `backgroundColor?`, `clearLabel?`, `placeholder?`, `allowTyped?`, `exportFormat?` | `string` (data URI)           |
| `FieldAddress`        | `name`, `label?`, `placeholder?`, `provider?`, `token?`, `minChars?`, `debounceMs?`, `valueOnly?`                                                        | `{value,data?}` либо `string` |
| `FieldCity`           | `name`, `label?`, `placeholder?`, `source?`, `provider?`, `token?`, `minChars?`, `debounceMs?`, `limit?`, `allowOther?`, `otherLabel?`                   | `string`                      |
| `FieldEditIntent`     | `name`, `displayValue`, `emptyValue`, `label?`, `editLabel?`, `cancelLabel?`, `disabled?` и слот ввода                                                   | `EditIntentValue<T>`          |

`FieldNumber` передаёт `min`, `max` и `step` нативному числовому полю. Ограничения схемы
задают валидацию значения в форме.

`FieldCity` по умолчанию использует встроенный справочник городов России. Его данные загружаются
по требованию. Явный `source` выбирает режим. Когда `source` опущен, адресный провайдер из
`FieldCity.provider`, `AppForm.addressProvider` или `token` имеет приоритет над словарём
в указанном порядке. Используйте `source="provider"` без провайдера для свободного текстового
ввода. У словаря `limit` ограничивает число результатов (по умолчанию 20), `allowOther`
управляет возможностью ввести свой город (по умолчанию включено), а `otherLabel` задаёт подпись действия.

`FieldEditIntent` показывает подготовленный сервером безопасный `displayValue`. После нажатия
«Заменить» компонент заполняет `{ isEdited: true, value: emptyValue }` и монтирует слот с
дочерним полем, например с `name="apiKey.value"`. «Оставить текущее» очищает введённое и записывает
`{ isEdited: false, value: null }`. Инициализируйте поле через `emptyEditIntentValue()` и обновляйте
старое значение на сервере только при `isEdited: true`. Тип, функции и Zod-схема доступны из
`@letar/forms-core/edit-intent`.

`FieldColorPicker` — Vue-идиоматичное упрощение относительно Chakra `ColorPicker.Root` (Ark UI
compound-компонент с area/hue/alpha слайдерами): нативный `<input type="color">` (браузерный
пикер уже даёт то же самое бесплатно) + hex-инпут + палитра свотчей. `FieldPinInput`/
`FieldOTPInput` — N ячеек `<input maxlength="1">` вместо Ark UI `PinInput.Root`, общая логика
клавиатуры/paste — в composable `usePinInputField` (`@letar/forms-vue/core`).

`FieldSignature` — canvas-подпись (рисование + typed-режим), логика в `useSignatureField`
(`@letar/forms-vue/core`), 1:1 порт React `field-signature.tsx`. `FieldAddress`/`FieldCity` —
инпут с автодополнением, `createDaDataProvider`/`AddressProvider` (`@letar/forms-core/address`)
уже framework-agnostic, порт не потребовался — Vue-специфика (debounce, click-outside, клавиатура)
вынесена в `useAddressSuggestions` (`@letar/forms-vue/core`), общую для обоих полей.

Документные поля (`FieldPassport`…`FieldCorrAccount`) собраны через общую фабрику
`createDocumentField` поверх `useMaskField`
(`@letar/forms-vue/core`, движок `@letar/forms-core/mask`, контрольные суммы —
`@letar/forms-core/validators/ru`). `FieldPhone` — единственное исключение среди «масочных»
полей: форматирует через чистый JS-форматтер `@letar/forms-core/phone`, не через
`useMaskField`/`MaskController` (WebKit-safe, тот же выбор, что в React-скине).

`label`/`placeholder` необязательны — по умолчанию берутся из `schema.meta({ ui: {...} })` по
пути `name` (`getFieldMeta`, тот же вызов, что у React-скина). Валидация — `onChange` по
`schema.shape[name]`, `@tanstack/vue-form` принимает Zod-схему напрямую (Standard Schema).

Вёрстка полей — голый HTML с классами `letar-field`/`letar-field__label`/`letar-field__control`/
`letar-field__error`, без CSS.

### `createField(displayName, render)`

Фабрика для собственных простых полей (тот же контракт, что у 5 встроенных) — Vue-эквивалент
`createField` из `@letar/forms-react`. `FieldSelect` под неё не подошёл (нужен доп. проп
`options`) и собран напрямую по тому же контексту.

### `useAppFormContext()` / `provideAppForm()`

Низкоуровневый доступ к `{ form, schema }` — для полей, которым `createField` не подходит
(как `FieldSelect`).

### `useMaskField(options)`

Composable движка масок `@letar/forms-core/mask` — Vue-аналог `useMaskField` из
`@letar/forms-react`. `'live'`-режим отдаёт неконтролируемый `<input>` (`inputRef` без
`value`/`onInput` в vnode-данных — DOM источник истины, `MaskController` пишет напрямую).
**Обязательно вызывать один раз в `setup()`** поля, не в render-замыкании — иначе `inputRef`
терял бы стабильную идентичность между ре-рендерами и `MaskController` пересоздавался бы на
каждое нажатие клавиши. Используется `createDocumentField` и `FieldMaskedInput`; экспортируется
через `@letar/forms-vue/core`.

## Композиция формы

`FormGroup` группирует поля, а `FormSteps` и его дочерние компоненты задают шаги формы.
Референсные поля используют HTML. Для оформления на Reka UI и Tailwind доступны поля
`@letar/forms-vue-shadcn`, которые работают с тем же `AppForm`.

## Подпуть `@letar/forms-vue/core`

Композиционный слой без единого конкретного поля — `AppForm`, `createField`, `provideAppForm`,
`useAppFormContext`, `resolveFieldMeta`, `withFieldValidation`. Vue-аналог роли, которую для React
играет `@letar/forms-react`: второй Vue-скин (`@letar/forms-vue-shadcn`) импортирует именно этот
подпуть, а не корневой `.` — так он не тянет референсные HTML-поля этого пакета.

```typescript
import { AppForm, createField, useAppFormContext } from '@letar/forms-vue/core'
```

Подпуть не импортирует референсные поля пакета — та же граница, что у `forms-core`/`forms-react`.

## Связанные пакеты

- `@letar/forms-core` — framework-agnostic ядро, которое этот пакет проверяет на границу
- `@letar/forms-react` — React-эквивалент того же контракта (`createField`, композиционный слой)
