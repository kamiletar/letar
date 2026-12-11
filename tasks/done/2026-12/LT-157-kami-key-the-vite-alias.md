---
id: LT-157
title: Исправить разрешение подпутей Vite в Kami Key The
status: done
size: S
area: quality
priority: 3
blocked_by: []
owner: ""
stage: ""
source: LT-079
created: 2026-12-11
updated: 2026-12-11
closed: 2026-12-11
---

## Что и зачем

Неполное совпадение алиаса Vite переписывает `@letar/hooks/browser` как
`libs/hooks/src/index.ts/browser`. Сборка редактора символов останавливается.

## Приёмка

Сборка Vite разрешает корневые импорты и подпути, перечисленные в `exports` workspace-пакета.

## План

Воспроизвести `kami-key-the:build` на двух lock-файлах и проверить алиасы с точным совпадением.

## Журнал

## Итог

Точные алиасы Vite; рабочий build. На исходном lock сборка прошла до появления импорта browser.
