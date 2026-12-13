---
name: nextjs-expert
description: |
  Используй этот скилл, когда меняешь App Router в Next.js 16 в Letar: страницы, layouts, Server/Client Components, Server Actions, metadata, next-intl и next.config.mjs. Используй также при устаревших данных после записи или возврата назад, диагностике TS6305 из .next/types, ошибок гидратации, сетевых запросов OIDC в сборке, сбоя пререндера /_global-error после обновления Next.js, ошибок standalone, экспериментов с route.go и Switchyard.
---

# Next.js Expert

Руководство по разработке Next.js приложений в монорепо Letar.

## Типичные ошибки и подводные камни

- [nextjs-stale-dotnext-types-tsgo-ts6305](/.claude/docs/nextjs-stale-dotnext-types-tsgo-ts6305.md) — устаревший `.next/types` даёт `TS6305` в `typecheck:tsgo`
- [nextjs-root-notfound-no-root-layout](/.claude/docs/nextjs-root-notfound-no-root-layout.md) — корневой `not-found.tsx` без `app/layout.tsx`: дубль `<html>`, hydration mismatch
- [nextjs-build-time-oidc-discovery-network-dependency](/.claude/docs/nextjs-build-time-oidc-discovery-network-dependency.md) — `nx build` бьёт в сеть на OIDC discovery
- [nextjs-standalone-tracing](/.claude/docs/nextjs-standalone-tracing.md) — ECONNREFUSED/ERR_DLOPEN_FAILED при зелёном билде
- [nextjs16-turbopack-default-emotion-hydration](/.claude/docs/nextjs16-turbopack-default-emotion-hydration.md) — Turbopack + Chakra `<Global>`: hydration mismatch

### После сохранения или «Назад» видно старое значение

По [схеме диагностики](reference/caching.md) сопоставь одну версию записи в источнике,
ответе сервера и на экране. Старый RSC ведёт к проверке чтения, ключа и инвалидации.
Свежие props при старом DOM ведут к проверке [восстановления состояния](reference/troubleshooting.md#caching-issues).
При возврате сначала установи, был ли запрос. Если данные свежие, но переход долгий,
передай замеры в [audit-perf-audit](../audit-perf-audit/SKILL.md).

### `/_global-error` падает с Chakra ContextError на Next.js 16.5.0

1. Проверь корневой `app/loading.tsx` и дерево синтетического маршрута в сборке.
   В LT-118 Webpack включил скелетон в это дерево без корневого layout с провайдером.
2. Если сбой подтверждён, перенеси корневой скелетон на серверный HTML и CSS Module.
   Для цвета из темы используй CSS-переменную с запасным значением. Сравни сборки
   на одном наборе зависимостей со штатным Nx-таргетом приложения.
3. Проверь в standalone обычную страницу, 404, CSS скелетона и наличие пререндеренного
   500 HTML с бандлом пользовательской границы. Этот smoke проверяет артефакты границы.
   [Разбор LT-118](/.claude/docs/serwist-domwellbes-webpack-build-blocked.md)

### `route.go` в Nx и standalone

1. Проверь сборщик приложения. Для `experimental.goRoutes` нужны Turbopack и Go 1.24+
   на сборщике. Целевой Linux-артефакт собирай на Linux нужной архитектуры.
   Сохрани текущий Webpack-таргет приложения, если переход на Turbopack ещё не проверен.
   Для эксперимента используй отдельный Nx-стенд.
2. Сначала проверь Go-маршрут через штатный standalone `server.js` без Go на
   `PATH`. Если нужен Switchyard, проверь наличие его бинарника в пакете. В
   проверенном npm-пакете Next 16.5.0 для Linux amd64 бинарника не было.
   Для запуска с `--experimental-new-server` собери его из того же тега и
   передай путь через `__NEXT_EXPERIMENTAL_SWITCHYARD_BINARY`. На Windows
   Switchyard в этой версии отключён. [Разбор standalone](/.claude/docs/nextjs-standalone-tracing.md#go-маршруты-в-nextjs-165)
3. Для защищённого маршрута обозначь серверную границу проверки сессии Better Auth
   и проверь решения 401 и 200. Результат с тестовой cookie относится к порядку
   Proxy и Go-маршрута. При оценке миграции сравнивай с текущей реализацией,
   включая её нативные зависимости, на одинаковом входе и нагрузке.
   [Стенд LT-110 и команды замера](/scripts/research/lt-110/README.md)

## Когда использовать

- Создание новых страниц и layouts
- Работа с Server/Client Components
- Data fetching и Server Actions
- Оптимизация производительности
- SEO и metadata
- Troubleshooting Next.js

---

## Проекты Letar (Next.js 16)

| App            | Порт | Особенности         |
| -------------- | ---- | ------------------- |
| dashboard      | 3002 | SSE, React Query    |
| driving-school | 3003 | Базовый App Router  |
| mandala        | 3004 | SSG, OG images      |
| kami           | 3005 | Keystatic CMS, i18n |

---

## Quick Reference

### Создание страницы

```typescript
// app/products/page.tsx (Server Component)
export default async function ProductsPage() {
  const products = await db.product.findMany()
  return <ProductList products={products} />
}

// app/products/loading.tsx
export default function Loading() {
  return <Skeleton />
}

// app/products/error.tsx
'use client'
export default function Error({ error, reset }) {
  return <ErrorMessage error={error} onRetry={reset} />
}
```

### Server vs Client Components

```typescript
// Server Component (по умолчанию) — для данных
export default async function Page() {
  const data = await fetchData() // Прямой доступ к БД
  return <ClientComponent data={data} />
}

// Client Component — для интерактивности
'use client'
export function Button({ onClick }) {
  const [loading, setLoading] = useState(false)
  return <button onClick={onClick}>Click</button>
}
```

### Server Actions

```typescript
// app/_actions/create-product.ts
'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function createProduct(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error('Unauthorized')

  await db.product.create({ data: { ... } })
  revalidatePath('/products')
}
```

### Metadata

```typescript
// Static
export const metadata: Metadata = {
  title: 'Каталог',
  description: 'Описание страницы',
}

// Dynamic
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  return { title: product.name }
}
```

### Route Handlers (API)

```typescript
// app/api/products/route.ts
export async function GET(request: NextRequest) {
  const products = await db.product.findMany()
  return NextResponse.json(products)
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const product = await db.product.create({ data: body })
  return NextResponse.json(product, { status: 201 })
}
```

---

## File Conventions

| Файл            | Назначение              |
| --------------- | ----------------------- |
| `page.tsx`      | UI страницы             |
| `layout.tsx`    | Shared layout           |
| `loading.tsx`   | Loading UI (Suspense)   |
| `error.tsx`     | Error boundary          |
| `not-found.tsx` | 404 страница            |
| `route.ts`      | API endpoint            |
| `template.tsx`  | Re-render при навигации |
| `proxy.ts`      | Proxy (ex-middleware)   |

---

## Паттерны проекта

### Структура папок

```
app/
├── [locale]/           # i18n (kami)
│   ├── layout.tsx      # Провайдеры
│   ├── (auth)/         # Route group
│   │   └── sign-in/
│   ├── admin/
│   │   └── _actions/   # Server Actions
│   └── catalog/
│       ├── [id]/       # Dynamic route
│       └── _components/ # Локальные компоненты
├── _components/        # Shared компоненты
└── api/                # Route Handlers
```

### Провайдеры в Layout

```typescript
// app/[locale]/layout.tsx
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export default async function Layout({ children }) {
  const session = await auth.api.getSession({ headers: await headers() })

  return (
    <html>
      <body>
        <ColorModeProvider>
          <ChakraProvider>
            <QueryProvider>
              {children}
            </QueryProvider>
          </ChakraProvider>
        </ColorModeProvider>
      </body>
    </html>
  )
}
```

### ZenStack в Server Components

```typescript
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export default async function Page() {
  const session = await auth.api.getSession({ headers: await headers() })
  const db = getEnhancedPrisma(session?.user)

  // Access control автоматически применяется
  const products = await db.product.findMany()
}
```

---

## Ключевые команды

```bash
# Разработка
nx dev <app>                     # Порт — в apps/<app>/.env (PORT=)

# Сборка
nx build <app>

# Очистка кэша
rm -rf apps/<app>/.next
nx reset
```

---

## Документация

| Раздел                                             | Описание                    |
| -------------------------------------------------- | --------------------------- |
| [app-router.md](reference/app-router.md)           | File conventions, routing   |
| [components.md](reference/components.md)           | Server vs Client Components |
| [data-fetching.md](reference/data-fetching.md)     | Server Actions, streaming   |
| [caching.md](reference/caching.md)                 | Кэширование, revalidation   |
| [configuration.md](reference/configuration.md)     | next.config.js, proxy.ts    |
| [optimization.md](reference/optimization.md)       | Images, fonts, bundle       |
| [metadata-seo.md](reference/metadata-seo.md)       | Metadata, OG, sitemap       |
| [troubleshooting.md](reference/troubleshooting.md) | Распространённые проблемы   |

---
