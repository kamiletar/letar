---
paths:
  - "apps/**/_hooks/**"
  - "apps/**/use*.ts"
  - "apps/**/use*.tsx"
  - "apps/**/hooks/**"
  - "libs/hooks/**"
---

# Правила Data Fetching

## Приоритет инструментов

Для клиентского CRUD используй запросы ZenStack, если они доступны. Сначала проверь
обёртки приложения в `@/lib/hooks` и `useClientQueries(schema)`. При настройке
QueryClient и кэширования используй навык `tanstack-query`.

## Гибридный подход

| Сценарий                 | Решение                                    |
| ------------------------ | ------------------------------------------ |
| Формы (CRUD)             | React 19 `useActionState` + Server Actions |
| Списки, таблицы          | TanStack Query + ZenStack хуки             |
| Реалтайм данные          | TanStack Query + `refetchInterval`         |
| Оптимистичные обновления | TanStack Query `useMutation`               |

## Запросы и формы

[Создание клиента и хуки ZenStack](/.claude/docs/data-fetching.md#хуки-через-useclientqueriesschema).
Для форм используй [правила форм](forms.md) и [контракт серверного действия](server-actions.md).

## Кэширование

Для оптимистичных обновлений используй ключ и параметры конкретного запроса.
Сверь [примеры отката и инвалидации](/.claude/docs/data-fetching.md#паттерн-3-оптимистичные-обновления-с-автоинвалидацией).

## Правила

- **NEVER** вызывать Prisma напрямую из клиента
- **NEVER** использовать fetch/axios для CRUD когда ZenStack хуки доступны
- **SHOULD** использовать `select` для оптимизации запросов
- **SHOULD** добавлять `staleTime` для редко меняющихся данных

## Документация

→ Skill: `tanstack-query` для полных паттернов
→ Skill: `zenstack-helper` для генерации хуков
