---
id: LT-120
title: Подключить letar-db в локальной конфигурации Codex
status: done
size: S
area: tooling
priority: 3
blocked_by: []
owner: letar-dev-pg-extensions
stage: ""
source: LT-013
created: 2026-12-03
updated: 2026-12-03
closed: 2026-12-03
---

## Что и зачем

Локальная конфигурация Codex продолжала запускать удалённый `pg-wrapper.mjs`. Подключению
PostgreSQL нужен актуальный сервер `letar-db` с общим реестром баз.

## Приёмка

- [x] Устаревшие подключения заменены на `letar-db`, остальные настройки сохранены.
- [x] MCP отдаёт `dbs`, `sql`, `schema`; запрос к локальной базе Studio проходит.

## План

## Журнал

## Итог

В локальном .codex/config.toml семь ссылок на удалённый pg-wrapper.mjs заменены на letar-db. Остальные настройки проверены сравнением разобранного TOML. Тест stdio по этой конфигурации получил dbs/sql/schema и выполнил запрос к локальной базе Studio. Перенос подключения описан в документации MCP.
