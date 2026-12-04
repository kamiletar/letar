---
id: LT-126
title: "Деплой стартера: подготовить образ и изолированный Compose-проект"
status: done
size: M
area: infra
priority: 2
blocked_by:
  - LT-121
owner: codex
stage: ""
source: LT-091
created: 2026-12-04
updated: 2026-12-04
closed: 2026-12-04
---

## Что и зачем

Самостоятельному проекту нужен переносимый Docker-образ. Сохраняем удачное разделение Letar на сборку и выпуск, чтобы VPS запускал готовую версию.

## Приёмка

- [x] Сгенерированный Next.js workspace собирается из своего корня в production образ, запускается Compose без исходников на VPS и отвечает по health endpoint. Образ включает static/public, необходимые shared libs и generated файлы.
- [x] Один и тот же опциональный генератор деплоя добавляет комплект в новый и экспортированный workspace. При конфликте с текущим Dockerfile, Compose или Next config показывает нужные изменения. Повторный запуск сохраняет пользовательские правки.
- [x] Собираются чистое приложение и fixture с workspace-библиотекой. Секреты и реальные .env, Git, dev-артефакты и данные в контекст/слои образа не попадают. Публичные build-time env описаны отдельно от runtime.
- [x] Два различных Compose project name на одном Docker daemon дают отдельные имена сервисов, сети и состояния. Прямой порт при необходимости только loopback. Базы и административные порты не публикуются наружу.
- [x] Существующие локальный запуск и игровой tarball gate проходят. Деплой штатного Letar сохраняет своё поведение.

## План

1. Сверь production Dockerfile/Compose живого публичного Next-приложения из Letar и `.claude/docs/deployment.md`. Используй Next standalone с корректным `outputFileTracingRoot` для workspace. Для совместимого импортированного приложения выдавай проверяемую конфигурацию/поправку, не заменяй его Next config целиком.
2. Добавь опциональный генератор `@letar/nx:deploy` и шаблоны рядом с ним. В клиентском репозитории согласуй `deploy/compose.yaml`, Dockerfile, `deploy/.env.example` и `scripts/deploy/` как общие пути. Следующие задачи расширяют тот же комплект.
3. Проверь `docker compose config` и фактическую сборку и HTTP. Обычный `create-letar` не требует Docker. SSH, HTTPS, backup и миграции имеют отдельные задачи. Справка. [Next standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [имена проектов Compose](https://docs.docker.com/compose/how-tos/project-name/).

## Журнал

## Итог

Проверены linux/amd64-образы чистого и экспортированного проекта, runtime env, HTTP/static/public и раздельные сети и loopback-порты. Игровое приложение из tarball ответило HTTP 200 в dev и production; исправлено ожидание полного HTML при холодном запуске.
