# От БД до UI: ZenStack -> Zod -> React-форма

> **Уровень сложности:** Сложный

**TL;DR:**

- `@meta("form.*", value)` field-атрибуты в `schema.zmodel` позволяют описать UI-метаданные прямо в модели БД — одно изменение обновляет всё
- Pipeline: schema.zmodel -> `zenstack:generate` -> Zod-схемы с `.meta()` -> `Form.FromSchema` — формы создания и редактирования
- Relation Fields автоматически превращаются в Combobox с загрузкой опций из БД через `RelationFieldProvider`

**Кому полезно:**

- Junior: понять full-stack pipeline от БД до формы и перестать описывать сущность в трёх местах
- Middle: освоить `@meta("form.*", value)` директивы и паттерн CRUD с Server Actions + сгенерированными схемами
- Senior: оценить архитектуру single source of truth через ZenStack и стратегию Relation Fields

---

> Восьмая статья из цикла «@letar/forms — от боли к декларативным формам». Полный pipeline: описываете модель в `schema.zmodel` -> добавляете `@meta("form.*", value)` директивы -> получаете форму создания и редактирования с валидацией.

---

## Проблема: три описания одной сущности

Когда вы создаёте CRUD для модели Product, вы описываете её минимум трижды:

1. **БД**: Prisma/ZenStack schema (`schema.zmodel`)
2. **Валидация**: Zod-схема
3. **UI**: React-компоненты с label, placeholder, типами полей

Добавили поле `sku` в базу → обновите Zod-схему → обновите форму. Три места, три шанса забыть.

---

## Решение: `@meta("form.*", value)` директивы в schema.zmodel

ZenStack уже генерирует Zod-схемы из моделей БД. Мы расширили генератор field-атрибутом `@meta` —
с Фазы 3 (v3.0.0) это основной синтаксис метаданных формы, он ставится прямо на поле, без
doc-комментария:

Сохраните пример в `schema.zmodel`. Для проверки использованы `@zenstackhq/cli`, `@zenstackhq/sdk`, `@zenstackhq/language` и `@zenstackhq/zod` версии 3.9.8, `@letar/zenstack-form-plugin@4.4.5` и Zod 4. В существующей схеме используйте свой datasource.

```zmodel
datasource db {
  provider = 'postgresql'
}

plugin formSchema {
  provider = '@letar/zenstack-form-plugin'
  output = './src/generated/form-schemas'
}

model Category {
  id       String    @id @default(cuid())
  name     String
  products Product[]
}

model Product {
  id          String   @id @default(cuid())
  createdAt   DateTime @default(now())

  title       String
    @meta("form.title", "Название продукта") @meta("form.placeholder", "Введите название")

  description String?
    @meta("form.title", "Описание") @meta("form.fieldType", "richText")

  price       Int
    @meta("form.title", "Цена") @meta("form.fieldType", "currency")
    @meta("form.props.currency", "RUB") @meta("form.props.min", 0)

  category    Category @relation(fields: [categoryId], references: [id])

  categoryId  String
    @meta("form.title", "Категория") @meta("form.fieldType", "combobox")
    @meta("form.relation.model", "Category") @meta("form.relation.labelField", "name")

  inStock     Boolean  @default(true) @meta("form.title", "В наличии")

  rating      Float?
    @meta("form.title", "Рейтинг") @meta("form.fieldType", "rating") @meta("form.props.max", 5)

  sku         String   @unique
    @meta("form.title", "SKU") @meta("form.placeholder", "ART-001")
}
```

> ⚠️ `@meta` не принимает объектный литерал — `@meta("form.props", { currency: "RUB", min: 0 })`
> ломает `zenstack generate` целиком (`Unsupported attribute arg value: ObjectExpr`, ограничение
> upstream-генератора самого ZenStack, не плагина). Поэтому `form.props`/`form.relation` задаются
> плоским dot-path: по одному `@meta` на ключ, как в примере выше.

Запустите локально установленный CLI из каталога со схемой. В проектах Letar с настроенной целью Nx можно использовать `nx zenstack:generate my-app` с именем своего проекта.

```bash
npx zenstack generate
```

Получаем:

Дерево с относящимися к примеру файлами.

```text
src/generated/form-schemas/
├── Product.form.ts  # ProductCreateFormSchema и ProductUpdateFormSchema
└── index.ts         # Реэкспорт
```

---

## Сгенерированная схема

Выдержка из сгенерированного файла для показанной модели.

```typescript
import { z } from 'zod/v4'

/**
 * Create schema for Product with UI metadata.
 */
export const ProductCreateFormSchema = z.object({
  title: z.string()
    .meta({
      ui: { title: 'Название продукта', placeholder: 'Введите название' },
    }),
  description: z.string().nullable().optional()
    .meta({
      ui: { title: 'Описание', fieldType: 'richText' },
    }),
  price: z.number().int().min(0)
    .meta({
      ui: { title: 'Цена', fieldType: 'currency', fieldProps: { currency: 'RUB' } },
    }),
  categoryId: z.string()
    .meta({
      ui: {
        title: 'Категория',
        fieldType: 'combobox',
        fieldProps: { relation: { model: 'Category', labelField: 'name' } },
      },
    }),
  inStock: z.boolean().default(true)
    .meta({
      ui: { title: 'В наличии' },
    }),
  rating: z.number().max(5).nullable().optional()
    .meta({
      ui: { title: 'Рейтинг', fieldType: 'rating' },
    }),
  sku: z.string()
    .meta({
      ui: { title: 'SKU', placeholder: 'ART-001' },
    }),
})
```

Всё автоматически: типы, опциональность, значения по умолчанию, UI-метаданные.

---

## Форма за одну строку

Фрагмент клиентского компонента. Передайте серверное действие `createProduct` из следующего раздела. Загрузка вариантов категорий показана ниже. Для RichText установите зависимости Tiptap командой `npm install @tiptap/react@3 @tiptap/pm@3 @tiptap/starter-kit@3 @tiptap/extension-image@3 @tiptap/extension-link@3 @tiptap/extension-placeholder@3 @tiptap/extension-underline@3`.

```tsx
import { ProductCreateFormSchema } from '@/generated/form-schemas'
import { createForm } from '@letar/forms'
import { FieldRichText } from '@letar/forms/rich-text'

const AppForm = createForm({ extraFields: { RichText: FieldRichText } })

const emptyProduct = { title: '', description: '', price: 0, categoryId: '', inStock: true, rating: 0, sku: '' }

function CreateProductForm() {
  return (
    <AppForm.FromSchema
      schema={ProductCreateFormSchema}
      initialValue={emptyProduct}
      onSubmit={createProduct}
      submitLabel="Создать продукт"
    />
  )
}
```

Или с ручной вёрсткой:

Фрагмент того же клиентского компонента с ручной раскладкой. Используйте `AppForm`, схему и начальные значения из предыдущего блока. Импортируйте `HStack` и `VStack` из Chakra UI и передайте массив `categories` в формате `{ value, label }`.

```tsx
<AppForm schema={ProductCreateFormSchema} initialValue={emptyProduct} onSubmit={createProduct}>
  <VStack gap={4}>
    <HStack>
      <AppForm.Field.String name="title" />
      <AppForm.Field.String name="sku" />
    </HStack>
    <AppForm.Field.RichText name="description" />
    <HStack>
      <AppForm.Field.Currency name="price" />
      <AppForm.Field.Rating name="rating" />
    </HStack>
    <AppForm.Field.Combobox name="categoryId" options={categories} />
    <AppForm.Field.Switch name="inStock" />
    <AppForm.Button.Submit>Создать</AppForm.Button.Submit>
  </VStack>
</AppForm>
```

> С 3.0.0 `RichText` не входит в ядро: `AppForm` — инстанс `createForm({ extraFields: { RichText: FieldRichText } })`, компоненты — из `@letar/forms/rich-text`. Подробнее — [MIGRATION-3](../docs/MIGRATION-3.md).

Обратите внимание: `Field.RichText`, `Field.Currency`, `Field.Rating` — библиотека знает тип каждого поля из `.meta({ ui: { fieldType } })`. Label и placeholder — тоже из схемы.

---

## Создание и редактирование в Next.js

### 1. Модель в schema.zmodel (уже есть выше)

### 2. Server Actions

Фрагмент Next.js. `getDb` — серверный клиент приложения с проверкой прав текущего пользователя.

```typescript
// app/products/_actions.ts
'use server'

import { ProductCreateFormSchema, ProductUpdateFormSchema } from '@/generated/form-schemas'
import { getDb } from '@/lib/db'

export async function createProduct(input: unknown): Promise<void> {
  const data = ProductCreateFormSchema.parse(input)
  const db = await getDb()
  await db.product.create({ data })
}

export async function updateProduct(id: string, input: unknown): Promise<void> {
  const data = ProductUpdateFormSchema.parse(input)
  const db = await getDb()
  await db.product.update({ where: { id }, data })
}
```

### 3. Страница создания

Фрагмент серверной страницы. Клиентский компонент `ProductForm` показан в разделе про связи.

```tsx
// app/products/new/page.tsx
import { createProduct } from '../_actions'
import { ProductForm } from '../product-form'

export default function NewProductPage() {
  return <ProductForm onSubmit={createProduct} />
}
```

### 4. Страница редактирования

Фрагмент серверной страницы с асинхронными `params` Next.js. Использует тот же клиентский компонент.

```tsx
// app/products/[id]/edit/page.tsx
import { getDb } from '@/lib/db'
import { notFound } from 'next/navigation'
import { updateProduct } from '../../_actions'
import { ProductForm } from '../../product-form'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = await getDb()
  const product = await db.product.findUnique({
    where: { id },
    select: { title: true, description: true, price: true, categoryId: true, inStock: true, rating: true, sku: true },
  })
  if (!product) { notFound() }

  return <ProductForm product={product} onSubmit={updateProduct.bind(null, id)} />
}
```

**Итого:** Модель + 2 action + 2 страницы. Формы создания и редактирования с валидацией и UI-метаданными. Удаление в этот пример не входит.

---

## Доступные `@meta("form.*", value)` директивы

| Ключ `@meta("form.<key>", …)` | Описание                                                               | Пример                                           |
| ----------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ |
| `form.title`                  | Label поля                                                             | `@meta("form.title", "Имя пользователя")`        |
| `form.placeholder`            | Placeholder                                                            | `@meta("form.placeholder", "Введите...")`        |
| `form.description`            | Подсказка (helperText)                                                 | `@meta("form.description", "Макс 100 символов")` |
| `form.fieldType`              | Тип компонента                                                         | `@meta("form.fieldType", "richText")`            |
| `form.props.<dotpath>`        | Кастомные пропсы (плоский dot-path — объект в `@meta` ломает generate) | `@meta("form.props.currency", "RUB")`            |
| `form.relation.<dotpath>`     | Настройки relation-поля                                                | `@meta("form.relation.labelField", "name")`      |
| `form.exclude`                | Скрыть из формы                                                        | `@meta("form.exclude", true)`                    |

---

## Pipeline: одно изменение → всё обновляется

Схема потока генерации.

```text
schema.zmodel  →  zenstack:generate  →  Zod-схемы  →  Form.FromSchema
    ↑                                      ↑              ↑
 Добавили поле              Автоматически   Автоматически
```

Добавили `color String? @meta("form.title", "Цвет") @meta("form.fieldType", "colorPicker")` в модель Product → перегенерировали → форма автоматически содержит новое поле `ColorPicker`.

Ноль ручной работы на уровне UI.

---

## Relation Fields: Select из базы данных

В примере выше `categoryId` — это внешний ключ. Откуда берутся варианты для выбора?

Сгенерированная схема содержит подсказку в `fieldProps.relation`:

Фрагмент объекта, который передаётся в `z.object`.

```typescript
const categorySchema = z.object({
  categoryId: z.string().meta({
    ui: {
      title: 'Категория',
      fieldType: 'combobox',
      fieldProps: { relation: { model: 'Category', labelField: 'name' } },
    },
  }),
})
```

Для автоматической загрузки опций используется `RelationFieldProvider`:

Фрагмент клиентского компонента для обеих страниц. Хук `useCategories` реализуется в приложении и должен возвращать `{ data, isLoading, error }`, где `data` содержит категории `{ id, name }`. Запрашивайте категории через клиентский API приложения.

```tsx
// app/products/product-form.tsx
'use client'

import { ProductCreateFormSchema, ProductUpdateFormSchema } from '@/generated/form-schemas'
import type { ProductCreateForm } from '@/generated/form-schemas'
import { createForm, RelationFieldProvider } from '@letar/forms'
import { FieldRichText } from '@letar/forms/rich-text'
import { useCategories } from './use-categories'

const AppForm = createForm({ extraFields: { RichText: FieldRichText } })
const emptyProduct: ProductCreateForm = {
  title: '',
  description: '',
  price: 0,
  categoryId: '',
  inStock: true,
  rating: 0,
  sku: '',
}

export function ProductForm({ product, onSubmit }: {
  product?: ProductCreateForm
  onSubmit: (data: ProductCreateForm) => Promise<void>
}) {
  return (
    <RelationFieldProvider relations={[{ model: 'Category', labelField: 'name', useQuery: useCategories }]}>
      <AppForm.FromSchema
        schema={product ? ProductUpdateFormSchema : ProductCreateFormSchema}
        initialValue={product ?? emptyProduct}
        onSubmit={onSubmit}
        submitLabel={product ? 'Сохранить' : 'Создать продукт'}
      />
    </RelationFieldProvider>
  )
}
```

`Combobox` автоматически получает options из провайдера. При вводе — фильтрация на клиенте. При 100+ записях — серверная фильтрация через собственный источник опций.

Подробнее — в [документации Relation Fields](https://forms.letar.best/ru/docs/guides/relation-fields).

---

## Загрузка данных: TanStack Query

Для edit-форм нужно загрузить текущие данные. Рекомендуемый паттерн — TanStack Query:

Фрагмент клиентской загрузки для варианта с TanStack Query. Нужны `QueryClientProvider`, граница Suspense и серверный маршрут `/api/products/:id`, возвращающий данные продукта.

```tsx
'use client'

import { ProductCreateFormSchema } from '@/generated/form-schemas'
import { useSuspenseQuery } from '@tanstack/react-query'
import { updateProduct } from './_actions'
import { ProductForm } from './product-form'

export function EditProductClient({ id }: { id: string }) {
  const { data: product } = useSuspenseQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const response = await fetch('/api/products/' + encodeURIComponent(id))
      if (!response.ok) { throw new Error('Не удалось загрузить продукт') }
      return ProductCreateFormSchema.parse(await response.json())
    },
  })

  return <ProductForm product={product} onSubmit={updateProduct.bind(null, id)} />
}
```

TanStack Query кэширует и дедуплицирует запросы. Для обновления кэша после сохранения настройте инвалидацию. Серверный маршрут применяет политики доступа приложения.

Подробнее — в [документации TanStack Query Integration](https://forms.letar.best/ru/docs/guides/tanstack-query).

---

## Итоги

| Что                    | Как                                   |
| ---------------------- | ------------------------------------- |
| UI-метаданные в модели | `@meta("form.title", "...")`          |
| Тип поля               | `@meta("form.fieldType", "currency")` |
| Генерация              | `nx zenstack:generate app`            |
| Форма создания         | `ProductCreateFormSchema`             |
| Форма редактирования   | `ProductUpdateFormSchema`             |

Принцип: **модель БД — единственный источник правды**. Zod-схемы и формы — производные.

### No-code: менеджер строит формы

ZenStack генерирует Zod-схему из модели БД. А `Form.Builder` генерирует форму из JSON-конфига. Вместе — от модели данных до UI без единой строчки JSX:

Фрагмент клиентского компонента. Вызовите `loadFeedbackConfig` в клиентском загрузчике и передайте результат в `FeedbackForm`. Серверный маршрут конфигурации и функция отправки принадлежат приложению.

```tsx
import { Form } from '@letar/forms'
import { z } from 'zod/v4'

const feedbackConfigSchema = z.object({
  fields: z.array(z.object({ name: z.literal('message'), type: z.literal('textarea'), label: z.string() })).length(1),
})

async function loadFeedbackConfig() {
  const response = await fetch('/api/form-config/feedback')
  if (!response.ok) { throw new Error('Не удалось загрузить конфигурацию') }
  return feedbackConfigSchema.parse(await response.json())
}

function FeedbackForm({ config, submitFeedback }: {
  config: z.output<typeof feedbackConfigSchema>
  submitFeedback: (data: { message: string }) => Promise<void>
}) {
  const builderProps = { config, initialValue: { message: '' }, onSubmit: submitFeedback }
  return <Form.Builder {...builderProps} />
}
```

Менеджер описывает поля в админке, конфиг сохраняется в БД, `Form.Builder` рендерит форму. Разработчик не трогает код при добавлении нового поля — достаточно обновить JSON. Подробнее о `Form.Builder` — в [статье 7](07-from-schema.md).

---

## Попробовать

- **ZenStack формы:** [forms-example.letar.best/examples/zenstack](https://forms-example.letar.best/examples/zenstack)
- **CRUD Products:** [forms-example.letar.best/products](https://forms-example.letar.best/products)
- **Исходный код:** [zenstack](https://github.com/kamiletar/letar/blob/main/apps/form-example/src/app/examples/zenstack/page.tsx) | [products](https://github.com/kamiletar/letar/blob/main/apps/form-example/src/app/products/page.tsx)
- [Установка и самостоятельный пример](00-quick-start.md)

В следующей статье — offline-first формы: как сохранять данные локально, когда интернет пропал, и синхронизировать при восстановлении.

---

_Это восьмая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: FromSchema](07-from-schema.md) | [Следующая: Offline-first формы](09-offline-first.md)._
