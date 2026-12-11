---
id: FM-039
title: Выяснить причину повторных тайм-аутов Vue-полей в холодных прогонах
status: idea
size: S
area: ""
priority: 3
blocked_by: []
owner: ""
stage: ""
source: FM-038, контрольные прогоны
created: 2026-12-11
updated: 2026-12-11
---

## Что и зачем

В контрольных прогонах FM-038 повторились тайм-ауты ожидания DOM в тестах ленивых Vue-полей.
Во втором промежуточном прогоне упал `FieldDataGrid` в `forms-vue`. В третьем промежуточном
и первом финальном прогоне упали `FieldRichText` и `FieldDataGrid` в `forms-vue-shadcn`.
Второй финальный прогон прошёл целиком. Причина повторных тайм-аутов пока не установлена.

Файлы: `libs/forms-vue/src/lib/app-form.stage6c.spec.ts`,
`libs/forms-vue-shadcn/src/lib/app-form.stage5b.spec.ts` и
`libs/forms-vue-shadcn/src/lib/app-form.stage6c.spec.ts`.

## Приёмка

- Воспроизвести сбой и установить, на каком этапе перестаёт продвигаться рендер.
- После исправления повторить холодный параллельный прогон и записать результаты по трём пакетам.

## План

1. В начале отдельной сессии запустить таймер проекта `forms` через `time_start`.
2. Сопоставить логи `after-2.log`, `after-3.log`, `final-1.log` и `final-2.log` в
   `.claude/artifacts/field-city-20261211/` с новыми прогонами.
3. Воспроизвести с той же параллельностью и отключёнными кешами:

   ```powershell
   nx run-many -t test --projects=forms,forms-vue,forms-vue-shadcn --parallel=3 --skip-nx-cache --outputStyle=static -- --no-cache --no-fsModuleCache
   ```

## Журнал

## Итог
