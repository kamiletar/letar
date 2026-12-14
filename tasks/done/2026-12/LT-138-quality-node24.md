---
id: LT-138
title: Перевести GitHub Actions в quality на Node.js 24
status: done
size: S
area: tooling
priority: 3
blocked_by: []
owner: ""
stage: ""
source: ""
created: 2026-12-09
updated: 2026-12-09
closed: 2026-12-09
---

## Что и зачем

После [PR #4](https://github.com/kamiletar/letar/pull/4) GitHub Actions предупредил,
что три шага задания `quality` объявляют Node.js 20. Нужно обновить эти Actions
до версий, которые объявляют Node.js 24.

## Приёмка

- [x] Все четыре Actions задания `quality` объявляют `node24` в своих манифестах.
- [x] В workflow сохранены настройки checkout, Bun, Node.js и вычисления SHA для Nx.

## План

Сверить манифесты Actions, обновить версии и проверить результат в CI pull request.

## Итог

`actions/checkout`, `nrwl/nx-set-shas` и `actions/setup-node` обновлены с v4 до v5.
`oven-sh/setup-bun@v2` уже использует Node.js 24.
