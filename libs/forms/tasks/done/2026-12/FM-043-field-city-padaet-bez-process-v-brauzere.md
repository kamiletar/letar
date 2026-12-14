---
id: FM-043
title: Field.City падает без process в браузере с source=dictionary
status: done
size: S
area: fields
priority: 2
blocked_by: []
owner: forms-dev
stage: ""
source: FM-042, браузерный прогон статьи 11
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

В Chromium с esbuild, npm 3.1.1, без полифила process поле <Form.Field.City name="city" source="dictionary" /> падает с ReferenceError в useCityProvider при чтении NEXT_PUBLIC_DADATA_API_KEY. В статье 11 использован Combobox.

## Приёмка

- [x] Проверить сборку без process для dictionary и автоматического выбора источника. Сохранить приоритет явного провайдера и совместимость с подстановкой ключа в Next.js.

## План

Сохранить статический доступ к ключу для сборщика и проверить обе конфигурации в Chromium без process.

## Журнал

- 14 декабря передано координатору форм через Agent Mail, сообщение 3112.
- 2026-12-14: esbuild и Chromium до правки — process is not defined. После nx run @letar/forms:build:npm в cities.cjs без process выбраны города в dictionary и автоматическом режиме. С ключом сборки проверен DaData через заглушку, затем приоритет token, createForm и явного provider. nx test @letar/forms — 1257, format, lint и typecheck:tsgo прошли.

## Итог

Field.City без process использует словарь при отсутствии провайдера, статическая подстановка ключа сохранена.
