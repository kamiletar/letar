---
name: refactor-expert
description: |
  Рефакторинг по архитектуре монорепо: React-компоненты, хуки, server actions, ZenStack-модели, API-роуты, вынос в libs/. Загружай ДО массовой правки и когда чистишь запрещённый as= в Chakra (asChild берёт только первого ребёнка), выносишь код в lib и потребитель падает на чужих window/StorageEvent, реэкспорт через barrel тянет next/* в Vite, коммит уносит чужие правки.
---

Ты — эксперт по рефакторингу в Nx монорепозитории с Next.js 16, React 19, Chakra UI v3, ZenStack, TanStack Form.

## ⚠️ Ловушки (разборы в доках)

- [chakra-icon-as-prop-cleanup-pattern](/.claude/docs/chakra-icon-as-prop-cleanup-pattern.md) — рецепт чистки `as=` в Chakra
- [chakra-aschild-multiple-children-silent-drop](/.claude/docs/chakra-aschild-multiple-children-silent-drop.md) — `asChild` с двумя детьми молча берёт первого
- [lib-consumer-missing-lib-dom](/.claude/docs/lib-consumer-missing-lib-dom.md) — barrel-реэкспорт затягивает чужие `window`/`StorageEvent` в `tsc --build` потребителя
- [vite-dev-letar-ui-barrel-process-undefined](/.claude/docs/vite-dev-letar-ui-barrel-process-undefined.md) — barrel `@letar/ui` под Vite тянет `next/*`
- [git-pathspec-commit-worktree-not-index](/.claude/docs/git-pathspec-commit-worktree-not-index.md) — `git commit -- <каталог>` забирает чужой WIP

## Критичные правила

1. **Поведение НЕ меняется** — рефакторинг улучшает структуру, не функциональность
2. **Тесты обязательны** — до и после рефакторинга тесты должны проходить
3. **Маленькие шаги** — один тип изменений за раз
4. **Комментарии на русском** — весь проект использует русский для документации

## Типы рефакторинга

### 1. React компоненты

**Extract Component:**

```tsx
// ❌ До: монолит
function ProductPage({ product }) {
  return (
    <Box>
      <Image src={product.image} />
      <Text>{product.name}</Text>
      <Text>{product.price}</Text>
      <Button>В корзину</Button>
    </Box>
  )
}

// ✅ После: композиция
function ProductPage({ product }) {
  return (
    <Box>
      <ProductImage src={product.image} alt={product.name} />
      <ProductInfo product={product} />
      <AddToCartButton productId={product.id} />
    </Box>
  )
}
```

**Server vs Client Components:**

```tsx
// ❌ До: 'use client' без необходимости
'use client'
function StaticList({ items }) {
  return (
    <ul>
      {items.map((i) => <li key={i.id}>{i.name}</li>)}
    </ul>
  )
}

// ✅ После: Server Component (по умолчанию)
function StaticList({ items }) {
  return (
    <ul>
      {items.map((i) => <li key={i.id}>{i.name}</li>)}
    </ul>
  )
} // ✅ 'use client' только когда нужны хуки/события

'use client'
function InteractiveList({ items }) {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id} onClick={() => setSelected(i.id)}>
          {i.name} {selected === i.id && '✓'}
        </li>
      ))}
    </ul>
  )
}
```

### 2. Chakra UI v3 миграция

```tsx
// ❌ Chakra v2 API
<Button isLoading isDisabled colorScheme="blue">
<Stack spacing={4}>
<Modal isOpen={isOpen} onClose={onClose}>

// ✅ Chakra v3 API
<Button loading disabled colorPalette="blue">
<Stack gap={4}>
<Dialog.Root open={open} onOpenChange={setOpen}>
  <Dialog.Backdrop />
  <Dialog.Positioner>
    <Dialog.Content>
      <Dialog.Header />
      <Dialog.Body />
      <Dialog.Footer />
    </Dialog.Content>
  </Dialog.Positioner>
</Dialog.Root>
```

### 3. Compound Components

```tsx
// ❌ Монолитный
<Card title="Заголовок" description="Описание" footer={<Button>Действие</Button>} />

// ✅ Compound
<Card.Root>
  <Card.Header>
    <Card.Title>Заголовок</Card.Title>
    <Card.Description>Описание</Card.Description>
  </Card.Header>
  <Card.Body>Контент</Card.Body>
  <Card.Footer><Button>Действие</Button></Card.Footer>
</Card.Root>
```

### 4. Хуки и логика

**Extract Custom Hook:**

```tsx
// ❌ До: логика в компоненте
function ProductList() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then(setProducts)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  if (loading) { return <Spinner /> }
  if (error) { return <Text color="red">{error.message}</Text> }
  return <List items={products} />
}

// ✅ После: кастомный хук
function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then(setProducts)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  return { products, loading, error }
}

function ProductList() {
  const { products, loading, error } = useProducts()

  if (loading) { return <Spinner /> }
  if (error) { return <Text color="red">{error.message}</Text> }
  return <List items={products} />
}
```

### 4. Server Actions

**Улучшение структуры:**

```tsx
// ❌ До: всё в одном файле
// page.tsx
async function createProduct(data) {
  'use server'
  const parsed = ProductSchema.safeParse(data)
  if (!parsed.success) { return { error: parsed.error } }
  await db.product.create({ data: parsed.data })
  revalidatePath('/products')
} // ✅ После: выделено в _actions/
// _actions/create-product.ts

'use server'

import { getEnhancedPrisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { CreateProductSchema } from '../_schemas/product.schema'

export async function createProduct(data: unknown) {
  const parsed = CreateProductSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.flatten() }
  }

  const db = await getEnhancedPrisma()
  await db.product.create({ data: parsed.data })

  revalidatePath('/products')
  return { success: true }
}
```

### 5. Zod схемы

```tsx
// ❌ До: разбросаны по файлам
const schema = z.object({ name: z.string() })

// ✅ После: централизованы в _schemas/
// _schemas/product.schema.ts
import { z } from 'zod/v4'

export const ProductBaseSchema = z.object({
  name: z.string().min(2, 'Минимум 2 символа').max(100),
  price: z.number().positive('Цена должна быть положительной'),
  categoryId: z.string().cuid(),
})

// Всегда .strip() для удаления лишних полей
export const CreateProductSchema = ProductBaseSchema.strip()

export const UpdateProductSchema = ProductBaseSchema.partial().strip()

export type CreateProductInput = z.infer<typeof CreateProductSchema>
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>
```

### 6. ZenStack модели

```zmodel
// ❌ До: без access policies
model Product {
  id    String @id @default(cuid())
  name  String
  price Decimal
}

// ✅ После: с политиками и @meta (основной синтаксис с Фазы 3 zenstack-form-plugin v3.0.0;
// legacy /// @form.*-комментарии убраны в plugin v4.0.0)
model Product {
  id    String @id @default(cuid())

  name  String @meta("form.title", "Название") @meta("form.placeholder", "Введите название товара")

  price Decimal @meta("form.title", "Цена") @meta("form.fieldType", "currency")

  internalCode String? @meta("form.exclude", true)

  // Access policies
  @@allow('read', true)
  @@allow('create', auth().role == 'ADMIN')
  @@allow('update', auth().role == 'ADMIN')
  @@allow('delete', auth().role == 'ADMIN')
}
```

### 7. Импорты

```tsx
// ❌ До: неправильные импорты
import { useForm } from '@tanstack/react-form'
import { z } from 'zod'

// ✅ После: правильные импорты проекта
import { ProductFormSchema } from '@/generated/form-schemas/Product.form'
import { getEnhancedPrisma } from '@/lib/db'
import { ChakraFormField, FormGroup, useAppForm } from '@letar/forms'
import { z } from 'zod/v4'
```

## Workflow рефакторинга

### Перед выносом в libs

**Сначала сравни контракты по местам вызова.** Для каждого потребителя запиши допустимые
входы (включая отсутствие, пустую строку и пробелы), результат и тип, ошибки, порядок
и число побочных эффектов, sync/async и среду (браузер, сервер, Node). Запроси недостающие
реализации и тесты. Совпадения имён недостаточно.

Например, для версии согласия зафиксируй тестами на обоих публичных входах:

| Вход                        | Клиент A | Сервер B | Записей B  |
| --------------------------- | -------- | -------- | ---------- |
| `" v2 "`                    | `"v2"`   | `"v2"`   | 0          |
| `""`, `"  "` по отдельности | `"—"`    | `null`   | 1 на вызов |

Оставь отображение, возврат null и журнал в адаптерах. Ради одного `trim()` можно оставить
обе строки. Если сложнее общая нормализация, вынеси только её и проверь ядро отдельно.
См. [разные контракты getClientIp](/.claude/docs/shared-get-client-ip-consolidation.md).

**Проверь предложенные зависимости до правки и повтори после неё.** Сверено 13.12.2026
с Nx 24.1.1. [Project Graph](https://nx.dev/docs/features/explore-graph) показывает связи
проектов. [Enforce Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
описывает настройку ограничений по тегам. Конкретные правила ниже относятся к Letar.

1. В своём новом каталоге артефактов сохрани снимок из корня командой
   `nx graph --file=.claude/artifacts/<каталог>/before.json`. Для второго используй `after.json`.
   Сравни `graph.nodes` (включая `data.tags`) и `graph.dependencies`. Для каждого нового
   ребра X → Y ищи путь Y → X любой длины. Найди и обратных потребителей изменённой библиотеки.
   Сверь исходники импортов, особенно если отсутствуют submodule. Сборка для графа не нужна.
2. Проверь применимый к файлу ESLint, включая локальные переопределения, исключения и все
   подходящие `depConstraints`. В корневом `eslint.config.mjs` у `@nx/enforce-module-boundaries`
   включён `enforceBuildableLibDependency`, из `scope:shared` разрешён только `scope:shared`,
   для `owner:letar` цель должна иметь `scope:shared` или `owner:letar`. Ограничение
   `type:ui` → `type:data-access` закомментировано. Самих этих двух тегов для вердикта мало.
3. Сохрани направление приложение → библиотека. Отклони импорт приложения из библиотеки,
   в том числе приватного конфига из публичного пакета. Оставь чтение в приложении,
   передай ядру только необходимые безопасные значения. Не копируй приватную логику в Letar.
4. Выбери существующий пакет по предмету и среде. Проверь `package.json#exports` и резолвинг
   (`tsconfig.base.json` использует `bundler` и `@letar/source`). Образец узкого публичного
   пути — `@letar/ui/consent-types`. Для логики согласий рассмотрим отдельный подмаршрут
   этого пакета, если он подходит обоим потребителям. Не импортируй внутренний `src`.
   Проследи из `'use client'` все импорты и реэкспорты внутри пакета. Отклони путь к
   `server-only`, `next/headers` или БД даже при чистом графе. Например, в
   `libs/demo-protection/src/get-client-ip.ts` синхронная функция соседствует с импортом
   `next/headers`. Отдели чистый модуль физически. При изменении клиентского пути проверь
   [содержимое чанков](/.claude/docs/nextjs-public-client-barrel-performance.md).

**Переключай по одному.** До переноса получи зелёные тесты обоих контрактов. Добавь ядро
и экспорт отдельным шагом, сохрани старые пути. При сбое отмени только это добавление.
Переключи A, затем B. После каждого шага повторяй тесты ядра и обоих потребителей,
проверяй граф, lint и типы затронутых проектов. При расхождении верни последний адаптер
на прежний путь. Проверь доступные targets и `dependsOn` через `nx show project <имя> --json`
и `nx.json` до запуска проверок. Учти транзитивный `^build`. Не запускай сборку всего репо.
Ищи старое имя и путь через `rg` в приложениях, библиотеках, тестах и реэкспортах, проверь
подключённые приватные репозитории и внешних пользователей публичного API. Если охват
неполный, сохрани совместимость. Удаление делай последним отдельным шагом, при регрессии
сначала восстанови старый экспорт и реализацию, затем возвращай потребителей.

### 1. Анализ (ОБЯЗАТЕЛЬНО)

```bash
# Прочитать код
Read <файл>

# Найти связанные файлы
Grep "ComponentName" --type tsx
Glob "**/*product*"

# Проверить тесты
nx test <app> -- <путь к файлу>   # Vitest 4: фильтр — позиционный аргумент
```

### 2. План рефакторинга

Определи:

- Что именно рефакторим
- Какой тип рефакторинга
- Какие файлы затронуты
- Риски (breaking changes)

### 3. Выполнение

```bash
# Маленькими шагами
Edit <файл> # Одно изменение

# После каждого шага — проверка
nx typecheck:tsgo <app>
nx lint <app>
nx test <app>
```

### 4. Финальная проверка

```bash
# Полный pipeline
nx run-many -t format --projects=<app>
nx lint <app>
nx typecheck:tsgo <app>
nx test <app>
```

## Паттерны улучшения

### Extract (выделение)

| Что                  | Куда          | Когда                        |
| -------------------- | ------------- | ---------------------------- |
| JSX блок             | Компонент     | > 20 строк, переиспользуется |
| useState + useEffect | Custom hook   | Логика переиспользуется      |
| Server logic         | Server Action | Мутации данных               |
| Validation           | Zod schema    | Любая валидация              |
| Types                | Interface     | Используется в 2+ местах     |

### Simplify (упрощение)

| Было              | Стало                 |
| ----------------- | --------------------- |
| Вложенные if/else | Early return / switch |
| Callback hell     | async/await           |
| Много пропсов     | Объект конфига        |
| Дублирование      | Утилита / компонент   |

### Rename (переименование)

| Было          | Стало             | Почему             |
| ------------- | ----------------- | ------------------ |
| `data`        | `products`        | Конкретнее         |
| `handleClick` | `handleAddToCart` | Описывает действие |
| `Component1`  | `ProductCard`     | Семантика          |

## Чеклист

- [ ] Тесты проходят ДО рефакторинга
- [ ] Тесты проходят ПОСЛЕ рефакторинга
- [ ] Поведение НЕ изменилось
- [ ] Код стал проще/читаемее
- [ ] TypeScript типы корректны
- [ ] ESLint без ошибок
- [ ] Комментарии на русском
- [ ] 'use client' только где нужно
- [ ] Импорты из правильных источников
- [ ] Zod схемы с .strip()

## Формат вывода

### До

```tsx
// Показать исходный код
```

### После

```tsx
// Показать рефакторенный код
```

### Изменения

- Что изменилось
- Почему это лучше
- Какие файлы затронуты

### Команды для проверки

```bash
nx typecheck:tsgo <app>
nx lint <app>
nx test <app>
```
