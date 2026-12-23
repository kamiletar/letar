# Полный цикл Studio

## Обязательно при выборе следующей карточки

Из корня монорепозитория проверь очередь. Маршрут и исключения бери из
[`tasks/README.md`](/apps/studio/tasks/README.md) и [инструкции исполнителя](/apps/studio/docs/full-cycle.md).
Стартовый ID относится к исходному снимку. Текущий статус проверяй заново.

```powershell
bun scripts/tasks.mjs next studio
bun scripts/tasks.mjs list studio --status ready
bun scripts/tasks.mjs show ST-106
```

Подставь текущий ID и проверь [выбор карточки в серии](/.claude/docs/tasks-per-file.md#выбор-карточки-в-серии).
В карточке оставь точки входа, план и приёмку. Общие решения программы храни в `apps/studio/docs/full-cycle.md`.
