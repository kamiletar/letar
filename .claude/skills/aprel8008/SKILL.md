---
name: aprel8008
description: Воркфлоу разработки приложения aprel8008
disable-model-invocation: true
---

# aprel8008 - Воркфлоу разработки

## Инициализация

1. ⚠️ **Очередь задач — `apps/aprel8008/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/aprel8008/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next aprel8008`. Вызов с id (`/aprel8008 AP-003`) — сразу
   `bun scripts/tasks.mjs show AP-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются
   справкой: целиком их не читать, открывать только раздел из поля `source` выбранной задачи

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `aprel8008-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `aprel8008`.

## Действия

Для `AP-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done AP-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** aprel8008
**Порт:** 3023
**Домен prod:** <домен aprel8008>
**Сервер:** s2 (185.28.85.195)
