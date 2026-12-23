---
id: LT-515
title: Обновить зависимости Cheerio и semver после audit
status: ready
size: M
area: deps
priority: 3
blocked_by: []
owner: ""
stage: ""
source: ""
created: 2026-12-23
updated: 2026-12-23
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

1. Сверить актуальные требования Cheerio, Serwist, App Builder Lib и Electron Updater.
2. Обновить цепочки отдельно, чтобы проверить поведение затронутых приложений и отчёты аудита.

## Журнал

## Итог
