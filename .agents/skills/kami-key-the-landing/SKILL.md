---
name: kami-key-the-landing
description: Воркфлоу разработки лендинга kami-key-the-landing — регистрация агента и выбор задачи из плана
disable-model-invocation: true
---

# Kami Key The Landing - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/kami-key-the-landing/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/kami-key-the-landing/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next kami-key-the-landing`. Вызов с id (`/kami-key-the-landing KL-003`) — сразу
   `bun scripts/tasks.mjs show KL-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `kami-key-the-landing-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `kami-key-the-landing`.

## Действия

Для `KL-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done KL-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** kami-key-the-landing
**Порт:** 3011
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Описание:** Лендинг утилиты Kami Key The (типографские символы через AltGr)
