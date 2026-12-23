---
name: domwellbes
description: Воркфлоу разработки domwellbes — приватный submodule, учёт времени, требования 152-ФЗ
disable-model-invocation: true
---

# DomWellbes - Воркфлоу разработки

Структура блоков старта — [шаблон](/.claude/docs/tasks-per-file.md#шаблон-блока-старта-для-скилла); ниже только то, что относится к этому приложению.

## Инициализация

1. Сразу запусти таймер Domwellbes по разделу «Учёт времени».
2. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
3. ⚠️ **Очередь задач — `apps/domwellbes/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/domwellbes/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next domwellbes`. Вызов с id (`/domwellbes DW-012`) — сразу
   `bun scripts/tasks.mjs show DW-012`. `PLAN_INDEX.md`, `PLAN.md` и остальные `PLAN*.md`
   **заморожены** и остаются справкой: целиком их не читать, открывать только раздел из поля
   `source` выбранной задачи (`grep -n` и `Read` с `offset`). Перед работой в области —
   `PLAN_SHOP.md §0` и `§0.5`, если задача про магазин

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `domwellbes-dev`.

## Действия

Для `DW-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

`bun scripts/tasks.mjs done DW-NNN --summary "…"`, дальше общий чек-лист —
`.claude/rules/app-workflow.md` (версия, CHANGELOG, `time_stage_close` по полю `stage`).

## Деплой

Самостоятельный деплой запрещён. См. [порядок передачи](/.claude/docs/project-session.md#деплой).

## Работа с submodule

Для `apps/domwellbes` (ветка `main`) соблюдай [порядок работы с подмодулем](/.claude/docs/project-session.md#подмодули).

## 152-ФЗ

Для обратной связи используй `@letar/consent` и `/privacy`. Оператор указан в `apps/domwellbes/AGENTS.md`.
Перед запуском пройди [проверку согласий](/.claude/docs/personal-data.md).

## Учёт времени

Почасовой проект `domwellbes`. Сразу запусти таймер и веди этапы по [общим правилам](/.claude/docs/project-session.md#старт).

## Проект

**Приложение:** domwellbes
**Порт:** 3025
**Домен prod:** <домен domwellbes>
**Домен dev:** domwellbes.letar.best
**Сервер:** s2 (185.28.85.195)
**Submodule:** kamiletar/letar-private-domwellbes
**Описание:** см. `apps/domwellbes/AGENTS.md`
