---
id: FM-043
title: Field.City падает без process в браузере с source=dictionary
status: ready
size: S
area: fields
priority: 2
blocked_by: []
owner: ""
stage: ""
source: FM-042, браузерный прогон статьи 11
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

В Chromium с esbuild, npm 3.1.1, без полифила process поле <Form.Field.City name="city" source="dictionary" /> падает с ReferenceError в useCityProvider при чтении NEXT_PUBLIC_DADATA_API_KEY. В статье 11 использован Combobox.

## Приёмка

- [ ] Проверить сборку без process для dictionary и автоматического выбора источника. Сохранить приоритет явного провайдера и совместимость с подстановкой ключа в Next.js.

## План

## Журнал

- 14 декабря передано координатору форм через Agent Mail, сообщение 3112.

## Итог
