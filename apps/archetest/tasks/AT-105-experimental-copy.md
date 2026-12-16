---
id: AT-105
title: Согласовать подписи при изменении числа экспериментальных шкал
status: blocked
size: S
area: tech-debt
priority: 4
blocked_by:
  - "trigger: изменился состав EXPERIMENTAL_SCALES относительно трёх шкал"
owner: ""
stage: ""
source: AT-089, аудит очереди от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
---

## Что и зачем

`_data/bank-stats.ts` уже вычисляет `EXPERIMENTAL_SCALE_COUNT` из `EXPERIMENTAL_SCALES`. В двух пояснениях страницы специалиста число пока дано словами.

## Приёмка

- [ ] Обе локали показывают согласованные число и перечень, основной профиль использует свой счётчик.

## План

1. Когда состав изменится, найди оба места в `messages/ru.json` и `en.json` по разделу `forProfessionals` и сверь фактический перечень в `_data/personality-types.ts`. Прокинь счётчик в `for-professionals-view.tsx` с корректными формами числа и уточни перечень.
2. Проверь `bank-stats` и `for-professionals-view` на старом и новом количестве с синтетическим набором.

## Журнал

## Итог
