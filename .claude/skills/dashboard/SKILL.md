---
name: dashboard
description: Воркфлоу разработки dashboard — мониторинг сервера, регистрация в Agent Mail
disable-model-invocation: true
---

# Dashboard - Воркфлоу разработки

## Инициализация

1. ⚠️ **Очередь задач — `apps/dashboard/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/dashboard/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next dashboard`. Вызов с id (`/dashboard DB-003`) — сразу
   `bun scripts/tasks.mjs show DB-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `dashboard-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `dashboard`.

## Действия

Для `DB-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done DB-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** dashboard
**Порт:** 3002
**Описание:** Мониторинг сервера (CPU, RAM, Docker контейнеры)
**Особенности:** PostgreSQL + ZenStack (`schema.zmodel`), метрики сервера — в реальном времени
