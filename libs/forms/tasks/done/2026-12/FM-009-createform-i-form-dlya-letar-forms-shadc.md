---
id: FM-009
title: createForm() и Form для @letar/forms-shadcn
status: done
size: M
area: forms
priority: 4
blocked_by: []
owner: forms-dev
stage: ""
source: "libs/forms/PLAN.md Фаза 7.3, «Backlog: createForm()/Form для forms-shadcn»"
created: 2026-10-12
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Пакет отдаёт только `Field*`, сборки формы (`initialValue`, `onSubmit`, `Form.Button.Submit`) у потребителя нет, демо обходится локальным `useForm()` с `DeclarativeFormContext`. Нужно перед тем, как скин станет публичным npm-пакетом для внешних пользователей. Не блокирует остальное.

## Приёмка

- [x] `createForm()` и корневой `Form` в shadcn-скине
- [x] Демо переведено на него, тесты, документация

## План

## Журнал

- 2026-12-14: Публичный индекс React shadcn не предоставляет корневой Form и createForm. Демо использует собственное окружение. Отдельная задача на дизайн API перед самостоятельным выпуском скина.
- 2026-12-14: e971a6488 и 6e7aa5e63. 477 тестов, format/lint/typecheck пакета и демо. Chromium 390×844, initialValue, выбор города и отправка.

## Итог

Публичные createForm, Form.Field и Form.Button.Submit. Демо и руководство переведены на новый API.
