---
id: FM-103
title: Описать параметры Address и Schedule в form-mcp
status: done
size: S
area: inventory
priority: 3
blocked_by: []
owner: forms-dev-fm103
stage: ""
source: FM-098, get_field_props
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Потребители — разработчик и генератор примеров по MCP. Для Address и Schedule ответ get_field_props содержит имя, полное имя, категорию и описание. Параметры, влияющие на формат значения и область редактирования, приходится искать в исходниках.

## Приёмка

- [x] Для Address сверить provider, token, locations, minChars, debounceMs, valueOnly и оба типа результата. Для Schedule — days, dayNames, defaultSchedule, управление копированием и подписями, начальное время.
- [x] Проверить настоящий ответ MCP для обоих имён, совпадение имён с типами Chakra и компиляцию двух минимальных примеров. Ключи и реальные данные в примерах не использовать.
- [x] Обновить field-props.ts и применимые тесты паритета, сверить fields.md и README. Отдельно отметить ограничения поведения до принятия FM-066 и FM-099.

## План

1. В `libs/form-mcp/src/server.spec.ts` рядом с тестом Select и Combobox вызвать `get_field_props` через connectedClient для Address и Schedule. Сначала зафиксировать отсутствие ожидаемых имён в props.
2. Сверить AddressFieldProps из `libs/forms/src/lib/declarative/types/field-types.ts` и ScheduleFieldProps из `form-fields/datetime/field-schedule.tsx` того же каталога declarative. В `libs/form-mcp/src/data/field-props.ts` описать действующие типы и значения по умолчанию. Сверить актуальные результаты FM-066, FM-099 и FM-067 перед описанием ограничений. Новые директивы и изменение полей не входят.
3. Выполнить `nx test @letar/form-mcp -- server.spec.ts field-code-parity.integration.spec.ts`. В ответе каждого поля проверить свой набор параметров без смешения. Примеры собрать на страницах advanced-demo и fields-demo через `nx run form-develop-app:typecheck:tsgo`.

## Журнал

- 2026-12-14 · FM-098 · Список MCP содержит 65 позиций. В отличие от Slug и BankDetails у этих двух ответов нет раздела props или details.

- 2026-12-14 · Red: оба вызова `get_field_props` через connectedClient вернули `props: undefined`, 2 ожидаемых падения. После добавления метаданных целевые тесты сервера и паритета прошли 27/27.

## Итог

- `Address`: provider поля имеет приоритет над provider формы и token DaData. Описаны фильтры locations, порог 3, задержка 300 мс и valueOnly. Строковый режим возвращает текст, структурированный — AddressValue. Ручная правка записывает `{ value: text }` и очищает данные подсказки. До FM-066 (`2a8708c2d`) выбор мог остаться в форме после ручной правки или сброса.
- `Schedule`: описаны видимые дни, названия и подписи, расписание для пустого поля, параметры копирования и время по умолчанию 09:00–18:00. FM-067 (`d942b825c`) локализует подписи и предупреждение. FM-099 (`0147f584d`) ограничивает копирование видимыми вторником–пятницей. Более ранний редактор мог перезаписывать скрытые будни.
- Проверены оба набора props в реальном ответе MCP и имена свойств исходных Chakra-интерфейсов. Полный пакет — 89 passed, интеграция публикации npm штатно пропущена. Точечное форматирование, Nx lint и typecheck:tsgo для Form MCP и песочницы прошли.
- Примеры с локальным вымышленным адресом в `advanced-demo` и видимыми понедельником и вторником в `fields-demo` компилируются. Сверены `fields.md`, оба README MCP и Unreleased. Изменение относится к справке существующих полей Chakra.
