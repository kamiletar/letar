# Архитектура проекта

## Структура воркспейса

Состав приложений и библиотек получай через `nx_workspace` или `nx show projects`.
Для конкретного проекта проверь `nx show project <имя>`, включая выведенные Nx таргеты.
Границы публичного репозитория и приватных приложений описаны в [структуре репозитория](repo-structure.md).
Для новой библиотеки используй [генератор и правила подключения](environment.md#разработка-shared-библиотек).

## Тестирование и E2E-пайплайн

[Локальный запуск Playwright и проверка адреса](e2e-testing.md) и
[условия выпуска](deployment.md) проверяются отдельно. Локальный smoke не подтверждает прохождение staging.

## Роуты

Для маршрутов смотри дерево `apps/<app>/src/app/`, конфигурацию приложения и его proxy.
Группы в скобках организуют файлы, а права проверяй в серверных обработчиках и политиках доступа.
Примеры из удалённых IMOT и premium-rosstil не описывают действующие приложения.

## Соглашения по файлам

Компоненты следуют соглашениям Next.js App Router:

- `page.tsx` - Эндпоинты роутов
- `layout.tsx` - Общие layout-ы
- `loading.tsx` - UI загрузки
- `error.tsx` - Error boundaries
- `not-found.tsx` - Страницы 404
- `_components/` - Приватные компоненты (не роуты)
- `_icons/` - Компоненты иконок
- `_images/` - Ресурсы изображений
- `_schemas/` - Zod схемы валидации
- `_actions/` - Серверные экшены

## Конфигурация Next.js

Проверь `next.config.*` приложения. Для сборки в Docker смотри
[standalone и состав серверных зависимостей](nextjs-standalone-tracing.md).
При смене плагинов сверь [миграцию composePlugins](nextjs-nx-composeplugins-migration.md).

## Конфигурация TypeScript

[Пресеты TypeScript](tsconfig-presets.md) задают общие настройки. Алиас `@/` проверяй
в tsconfig приложения, публичные импорты `@letar/*` — по [точкам входа библиотек](lib-entry-points.md).

## Кастомные Nx таргеты

[Основные команды](environment.md#основные-команды) и [стиль кода](code-style.md).
Для таргета без видимого результата проверь [наличие executor](nx-target-without-executor-silent-noop.md).

## Деплой

[Действующий режим и порядок выпуска](deployment.md). Для нового приложения смотри
[первый релиз](first-release.md). Публикация пакетов описана [отдельно](npm-publish-from-monorepo.md).

## Загрузка файлов

Сверяй маршруты и лимиты конкретного приложения. Общие решения описаны в разделах
[хранение](upload-storage-backend.md), [проверка путей](upload-path-traversal.md)
и [сканирование загрузок](file-scanner-unconfigured-rejects-all-uploads.md).

## Типы компонентов

### Серверные компоненты (по умолчанию)

```tsx
// Без директивы 'use client'
export function ServerComponent() {
  // Можно использовать async/await, читать файлы, обращаться к базе данных
  return <div>...</div>
}
```

### Клиентские компоненты

```tsx
'use client'

import { useState } from 'react'

export function ClientComponent() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount((value) => value + 1)}>{count}</button>
}
```

## Оптимизация изображений

[Подготовка и доставка изображений](images.md).

## Частые ошибки

1. **Не используй 'use client' без необходимости** - Оставляй компоненты серверными по умолчанию
2. **Не забывай await auth.api.getSession()** - Вызовы Better Auth в серверных компонентах асинхронны
3. **Не используй window/document в серверных компонентах** - Перенеси в клиентский компонент с 'use client'
4. Проверяй среду исполнения конкретной точки входа. См. [разделение Node и Edge](nextjs-instrumentation-runtime-guard.md).
5. Передавай серверное содержимое в клиентскую оболочку через `children`, не импортируй серверный модуль в клиентский.

## Ресурсы

- Next.js Docs: https://nextjs.org/docs
- App Router Guide: https://nextjs.org/docs/app
- Nx Docs: https://nx.dev/getting-started/intro
- Better Auth Docs: https://www.better-auth.com/docs
