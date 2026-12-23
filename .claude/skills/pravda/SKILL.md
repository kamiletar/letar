---
name: pravda
description: Воркфлоу разработки приложения pravda — регистрация агента и выбор задачи из плана
disable-model-invocation: true
---

# Pravda - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/pravda/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/pravda/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next pravda`. Вызов с id (`/pravda PV-003`) — сразу
   `bun scripts/tasks.mjs show PV-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `pravda-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `pravda`.

## Действия

Для `PV-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done PV-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** pravda
**Порт:** 3007
**Домен:** pravda.letar.best
**Сервер:** s2 (185.28.85.195)
**Описание:** Читалка сборника кодексов, уставов и регламентов (конституция, кодексы, уставы,
историко-стилизованные разделы — ordeals, дуэльный кодекс, вече) с оглавлением, поиском и
закладками
