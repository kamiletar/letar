---
id: AT-043
title: Сделать таблицу соответствия шкал доступной с клавиатуры
status: ready
size: S
area: ux
priority: 2
blocked_by:
  - AT-042
owner: ""
stage: ""
source: docs/ux-audit-2026-12-12.md (AT-029)
created: 2026-12-12
updated: 2026-12-12
---

## Что и зачем

axe отметил scrollable-region-focusable у широкой таблицы соответствий на странице специалиста.

Шаг 13 из 30 по AT-029. Порядок и общие проверки — [в README](/apps/archetest/tasks/README.md#ux-029). Предыдущий шаг — AT-042.

## Приёмка

- [ ] На RU и EN страница не расширяется, раскрывается крайняя колонка, фокус не застревает. axe не находит исходной ошибки.
- [ ] Чтение ячеек не требует мыши в Chromium и WebKit.

## План

Открой в первую очередь файлы ниже. Пути с `apps/` и `libs/` даны от корня, остальные — от `apps/archetest/src/app/[locale]/`.

- `for-professionals/_components/for-professionals-view.tsx`
- новый тест `for-professionals/_components/scale-table.spec.tsx`

1. Найди прокручиваемую обёртку над справочником 27 шкал. Добавь регион с aria-labelledby на уникальный ID видимого заголовка, tabIndex=0, focus-visible и подсказку о прокрутке при переполнении.
2. Оставь семантику заголовков и ячеек. На 390 px пройди Tab, стрелками прокрути сам регион до правой колонки и уйди Tab.

Начни с регрессионной проверки в указанном тесте или добавь соседний spec. После правки повтори на RU и EN. Из корня выполни команду ниже.

```sh
nx test archetest --excludeTaskDependencies --output-style=static -- scale-table
```

После успешной приёмки и закрытия карточки переходи к `AT-044`.

## Журнал

## Итог
