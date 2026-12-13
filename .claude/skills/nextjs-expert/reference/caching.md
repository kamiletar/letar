# App Router — где осталось старое значение

Сверено 2026-12-13 с установленным в корне Letar Next.js 16.4.6. Версия стендов 16.5.0
в исторических проверках не определяет поведение приложения. Проверь разрешённый пакет,
итоговый next.config с обёртками, режим сборки и настройки конкретного сегмента.

## От записи до экрана

1. Зафиксируй ожидаемую свежесть (сразу после своей записи или допустимо фоновое обновление).
   Проверь результат Server Action, commit и независимое чтение первичного источника с теми же
   правами. HTTP 200 и оптимистичный UI не доказывают запись. Сопоставляй обезличенные ID,
   организацию, локаль, фильтры, ревизию и время. Если источник старый, разбирай запись.
2. Сохрани Network с Preserve log. Сопоставь серверный лог чтения и версию в ответе POST
   действия (он может уже включать RSC), отдельном запросе RSC, полученных props и итоговом DOM.
   На F5 отдельно проверь ответ Document, серверный HTML нужного фрагмента после стриминга,
   встроенные данные и состояние после гидратации. Скелетон не показывает версию данных.
3. **Сервер отдаёт старое.** Был ли повторный вызов загрузчика? При старом чтении проверь
   фильтры, реплику и upstream. При пропуске проверь ключ, срок и тег записи, пререндер
   маршрута и кеш CDN. При свежем чтении сверь, какой результат попал в конкретное поле RSC.
   Сравни один и тот же маршрут и пользователя после точечной инвалидации и повторного чтения.
4. **RSC свежий или на возврате нет запроса.** Раздели эти случаи по
   [инструкции для клиента](troubleshooting.md#caching-issues). В первом проверь, применён ли
   ответ. Во втором версия на сервере пока неизвестна.
5. **Медленно, но свежо.** Сопоставь время до первого байта, ожидание нужной части RSC,
   загрузку и выполнение JS, время до обновления DOM. В [audit-perf-audit](../../audit-perf-audit/SKILL.md)
   сравни холодные и прогретые серии на production-сборке, импорты root layout и сетевую
   стоимость prefetch до клика и после. Меняй один фактор за раз.

## Какой механизм действует

- [Начиная с Next 15](https://nextjs.org/docs/app/guides/upgrading/version-15) обычный
  серверный fetch и GET Route Handler по умолчанию не получают постоянный кеш. При обычном
  переходе сегменты страниц по умолчанию не переиспользуются как прежде. Общие layouts,
  prefetch и переходы по истории проверяй отдельно.
- [Без Cache Components](https://nextjs.org/docs/app/guides/caching-without-cache-components)
  (в 16.4.6 по умолчанию) различай Data Cache отдельного fetch и Full Route Cache HTML/RSC.
  Даже обычный fetch может выполниться при сборке статического маршрута. Динамический рендер
  из-за cookies() сам по себе не исключает явно кешированные запросы.
  `fetch(url, { cache: 'force-cache', next: { tags: ['catalog'] } })` связывает запись с тегом.
  Положительный `next.revalidate` задаёт интервал обновления, без гарантии свежести первого
  ответа по истечении интервала. Проверь также segment config и fetchCache.
- Дедупликация одинаковых GET в дереве React и общий экземпляр React.cache для ORM
  ограничены одним серверным рендером. Произвольные вызовы ORM автоматически не объединяются.
- [Cache Components](https://nextjs.org/docs/app/getting-started/cache-components) в Next 16
  включаются через `cacheComponents: true`. Разделяй статическую оболочку, кешируемые
  фрагменты и чтение во время запроса под Suspense. Вместо segment config dynamic,
  revalidate и fetchCache здесь используй границы кеша и cacheLife.
  [Ключ use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)
  учитывает сборку, функцию, сериализованные аргументы и захваченные значения.
  Проверь доступ вне общего кеша, прочитай cookies/headers там же. Передай в функцию
  проверенную область видимости (организация, при необходимости пользователь или права),
  ID, локаль и фильтры, используй их и в запросе. Тег группирует записи для сброса.
  Он не изолирует организации и не заменяет авторизацию.

## Выбор после успешной записи

- Нужна своя новая версия сразу — в Server Action после commit вызови
  [updateTag](https://nextjs.org/docs/app/api-reference/functions/updateTag) для тегов,
  поставленных при чтении карточки и зависимого списка, например `item:org1:42` и
  `items:org1`. Следующее чтение ждёт свежие данные.
- Допустима старая версия при фоновом обновлении —
  [revalidateTag(tag, 'max')](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)
  в Action или Route Handler. Обновление запускает следующее обращение. В обработчике
  для немедленного истечения есть `{ expire: 0 }`. Одноаргументная форма устарела.
- Для конкретного пути используй [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath).
  В Action текущая затронутая страница может обновиться в том же ответе, в Route Handler
  путь помечается до следующего посещения. Другие страницы с теми же данными проверь отдельно.
  В Letar пример вызова после создания записи есть в
  `apps/animatrona-tracker/src/app/profile/api-keys/_actions/api-key.action.ts`.
- [router.refresh()](https://nextjs.org/docs/app/api-reference/functions/use-router) запрашивает
  RSC текущего маршрута и объединяет ответ с деревом, сохраняя незатронутое клиентское
  состояние. Серверный кеш остаётся. Сравни полученную версию с исходной.

## 'use cache' Directive (Next.js 16)

Новый способ кэширования в Next.js 16.

### Кэширование функции

```typescript
// lib/data.ts
'use cache'

export async function getProducts() {
  return db.product.findMany()
}

export async function getProduct(id: string) {
  return db.product.findUnique({ where: { id } })
}
```

### Кэширование компонента

```typescript
// components/product-list.tsx
'use cache'

export async function ProductList() {
  const products = await db.product.findMany()
  return (
    <ul>
      {products.map((p) => <li key={p.id}>{p.name}</li>)}
    </ul>
  )
}
```

### cacheLife (время жизни)

```typescript
import { cacheLife } from 'next/cache'

export async function getProducts() {
  'use cache'
  cacheLife('hours') // Предустановленный профиль
  return db.product.findMany()
}
```

Стандартные профили cacheLife в 16.4.6. Проверь переопределения в конфигурации.

| Профиль   | stale | revalidate | expire |
| --------- | ----- | ---------- | ------ |
| `seconds` | 30s   | 1s         | 60s    |
| `minutes` | 5m    | 1m         | 1h     |
| `hours`   | 5m    | 1h         | 1d     |
| `days`    | 5m    | 1d         | 1w     |
| `weeks`   | 5m    | 1w         | 1mo    |
| `max`     | 5m    | 1mo        | 365d   |

### cacheTag (инвалидация)

```typescript
import { cacheTag } from 'next/cache'

export async function getProducts() {
  'use cache'
  cacheTag('products')
  return db.product.findMany()
}

export async function getProduct(id: string) {
  'use cache'
  cacheTag('products', `product-${id}`)
  return db.product.findUnique({ where: { id } })
}
```

---

## Без Cache Components

Примеры ниже относятся к прежней модели кеширования.

## Static vs Dynamic

### Что делает страницу динамической

```typescript
// Динамические функции:
cookies()
headers()
searchParams
connection()

// Динамические данные:
fetch(url, { cache: 'no-store' })
const session = await auth() // Использует cookies()
```

### Force Static

```typescript
// Принудительно статическая страница
export const dynamic = 'force-static'

// Статическая генерация динамических роутов
export async function generateStaticParams() {
  const products = await db.product.findMany({ select: { id: true } })
  return products.map((p) => ({ id: p.id }))
}
```

### Force Dynamic

```typescript
// Принудительно динамическая страница
export const dynamic = 'force-dynamic'

// Или через функции
export default async function Page() {
  const session = await auth() // Автоматически dynamic
  // ...
}
```

---

## Revalidate Interval

```typescript
// На уровне страницы
export const revalidate = 3600 // 1 час

// На уровне fetch
fetch(url, { next: { revalidate: 3600 } })

// На уровне layout (наследуется)
// app/products/layout.tsx
export const revalidate = 600 // 10 минут
```

---

## Паттерны проекта Letar

### ISR для каталога

```typescript
// app/[locale]/catalog/page.tsx
export const revalidate = 60 // 1 минута

export default async function CatalogPage() {
  const products = await db.product.findMany({
    where: { isPublished: true },
  })
  return <ProductGrid products={products} />
}
```

### Static Generation для статических страниц

```typescript
// app/[locale]/about/page.tsx
export const dynamic = 'force-static'

export default function AboutPage() {
  return <AboutContent />
}
```

### Dynamic для auth-зависимых страниц

```typescript
// app/[locale]/profile/page.tsx
// dynamic автоматически из-за auth()

export default async function ProfilePage() {
  const session = await auth()
  if (!session) { redirect('/sign-in') }

  return <Profile user={session.user} />
}
```

### SSG для OG images

```typescript
// app/api/og/[id]/route.tsx
import { ImageResponse } from 'next/og'

export async function generateStaticParams() {
  const products = await db.product.findMany({ select: { id: true } })
  return products.map((p) => ({ id: p.id }))
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const product = await getProduct(id)

  return new ImageResponse(
    <OGImageTemplate product={product} />,
    { width: 1200, height: 630 },
  )
}
```

---

## См. также

- [data-fetching.md](data-fetching.md) — Загрузка данных
- [optimization.md](optimization.md) — Оптимизация
- [configuration.md](configuration.md) — next.config.js
