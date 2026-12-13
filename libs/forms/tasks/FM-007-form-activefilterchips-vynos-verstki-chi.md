---
id: FM-007
title: "Form.ActiveFilterChips: вынос вёрстки чипов активных фильтров"
status: idea
size: ""
area: forms
priority: 4
blocked_by: []
owner: ""
stage: ""
source: libs/forms/PLAN.md «Form.ActiveFilterChips»
created: 2026-10-12
updated: 2026-12-14
---

## Что и зачем

Вёрстка чипов (~40 строк на `Tag.Root` и `Button`) живёт в демо. Решение 2026-09-05: не выносить, пока нет второго реального потребителя, иначе API угадывается вслепую. Данные-контракт уже есть: `getActiveUrlSyncFields`. Брать, когда второй потребитель появится: согласовать с `useFormUrlSync` и `useActiveFiltersCount`.

## Приёмка

- [ ] Появился второй реальный потребитель
- [ ] Компонент согласован по именованию с соседними хуками

## План

## Журнал

- 2026-12-14: Поиск использования getActiveUrlSyncFields в приложениях нашёл только filters-state-demo. Второй независимый потребитель отсутствует. Сохранить идею до появления сценария.

## Итог
