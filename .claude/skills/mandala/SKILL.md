---
name: mandala
description: Воркфлоу разработки галереи мандал mandala — регистрация агента и выбор задачи из плана
disable-model-invocation: true
---

# Mandala - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/mandala/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/mandala/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next mandala`. Вызов с id (`/mandala MN-003`) — сразу
   `bun scripts/tasks.mjs show MN-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `mandala-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `mandala`.

## Действия

Для `MN-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done MN-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** mandala
**Порт:** 3004
**Описание:** Галерея мандал и магазин товаров ручной работы художницы Эльфафеи
