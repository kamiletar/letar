# @letar/forms-vue-shadcn

Reka UI-скин `@letar/forms-vue` — реализация `UIKit`-контракта из `@letar/forms-core` на
[Reka UI](https://reka-ui.com) (бывший Radix Vue) + Tailwind + cva. Vue-эквивалент
`@letar/forms-shadcn` (React): та же архитектура (`createFieldPrimitives(uikit)`),
тот же стек примитивов (Radix-семейство), перенесённый на Vue.

В исходный набор входило 61 поле. Поддержку отдельных возможностей см. в [матрице Combobox](../forms/docs/fields.md#combobox-parity).

## Установка

Пакет пока не опубликован в npm, в монорепо подключается через `workspace:*` (см. `.claude/rules/libs.md`).

Остальные зависимости ставятся как обычно:

```bash
npm i @letar/forms-vue @letar/forms-core vue reka-ui class-variance-authority clsx tailwind-merge lucide-vue-next @tanstack/vue-table zod
```

Требуются peer `@letar/forms-core` (>=0.28.0 <1) и `@letar/forms-vue` (>=0.25.0 <1). Для `FieldRichText` (Tiptap) дополнительно:

```bash
npm i @tiptap/vue-3 @tiptap/starter-kit @tiptap/extension-placeholder
```

Headless-слой `@letar/forms-vue` (`AppForm`, `useAppFormContext`) ставится отдельно — этот пакет
несёт только скин.

## Быстрый старт

```ts
import { AppForm } from '@letar/forms-vue'
import { FieldCheckbox, FieldNumber, FieldSelect, FieldString } from '@letar/forms-vue-shadcn'
import { defineComponent, h } from 'vue'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(2).meta({ ui: { title: 'Название' } }),
  rating: z.number().min(1).max(10).meta({ ui: { title: 'Рейтинг' } }),
  category: z.string().meta({ ui: { title: 'Категория' } }),
  agree: z.boolean().meta({ ui: { title: 'Согласен' } }),
})

export default defineComponent({
  setup() {
    return () =>
      h(
        AppForm,
        { schema, initialValue: { title: '', rating: 5, category: '', agree: false }, onSubmit: console.log },
        {
          default: () => [
            h(FieldString, { name: 'title' }),
            h(FieldNumber, { name: 'rating' }),
            h(FieldSelect, { name: 'category', options: [{ value: 'a', label: 'A' }] }),
            h(FieldCheckbox, { name: 'agree' }),
          ],
        },
      )
  },
})
```

`AppForm`/`useAppFormContext` — из `@letar/forms-vue/core` (композиционный слой), не отсюда: этот пакет несёт только UIKit-скин и
поля поверх него, не форму целиком. Импорт именно подпути `/core`, не корневого `.` —
`forms-vue-shadcn` не должен тянуть референсные HTML-поля headless-пакета.

## API

### `rekaUIKit`

Реализация `UIKit`-контракта (`@letar/forms-core/uikit`) на Reka UI: `FieldRoot`/`FieldLabel`/
`FieldError` (core) + `Input`/`Checkbox`/`Select` (core) + `NumberInput`/`Combobox`/`RadioGroup`/
`NativeSelect`/`ErrorFallback` (extended). `Switch`/`Slider`/`Rating` в контракт
не входят (см. таблицу полей ниже) — рисуются в обход UIKit напрямую на `reka-ui`/`lucide-vue-next`,
тот же принцип для всех трёх. Каждый примитив — обычная функция
`(props) => VNode`, не Vue-компонент (см. `createFieldPrimitives` ниже — почему это осознанный
выбор, не упрощение).

### `createFieldPrimitives(uikit)` → `{ createField, FieldWrapper }`

Vue-версия `createFieldPrimitives` из `@letar/forms-react` — фабрика композиционного
слоя, привязанная к конкретному UIKit. Пакет вызывает
её один раз со своим `rekaUIKit`; экспортируемые `createField`/`FieldWrapper` из этого пакета —
готовый результат, для написания нового Reka-поля обычно не нужно вызывать фабрику самому.

Разбор Zod-меты и обёртку `form.Field` (`resolveFieldMeta`/`withFieldValidation`) фабрика берёт из
`@letar/forms-vue/core` — не дублирует: та же логика нужна простым полям headless-пакета.
Сверх неё здесь только специфика скина — `onErrorCaptured`-обвязка и вызов `uikit.ErrorFallback`.

Отличия от React-версии не косметические:

- Ошибку рендера внутри поля React ловит классовым `ErrorBoundary`
  (`getDerivedStateFromError`/`componentDidCatch`) — в Vue такого паттерна нет. Здесь та же задача
  решена хуком `onErrorCaptured` прямо в `setup()` компонента поля.
- Нет `useResolvedFieldProps`/`useFieldState` — минимальный набор аргументов рендера
  (`FieldRenderArgs`), достаточный для 6 простых полей; не абстракция под будущий рост.

### Поля (40 штук)

| Компонент             | Пропсы                                                                                                                                                   | Значение схемы                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `FieldString`         | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldNumber`         | `name`, `label?`                                                                                                                                         | `number`                      |
| `FieldNumberInput`    | `name`, `label?`, `min?/max?/step?`                                                                                                                      | `number`                      |
| `FieldCheckbox`       | `name`, `label?`                                                                                                                                         | `boolean`                     |
| `FieldSwitch`         | `name`, `label?`                                                                                                                                         | `boolean`                     |
| `FieldTextarea`       | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldSelect`         | `name`, `label?`, `placeholder?`, `options`                                                                                                              | `string`                      |
| `FieldNativeSelect`   | `name`, `label?`, `placeholder?`, `options`                                                                                                              | `string`                      |
| `FieldCombobox`       | `name`, `options` или `loadOptions`, `loadSelected?`, `renderOption?`, `onCreate?`, `onUpdate?`, `dependsOn?`                                            | `string`                      |
| `FieldRadioGroup`     | `name`, `label?`, `options`                                                                                                                              | `string`                      |
| `FieldPassword`       | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldHidden`         | `name`, `value?`                                                                                                                                         | любое                         |
| `FieldYesNo`          | `name`, `label?`, `yesLabel?`, `noLabel?`                                                                                                                | `boolean`                     |
| `FieldDate`           | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldTime`           | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldCurrency`       | `name`, `label?`, `placeholder?`                                                                                                                         | `number`                      |
| `FieldPercentage`     | `name`, `label?`, `placeholder?`                                                                                                                         | `number`                      |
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
| `FieldCity`           | `name`, `label?`, `placeholder?`, `provider?`, `token?`, `minChars?`, `debounceMs?`                                                                      | `string`                      |

`FieldSignature`/`FieldAddress`/`FieldCity` переиспользуют `useSignatureField`/
`useAddressSuggestions` из `@letar/forms-vue/core` — та же логика, что у headless-пакета, здесь
только Tailwind-разметка (дропдаун подсказок, тулбар режимов подписи).

`FieldPinInput`/`FieldOTPInput`/`FieldColorPicker`/`FieldFileUpload` рисуют свой контрол вне
UIKit-контракта (тот же приём, что `FieldSwitch`/`FieldSlider`/`FieldRating` — `PinInput` и
`ColorPicker` не входят в `ImplementedExtendedPrimitives`, см. `uikit-reka.ts`). Общая логика
клавиатуры/paste PIN-полей — в `usePinInputField` (`@letar/forms-vue/core`), та же composable,
что у headless-пакета.

`FieldSelect`/`FieldCombobox`/`FieldRadioGroup`/`FieldNativeSelect`/`FieldNumberInput`/
`FieldPassword`/`FieldHidden`/`FieldYesNo`/`FieldDateRange`/`FieldDateTimePicker`/`FieldDuration`
собраны не через `createField` (нужен доп. проп сверх `name`/`label`/`placeholder`, либо
локальное состояние, которого нет в контракте фабрики) — напрямую по
`useAppFormContext`/`resolveFieldMeta`/`withFieldValidation`, тем же паттерном, что и в headless
`@letar/forms-vue`. `FieldSwitch`/`FieldSlider`/`FieldRating` рисуют свой контрол вне
UIKit-контракта (см. выше «Поля») — тот же выбор, что у React `forms-shadcn`.

Документные поля (`FieldMaskedInput`…`FieldCorrAccount`, кроме `FieldPhone`) — Reka-версия
`createDocumentField` поверх `useMaskField`
(`@letar/forms-vue/core`), рисуют сырой `<input>` в обход `rekaUIKit.Input` (`'live'`-режим
неконтролируемый, `UIKitInputProps` требует `value`/`onChange`) — тот же приём, что у
`FieldPassword`. `FieldPhone` — контролируемое поле через `rekaUIKit.Input`, форматтер
`@letar/forms-core/phone`, не `useMaskField`.

### `cn()`

`clsx` + `tailwind-merge` — стандартный shadcn-хелпер объединения классов.

## Что не входит в скоуп

Все 61 поле React-скина портированы . Вне скоупа этой библиотеки
осталось только то, что не входит и в React-скин `@letar/forms-shadcn` — см. его README.

## Связанные пакеты

- `@letar/forms-vue` — headless-слой (`AppForm`, `useAppFormContext`), на котором построен этот скин
- `@letar/forms-shadcn` — React-эквивалент того же контракта
- `@letar/forms-core` — framework-agnostic ядро (`UIKit`-контракт)
