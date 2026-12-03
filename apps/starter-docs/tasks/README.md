# Letar Starter — очередь задач

Одна задача — один файл `tasks/<ПРЕФИКС>-NNN-<slug>.md`. Список собирает скрипт, файла-индекса нет:

```bash
bun scripts/tasks.mjs next starter-docs
```

## Правила

- Задачи заводит только `bun scripts/tasks.mjs new` (номер выдаёт скрипт).
- Журнал и итог пишутся в файл задачи (`note`, `done --summary`), а не в README.
- Находка по ходу работы — отдельная задача, не абзац в этом файле.

Формат и команды — [tasks-per-file](/.claude/docs/tasks-per-file.md).
