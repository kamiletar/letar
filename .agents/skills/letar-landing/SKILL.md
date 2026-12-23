---
name: letar-landing
description: Воркфлоу разработки лендинга letar-landing — регистрация агента и выбор задачи из плана
disable-model-invocation: true
---

# Letar Landing - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/letar-landing/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/letar-landing/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next letar-landing`. Вызов с id (`/letar-landing LL-003`) — сразу
   `bun scripts/tasks.mjs show LL-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `letar-landing-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `letar-landing`.

## Действия

Для `LL-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done LL-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** letar-landing
**Порт:** 3015
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Описание:** Лендинг платформы Letar
