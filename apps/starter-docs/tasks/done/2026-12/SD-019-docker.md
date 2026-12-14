---
id: SD-019
title: Подготовить Docker для игровой библиотеки на трёх ОС
status: done
size: S
area: docs
priority: 1
blocked_by:
  - SD-010
owner: starter-docs-dev-habr
stage: Хабр
source: SD-009
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Игровая инструкция просит запустить Docker с Compose без пути установки и различия между клиентом и движком.

Точка входа — docs/[slug]/page.tsx → Games, новый _components/docker-setup.tsx, games-root/README.md.template в libs/nx-starter/src/generators/preset/files.

## Приёмка

- [ ] На /docs/game-example#docker явно доступны три ОС. Проверить чтением три исхода — команда отсутствует, движок остановлен, движок готов. Простой старт по-прежнему обходится без Docker.

## План

1. Добавь #docker и ссылку к #prepare быстрого старта. Для Windows укажи Docker Desktop и требования WSL 2, для Mac выбор чипа, для Linux Docker Engine по дистрибутиву и Compose plugin. Ссылки на официальные инструкции есть в отчёте SD-009.
2. Покажи docker compose version и docker info раздельно. Если первая проверка проходит, а вторая нет, проверить запуск и права пользователя. Не предлагай открывать сокет всем или публиковать вывод целиком.
3. Объясни, что PostgreSQL стартует в контейнере и интернет нужен для первого образа. Дай возврат к простому проекту при отсутствии прав.

## Журнал

- 2026-12-14: Chromium 360×800: #docker содержит варианты трёх ОС, команды по отдельности и три исхода проверки. На хосте Compose v5.8.1, Docker Engine 29.10.1. Простой старт остаётся доступен без Docker.

## Итог

Добавлена подготовка Docker, проверка Compose и доступа к движку.
