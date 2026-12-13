---
id: LT-244
title: Сверить 16 библиотек LT-010 с реестром выпуска и npm
status: ready
size: M
area: repo-audit
priority: 2
blocked_by: []
owner: ""
stage: ""
source: Аудит Letar 2026-12-13
created: 2026-12-13
updated: 2026-12-13
---

## Что и зачем

LT-010 разрешает историческую beta-волну. В списке на 30 сентября 16 библиотек, из них только три совпали с действующим набором CI при аудите.

## Приёмка

- [ ] Все 16 строк учтены ровно раз. Таймаут и 403 означают неизвестный статус. Уже опубликованную версию не выпускать повторно. Без npm publish, изменений тегов, workflow и push.

## План

1. Выпиши 16 каталогов из раздела «Волна 1» в `.claude/docs/npm-publish-from-monorepo.md`. Проверь имена, версии, peerDependencies и publishConfig по package.json и package.publish.json каждого каталога.
2. Сопоставь со `scripts/data/npm-published-packages.json` и `.github/workflows/publish-npm.yml`. Только для публичных имён проверь `npm view <имя> versions dist-tags --json --registry=https://registry.npmjs.org`.
3. Сохрани в карточке таблицу по пакетам с локальной версией, опубликованными тегами, наличием CI и следующим действием. Для недостающих маршрутов выдели группы по зависимостям с опорой на `scripts/check-npm-package-integrity.test.mjs`.

## Журнал

## Итог
