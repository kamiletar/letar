# @letar/forms-vue-shadcn

Компоненты форм shadcn-vue на [Reka UI](https://reka-ui.com) и Tailwind CSS.
Используют общий `AppForm` из `@letar/forms-vue`. См. [матрицу возможностей Combobox](https://github.com/kamiletar/letar/blob/main/libs/forms/docs/fields.md#combobox-parity).

## Установка

Установите предварительный выпуск из npm. Требуется `@letar/forms-core` версии 0.32.0 или выше в пределах 0.x.

```bash
npm install @letar/forms-vue-shadcn@next @letar/forms-vue@next "@letar/forms-core@>=0.32.0 <1" vue @tanstack/vue-form zod reka-ui class-variance-authority clsx tailwind-merge "@lucide/vue@^1.91.0"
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

Если проект использует Tailwind CSS 4, добавьте пакет в источники классов. Путь указан
относительно файла стилей. Тема shadcn-vue задаёт используемые компонентами цветовые токены.

```css
@source "../node_modules/@letar/forms-vue-shadcn";
```

## Быстрый старт

```ts
import { FieldCheckbox, FieldNumber, FieldSelect, FieldString } from '@letar/forms-vue-shadcn'
import { AppForm } from '@letar/forms-vue/core'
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
            h('button', { type: 'submit' }, 'Сохранить'),
          ],
        },
      )
  },
})
```

`AppForm` и `useAppFormContext` доступны из композиционного слоя `@letar/forms-vue/core`.
Поля импортируйте из `@letar/forms-vue-shadcn`.

## API

### `rekaUIKit`

Реализация `UIKit`-контракта (`@letar/forms-core/uikit`) на Reka UI: `FieldRoot`/`FieldLabel`/
`FieldError` (core) + `Input`/`Checkbox`/`Select` (core) + `NumberInput`/`Combobox`/`RadioGroup`/
`NativeSelect`/`ErrorFallback` (extended). `Switch`/`Slider`/`Rating` в контракт
не входят (см. таблицу полей ниже) — рисуются в обход UIKit напрямую на `reka-ui`/`@lucide/vue`,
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

### Поля

| Компонент             | Пропсы                                                                                                                                                   | Значение схемы                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `FieldString`         | `name`, `label?`, `placeholder?`                                                                                                                         | `string`                      |
| `FieldNumber`         | `name`, `label?`, `min?/max?/step?`, `hideControls?`                                                                                                     | `number`                      |
| `FieldNumberInput`    | `name`, `label?`, `min?/max?/step?`, `hideControls?`                                                                                                     | `number`                      |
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
| `FieldCity`           | `name`, `label?`, `placeholder?`, `source?`, `provider?`, `token?`, `minChars?`, `debounceMs?`, `limit?`, `allowOther?`, `otherLabel?`                   | `string`                      |
| `FieldEditIntent`     | `name`, `displayValue`, `emptyValue`, `label?`, `editLabel?`, `cancelLabel?`, `disabled?` и слот ввода                                                   | `EditIntentValue<T>`          |

`FieldNumber` передаёт `min`, `max` и `step` нативному числовому полю. Ограничения схемы
задают валидацию значения в форме.

У `FieldNumber` и `FieldNumberInput` можно скрыть нативные степперы с помощью `hideControls`.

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

## Связанные пакеты

- `@letar/forms-vue` — headless-слой (`AppForm`, `useAppFormContext`), на котором построен этот скин
- `@letar/forms-shadcn` — React-эквивалент того же контракта
- `@letar/forms-core` — framework-agnostic ядро (`UIKit`-контракт)
