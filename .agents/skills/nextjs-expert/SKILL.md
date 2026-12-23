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

## Запуск и примеры

Проверь порт по [окружению проекта](/.claude/docs/environment.md).
Для разработки используй `nx dev <app>`, для сборки `nx build <app>`.
При работе с App Router, соглашениями об именах файлов и серверными действиями
см. [примеры](reference/examples.md).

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
