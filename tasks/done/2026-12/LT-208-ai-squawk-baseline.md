---
id: LT-208
title: Оценить Squawk на истории публичных миграций PostgreSQL
status: done
size: M
area: ai-tooling
priority: 2
blocked_by: []
owner: repo-dev
stage: ""
source: Практики для Letar · маршрут LT-203
created: 2026-12-13
updated: 2026-12-28
closed: 2026-12-28
---

## Что и зачем

Скрипт `scripts/check-schema-migration.mjs` проверяет наличие миграции.
Нужно решить по измерениям, полезен ли Squawk при ревью содержимого SQL.
История на момент постановки содержит 143 публичных файла, состав пересчитать.

## Приёмка

- [x] В журнале указаны SHA дерева, точная версия и источник Squawk, команда, число
      файлов, доля успешно разобранных, срабатывания по правилам и решение для LT-209.
      Чистые файлы, ошибки разбора и предупреждения различимы.
- [x] Ручная проверка отразила судьбу неизвестного quality и порядок замены колонок
      в примере. Есть контроль без замечаний и отдельный контроль ошибки разбора.
      Исторические миграции, зависимости проекта, БД и CI не менялись.

## План

1. Получить перечень командой `git ls-files 'apps/*/prisma/migrations/*/migration.sql' 'libs/*/prisma/migrations/*/migration.sql'`.
   Сверить версию, поддержку PostgreSQL и способ запуска по официальному репозиторию
   `github.com/sbdchd/squawk`. Использовать проверенный выпуск в изолированном окружении.
   Зафиксировать воспроизводимый способ запуска и конфигурацию. SQL не выполнять.
2. Прогнать пофайлово, сохранить вывод в `.claude/artifacts/ai-tooling/squawk/`.
   Проверить синтетические CREATE TABLE, DROP COLUMN, SET NOT NULL, RENAME COLUMN
   и некорректный SQL. Указать пропуски. Вручную сверить
   `apps/animatrona-tracker/prisma/migrations/20260904203000_convert_category_quality_reason_to_enum/migration.sql`
   на перенос значений, блокировки и совместимость со старой версией.
3. Для каждого правила разобрать первые десять находок по пути и строке или все,
   если их меньше. Полезной считать конкретное действие для ревью с объяснением риска.
   Предложить для CI только правила с минимум одной полезной исторической находкой
   и долей полезных от 70% в выборке. При необъяснённых ошибках разбора или пустом
   наборе записать отказ и причину. Порог пробный, выборка не доказывает безопасность.

## Журнал

Снимок: `15358dec6a01f5176e160572f1043252f494064d`. Squawk 2.77.0, [официальный релиз](https://github.com/sbdchd/squawk/releases/tag/v2.77.0), бинарник `squawk-linux-musl-x64`.
Дайджест GitHub Release, подтверждённый по загруженному файлу: `sha256:791241f1555455a3685e1eceb3c760e35c2410e48f5911321292fa06829657fd`.
Команда по одному файлу: `squawk --config config.toml --reporter json <migration.sql>`. Конфигурация пустая, используются штатные настройки; запуск в Linux-контейнере с отключённой сетью, только над выгрузкой Git. SQL не исполнялся.

Из 148 путей 110 относятся к PostgreSQL, 38 — к SQLite (по `migration_lock.toml`). У PostgreSQL 110/110 файлов разобраны: 8 чистых, 102 с предупреждениями, 0 с ошибками разбора. Из 38 файлов SQLite 12 дали ожидаемые ошибки на PRAGMA, остальные исключены по провайдеру независимо от результата. Пять контрольных файлов дали чистый ответ, предупреждения для DROP COLUMN, SET NOT NULL и RENAME COLUMN и отдельную ошибку разбора.

| Правило                             | Находок PostgreSQL | Полезных в просмотренной выборке |
| ----------------------------------- | -----------------: | -------------------------------: |
| `adding-foreign-key-constraint`     |                185 |                             0/10 |
| `adding-not-nullable-field`         |                 11 |                            10/10 |
| `ban-drop-column`                   |                 18 |                            10/10 |
| `ban-drop-constraint`               |                  2 |                              2/2 |
| `ban-drop-default`                  |                  6 |                              4/6 |
| `ban-drop-not-null`                 |                  2 |                              2/2 |
| `ban-drop-table`                    |                  3 |                              3/3 |
| `ban-drop-type`                     |                  1 |                              1/1 |
| `changing-column-type`              |                  3 |                              3/3 |
| `constraint-missing-not-valid`      |                185 |                             0/10 |
| `dropping-foreign-key-constraint`   |                  2 |                              2/2 |
| `prefer-bigint-over-int`            |                123 |                             0/10 |
| `prefer-robust-stmts`               |                794 |                             0/10 |
| `prefer-timestamp-tz`               |                280 |                             0/10 |
| `renaming-column`                   |                  4 |                              4/4 |
| `renaming-object`                   |                  2 |                              0/2 |
| `require-concurrent-index-creation` |                328 |                             0/10 |
| `require-concurrent-index-deletion` |                  4 |                              4/4 |
| `require-enum-value-ordering`       |                  9 |                              0/9 |
| `require-lock-timeout`              |                 98 |                             6/10 |
| `require-statement-timeout`         |                 98 |                             0/10 |

Сортировка выборки: Git-путь, строка, столбец. Первые десять находок каждого правила или все, если их меньше. Исходный JSON, выборка и пояснения к оценкам сохранены в `.claude/artifacts/ai-tooling/squawk/1798405525222/`.

В контрольной миграции animatrona-tracker для `category` и `reason` сначала добавлены временные колонки, затем выполнены перенос и проверка обязательности, после чего удалены старые колонки и переименованы новые. Так же заменена `quality`, со значениями 480p/720p/1080p/4K и `ELSE NULL` для неизвестных строк и прежнего NULL. Отдельно проверить потери неизвестных значений и совместимость прежних писателей строк с новыми enum. Миграция не объявляет явную транзакцию; порядок операций, согласованный релиз приложения, длительность ALTER/SET NOT NULL и восстановление индекса требуют отдельной проверки. См. [ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html) и [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html).

Для LT-209 рекомендован предупреждающий шаг только по изменённым PostgreSQL-миграциям. Разрешённые правила: `adding-not-nullable-field`, `ban-drop-column`, `ban-drop-not-null`, `ban-drop-table`, `ban-drop-type`, `changing-column-type`, `dropping-foreign-key-constraint`, `renaming-column`, `require-concurrent-index-deletion`. `ban-drop-constraint` исключено как дубль предупреждений о FK в выборке.

## Итог

Squawk 2.77.0 разобрал все 110 публичных PostgreSQL-миграций. Для LT-209 рекомендован предупреждающий шаг по девяти правилам. 38 миграций SQLite исключены по провайдеру.
