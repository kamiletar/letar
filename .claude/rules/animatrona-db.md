---
paths:
  - "apps/animatrona/**/*"
---

# Animatrona — Работа с SQLite базой данных

Не обращайся к пользовательской базе через `sqlite3` CLI и не открывай её вторым
драйвером из renderer. Используй предусмотренный IPC приложения. Для диагностики
сначала проверь логи и фактический путь через `getDatabasePath()` в
[сервисе базы](/apps/animatrona/main/services/database.ts).

- В разработке файл расположен в `apps/animatrona/prisma/data/app.db`.
  Для просмотра dev-базы проверь URL и запусти `nx db:studio animatrona`.
- В установленном приложении путь строится от `app.getPath('userData')` с суффиксом
  `data/app.db`. Не подставляй имя пользователя или каталог другой сборки.
- Для изменения схемы см. [миграции SQLite](/.claude/docs/electron-sqlite.md).
  Не заменяй пользовательский файл шаблоном и не выполняй reset.
