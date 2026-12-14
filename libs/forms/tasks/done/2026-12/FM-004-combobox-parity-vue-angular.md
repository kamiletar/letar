---
id: FM-004
title: "Паритет Select/Combobox в forms-vue, forms-vue-shadcn, forms-angular: этап 4 (Combobox)"
status: done
size: L
area: forms
priority: 2
blocked_by: []
owner: forms-dev
stage: ""
source: libs/forms/PLAN.md Backlog 2026-09-27 «Паритет Select/Combobox», этап 4
created: 2026-10-12
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Приоритет поднят владельцем: публикация в npm требует полного паритета. Select (этап 3) закрыт во всех трёх пакетах. Combobox: `forms-vue-shadcn` готов частично (4a–4d: рендер, `loadOptions`, `onCreate`/`onUpdate`/`pending`, `dependsOn`, версия 0.24.0), в `forms-vue` и `forms-angular` нет клавиатурной навигации и позиционирования. План согласован координатором: 12 подэтапов 4a–4l, порядок `forms-vue-shadcn` → `forms-vue` → `forms-angular`, потребителей Combobox на Vue и Angular в монорепо пока нет. Перед стартом сверить с `git log -- libs/forms-vue-shadcn` и `CHANGELOG` пакетов, как далеко ушли. Резать на задачи по пакетам при старте.

## Приёмка

- [x] `Field.Combobox` в трёх пакетах: `renderOption`, `loadOptions`/`loadSelected`, `onCreate`/`onUpdate`/`pending`, `dependsOn`, клавиатура и позиционирование
- [x] Тесты по каждому пакету, версии, CHANGELOG
- [x] Документация `docs/fields.md` и form-docs обновлены, матрица паритета верна

## План

Последовательность интеграции по пакетам — FM-047 (Vue + shadcn), FM-048 (Vue), FM-049 (Angular).
Общая проверка и матрица находятся в этой карточке.

## Журнал

- 2026-12-14: В истории и CHANGELOG 0.24.0 Vue-shadcn подтверждены этапы 4a–4d. Vue 0.25.1 имел загрузчики, Angular 0.5.1 — базовый компонент. Разделено на FM-047–049. Порядок интеграции зафиксирован. По условиям выпуска планируемые версии только в Unreleased.
- 2026-12-14: Vue-shadcn 198, Vue 216 и Angular 190 тестов. Подтверждены клавиатура и геометрия в Chromium. Целевые версии 0.25.2, 0.26.0 и 0.6.0 указаны в CHANGELOG. До штатного typecheck Angular и синхронизации версий приёмка остаётся открытой.
- 2026-12-14: fe8350524. Tiptap 3.35.2, штатная проверка типов Angular прошла. Vue + shadcn 0.26.0 (204 теста), Vue 0.26.0 (222), Angular 0.6.0 (196). У первого скина minor вместо patch с учётом новых полей.

## Итог

Проверены три реализации Combobox, клавиатура и геометрия, версии и матрица.
