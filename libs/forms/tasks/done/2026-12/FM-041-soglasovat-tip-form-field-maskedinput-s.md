---
id: FM-041
title: Согласовать тип Form.Field.MaskedInput с MaskedInputFieldProps для formatDescription
status: done
size: S
area: types
priority: 3
blocked_by: []
owner: forms-dev
stage: ""
source: FM-040, проверка типов витрины
created: 2026-12-13
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Публичная сигнатура в form-compound-types.ts отстаёт от поля. В 3.1.1 formatDescription типизируется при createForm({}), но на Form.Field.MaskedInput воспроизводится TS2322.

## Приёмка

- [x] Проверить подсказку и допустимые маски на обоих API в тесте типов.
- [x] Использовать общий тип поля и обновить обе страницы fields/string с оговоркой для npm 3.1.1.

## План

Сравнить публичные сигнатуры, воспроизвести ошибку в тесте типов, подключить общий тип и проверить обе локали.

## Журнал

- 14 декабря. На старой декларации отдельная компиляция теста дала TS2344 и TS2322. После замены на MaskedInputFieldProps — без ошибок. Проверены строка, массив, функция с null, подсказка и отказ при числовой маске.
- Vitest — 13 из 13, включая связь подсказки с полем. Nx format, lint и typecheck:tsgo для forms и form-docs прошли. В двух локалях сохранён совместимый пример createForm для 3.1.1. Выпуск отдельно.

## Итог

У обоих API общий тип MaskedInputFieldProps. Регрессия покрыта тестом, совместимость описана в обеих локалях. Изменение в Unreleased.
