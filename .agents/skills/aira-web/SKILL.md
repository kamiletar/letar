---
name: aira-web
description: Воркфлоу разработки Aira Web — сайт с релизами пост-квантового мессенджера Aira
disable-model-invocation: true
---

# Aira Web - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/aira-web/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/aira-web/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next aira-web`. Вызов с id (`/aira-web AW-003`) — сразу
   `bun scripts/tasks.mjs show AW-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `aira-web-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `aira-web`.

## Действия

Для `AW-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done AW-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** aira-web
**Порт:** 3017
**Домен prod:** aira.letar.best
**Описание:** Сайт с релизами Aira — пост-квантового P2P мессенджера. Источники данных: GitHub
Releases API (`aira-messenger/aira`) и MDX-файлы для кастомных страниц контента.
