---
id: LT-244
title: Сверить 16 библиотек LT-010 с реестром выпуска и npm
status: done
size: M
area: repo-audit
priority: 2
blocked_by: []
owner: PurpleTower
stage: ""
source: Аудит Letar 2026-12-13
created: 2026-12-13
updated: 2026-12-13
closed: 2026-12-13
---

## Что и зачем

LT-010 разрешает историческую beta-волну. В списке на 30 сентября 16 библиотек, из них только три совпали с действующим набором CI при аудите.

## Приёмка

- [x] Все 16 строк учтены ровно раз. Таймаут и 403 означают неизвестный статус. Уже опубликованную версию не выпускать повторно. Без npm publish, изменений тегов, workflow и push.

## План

1. Выпиши 16 каталогов из раздела «Волна 1» в `.claude/docs/npm-publish-from-monorepo.md`. Проверь имена, версии, peerDependencies и publishConfig по package.json и package.publish.json каждого каталога.
2. Сопоставь со `scripts/data/npm-published-packages.json` и `.github/workflows/publish-npm.yml`. Только для публичных имён проверь `npm view <имя> versions dist-tags --json --registry=https://registry.npmjs.org`.
3. Сохрани в карточке таблицу по пакетам с локальной версией, опубликованными тегами, наличием CI и следующим действием. Для недостающих маршрутов выдели группы по зависимостям с опорой на `scripts/check-npm-package-integrity.test.mjs`.

## Журнал

- 2026-12-13: 13.12.2026. По разделу «Волна 1» сверены обе версии манифеста в каждом каталоге, реестр, publish-npm.yml и ответы npm view versions dist-tags --json из публичного registry.npmjs.org. Имена совпали, префикс @letar/ опущен. Версия из package.json, public и целевой тег из package.publish.json. В столбце peer только связи внутри волны.

| Пакет             | Версия | Peer                   | Цель | npm                    | CI и действие       |
| ----------------- | ------ | ---------------------- | ---- | ---------------------- | ------------------- |
| forms-core        | 0.31.0 | —                      | next | latest = next = 0.31.0 | да, пропустить      |
| forms-react       | 0.26.2 | forms-core             | next | latest = next = 0.26.2 | да, пропустить      |
| forms-vue         | 0.25.1 | forms-core             | beta | E404                   | нет, после core     |
| forms-angular     | 0.5.1  | forms-core             | beta | E404                   | нет, после core     |
| forms-shadcn      | 0.58.2 | forms-core+forms-react | beta | E404                   | нет, после адаптера |
| forms-vue-shadcn  | 0.25.1 | forms-core+forms-vue   | beta | E404                   | нет, после адаптера |
| forms-query       | 0.4.1  | forms-core             | next | latest = next = 0.4.1  | да, пропустить      |
| number-words      | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| semver-compare    | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| pg-url            | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| sse               | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| url-query-state   | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| fuzzy-search      | 0.1.1  | forms-core             | beta | E404                   | нет, после core     |
| slug-resolver     | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| idempotency-key   | 0.1.0  | —                      | beta | E404                   | нет, отдельно       |
| upload-validation | 0.2.0  | —                      | beta | E404                   | нет, отдельно       |

Три версии уже входят в versions. Остальные 13 не видны в публичном реестре, E404 не подтверждает права на имя. Для LT-010 сначала добавить недостающие пути в реестр и workflow, проверить права и повторить запросы перед выпуском. Восемь независимых пакетов можно проверять отдельно. Для Vue и Angular и fuzzy-search нужен core, для скинов также соответствующие React или Vue. Прогнать проверки внешних и optional peer из scripts/check-npm-package-integrity.test.mjs:180–210 включая достижимость через чанки. Для upload-validation проверить peer Next, для Angular учесть JIT. Публикаций и изменений тегов нет.

## Итог

Сверить 16 пакетов первой волны с npm и маршрутами CI
