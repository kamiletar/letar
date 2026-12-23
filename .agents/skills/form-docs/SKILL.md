---
name: form-docs
description: Используй этот скилл, когда работаешь над документацией @letar/forms в form-docs, обновляешь руководства и примеры RU/EN, проверяешь исходники песочниц или берёшь задачу из очереди FD.
disable-model-invocation: true
---

# Form Docs - Воркфлоу разработки

## Инициализация

1. ⚠️ **Очередь задач — `apps/form-docs/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/form-docs/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next form-docs`. Вызов с id (`/form-docs FD-003`) — сразу
   `bun scripts/tasks.mjs show FD-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)
2. Прочитай `libs/forms/README.md` для контекста библиотеки

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `form-docs-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `form-docs`.

## Координация (Forms Coordinator)

**Проверяй inbox** на задачи от координатора (topic: `forms-task`):

```
fetch_inbox(project_key: "c-web-letar", agent_name: "form-docs-dev",topic: "forms-task", include_bodies: true)
```

После завершения — **отвечай через reply_message**.

## Действия

Для `FD-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## Примеры из песочниц

При замене встроенных TSX-примеров в MDX прочитай [порядок работы с SkinCodeFile](references/skin-code-file.md). Там описаны проверка источников для каждого стека, сохранение RU/EN якорей и прогон на локальной production-сборке.

## После завершения задачи

`bun scripts/tasks.mjs done FD-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Проект

**Приложение:** form-docs (Next.js, Fumadocs)
**Порт:** 3020
**Сервер:** s2 (185.28.85.195)
**Описание:** Документация библиотеки @letar/forms
