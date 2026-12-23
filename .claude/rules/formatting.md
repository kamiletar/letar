# Форматирование

Используй dprint. Для проектов — `nx run-many -t format --projects=<список>`.
Проверь чужие изменения до запуска. Для отдельных файлов — `dprint fmt <пути>`.
Не запускай голые `nx format`, `nx format:write`, `nx format:check`, Prettier
или `nx run-many -t format` без списка проектов.
См. [границы форматирования](/.claude/docs/dprint-format-project-scope-not-file-scope.md).
