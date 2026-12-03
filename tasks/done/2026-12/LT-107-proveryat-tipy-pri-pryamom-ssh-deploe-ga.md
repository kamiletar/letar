---
id: LT-107
title: Проверять типы при прямом SSH-деплое gated-приложений
status: done
size: S
area: ""
priority: 3
blocked_by: []
owner: letar-dev-sourcemaps
stage: ""
source: ""
created: 2026-11-23
updated: 2026-12-03
closed: 2026-12-03
---

## Что и зачем

## Приёмка

## План

## Журнал

- 2026-11-23: Начни будущую сессию с time_start с явным CODEX_THREAD_ID. В deploy-affected.sh блок SKIP_TYPECHECK считает любое production-приложение из E2E_GATED_APPS проверенным staging, даже при прямом SSH и недоступном s1. Репро 2026-11-23: form-example 0.1.28 на s2 напечатал Typecheck пропущен, хотя staging не запускался по прямому разрешению владельца; отдельный nx typecheck:tsgo затем успешно выполнен. Сделать пропуск только при доказанном gate; для резервного SSH по умолчанию проверять типы. Проверить libs/deploy-mcp и dashboard-agent для существующего подтверждения gate, не вводить фиктивный флаг успеха. Сохранить поведение staging и покрыть содержательными тестами оба пути. Генерации Prisma нужен DATABASE_URL даже без подключения; для typecheck допустим технический URL. На s2 Nx graph прошёл при NX_PREFER_NODE_STRIP_TYPES=false NX_DAEMON=false.

## Итог

Резервный SSH и staging запускают typecheck. Deploy MCP проверяет staging-гейт отдельно. Bash-регрессии покрывают успешную проверку и остановку релиза при ошибке.
