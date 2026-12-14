---
id: SD-046
title: Синхронизировать исходники документации в main с опубликованной 0.5.0
status: done
size: M
area: docs
priority: 1
blocked_by: []
owner: starter-docs-dev-habr
stage: Хабр
source: SD-042
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

В main в _content.ts — два архива 0.3.1 и семь уроков. В публичной версии 0.5.0 — npm, Codex и десять уроков. Нужна воспроизводимая локальная основа.

Точка входа — apps/starter-docs/src/app, README.md, PLAN_TESTING.md, next.config.mjs. Эталон дерева приложения — f7b291e67, выпуск 79e9e3729.

## Приёмка

- [ ] nx test starter-docs и nx build starter-docs. На localhost:3130 проверить /, /docs, /docs/quickstart, /docs/quickstart.md и /llms.txt. Есть ручной вход и Codex, десять исходных руководств, нет требования .tgz. Сверить git diff по области.

## План

1. Запусти git diff HEAD f7b291e67 -- apps/starter-docs/src apps/starter-docs/README.md apps/starter-docs/PLAN_TESTING.md. Сверь изменения после аудита. Воспроизведи расхождение тестом content.spec.ts про npm.
2. Перенеси только недостающие исходники сайта, маршруты Markdown, тесты и нужные настройки, актуализируй README и план проверки. Сохрани поздние изменения. Не объединяй ветку целиком, не переноси tasks, окружение, Docker, номера пакетов из ветки и файлы выпуска.
3. Сопоставь npm view create-letar dist-tags и npm view @letar/nx dist-tags. Используй общий подтверждённый latest. Расхождение тегов зафиксируй, не подставляй next.

## Журнал

- 2026-12-14: 14.12.2026. В main тест точной npm-команды упал на имеющихся .tgz. Перенесены исходники из f7b291e67, совпадающие с 79e9e3729. Блоки VPS и передачи сохранены; задачи релизной копии и файлы деплоя не переносились. npm обоих пакетов: latest 0.5.0, next 0.5.3. Публичные /, быстрый старт HTML и Markdown, игра, обновление и llms.txt вернули 200. Nx format, lint, typecheck:tsgo, test, build прошли. HTTP на localhost:3130: 200 на всех пяти маршрутах приёмки; HTML и Markdown содержат npm и Codex, llms.txt перечисляет 10 HTML-руководств. git diff --check чист.

## Итог

Исходники сайта синхронизированы с опубликованным стабильным быстрым стартом 0.5.0. Проверены сборка, пять локальных маршрутов и 10 руководств.
