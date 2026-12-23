---
name: driving-school
description: Воркфлоу разработки driving-school — автошкола, эталон документации приложений
disable-model-invocation: true
---

# Driving School - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/driving-school.md` для специфичных правил
2. ⚠️ **Очередь задач — `apps/driving-school/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/driving-school/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next driving-school`. Вызов с id (`/driving-school DS-003`) — сразу
   `bun scripts/tasks.mjs show DS-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `driving-school-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `driving-school`.

## Действия

Для `DS-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done DS-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** driving-school
**Порт:** 3003
**Описание:** Автошкола — управление учениками, уроками и финансами
**Правила:** `.claude/rules/driving-school.md`
**Эталон документации:** Используй как образец для других приложений
