---
name: animatrona-landing
description: Воркфлоу разработки лендинга десктоп-приложения Animatrona
disable-model-invocation: true
---

# Animatrona Landing - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/animatrona-landing/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/animatrona-landing/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next animatrona-landing`. Вызов с id (`/animatrona-landing AL-003`) — сразу
   `bun scripts/tasks.mjs show AL-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `animatrona-landing-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `animatrona-landing`.

## Действия

Для `AL-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done AL-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** animatrona-landing
**Порт:** 3008
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Описание:** Лендинг десктоп-приложения Animatrona (IPFS аниме-стриминг)
