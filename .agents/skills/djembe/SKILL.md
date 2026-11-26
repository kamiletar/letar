---
name: djembe
description: Воркфлоу разработки приватного приложения djembe в монорепозитории Letar.
disable-model-invocation: true
---

# djembe

1. Зарегистрируй сессию Agent Mail как `djembe-dev` по правилам `.claude/rules/agent-mail.md`.
2. Прочитай `apps/djembe/AGENTS.md` и `apps/djembe/tasks/README.md`.
3. Выполни `bun scripts/tasks.mjs next djembe`. При явном ID сначала открой `bun scripts/tasks.mjs show <ID>`.
4. Для правок сайта проверь lint и типы приложения. Для производственного комплекта используй проверку из его README.
5. Фиксируй задачи в очереди приложения, изменения — в его CHANGELOG.
