---
id: LT-154
title: Заменить оставшиеся цепочки glob 7
status: idea
size: M
area: security
priority: 2
blocked_by: []
owner: ""
stage: ""
source: LT-112
created: 2026-12-11
updated: 2026-12-11
---

## Что и зачем

После LT-112 остаётся [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)
в `glob@7.2.3`. Остаточные пути идут через `temp@0.9.4 → rimraf@2.6.3` и через
`@electron/asar@3.4.1` у `app-builder-lib`, `@electron/universal` и
`electron-winstaller`. У ветки glob 7 нет исправления.

## Приёмка

- Устаревшие потребители переведены на обновления с исправленной веткой glob или заменены.
- Проверены затронутые команды Electron и другой инструментарий из цепочки.
- GHSA-c6wh-w8c3-cv3g исчезла из `bun audit`.

## План

- Проверить новые релизы потребителей и обновить их согласованно.
- При отсутствии релизов проверить миграцию колбэков и CommonJS API glob 7 у каждого потребителя.

## Журнал

## Итог
