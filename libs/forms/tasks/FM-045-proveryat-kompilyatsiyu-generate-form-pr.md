---
id: FM-045
title: Проверять компиляцию generate_form против опубликованного API
status: ready
size: M
area: form-mcp
priority: 2
blocked_by: []
owner: ""
stage: ""
source: FM-042, проверка статьи 11
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

Вызов @letar/form-mcp 2.7.0 generate_form({fields:[{name:"email",type:"String",label:"Email"}]}) даёт TS2353 на schema в useAppForm и TS2552 на Form с @letar/forms 3.1.1. Статья 11 показывает отдельно проверенный компонент.

## Приёмка

- [ ] Собирать вывод генератора в strict TSX на чистой установке. Проверить импорты и отправку значений через актуальный API.

## План

## Журнал

- 14 декабря передано координатору форм через Agent Mail, сообщение 3112.

## Итог
