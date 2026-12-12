---
name: kami
description: Используй этот скилл, когда пользователь вызывает $kami, указывает задачу KM-NNN или просит работать над личным сайтом Kami, его публичными страницами, блогом, админкой или очередью задач.
disable-model-invocation: true
---

# Kami - Воркфлоу разработки

## Инициализация

1. Прочитай `.claude/rules/nextjs-apps.md` для общих правил Next.js
2. ⚠️ **Очередь задач — `apps/kami/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/kami/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next kami`. Вызов с id (`/kami KM-003`) — сразу
   `bun scripts/tasks.mjs show KM-003`. `PLAN.md`, `PLAN_COMPLETED.md` и `PLAN_TESTING.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Фиксированное имя агента: `kami-dev`. Общий шаблон вызова `macro_start_session` —
см. `.claude/rules/app-workflow.md`.

## Учёт времени

Сразу стартуй таймер `time_start({ app: "kami", ... })` — общий шаблон и правила
переключения/остановки см. `.claude/rules/app-workflow.md` и `.claude/rules/time-tracking.md`.

## Действия

После изучения документации:

- Выбери задачу из «можно брать», `start KM-NNN --owner kami-dev`
- План работы запиши в раздел «План» файла задачи и предложи его
- Находку вне задачи заводи через `tasks new kami …`, не абзацем в плане

## После завершения задачи

`bun scripts/tasks.mjs done KM-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Детали приложения

Репозиторий приложения приватный (submodule). Открывай справку под свою задачу.

- `apps/kami/.claude-skill/references/public-entry.md` — перед правкой главной, меню и анимации.
- `apps/kami/.claude-skill/references/blog-performance.md` — при жалобе на скорость блога,
  изменении загрузки ленты или запуске `05-blog`.
- `apps/kami/.claude-skill/evals/evals.json` — при проверке изменений самого навыка.

## Деплой

Запрещено деплоить самостоятельно — см. `.claude/rules/app-workflow.md`.

## Проект

**Приложение:** kami
**Порт:** 3005
**Описание:** Личный сайт Kami с блогом, контактами и авторской админкой
