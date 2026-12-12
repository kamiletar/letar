---
id: DG-009
title: Синхронизировать сервер Notebook в dashboard-agent
status: done
size: S
area: config
priority: 3
blocked_by: []
owner: dashboard-agent-dev
stage: ""
source: ""
created: 2026-12-12
updated: 2026-12-12
closed: 2026-12-12
---

## Что и зачем

`@letar/infra-config` указывает `s2` для Notebook, а локальному реестру не хватает этой записи. Из-за расхождения падает `server-config.guard.spec.ts`.

## Приёмка

- Notebook указан за `s2` в `SERVER_APPS` dashboard-agent.
- Тест синхронизации с `@letar/infra-config` проходит.

## План

Добавить запись в `APP_REGISTRY` и прогнать проверки dashboard-agent.

## Журнал

## Итог

Добавлена запись Notebook на s2. Локально прошли форматирование, линтинг, проверка типов и тесты dashboard-agent, включая тест синхронизации реестра.
