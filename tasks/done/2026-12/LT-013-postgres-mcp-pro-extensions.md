---
id: LT-013
title: Расширения Postgres для Postgres MCP Pro
status: dropped
size: S
area: tooling
priority: 4
blocked_by: []
owner: letar-dev-pg-extensions
stage: ""
source: PLAN-INFRA-4.md §71
created: 2026-10-12
updated: 2026-12-03
closed: 2026-12-03
---

## Что и зачем

`pg_stat_statements` нужен `shared_preload_libraries` и рестарт, `hypopg` отсутствует в образе dev-базы. Половина функций MCP Pro недоступна; dev-БД второго приложения не тронута.

## Приёмка

- [ ] `pg_stat_statements` включён в dev-базах
- [ ] `hypopg` доступен или решено отказаться

## План

## Журнал

## Итог

Postgres MCP Pro снят с эксплуатации в c5bd63320. Проектный letar-db предоставляет dbs/sql/schema и не требует hypopg. В локальной БД Studio pg_stat_statements загружен, установлен и отвечает на SQL. От установки hypopg и изменения других dev-баз ради упразднённых инструментов отказались.
