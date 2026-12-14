---
id: FX-013
title: Уточнить поиск кнопки Next в multi-step.spec.ts при включённых Next.js Dev Tools
status: ready
size: S
area: ""
priority: 2
blocked_by: []
owner: ""
stage: ""
source: FX-012, nx e2e form-example-e2e, strict mode violation в Chromium и Firefox
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

В apps/form-example-e2e/src/multi-step.spec.ts выражение /next|далее/i выбирает кнопку Next и Open Next.js Dev Tools. В dev Chromium и Firefox останавливаются на strict mode violation.

## Приёмка

В dev и production тест выбирает только кнопку формы на обоих языках. Проверить в Chromium, Firefox и WebKit.

## План

Ограничить поиск полным доступным именем. Повторить тесты multi-step в dev и на сборке без отключения инструментов разработчика.

## Журнал

- 2026-12-14. В FX-012 локально воспроизведено в двух браузерах. Сборка прошла все 96 сценариев.

## Итог
