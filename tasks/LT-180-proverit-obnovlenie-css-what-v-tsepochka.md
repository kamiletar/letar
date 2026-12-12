---
id: LT-180
title: Проверить обновление css-what в цепочках Cheerio и React Native SVG
status: idea
size: M
area: security
priority: 3
blocked_by: []
owner: ""
stage: ""
source: LT-112
created: 2026-12-12
updated: 2026-12-12
---

## Что и зачем

После LT-112 в `bun audit --json` остаются три записи для `css-what` 6.2.2. Проверить пути через `cheerio-select`, `css-select` и `react-native-svg`, совместимость CommonJS и сборку Metro.

## Приёмка

- В аудите нет трёх записей для версий до 8.1.0.
- Тесты селекторов Cheerio и рендеринга SVG проходят, Metro разрешает импорты.

## План

## Журнал

## Итог
