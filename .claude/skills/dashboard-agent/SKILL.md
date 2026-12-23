---
name: dashboard-agent
description: Воркфлоу разработки dashboard-agent — регистрация в Agent Mail, задачи, деплой через deploy-agent-dev
disable-model-invocation: true
---

# Dashboard Agent - Воркфлоу разработки

## Инициализация

1. Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под фиксированным именем `dashboard-agent-dev`. Область резерва — `apps/dashboard-agent/**`.

2. **Стартуй таймер** `time_start({ app: "dashboard-agent", ... })` — общий шаблон и правила
   переключения/остановки см. `.claude/rules/app-workflow.md` и `.claude/rules/time-tracking.md`.

3. ⚠️ **Очередь задач — `apps/dashboard-agent/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/dashboard-agent/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next dashboard-agent`. Вызов с id (`/dashboard-agent DG-003`) — сразу
   `bun scripts/tasks.mjs show DG-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

4. Проверь inbox — могут быть входящие задачи от других агентов:

```
fetch_inbox(
  project_key: "c-web-letar",
  agent_name: "dashboard-agent-dev",
  include_bodies: true
)
```

## Действия

Для `DG-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## После завершения задачи

1. `bun scripts/tasks.mjs done DG-NNN --summary "…"` — итог и детали живут в файле задачи
2. Обнови `CHANGELOG.md` — добавь запись об изменениях
3. Обнови `package.json` — увеличь версию (semver)

## Деплой

⛔ **ЗАПРЕЩЕНО деплоить самостоятельно** — ни SSH, ни `deploy-affected.sh`, ни `docker compose`.
Даже если пользователь скажет «деплой» — отправь запрос deploy-agent-dev через Agent Mail с
`subject: "deploy-request: dashboard-agent"`.

Шаблон вызова и что делать, если deploy-agent-dev молчит 10 минут — `.claude/rules/deploy-coordination.md`.

## Проект

**Приложение:** dashboard-agent (Node.js, Fastify)
**Сервер:** production на s2. Сверь [режим деплоя](/.claude/docs/deployment.md). К прежнему s1 не подключайся.
**Описание:** Лёгкий агент мониторинга — сбор метрик системы, Docker контейнеров, PostgreSQL
**Особенности:** Без UI, фоновый сервис. Данные отправляет в dashboard (тот же сервер)
