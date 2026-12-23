---
id: LT-478
title: Создать MCP-фабрику локального помощника с проверкой доступности
status: done
size: M
area: letar-assistant
priority: 2
blocked_by: []
owner: letar-dev
stage: ""
source: Интеграция локального помощника Letar · tasks/README.md#letar-assistant
created: 2026-12-22
updated: 2026-12-22
closed: 2026-12-22
---

## Что и зачем

Дать обоим клиентам лёгкий способ узнать состояние локальной модели. Общий сервер Letar собирает фабрики в памяти. При открытии сессии веса загружать рано.

Образцы — `libs/deploy-mcp/src/server.ts`, `libs/mcp-test-kit/src/lib/connected-client.ts` и [паттерн MCP](/.claude/docs/mcp-server-pattern.md). Создай пакет `libs/assistant-mcp/`. Подключение к агрегатору вынесено в LT-495.

## Приёмка

- [x] `nx test @letar/assistant-mcp` проходит. Клиент видит один `assistant_status`, вызов с `{}` даёт `unavailable` без путей и секретов, лишний аргумент даёт `isError`.
- [x] Два вызова и закрытие клиента обходятся без процесса модели, чтения весов и сетевых запросов. Проверка использует счётчики подставных зависимостей.

## План

1. Запусти `nx g @letar/generators:new-lib assistant-mcp`. Сверь имя `@letar/assistant-mcp`, пины MCP и Zod с deploy-mcp. В новом `src/server.spec.ts` сначала получи падение при вызове `assistant_status` через `connectedClient`.
2. Экспортируй `createAssistantMcpServer()` из новых `src/server.ts` и `src/index.ts`. Сервер `letar-assistant` регистрирует `assistant_status` со строгим пустым объектом. До подключения провайдера возвращай `unavailable`. Состояния провайдера — `disabled | unavailable | idle | busy | ready`.
3. Зафиксируй в `src/result.ts` общий JSON через `text` из `@letar/mcp-server-kit` с полями `status, data, sources, truncated`. Для рабочих инструментов предусмотрены `ok | ask | missing | review | busy | unavailable`. Ошибки схемы обрабатывает MCP. Передавай зависимости через параметры фабрики с безопасными значениями по умолчанию.

## Журнал

- 2026-12-22: Подтверждён RED без инструмента. GREEN: 2 MCP-теста в памяти. Прошли целевые Nx format, lint, typecheck:tsgo и test.

## Итог

Создан @letar/assistant-mcp 0.1.0. Строгий assistant_status читает только состояние провайдера из памяти. Общий JSON-ответ проверен через in-memory MCP-клиент.
