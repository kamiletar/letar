---
id: FM-047
title: Паритет Combobox в forms-vue-shadcn
status: done
size: M
area: forms
priority: 3
blocked_by: []
owner: forms-dev
stage: ""
source: FM-004
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Проверить renderOption, loadOptions, loadSelected, onCreate, onUpdate, pending, dependsOn, клавиатуру и позиционирование. Добавить регрессии и запись о целевой версии.

## Приёмка

Тесты пакета и проверки проекта.

## План

## Журнал

- 2026-12-14: fb944877b. Две красные регрессии на серверные синонимы и высоту портала устранены. Nx format, lint, typecheck:tsgo и тесты (198) прошли. Chromium 720×450 — список раскрылся вверх и прокручивался, End, ArrowUp, Enter и Escape проверены. Цель 0.25.2.

## Итог

Серверные результаты сохранены, границы экрана учитываются. Версия 0.25.2 запланирована.
