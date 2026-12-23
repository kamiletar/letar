---
name: form-example
disable-model-invocation: true
description: Используй этот скилл, когда работаешь с витриной form-example для @letar/forms, проверяешь каталог all-fields и маскирование данных, разбираешь ошибку Playwright при переходе между шагами или выясняешь, почему результаты next dev и локальной production-сборки расходятся.
---

# Form Example - Воркфлоу разработки

## Инициализация

1. ⚠️ **Очередь задач — `apps/form-example/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/form-example/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next form-example`. Вызов с id (`/form-example FX-003`) — сразу
   `bun scripts/tasks.mjs show FX-003`. `PLAN.md`, `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)
2. Прочитай `libs/forms/README.md` для контекста библиотеки

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `form-example-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `form-example`.

## Координация (Forms Coordinator)

**Проверяй inbox** на задачи от координатора (topic: `forms-task`):

```
fetch_inbox(project_key: "c-web-letar", agent_name: "form-example-dev",topic: "forms-task", include_bodies: true)
```

После завершения — **отвечай через reply_message**.

## Действия

Для `FX-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## Проверки витрины

При изменении каталога, сбое multi-step или расхождении dev и production прочитай
[порядок проверки](references/playwright.md) до запуска Playwright. В отчёте разделяй режимы,
указывай источник результатов и браузеры. Для приёмки текущей версии нужны её собственные результаты.

## Типичные ошибки и подводные камни

- Для FX-012 и FX-013 проверь локатор в обоих режимах по [порядку запуска Playwright](/.claude/docs/browser-verification.md#запуск-playwright) и [сценарию витрины](references/playwright.md).

## После завершения задачи

`bun scripts/tasks.mjs done FX-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** form-example (Next.js, PostgreSQL)
**Порт (dev):** 3027 (`.env`, добавлен 2026-09-04 — раньше .env не было вовсе, а документированный
3022 коллидировал с synth при одновременном `nx dev`)
**Порт (production, за Traefik):** 3022 — не связан с dev-портом, задаётся отдельно в
`docker-compose.production.yml`/`.env.docker`, менять не нужно
**Сервер:** s2 (185.28.85.195)
**БД:** PostgreSQL + ZenStack
**Описание:** Full-stack витрина @letar/forms — 16 интерактивных примеров
