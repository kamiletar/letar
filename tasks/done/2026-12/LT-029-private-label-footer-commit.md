---
id: LT-029
title: Закоммитить резервную копию реквизитов этикетки в приватном submodule
status: done
size: S
area: cleanup
priority: 3
blocked_by: []
owner: repo-dev
stage: ""
source: PLAN.md §0
created: 2026-10-12
updated: 2026-12-28
closed: 2026-12-28
---

## Что и зачем

Файл `.claude/private/label-footer.png` лежит в submodule `.claude/private` незакоммиченным. Нужен коммит и push submodule, затем bump SHA в корне.

## Приёмка

- [x] Коммит и push в submodule
- [x] Bump SHA в корне

## План

## Журнал

## Итог

Историческое поручение уже выполнено. Файл находится в коммите d43cbf9 приватного подмодуля, доступном из локального origin/main. Gitlink корня закреплён коммитом 64f758d87 и указывает на d43cbf9.
