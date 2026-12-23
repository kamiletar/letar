---
name: umami
description: Воркфлоу разработки self-hosted аналитики umami для всех проектов Letar
disable-model-invocation: true
---

# Umami - Воркфлоу разработки

## Инициализация

1. ⚠️ **Очередь задач — `apps/umami/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/umami/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next umami`. Вызов с id (`/umami UM-003`) — сразу
   `bun scripts/tasks.mjs show UM-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `umami-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `umami`.

## Действия

Для `UM-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done UM-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** umami
**Порт (внутри контейнера):** 3000 (Traefik форвардит `umami-app:3000`)
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Описание:** Self-hosted аналитика для всех проектов Letar
**Особенности:** Docker-based (вендорский образ, без своего dev-порта), stats.letar.best
