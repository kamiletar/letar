# @letar/forms

Переиспользуемая UI-библиотека компонентов форм на базе TanStack Form для монорепозитория Letar.

[English documentation](https://github.com/kamiletar/letar/blob/main/libs/forms/README.en.md)

Вопросы по формам и обсуждение библиотеки — в [чате Letar Family в Telegram](https://t.me/letar_family).

## Quick Start

В проекте React 19 с TypeScript установите зависимости.

```bash
npm install @letar/forms@3 @tanstack/react-form@1 @chakra-ui/react@3 @emotion/react zod@4 framer-motion react-icons
```

Сохраните код в `WorkshopForm.tsx` и выведите `<WorkshopForm />` на странице. В примере уже есть провайдеры Chakra и переводов. Если они подключены в корне приложения, оставьте только внутреннюю часть.

```tsx
'use client'

import { Box, ChakraProvider, defaultSystem, Heading, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({
  name: z.string().trim().min(2, 'Введите хотя бы два символа').meta({ ui: { title: 'Имя' } }),
  email: z.email('Проверьте адрес почты').meta({ ui: { title: 'Электронная почта' } }),
})

export function WorkshopForm() {
  const [result, setResult] = useState('')
  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="ru">
        <Box maxW="lg" mx="auto" p="6" borderWidth="1px" rounded="2xl" bg="bg">
          <Form
            schema={schema}
            initialValue={{ name: '', email: '' }}
            onSubmit={async (value) => {
              setResult(`${value.name}, вы в списке участников!`)
            }}
          >
            <Stack gap="4">
              <Heading size="xl">Запись на мастер-класс</Heading>
              <Form.Field.String name="name" />
              <Form.Field.String name="email" />
              <Form.Button.Submit>Записаться</Form.Button.Submit>
              <Box role="status" minH="6" color="green.fg">{result}</Box>
            </Stack>
          </Form>
        </Box>
      </FormI18nProvider>
    </ChakraProvider>
  )
}
```

Введите «Я» и `anna@`, нажмите «Записаться». Под обоими полями появятся ошибки. Исправьте данные на «Анна» и `anna@example.org` и повторите отправку. Под кнопкой появится «Анна, вы в списке участников!».

`onSubmit` получает проверенные данные напрямую. Этот пример показывает подтверждение локально. Он не отправляет запросов и не сохраняет запись после перезагрузки.

## Философия: Отделение вёрстки от логики

| Аспект            | Где определяется           | Как используется в JSX          |
| ----------------- | -------------------------- | ------------------------------- |
| **Валидация**     | Zod схема                  | `schema={Schema}`               |
| **UI метаданные** | Zod `.meta({ ui: {...} })` | Автоматически из схемы          |
| **Структура**     | TypeScript типы            | `initialValue={data}`           |
| **Вёрстка**       | JSX                        | `<HStack>`, `<VStack>`, `<Box>` |

**Результат:** JSX содержит только вёрстку и имена полей. Вся логика живёт в схеме.

---

## Документация

| Категория        | Документация                                             | Описание                                                                            |
| ---------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Field компоненты | [docs/fields.md](./docs/fields.md)                       | Все типы полей по категориям (String, Number, Select, ...)                          |
| Form-level       | [docs/form-level.md](./docs/form-level.md)               | Steps, When, Watch, Errors, Persistence                                             |
| Schema генерация | [docs/schema-generation.md](./docs/schema-generation.md) | FromSchema, AutoFields, Builder, Templates                                          |
| Server Errors    | [docs/server-errors.md](./docs/server-errors.md)         | Маппинг Prisma/ZenStack/Zod ошибок; отказ Server Action значением (`ActionFailure`) |
| Offline          | [docs/offline.md](./docs/offline.md)                     | Оффлайн режим, очередь синхронизации                                                |
| ZenStack         | [docs/zenstack.md](./docs/zenstack.md)                   | Плагин, @meta("form.\*", value) директивы, withUIMeta                               |
| i18n             | [docs/i18n.md](./docs/i18n.md)                           | Мультиязычность, перевод ошибок валидации                                           |
| Analytics        | [docs/analytics.md](./docs/analytics.md)                 | Field-level аналитика, 4 адаптера                                                   |
| API Reference    | [docs/api-reference.md](./docs/api-reference.md)         | Хуки, контексты, типы                                                               |

---

## Интеграции

| Пакет                                            | Что даёт                                                                                                                                                                                            |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@letar/forms-query`](../forms-query/README.md) | TanStack Query для Select/Combobox: `fromSearchQuery`, `fromSelectedQuery`, `useQueryOptions`, `useLoaderQuery`, `useInvalidateAfter`; ZenStack — подпуть `/zenstack`. Ядро форм от него не зависит |

---

## Основные возможности

### Field компоненты

```tsx
// Текстовые
<Form.Field.String name="title" />
<Form.Field.Textarea name="description" />
<Form.Field.RichText name="content" />
// Подключаемое поле @letar/forms/plain-text: extraFields: { PlainText: FieldPlainText }
<AppForm.Field.PlainText name="notes" />
<Form.Field.Slug name="slug" source="title" />

// Числовые
<Form.Field.Number name="price" />
<Form.Field.Slider name="rating" />
<Form.Field.Currency name="amount" />

// Выбор
<Form.Field.Select name="category" />
<Form.Field.RadioGroup name="type" />
<Form.Field.Checkbox name="agree" />

// Специальные
<Form.Field.Date name="birthday" />
<Form.Field.Phone name="phone" />
<Form.Field.FileUpload name="avatar" />
<Form.Field.Signature name="signature" />
<Form.Field.CreditCard name="card" />

// Секреты — сервер не отдаёт старое значение (API key, Client Secret)
<Form.Field.EditIntent name="apiKey" displayValue="************P9x4" emptyValue="">
  <Form.Field.Password name="apiKey.value" autoComplete="new-password" />
</Form.Field.EditIntent>

// Защита
<Form.Captcha />
```

[Полный список → docs/fields.md](./docs/fields.md)

Для большого текстового поля без HTML используйте optional
[`PlainText`](./docs/plain-text.md): contenteditable на ProseMirror с сохранением
переносов, plain-text вставкой, undo/redo и доступным управлением курсором.

### Маски ввода (Фаза 8, 2026-08-12)

`Phone`, `MaskedInput`, все `Form.Document.*` (ИНН/КПП/ОГРН/СНИЛС/БИК/паспорт/расчётный счёт и
т.д.) работают на собственном framework-free движке масок (`@letar/forms-core/mask`) —
токен-модель + DOM-контроллер, без сторонних зависимостей. `CreditCard` маску не использует
вовсе — чистые форматтеры `@letar/forms-core/credit-card`. Подробности токенов, режимов
(`live`/`off`) и когда маска не подходит (критерий фиксированной длины) —
[MASK_ENGINE.md](./MASK_ENGINE.md).

`Document.*` и все остальные top-level компоненты `Form.*` (`Subscribe`, `Watch`, `InfoBlock`,
`Divider`, `OfflineIndicator`, `SyncStatus`, `Builder`, `FromTemplate`, `DebugValues`) доступны и
на app-specific инстансе, созданном через `createForm()` — не только на базовом `Form`:

```tsx
export const AppForm = createForm({ /* ... */ })

<AppForm.Document.INN name="inn" label="ИНН" />
<AppForm.Subscribe>{(values) => <Preview values={values} />}</AppForm.Subscribe>
```

`createForm({ dirtyGuard: true })` включает защиту от потери несохранённых данных на всех формах
инстанса (тексты — объектом вместо `true`); `<AppForm dirtyGuard={false}>` выключает её на форме входа
или фильтре. Подробности — [docs/form-level.md § Form.DirtyGuard](./docs/form-level.md#formdirtyguard--защита-от-потери-данных).

Диалог DirtyGuard доступен с клавиатуры: фокус на «Остаться», Tab/Shift+Tab внутри окна,
Escape отменяет уход и возвращает фокус к ссылке. Кнопки подтверждения не отправляют форму.

`createForm` — generic: ключи `extraSelects`/`lazySelects` и т.д. выводятся в типы. На них ссылаются из
`schema.zmodel` (`@meta("form.fieldType", "Select.WorkCategory")`), а `FormRegistryCheck` роняет typecheck, если ключ
из схемы не зарегистрирован — [docs/fields.md § Справочник по ключу из схемы](./docs/fields.md) (v2.25.0+). С v2.26.0
ключ часто не нужен: FK и enum-поля автоформа подбирает по имени модели/enum
([§ Автоподбор по имени](./docs/fields.md)).

Зависимые селекты (страна → город, компания → сотрудник) — `dependsOn` у `Field.Select`/`Field.Combobox`, `deps` во всех
загрузчиках и в `onCreate`: [docs/fields.md § Зависимые поля](./docs/fields.md) (v2.27.0+).

### Form-level компоненты

```tsx
<Form schema={Schema} initialValue={data} onSubmit={save}>
  {/* Реактивные побочные эффекты */}
  <Form.Watch
    field="name"
    onChange={(v, { setFieldValue }) => {
      setFieldValue('slug', transliterate(String(v)))
    }}
  />

  {/* Условный рендеринг */}
  <Form.When field="type" is="company">
    <Form.Field.String name="companyName" />
  </Form.When>

  {/* Мультистеп формы */}
  <Form.Steps animated validateOnNext>
    <Form.Steps.Step title="Шаг 1">...</Form.Steps.Step>
    <Form.Steps.Step title="Шаг 2">...</Form.Steps.Step>
    <Form.Steps.Navigation />
  </Form.Steps>

  {/* Информационный блок */}
  <Form.InfoBlock variant="info" title="Подсказка">
    Заполните все поля для скидки.
  </Form.InfoBlock>

  {/* Разделитель секций */}
  <Form.Divider label="Контакты" />

  {/* Вычисляемые поля */}
  <Form.Field.Calculated
    name="total"
    compute={(v) => v.price * v.qty}
    format={(v) => `${v.toLocaleString()} ₽`}
    deps={['price', 'qty']}
  />

  {/* Табличный редактор (массив объектов) */}
  <Form.Field.TableEditor
    name="items"
    columns={[
      { name: 'product', width: '40%' },
      { name: 'qty', width: '15%', align: 'right' },
      { name: 'price', width: '15%', align: 'right' },
      { name: 'total', computed: (row) => row.qty * row.price, label: 'Итого' },
    ]}
    addLabel="Добавить товар"
    footer={[{ column: 'total', aggregate: 'sum', label: 'Итого:' }]}
  />

  {/* Скрытые поля (UTM, referral) */}
  <Form.Field.Hidden name="utm_source" value="landing" />

  {/* Сводка ошибок */}
  <Form.Errors title="Исправьте ошибки:" />

  {/* JSON-инспектор значений (скрыт в production) */}
  <Form.DebugValues />

  <Form.Button.Submit />
</Form>
```

[Подробнее → docs/form-level.md](./docs/form-level.md)

### Группы и массивы

```tsx
// Вложенный объект
<Form.Group name="address">
  <Form.Field.String name="city" />    {/* → address.city */}
  <Form.Field.String name="street" />  {/* → address.street */}
</Form.Group>

// Массив
<Form.Group.List name="phones">
  <Form.Field.Phone />
  <Form.Group.List.Button.Add>Добавить телефон</Form.Group.List.Button.Add>
</Form.Group.List>
```

### Smart Autofill

Поля автоматически получают правильные `autocomplete` атрибуты (+30% конверсии, WCAG 1.3.5):

```tsx
<Form.Field.String name="email" />      // → autocomplete="email"
<Form.Field.String name="firstName" />   // → autocomplete="given-name"
<Form.Field.Password name="password" />  // → autocomplete="current-password"
```

Override: `autoComplete` prop или `.meta({ ui: { autocomplete: 'off' } })`.

### Автоматические constraints из Zod

```tsx
const Schema = z.object({
  title: z.string().min(2).max(100),  // → minLength={2} maxLength={100}
  email: z.string().email(),          // → type="email"
  rating: z.number().min(1).max(10),  // → min={1} max={10}
})

// DRY: валидация и UI constraints в одном месте
<Form.Field.String name="title" />  {/* maxLength={100} из схемы */}
```

### ZenStack интеграция

С Фазы 3 `zenstack-form-plugin` (v3.0.0) основной синтаксис — field-атрибут `@meta`, не
doc-комментарий (legacy `/// @form.*` всё ещё работает, но deprecated — подробности в
[docs/zenstack.md](./docs/zenstack.md)):

```zmodel
model Product {
  title String @meta("form.title", "Название продукта") @meta("form.placeholder", "Введите название")

  price Int
    @meta("form.title", "Цена") @meta("form.fieldType", "currency")
    @meta("form.props.min", 0) @meta("form.props.currency", "RUB")
}
```

```tsx
import { ProductCreateFormSchema } from '@/generated/form-schemas'
<Form.FromSchema schema={ProductCreateFormSchema} initialValue={data} onSubmit={save} />
```

[Подробнее → docs/zenstack.md](./docs/zenstack.md)

### Offline Support

Используйте уникальный `actionType` для каждой операции. В npm 3.1.1 изолируйте разные очереди
по origin из-за риска потери данных. [Условия синхронизации после FM-044](./docs/offline.md#маршрутизация-очереди).

```tsx
<Form
  initialValue={data}
  offline={{
    actionType: 'UPDATE_PROFILE',
    onQueued: () => toast.info('Сохранено локально'),
    onSynced: () => toast.success('Синхронизировано'),
  }}
  onSubmit={handleSubmit}
>
  <Form.OfflineIndicator />
  <Form.Field.String name="name" />
  <Form.Button.Submit />
</Form>
```

[Подробнее → docs/offline.md](./docs/offline.md)

### Security

```tsx
// Honeypot — ловушка для ботов
<Form honeypot={true} initialValue={data} onSubmit={handleSubmit}>
  <Form.Field.String name="email" />
  <Form.Button.Submit />
</Form>

// Rate Limiting — ограничение попыток submit
<Form rateLimit={{ maxSubmits: 3, windowMs: 60000 }} initialValue={data} onSubmit={handleSubmit}>
  ...
</Form>

// Secure File Upload — проверка MIME, удаление EXIF, переименование
<Form.Field.FileUpload
  name="document"
  security={{
    maxSize: '10MB',
    allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    stripMetadata: true,
    renameFile: true,
  }}
/>
```

### Testing Utilities (v0.85.0)

> Только внутри монорепо, в npm-пакет не входит.

```tsx
import { expectFieldError, fillField, renderForm, submitForm } from '@letar/forms/testing'

const { onSubmit } = renderForm(ContactForm)
await fillField('name', 'Иван')
await fillField('email', 'ivan@test.com')
await submitForm()
expect(onSubmit).toHaveBeenCalled()
```

### URL Prefill (v0.85.0)

```tsx
import { generatePrefillUrl, useUrlPrefill } from '@letar/forms'

// URL: /contact?name=Иван&email=ivan@test.com
const prefilled = useUrlPrefill({
  fields: ['name', 'email'],
  cleanUrl: true,
})

// Генерация маркетинговых ссылок
const url = generatePrefillUrl('/contact', { name: 'Иван', email: 'ivan@test.com' })
```

> **SSR:** при чтении из `window.location` первый рендер (сервер и гидратация) возвращает `{}`,
> значения из URL появляются после маунта — иначе клиентское дерево расходится с серверной
> разметкой (2.14.21). Внутри `<Form initialValue={{ ...defaults, ...prefilled }}>` поле получит
> значение сразу после эффекта, пока пользователь его не трогал. С явным `searchParams` значения
> считаются синхронно.

### URL Sync фильтров (v2.10.0)

Двусторонняя синхронизация whitelist-полей формы с URL query-параметрами: дефолты опускаются
из URL, дебаунс записи, `push`/`replace` history, чувствительные поля исключаются.

```tsx
import { Form, getActiveUrlSyncFields, useFormUrlSync } from '@letar/forms'

const defaultFilters = { search: '', category: 'all', minPrice: 0 }

function FiltersPage() {
  const { initialValue } = useFormUrlSync({ fields: ['search', 'category', 'minPrice'], defaults: defaultFilters })

  return (
    <Form schema={FilterSchema} initialValue={initialValue} onSubmit={async () => {}}>
      <Form.UrlSync fields={['search', 'category', 'minPrice']} defaults={defaultFilters} />
      <Form.Field.String name="search" />
      <Form.Subscribe>
        {(values) => {
          const active = getActiveUrlSyncFields(values, ['search', 'category', 'minPrice'], defaultFilters)
          return (
            active.length > 0 && (
              <>
                <Button onClick={() => reset(defaultFilters)}>Сбросить всё</Button>
                {active.map(({ field, value }) => <Chip key={field}>{field}: {String(value)}</Chip>)}
              </>
            )
          )
        }}
      </Form.Subscribe>
    </Form>
  )
}
```

> ⚠️ **Значения из URL применяются после маунта (v2.14.20).** Первый рендер `useFormUrlSync`
> (и серверный, и гидратационный) всегда отдаёт `defaults` — иначе разметка клиента расходится с
> SSR и Select/Combobox остаётся на неверном значении. На полной навигации
> (`/page?category=sale`) возможна короткая (доли кадра) вспышка дефолта перед применением URL.
> Не читай `window.location` сам в рендере рядом с формой — только в `useEffect`.

`getActiveUrlSyncFields(values, fields, defaults)` — список полей, чьё значение отличается от
дефолта (с тем же диффом, что `Form.UrlSync` использует для записи в URL). Для одного числа —
`useActiveFiltersCount(defaults)`.

### DX фичи

```tsx
// Аналитика форм — field-level tracking с 4 адаптерами
<Form analytics={{ adapter: umamiAdapter }}>
  <Form.Analytics.Panel />  {/* Dev-only live панель */}
</Form>

// Undo/Redo — Ctrl+Z/Ctrl+Y для длинных форм
const { undo, redo, canUndo, canRedo } = useFormHistory(form)
<Form.History.Controls />

// Маппинг серверных ошибок — автодетект Prisma/ZenStack/Zod
const mapped = mapServerErrors(error)
applyServerErrors(form, mapped)

// ReadOnly view — отображение данных из Zod-схемы
<FormReadOnlyView data={user} schema={UserSchema} compact />

// Skeleton — loading state из схемы
<FormSkeleton schema={UserSchema} showSubmit />

// Comparison — diff (было → стало)
<FormComparison original={old} current={new} schema={Schema} onlyChanged />

// Каскадный рендеринг
<FormDependsOn field="type" cases={{ person: <PersonFields />, company: <CompanyFields /> }} />
```

Для сравнения с последним сохранением и восстановления одного поля по стабильному ключу
используйте `comparePath` и `restorePath`. Описание и ограничения приведены в [истории формы](./docs/history.md).

---

## Установка

```bash
npm install @letar/forms@3 @tanstack/react-form@1 @chakra-ui/react@3 @emotion/react zod@4 framer-motion react-icons
```

В монорепозитории пакет уже подключён, ставить его не нужно.

### Подключаемые поля (с 3.0.0)

Тяжёлые поля вынесены из ядра в отдельные точки входа и подключаются в `createForm` через `extraFields`.
Переход с 2.x — [docs/MIGRATION-3.md](./docs/MIGRATION-3.md).
⚠️ Ключ обязан совпадать с именем поля: по нему `AppForm.Field.<Имя>` и автоформа (`fieldType: 'richText'`)
находят компонент.

```tsx
import { createForm } from '@letar/forms'
import { FieldDataGrid } from '@letar/forms/data-grid'
import { FieldRichText } from '@letar/forms/rich-text'
import { FieldTableEditor } from '@letar/forms/table-editor'

export const AppForm = createForm({
  extraFields: { RichText: FieldRichText, DataGrid: FieldDataGrid, TableEditor: FieldTableEditor },
})
```

| Подпуть                     | Что даёт                                                           | Нужны пакеты                             |
| --------------------------- | ------------------------------------------------------------------ | ---------------------------------------- |
| `@letar/forms/rich-text`    | `FieldRichText` — WYSIWYG                                          | `@tiptap/*`                              |
| `@letar/forms/data-grid`    | `FieldDataGrid` — таблица с виртуализацией                         | `@tanstack/react-table`, `react-virtual` |
| `@letar/forms/table-editor` | `FieldTableEditor` — редактируемая таблица                         | `@dnd-kit/*`                             |
| `@letar/forms/sortable`     | `SortableGroupList` — список с перетаскиванием (вместо `sortable`) | `@dnd-kit/*`                             |
| `@letar/forms/debug`        | `FormDebugJsonView` — интерактивное дерево значений                | `@uiw/react-json-view`                   |

`Form.DebugValues` и проп `debug` в ядре рисуют простой `<pre>` с JSON (проп `collapsed` в нём игнорируется).
`AppForm.Field.RichText` без регистрации — ошибка typecheck; `fieldType: 'richText'` в автоформе без регистрации
рисует Textarea и пишет в dev-консоль одно предупреждение на поле. Проп `sortable` у `Form.Group.List` убран —
используйте `SortableGroupList`.

### Зависимости (npm)

Обязательных peer-зависимостей шесть: `react`, `@chakra-ui/react`, `@tanstack/react-form`, `framer-motion`,
`react-icons`, `zod`. Остальные опциональны и нужны только своим подпутям:

| Пакет                                    | Для чего                                 |
| ---------------------------------------- | ---------------------------------------- |
| `@dnd-kit/*`                             | `@letar/forms/sortable`, `/table-editor` |
| `@tiptap/*`                              | `@letar/forms/rich-text`                 |
| `@tanstack/react-table`, `react-virtual` | `@letar/forms/data-grid`                 |
| `@uiw/react-json-view`                   | `@letar/forms/debug`                     |
| `idb-keyval`                             | `@letar/forms/offline`                   |

CAPTCHA Cloudflare Turnstile грузит свой скрипт сам, сторонний пакет не нужен.

---

## Команды

```bash
nx build @letar/forms    # Сборка
nx lint @letar/forms     # Линтинг
nx test @letar/forms     # Тесты
```

---

## Город: справочник России

`Form.Field.City` работает в двух режимах (`source`):

- **`dictionary`** — встроенный справочник (~1100 городов России с регионом, Wikidata CC0), без внешнего API и токена.
  Закрытый список с поиском по вводу: без учёта регистра и ё/е, сначала совпадения с начала названия, крупные города
  выше, `Мск`/`СПб` понимает. Справочник грузится при первом открытии списка и в бандл формы не входит.
- **`provider`** — подсказки DaData или своего `AddressProvider` (раздел ниже), допускает свободный текст.

Без явного `source` берётся `provider`, если он настроен (проп, `createForm({ addressProvider })`, `token`,
`NEXT_PUBLIC_DADATA_API_KEY`), иначе `dictionary`.

```tsx
<AppForm.Field.City name="city" label="Город" />
<AppForm.Field.City name="city" source="dictionary" allowOther={false} />  {/* закрытый список */}
```

Значение — строка: название города (`'Тверь'`, совместимо с прежними данными). Одноимённые города (Советск, Киров)
различаются регионом в значении: `'Советск, Калининградская область'`. Последний пункт списка «Другой город»
(`allowOther`, по умолчанию включён) принимает город вне справочника — введённый текст становится значением.
Остальные пропсы: `otherLabel`, `limit` (строк в списке, 20), `countries` (пока только `['RU']`). В схеме —
`@meta("form.type", "city")`.

Миграция старых свободных значений — `matchCity` (текст → город справочника или `null`):

```typescript
import { matchCity } from '@letar/forms'

await matchCity('г. Москва') // { name: 'Москва', region: 'Москва', value: 'Москва', ambiguous: false }
await matchCity('Советск') // ambiguous: true — самый крупный из одноимённых
await matchCity('Советск, Калининградская') // однозначно
await matchCity('Масква') // null — опечатка, посёлок или другая страна
```

`searchCities(await loadCities(), 'нижн')` — тот же поиск без поля. Справочник пересоздаётся
`node libs/forms/scripts/build-city-dataset.mjs`.

## Провайдер адресов

Поля Address и City поддерживают подключаемые провайдеры геокодинга. DaData (Россия) встроен:

```typescript
import { createForm, createDaDataProvider } from '@letar/forms'

// Вариант 1: через createForm (рекомендуемый)
const AppForm = createForm({
  addressProvider: createDaDataProvider({ token: process.env.DADATA_TOKEN }),
})

<AppForm.Field.Address name="address" />
<AppForm.Field.City name="city" />

// Вариант 2: на конкретном поле
<Form.Field.Address name="address" provider={myProvider} />

// Вариант 3: обратная совместимость через token
<Form.Field.Address name="address" token="dadata-token" />
```

Ручной ввод сохраняется сразу, в том числе без провайдера. С `valueOnly` поле сохраняет строку,
по умолчанию — объект `{ value: текст }`. Очистка передаёт `''` или `{ value: '' }`.
Явный выбор подсказки добавляет в объект её `data`, следующая ручная правка удаляет эти данные.
Если нужен обязательный выбор подсказки, проверьте наличие `data` в схеме формы.
Сброс отображает новое значение и закрывает подсказки без поиска.

Для других сервисов — реализуйте интерфейс `AddressProvider`:

```typescript
const myProvider: AddressProvider = {
  async getSuggestions(query, options) {
    const res = await fetch(`/api/geocode?q=${query}`)
    return res.json() // [{ label, value, data }]
  },
}
```

---

## AI Tooling (MCP)

MCP сервер [`@letar/form-mcp`](../form-mcp/README.md) предоставляет AI-ассистентам (Claude Code, Cursor, VS Code Copilot) полный контекст о библиотеке: все поля, паттерны форм, @meta("form.\*", value) директивы.

```json
{ "form-mcp": { "command": "npx", "args": ["-y", "@letar/form-mcp"] } }
```

## Bundle Size

Библиотека поставляется как ESM с external dependencies. Все тяжёлые зависимости (Chakra, React, Tiptap, dnd-kit) — external и не включаются в bundle.

| Модуль                                  | Размер (brotli) | Размер (raw) |
| --------------------------------------- | --------------- | ------------ |
| `@letar/forms` (все поля; замер при 56) | **20 KB**       | 109 KB       |
| `@letar/forms/fields/text`              | < 1 KB          | re-export    |
| `@letar/forms/fields/number`            | < 1 KB          | re-export    |
| `@letar/forms/fields/datetime`          | < 1 KB          | re-export    |
| `@letar/forms/fields/selection`         | < 1 KB          | re-export    |
| `@letar/forms/fields/boolean`           | < 1 KB          | re-export    |
| `@letar/forms/fields/specialized`       | < 1 KB          | re-export    |
| `@letar/forms/offline`                  | < 1 KB          | 5 KB         |
| `@letar/forms/i18n`                     | < 1 KB          | 13 KB        |

Категорийные entry points (`fields/*`) позволяют импортировать только нужные поля:

```typescript
// Полный импорт — все поля
import { Form } from '@letar/forms'

// Категорийный импорт — только текстовые поля
import { FieldString, FieldTextarea } from '@letar/forms/fields/text'
```

Метрики проверяются в CI через [size-limit](https://github.com/ai/size-limit).

### Ре-рендеры

При вводе текста в одно поле формы из 10 полей — **остальные 9 полей НЕ ре-рендерятся** (0 лишних рендеров). TanStack Form обеспечивает field-level подписки — каждое поле изолировано.

## Архитектура: три слоя

`@letar/forms` — Chakra-**скин**. Под ним два пакета, ни один из которых не знает про Chakra:

```
@letar/forms-core    ноль фреймворков — Zod-мета, валидаторы, i18n-словари, серверные ошибки,
                     security, offline, UIKit-контракт
        ↑
@letar/forms-react   React + TanStack Form, ноль UI-библиотек — сборка поля (createField,
                     FieldWrapper, error boundary), контекст формы, хуки поля
        ↑
@letar/forms         Chakra-скин — chakraUIKit + 67 полей
```

Для недель с перерывами и ночными сменами подключите [ScheduleIntervalsField](./docs/schedule-intervals.md)
через `createForm({ extraFields })`.

Зависимость идёт внутрь (Clean Architecture / DIP): не ядро зависит от React, а скин — от
абстракций нижних слоёв.

Связывание одной строкой в `form-fields/base/primitives.ts`:

```tsx
export const { createField, FieldErrorBoundary, FieldWrapper } = createFieldPrimitives(chakraUIKit)
```

Смысл расслоения: альтернативному скину (`forms-shadcn`) не нужно ни менять поля, ни повторять
сборку формы — он даёт свою реализацию `UIKit` и переиспользует тот же композиционный слой.
Публичный API `@letar/forms` при этом не меняется: на местах переехавших модулей стоят
реэкспорт-шимы.

## Черновики форм (localStorage Persistence)

Проп `persistence` на `<Form>` — автосохранение введённых данных в localStorage с диалогом
восстановления при следующем визите. Принцип — [Ководство §188](https://www.artlebedev.ru/kovodstvo/sections/188/):
пользовательский ввод священен, закрытие вкладки/краш не должны его стирать. Подключай по
умолчанию для любой нетривиальной формы (создание/редактирование сущности, длинная форма), не
только по напоминанию.

С v2.40.1 восстановление оставляет локальную копию до успешной отправки или явного отказа;
повторная перезагрузка снова предложит её. Последний ввод сохраняется при `pagehide` и
размонтировании, `debounceMs: 0` пишет синхронно. Для редакторов включайте в ключ id автора и
редактируемой записи. Файлы сохраняйте отдельным механизмом: localStorage хранит JSON-значения,
а не содержимое выбранного файла. Недоступное хранилище не даёт гарантии восстановления.

```tsx
<Form
  initialValue={data}
  onSubmit={handleSubmit}
  persistence={{ key: 'my-form', showStatus: true, excludeFields: ['password', 'cvv'] }}
>
  ...
</Form>
```

В Chakra `showStatus` выводит состояние локального черновика и кнопку повтора при сбое
хранилища. Повтор использует последнюю разрешённую копию и не вызывает отправку формы.
Для собственного интерфейса доступны `status`, `failure`, `savedAt` и `retry()`
из `useFormPersistence`. Показывайте время как подтверждение только при `status === 'saved'`.

⛔ **Чувствительные поля** (пароль, номер карты, CVV, срок действия) — через `excludeFields`,
они никогда не попадают в сохранённый снимок. Подробнее и полный список опций —
[docs/form-level.md § localStorage Persistence](./docs/form-level.md#localstorage-persistence-v0160).

## Связанные документы

- [/.claude/docs/forms.md](../../.claude/docs/forms.md) — документация по формам
- [/.claude/docs/pwa-offline.md](../../.claude/docs/pwa-offline.md) — оффлайн-формы
- [/libs/form-mcp](../form-mcp/) — MCP сервер для AI-ассистентов
- [MASK_ENGINE.md](./MASK_ENGINE.md) — движок масок ввода (токены, слои, режимы)
- [PLAN.md](./PLAN.md) — план развития библиотеки
- [TESTING_PLAN.md](./TESTING_PLAN.md) — план тестирования

---

**Последнее обновление:** 2026-08-12
