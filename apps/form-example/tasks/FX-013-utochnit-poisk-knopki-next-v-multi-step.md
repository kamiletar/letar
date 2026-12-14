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

1. В apps/form-example-e2e/src/multi-step.spec.ts воспроизвести strict mode violation с открытой dev-сборкой. Проверить имя кнопки внутри формы.
2. Ограничить getByRole кнопкой формы с полным именем по выражению /^(Next|Далее)$/i. Не выбирать первую из нескольких кнопок и не отключать Dev Tools.
3. Выполнить `nx e2e form-example-e2e -- multi-step.spec.ts --project=chromium` в dev и на локальной production-сборке. Повторить в firefox и webkit. В каждом случае найдена одна кнопка формы. Сохранить результат для сопровождения многошаговой формы.

## Журнал

- 2026-12-14. В FX-012 локально воспроизведено в двух браузерах. Сборка прошла все 96 сценариев.

## Итог
