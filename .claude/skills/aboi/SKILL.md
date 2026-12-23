---
name: aboi
description: Воркфлоу разработки aboi — регистрация в Agent Mail, 152-ФЗ, тестирование, деплой
disable-model-invocation: true
---

# aboi - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` — общие правила Next.js
2. Прочитай `.claude/rules/database.md` — workflow ZenStack + Prisma + миграции
3. Прочитай `.claude/rules/security.md` — валидация, ZenStack policies, secrets
4. ⚠️ **Очередь задач — `apps/aboi/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/aboi/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next aboi`. Вызов с id (`/aboi AB-003`) — сразу
   `bun scripts/tasks.mjs show AB-003`. `PLAN.md`, `PLAN_COMPLETED.md`, `PLAN_TESTING.md`
   **заморожены** и остаются справкой: целиком их не читать (500 КБ и больше), открывать только
   раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`).
   `CHANGELOG.md` целиком не читать: нужная запись ищется `grep`
5. Прочитай артефакты концепции (если работаешь по UX/копирайту; `.claude/artifacts/` вне git — читай, только если файлы есть локально):
   - `.claude/artifacts/aboi-requirements.md`
   - `.claude/artifacts/aboi-landing-concept.md`
   - `.claude/artifacts/aboi-plan-research.md` (best practices)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `aboi-dev`.

При изменениях в `libs/**` — резервируй конкретные пути и уведомляй владельцев через `send_message`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `aboi`.

## Действия

Для `AB-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка). В план включи критерии приёмки.

- Перед массивными правками — согласуй scope с пользователем

## Юридические запреты

⛔ Запрещены формулировки на сайте, в письмах, в meta-тегах:
**«лечит», «терапия», «реабилитация», «одобрено врачами», «клинически доказано».**

Используй: «декор», «настроение», «осмысленный интерьер», «эстетика».
ФЗ «О рекламе» ст. 24 — иначе ФАС.

## После завершения задачи

`bun scripts/tasks.mjs done AB-NNN --summary "…"`, дальше общий чек-лист —
`.claude/rules/app-workflow.md`. Дополнительно для aboi:

- Прогнать `nx test aboi` (помимо format/lint/typecheck)
- Запусти `preview_start aboi` и визуально проверь изменения, если они UI-наблюдаемы

## 152-ФЗ

Для заказа и обратной связи проверь имя, телефон, адрес доставки, `@letar/consent` и `/privacy`
по [чек-листу согласий](/.claude/docs/personal-data.md). Реквизиты оператора — в `.claude/private/COMPLIANCE.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** aboi
**Порт:** 3018
**Домен (production):** <домен aboi> (условия включения — `apps/aboi/AGENTS.md`)
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Заказчик:** владелец приложения (реквизиты — в приватных доках)
**Описание:** см. `apps/aboi/AGENTS.md`

## Стек

Next.js 16 + React 19 + Chakra UI v3 + PostgreSQL + Prisma + ZenStack v3 + Better Auth (через Ключницу OIDC) + next-intl + Vitest + Playwright.

## Связанные skills

- `/zenstack-helper` — schema.zmodel, миграции, политики
- `/better-auth` — конфиг auth, OIDC, защита роутов
- `/form-pipeline` — формы через @letar/forms
- `/chakra-theming` — токены и dark mode
- `/ecommerce-patterns` — корзина, заказы, платежи (общие паттерны магазинов, `.claude/docs/ecommerce-cart-orders.md`)
