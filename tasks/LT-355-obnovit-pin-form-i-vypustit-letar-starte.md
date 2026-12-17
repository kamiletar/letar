---
id: LT-355
title: Обновить пин форм и выпустить Letar Starter 0.5.6
status: doing
size: M
area: starter
priority: 3
blocked_by: []
owner: domain-auction-sync
stage: ""
source: ""
created: 2026-12-17
updated: 2026-12-17
---

## Что и зачем

Перенести исправления DA-197 из `@letar/forms` 3.2.1 в новые проекты Letar Starter.

## Приёмка

- В новом игровом проекте манифест, lockfile и установка используют `@letar/forms` 3.2.1 и совместимый `@letar/forms-core` 0.33.0.
- `@letar/nx` и `create-letar` 0.5.6 опубликованы в npm под тегом `latest`.
- После публикации `create-letar@latest` создаёт рабочий проект вне монорепозитория с указанными пинами.

## План

- Обновить матрицу совместимости, пакетную проверку и changelog.
- Проверить генерацию из подготовленных npm-архивов и выполнить пробный запуск CI.
- Опубликовать плагин и CLI, затем повторить генерацию из npm.

## Журнал

## Итог
