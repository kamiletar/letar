---
id: FM-005
title: "onCreate у Select и Combobox: хвосты в shadcn и async-поиск"
status: done
size: M
area: forms
priority: 4
blocked_by:
  - FM-004
owner: forms-dev
stage: ""
source: libs/forms/PLAN.md Backlog 2026-09-24 «onCreate — паритет Vue и Angular»
created: 2026-10-12
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Chakra и shadcn закрыты (forms 2.17.0). Для Vue и Angular Select `onCreate` вошёл в паритет FM-004. Остаётся в shadcn-скине: async-поиск и подпись текущего значения в Combobox. После реализации: цикл из шести групп и form-mcp (`docs/fields.md`: убрать строку «Скины Vue, Vue-shadcn и Angular пока без `onCreate`», то же в `select.mdx` и `select.ru.mdx` form-docs).

## Приёмка

- [x] Async-поиск и подпись значения в shadcn Combobox
- [x] Строки «пока без onCreate» убраны в `docs/fields.md` и form-docs
- [x] Тесты, версия, CHANGELOG

## План

## Журнал

- 2026-12-14: Сверены реализация и CHANGELOG 0.44.0, демонстрация select-live-demo, loadOptions и loadSelected. Прошли 471 тест shadcn, 84 MCP (отдельный npm smoke отключён), format, lint, typecheck:tsgo. Обновлены fields.md, select.mdx и select.ru.mdx, справка MCP. После FM-004 повторно сверить матрицу и закрыть зависимость.
- 2026-12-14: После FM-004 повторно сверены матрица, loadSelected и loadOptions. React shadcn 477 тестов, MCP 84 и отдельная npm-интеграция.

## Итог

Поиск, подпись по ID и создание проверены. Две локали и подсказки MCP обновлены.
