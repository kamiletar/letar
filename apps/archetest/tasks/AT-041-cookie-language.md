---
id: AT-041
title: Перевести весь баннер cookie и настройки на язык страницы
status: ready
size: S
area: ux
priority: 2
blocked_by:
  - AT-034
owner: ""
stage: ""
source: docs/ux-audit-2026-12-12.md (AT-029)
created: 2026-12-12
updated: 2026-12-12
---

## Что и зачем

На /en виден русский баннер. Все нужные подписи уже можно передать в общий компонент.

Шаг 11 из 30 по AT-029. Порядок и общие проверки — [в README](/apps/archetest/tasks/README.md#ux-029). Предыдущий шаг — AT-034.

## Приёмка

- [ ] На /en и /en/for-professionals нет русских фрагментов в обеих панелях, политика открывает /en/privacy. В RU адрес /privacy.
- [ ] Переключение языка не меняет согласие.

## План

Открой в первую очередь файлы ниже. Пути с `apps/` и `libs/` даны от корня, остальные — от `apps/archetest/src/app/[locale]/`.

- `_components/cookie-consent.tsx`
- `_components/cookie-settings-button.tsx`
- `libs/ui/src/lib/cookie-banner.tsx` (только чтение)
- `_components/prop-free-locale-i18n.spec.tsx`

1. Покрой обе локали в компонентном тесте с открытием настроек. Добавь переводы для messageText, privacyLinkText, customizeButtonText, acceptAllButtonText, necessaryLabel, necessaryHint, analyticsLabel, marketingLabel, saveChoiceButtonText.
2. Передай их через useTranslations в существующий CookieBanner. Сохрани getPathname, appKey, состояние согласия, SSR и скрытие при печати.

Начни с регрессионной проверки в указанном тесте или добавь соседний spec. После правки повтори на RU и EN. Из корня выполни команду ниже.

```sh
nx test archetest --excludeTaskDependencies --output-style=static -- prop-free-locale-i18n
```

После успешной приёмки и закрытия карточки переходи к `AT-042`.

## Журнал

## Итог
