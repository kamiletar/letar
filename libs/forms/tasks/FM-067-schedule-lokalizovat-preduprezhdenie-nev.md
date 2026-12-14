---
id: FM-067
title: Schedule — локализовать предупреждение неверного интервала
status: ready
size: S
area: inventory
priority: 1
blocked_by: []
owner: ""
stage: ""
source: FM-065, запрос Ками от 14.12.2026
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

В field-schedule.tsx предупреждение End time must be after start time задано литералом. См. [матрицу](../docs/field-inventory.md).

## Приёмка

- [ ] Проверить RU и EN с собственными dayNames, сменой языка и fallback.
- [ ] Проверить доступное сообщение и исчезновение ошибки после исправления без изменения формата данных.
- [ ] Записаны результаты проверок и обновлена затронутая документация.

## Журнал
