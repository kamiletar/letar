---
id: AT-042
title: Дать выбор только необходимых cookie на первом уровне
status: ready
size: S
area: ux
priority: 2
blocked_by:
  - AT-041
owner: ""
stage: ""
source: docs/ux-audit-2026-12-12.md (AT-029)
created: 2026-12-12
updated: 2026-12-12
---

## Что и зачем

Для отключения необязательных cookie сейчас нужно раскрыть настройки. Добавь явный выбор, не меняя другие приложения.

Шаг 12 из 30 по AT-029. Порядок и общие проверки — [в README](/apps/archetest/tasks/README.md#ux-029). Предыдущий шаг — AT-041.

## Приёмка

- [ ] Без нового пропа библиотечный тест видит прежнее поведение. При выборе необязательные остаются выключенными и после F5, повторное открытие их отражает.
- [ ] Запусти также nx test @letar/ui --excludeTaskDependencies --output-style=static -- cookie-banner и проверки обоих проектов.

## План

Открой в первую очередь файлы ниже. Пути с `apps/` и `libs/` даны от корня, остальные — от `apps/archetest/src/app/[locale]/`.

- `libs/ui/src/lib/cookie-banner.tsx` и `libs/ui/src/lib/cookie-banner.spec.tsx`
- `_components/cookie-consent.tsx`
- `_components/prop-free-locale-i18n.spec.tsx`

1. Добавь необязательный necessaryOnlyButtonText. Рендери кнопку только при переданной подписи. Используй имеющийся persist с обязательной категорией и явными false для обеих опциональных, действующей версией и временем. Проверь повторное открытие и событие.
2. Только в Archetest передай «Только необходимые» / «Necessary only». Разреши перенос кнопок на 320 px и проверь отступ AT-032. Не меняй умолчания, API логирования или ранее сохранённое согласие.

Начни с регрессионной проверки в указанном тесте или добавь соседний spec. После правки повтори на RU и EN. Из корня выполни команду ниже.

```sh
nx test archetest --excludeTaskDependencies --output-style=static -- prop-free-locale-i18n
```

После успешной приёмки и закрытия карточки переходи к `AT-043`.

## Журнал

## Итог
