---
id: LT-515
title: Обновить зависимости Cheerio и semver после audit
status: blocked
size: M
area: deps
priority: 3
blocked_by:
  - "upstream: совместимые релизы для цепочек Cheerio и semver"
  - "upstream: стабильные релизы для цепочек Cheerio и semver"
owner: letar-dev
stage: ""
source: ""
created: 2026-12-23
updated: 2026-12-27
---

## Что и зачем

После совместимого обновления LT-514 production-аудит показывает 11 advisories в четырёх транзитивных пакетах.

- Cheerio 1.2.0 использует parse5 7, domutils 3 и через cheerio-select получает css-what 6. Для исправления нужны ветки parse5 8.1.1, domutils выше 4.0.2 и css-what 8.1.0 или новее.
- Serwist Next 9.6.0 требует semver 7.8.5. App Builder Lib 26.18.0 и Electron Updater 6.8.11 требуют semver ~7.7.3. Исправление есть с semver 7.8.6.

Аудит перечисляет три advisories высокой серьёзности и восемь средней.

## Приёмка

- Найдены совместимые обновления непосредственных потребителей или подготовлена проверяемая миграция.
- Пройдены проверки HTML-потребителей, сборки с Serwist и упаковки Electron для изменённых цепочек.
- Повторены обычный и production-аудит. Зафиксировано состояние всех 11 advisories.

## План

1. Сверить выпущенные версии потребителей с диапазонами в `bun.lock` и планом `bun audit fix --dry-run`.
2. При появлении совместимого релиза обновить соответствующую цепочку отдельно. Проверить HTML-потребителей, сборку с Serwist или упаковку Electron по затронутой цепочке.
3. Сравнить идентификаторы замечаний обычного и production-аудита с исходными 11.

## Журнал

- 2026-12-27: Сверены диапазоны в npm и bun.lock. Bun предложил 0 исправлений. Целевое обновление и отдельная проверка патч-релизов Electron Builder и Electron Updater сохранили все 11 идентификаторов в обычном и production-аудите.
- 2026-12-27: Кандидат Electron Builder и App Builder Lib 26.18.1, Electron Updater 6.8.12 прошёл проверку зависимостей, линт и типизацию трёх Electron-проектов, 110 тестов плеера и общей библиотеки автообновления. В Windows-пакете KamiKeyThe восстановлен Koffi 3.5.1 и подтверждена его загрузка Electron 44.12.2.

## Итог

На 2026-12-27 совместимыми обновлениями закрывается **0 из 11** замечаний. Обычный и production-аудит до и после целевого обновления показали одинаковые 11 идентификаторов. `bun.lock` сверён для всех 158 workspace.

- **`css-what`** — 3 средних. Исправление доступно с `8.1.0`, `cheerio-select@2.1.0` и `css-select@5.2.2` требуют `^6.1.0`. [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4), [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942), [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff)
- **`domutils`** — 2 высоких и 4 средних. Исправления доступны с `4.1.0`, `cheerio@1.2.0` и `htmlparser2@10.1.0` требуют `^3.2.2`, `cheerio-select@2.1.0` и `css-select@5.2.2` требуют `^3.0.1`. [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf), [GHSA-qx47-vpjg-465w](https://github.com/advisories/GHSA-qx47-vpjg-465w), [GHSA-f3vc-4w2g-4762](https://github.com/advisories/GHSA-f3vc-4w2g-4762), [GHSA-5pwf-qwq7-cwxj](https://github.com/advisories/GHSA-5pwf-qwq7-cwxj), [GHSA-pvqx-4ghw-x6gp](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp), [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr)
- **`parse5`** — 1 высокое. Исправление доступно с `8.1.1`, `cheerio@1.2.0` требует `^7.3.0`, его адаптер и поточный парсер требуют `^7.0.0`. Потребители с `^8.0.0` уже получают `8.1.1`. [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84)
- **`semver`** — 1 среднее. Исправление для ветки 7 доступно с `7.8.6`. `@serwist/next@9.6.0` требует `7.8.5` точно. App Builder Lib и Electron Updater сохраняют `~7.7.3` даже в `26.18.1` и `6.8.12`. [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)

Пробное обновление Electron Builder до `26.18.1` и Electron Updater до `6.8.12` в отдельном worktree сохранило все 11 замечаний в обоих режимах.

### Максимальные выпущенные версии

Electron Builder, App Builder Lib и DMG Builder согласованы на `26.18.1`, Electron Updater обновлён до `6.8.12`. В обоих плеерах сохранён формат точного пина Electron Builder. Существующее точечное правило `tar` перенесено на App Builder Lib `26.18.1`. Из корня, обоих плееров и Poster Microtext Desktop разрешается согласованная версия упаковщика.

В пробном lock-файле Electron Builder `27.0.0-alpha.18` требует App Builder Lib `27.0.0-alpha.18`, а действующее правило разрешает `26.x`. Electron Updater `7.0.0-alpha.17` уже использует исправленный `semver`. Serwist `10.0.0-preview.14` исключает прямую зависимость от `semver`, но Domwellbes и Studio продолжают использовать `9.6.0`. Пробный переход сохранил все 11 замечаний production-аудита. [Миграция Electron Builder на 27](https://www.electron.build/docs/migration/v26-to-v27), [релизы Serwist](https://github.com/serwist/serwist/releases)

`cheerio@1.2.0` и `@serwist/next@9.6.0` остаются последними стабильными версиями своих пакетов. Вернуться к проверке после выпуска Cheerio с исправленной цепочкой парсинга и селекторов либо после выпуска Serwist и Electron с исправленной зависимостью `semver`. Исправление для ветки Electron Builder 26 уже принято upstream и ждёт пакетов в npm. [Релизы Cheerio](https://github.com/cheeriojs/cheerio/releases), [Electron Builder PR 10787](https://github.com/electron-userland/electron-builder/pull/10787)
