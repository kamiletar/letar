---
id: FM-103
title: Описать параметры Address и Schedule в form-mcp
status: ready
size: S
area: inventory
priority: 3
blocked_by: []
owner: ""
stage: ""
source: FM-098, get_field_props
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

Потребители — разработчик и генератор примеров по MCP. Для Address и Schedule ответ get_field_props содержит имя, полное имя, категорию и описание. Параметры, влияющие на формат значения и область редактирования, приходится искать в исходниках.

## Приёмка

- [ ] Для Address сверить provider, token, locations, minChars, debounceMs, valueOnly и оба типа результата. Для Schedule — days, dayNames, defaultSchedule, управление копированием и подписями, начальное время.
- [ ] Проверить настоящий ответ MCP для обоих имён, совпадение имён с типами Chakra и компиляцию двух минимальных примеров. Ключи и реальные данные в примерах не использовать.
- [ ] Обновить field-props.ts и применимые тесты паритета, сверить fields.md и README. Отдельно отметить ограничения поведения до принятия FM-066 и FM-099.

## План

1. В `libs/form-mcp/src/server.spec.ts` рядом с тестом Select и Combobox вызвать `get_field_props` через connectedClient для Address и Schedule. Сначала зафиксировать отсутствие ожидаемых имён в props.
2. Сверить AddressFieldProps из `libs/forms/src/lib/declarative/types/field-types.ts` и ScheduleFieldProps из `form-fields/datetime/field-schedule.tsx` того же каталога declarative. В `libs/form-mcp/src/data/field-props.ts` описать действующие типы и значения по умолчанию. Сверить актуальные результаты FM-066, FM-099 и FM-067 перед описанием ограничений. Новые директивы и изменение полей не входят.
3. Выполнить `nx test @letar/form-mcp -- server.spec.ts field-code-parity.integration.spec.ts`. В ответе каждого поля проверить свой набор параметров без смешения. Примеры собрать на страницах advanced-demo и fields-demo через `nx run form-develop-app:typecheck:tsgo`.

## Журнал

- 2026-12-14 · FM-098 · Список MCP содержит 65 позиций. В отличие от Slug и BankDetails у этих двух ответов нет раздела props или details.
