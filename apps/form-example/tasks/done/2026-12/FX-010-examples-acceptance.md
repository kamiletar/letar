---
id: FX-010
title: Проверить путь от каталога до восстановления данных
status: done
size: S
area: forms-ux
priority: 3
blocked_by:
  - FX-002
  - FX-003
  - FX-005
  - FX-006
  - FX-007
  - FX-008
  - FX-009
owner: form-example-dev
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

После отдельных изменений нужен воспроизводимый маршрут проверки витрины без реальных операций.

**Точка входа** — apps/form-example-e2e/src/basic.spec.ts и multi-step.spec.ts как образцы, новый apps/form-example-e2e/src/examples-ux.spec.ts. Пути src/ и content/ даны от apps/form-example/.

## Приёмка

- [ ] Пройти перечисленные маршруты на 390 и 1366 px, один раз без мыши. Сопоставить результаты с FX-003 и FX-007, сохранить фактический итог экспериментов. Без ложного успеха, утечки тестовых значений и изменений БД. Записать команды и результат или конкретный блокер.
- [ ] В журнале есть фактическая проверка и результат по правилам [маршрута](../../README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Закрепить переход поиск → группа → JSON и возврат к рецептам. Проверить изолированные контексты для сбоя, очереди и восстановления. В журнале дать ссылки для документации на /examples/recipes, /examples/all-fields, /examples/debug-values, /examples/server-errors, /examples/offline и /examples/persistence.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

- 2026-12-14: RED: 12 функциональных сценариев прошли, матрица тем 0/4, у витрины отсутствовал ColorModeProvider. GREEN: BASE_URL=http://localhost:3027 nx e2e form-example-e2e --excludeTaskDependencies -- --project=chromium --workers=1 examples-ux.spec.ts — 16/16, матрица 390/1366 px и light/dark, каталог с реальной Tab/Enter навигацией на 320/390 px. Сценарии RU и EN в существующих демо проверены, витрина с общей локалью EN. FX-003: группа оставлена, число рядом и фокус сохранён, секрет скрыт. FX-007: отличие ошибок и повтор с тем же email подтверждены. Маршруты для FD-024: /examples/recipes, /examples/all-fields, /examples/debug-values, /examples/server-errors, /examples/offline, /examples/persistence. БД не открывали. Семь скриншотов в .claude/artifacts/forms-ux/fx. Nx format/lint/typecheck:tsgo прошли с уже сгенерированным Prisma клиентом.

## Итог

Добавлен сквозной E2E-прогон витрины в обеих системных темах (FX-010).
