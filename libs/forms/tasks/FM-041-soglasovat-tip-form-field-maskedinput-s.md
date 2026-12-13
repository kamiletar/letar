---
id: FM-041
title: Согласовать тип Form.Field.MaskedInput с MaskedInputFieldProps для formatDescription
status: idea
size: S
area: types
priority: 3
blocked_by: []
owner: ""
stage: ""
source: FM-040, проверка типов витрины
created: 2026-12-13
updated: 2026-12-13
---

## Что и зачем

Публичная сигнатура в form-compound-types.ts отстаёт от поля. В 3.1.1 formatDescription типизируется при createForm({}), но на Form.Field.MaskedInput воспроизводится TS2322.

## Приёмка

- [ ] Проверить подсказку и допустимые маски на обоих API в тесте типов.
- [ ] Использовать общий тип поля и обновить обе страницы fields/string после выпуска.

## План

## Журнал

## Итог
