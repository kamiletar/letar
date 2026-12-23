---
name: svoichuzhie
description: Воркфлоу разработки svoichuzhie — регистрация в Agent Mail, 152-ФЗ, учёт времени по клиенту
disable-model-invocation: true
---

# svoichuzhie - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/svoichuzhie/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/svoichuzhie/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next svoichuzhie`. Вызов с id (`/svoichuzhie SV-003`) — сразу
   `bun scripts/tasks.mjs show SV-003`. `PLAN*.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `svoichuzhie-dev`.

## Действия

Для `SV-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done SV-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Работа с submodule

Для `apps/svoichuzhie` (ветка `main`) соблюдай [порядок работы с подмодулем](/.claude/docs/project-session.md#подмодули).

## 152-ФЗ

Сверь `apps/svoichuzhie/AGENTS.md`, подключение `@letar/consent`, `/privacy` и [чек-лист согласий](/.claude/docs/personal-data.md).

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Учёт времени

Почасовой проект `svoichuzhie`. Сразу запусти таймер и веди этапы по [общим правилам](/.claude/docs/project-session.md#старт).

## Проект

**Приложение:** svoichuzhie
**Порт:** 3021
**Домен prod:** <домен svoichuzhie>
**Домен dev:** svoichuzhie.letar.best
**Сервер:** s2 (185.28.85.195)
**Submodule:** kamiletar/letar-private-svoichuzhie
**БД:** PostgreSQL + ZenStack
**Auth:** Better Auth (email/password + email verification)
**Описание:** см. `apps/svoichuzhie/AGENTS.md`
