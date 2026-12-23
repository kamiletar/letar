---
id: LT-495
title: Подключить letar-assistant к общему серверу Codex и Claude Code
status: done
size: S
area: letar-assistant
priority: 2
blocked_by:
  - LT-487
  - LT-510
owner: letar-dev
stage: ""
source: Интеграция локального помощника Letar · tasks/README.md#letar-assistant
created: 2026-12-22
updated: 2026-12-22
closed: 2026-12-22
---

## Что и зачем

Сделать фабрику `letar-assistant` доступной обоим клиентам через действующий stdio-сервер `letar`. Агрегатор уже объединяет MCP-инструменты и умеет пропускать недоступные части.

В `.claude/mcp/letar.ts` изучи `buildParts`, `plain`, `tryImport` и `mountPart`. Адаптер LT-487 — `.claude/mcp/assistant-part.ts`, фабрика `createAssistantMcpServer`. Конфигурации описаны в [MCP-серверах](/.claude/docs/mcp-servers.md).

## Приёмка

- [x] `bun test ./.claude/mcp/assistant-part.test.ts` и `bun scripts/check-mcp-typecheck.mjs` проходят. Повторный `bun .claude/mcp/smoke.ts letar` показывает один `assistant_status` и все прежние имена.
- [x] `bun .claude/mcp/smoke-call.ts letar assistant_status` даёт структурированный ответ при выключенном провайдере, без загрузки GPU. Реальное использование из двух клиентов проверяется в LT-502.

## План

1. Сначала зафиксируй отсутствие `assistant_status` в `bun .claude/mcp/smoke.ts letar`. В новом `.claude/mcp/assistant-part.test.ts` проверь подключение и изоляцию ошибки импорта. Добавь одну запись `plain` для `letar-assistant` с указанным адаптером. Обнаружение инструментов должно работать без Python, весов и локальных секретов. Передай локальный корень и общее хранилище LT-507 из адаптера. Включение графа независимо от инференса. Не строй граф при импорте.
2. Проверь уникальность имён и сохранность прежнего списка в той же среде. При сбое фабрики остальные части продолжают работать. На фикстуре LT-503 проверь один `find_context` с графом и нулём запусков модели. Один локальный процесс модели обслуживает обе сессии по LT-482, когда инференс явно включён.
3. Допиши в `.claude/docs/mcp-servers.md` подключение через существующий `letar`, проверку списка, порядок переподключения клиентов и отключение через локальный режим. Ключи и личные настройки клиента в Git исключены.

## Журнал

- 2026-12-22: Stdio: 78 → 81 инструмент, все 78 сохранены, добавлены assistant_status, find_context и lookup_task. 3 Bun-теста, MCP typecheck и smoke-call прошли. Проверен граф фикстуры без модели.

## Итог

Фабрика добавлена в существующий MCP Letar. Граф по умолчанию выключен и может включаться независимо. Инструкции и команды проверки добавлены в документацию.
