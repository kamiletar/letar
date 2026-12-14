---
id: SD-045
title: Проверить подготовку game-library к выпуску в режиме dry-run
status: done
size: M
area: docs
priority: 1
blocked_by:
  - SD-046
owner: starter-docs-dev-habr
stage: Хабр
source: SD-042
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

В 0.5.0 генератор для web проходит в my-app. В my-games нет web. С game-library проверка упирается в существующую функцию next.config.mjs.

Точка входа — _components/vps-guide.tsx → VpsGuide. В новом временном my-games: apps/game-library/next.config.mjs, package.json, README пакета @letar/nx.

## Приёмка

- [ ] Для обоих профилей генератор выдаёт план, без записи в dry-run. Для игры после локальной генерации есть файл standalone и проходит bun run build. Если не вышло, укажи шаг отказа в журнале, не объявляй публикацию готовой.

## План

1. Создай оба проекта по командам стабильного сайта в отдельных пустых папках. Выполни bun run nx g @letar/nx:deploy --project=web --dry-run в каждом. В играх повтори с --project=game-library и запиши точное сообщение.
2. Только в копии примера подключи standaloneConfig из ../../deploy/next-standalone.mjs в возвращаемый объект configure(phase). Сохрани загрузку env, agentRules и transpilePackages. Для установки параметров сначала выполни bun run setup:games с Docker в изолированной среде. Повтори dry-run. В одноразовой копии проверь локальную генерацию и сборку без запуска deploy, чтобы исключить импорт отсутствующего файла.
3. В руководстве отдели команды для web и game-library, покажи проверенный фрагмент и ограничения PostgreSQL. Не меняй генератор или шаблоны, не подключайся к серверу.

## Журнал

- 2026-12-14: 0.5.0: web dry-run прошёл в my-app; в my-games web не найден. Для game-library генератор сначала остановился на next.config.mjs, затем на конфликте compose.yaml. В одноразовой копии сохранены configure и локальный Compose в compose.local.yaml, db:up/db:down используют -f. С PostgreSQL прошли dry-run, генерация, проверка deploy/next-standalone.mjs и bun run build. Dry-run не записал файл. Реальный выпуск и DNS не выполнялись.

## Итог

Подготовка обоих профилей проверена локально; в руководстве есть рабочий фрагмент для библиотеки.
