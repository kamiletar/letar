---
name: dsperevod
description: Воркфлоу разработки dsperevod — регистрация в Agent Mail, требования 152-ФЗ к формам согласия
disable-model-invocation: true
---

# DS Perevod - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/dsperevod/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/dsperevod/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next dsperevod`. Вызов с id (`/dsperevod DP-003`) — сразу
   `bun scripts/tasks.mjs show DP-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `dsperevod-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `dsperevod`.

## Действия

Для `DP-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done DP-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## 152-ФЗ

Для форм с персональными данными проверь `recordConsent()` из `src/lib/consent.ts` и `/privacy/`
по [чек-листу согласий](/.claude/docs/personal-data.md).

## Проект

**Приложение:** dsperevod
**Порт:** 3019
**Домен:** dsperevod.letar.best
**Сервер:** s2 (185.28.85.195)
**Auth:** Better Auth (email/password)
**БД:** PostgreSQL + ZenStack
**Submodule:** kamiletar/letar-private-dsperevod
**Описание:** см. `apps/dsperevod/AGENTS.md`
