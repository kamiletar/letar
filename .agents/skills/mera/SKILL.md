---
name: mera
description: Воркфлоу разработки сайта мебельной мастерской «Мера», портфолио и бриф.
disable-model-invocation: true
---

# Мера

1. Прочитай `.claude/rules/nextjs-apps.md` и `apps/mera/README.md`.
2. Зарегистрируйся в Agent Mail и изучи очередь `bun scripts/tasks.mjs next mera`.
3. Завершённую задачу отметь через `bun scripts/tasks.mjs done <ID> --summary "…"`. Обнови CHANGELOG и версию приложения.

Приложение `mera` находится в `apps/mera`. Порт разработки — 3131. Данные проектов хранятся в коде. Подготовка брифа выполняется в браузере.

Деплой координирует `deploy-agent-dev`. Перед первым деплоем используй `infra-deploy`.
