---
id: FD-001
title: Подключить theme:check
status: done
size: S
area: tooling
priority: 4
blocked_by: []
owner: form-docs-dev
stage: ""
source: "PLAN.md «Техдолг: подключить theme:check»"
created: 2026-10-22
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Гейт сырых цветов, теней и transition в UI-коде: `nx g @letar/generators:theme-check-integrate form-docs`. Подключены domwellbes, studio, aboi. Подключать по одному: allowlist собирается руками при первом прогоне. Разбор — `.claude/docs/theme-hardcode-gate-coverage.md`.

## Приёмка

- [x] Генератор запущен, allowlist собран
- [x] Таргет проходит

## План

1. Проверить объём правок штатного генератора с dry-run и подключить скрипт к lint.
2. Записать первый отчёт. Исправить реальные нарушения и добавить исключения для конкретных совпадений.
3. Проверить Nx theme:check, lint, typecheck и консистентность lockfile.

## Журнал

- 2026-12-14: Официальный генератор --skipChecks сначала в dry-run, затем реально изменил только apps/form-docs: скрипт, Nx project и package.json. Первый Nx theme:check нашёл два совпадения. Узкий allowlist сохраняет учебное значение ColorPicker и запасной цвет рамки Fumadocs вне Chakra. Полного bun install не запускали.
- 2026-12-14: Nx theme:check отдельно и в lint, typecheck:tsgo и scoped dprint прошли. Git Bash подтвердил 11 приложений с гейтом. У общего doc-count остаются пять прежних несовпадений в иных счётчиках. Проверка lock рабочего дерева упирается в восемь несогласованных версий локальных submodule. Полная проверка staged lock по записанным SHA обязательна перед коммитом. Артефакты .claude/artifacts/fd001-checks.log и fd001-integrity.log.

## Итог

Подключён theme:check в lint form-docs, добавлены два точечных исключения и обновлён счётчик охвата.
