---
name: all
description: Используй этот навык при вызове $all, упоминании задачи ALL-NNN или явной просьбе работать над приложением apps/all.
disable-model-invocation: true
---

# Приложение all

1. Выполни [старт сессии](/.claude/docs/project-session.md#старт). Для внутренней работы в монорепозитории веди время в `letar`. Для Agent Mail проверь владельца и резервы по [правилам](/.claude/rules/agent-mail.md).
2. Убедись, что приватный подмодуль `apps/all` подключён. Перед выбором задачи и правками прочитай `apps/all/.claude-skill/references/entry.md` и `apps/all/tasks/README.md`. Если доступа нет, сообщи об этом.
3. Для конкретного номера выполни `bun scripts/tasks.mjs show ALL-NNN`, для очереди — `bun scripts/tasks.mjs next all`. Соблюдай [правила приложения](/.claude/rules/app-workflow.md).
4. Выполни [проверки проекта](/.claude/docs/project-session.md#проверки-и-коммит). Изменения приложения фиксируй в подмодуле. В корне обновляй ссылку только после подтверждения доступности коммита на приватном сервере. Отправку изменений и деплой согласуй отдельно.
