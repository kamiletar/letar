---
id: LT-104
title: "Стартер: общий new-lib и адаптер Letar"
status: done
size: M
area: tooling
priority: 3
blocked_by:
  - LT-103
owner: letar-dev
stage: ""
source: LT-093
created: 2026-11-23
updated: 2026-11-23
closed: 2026-11-23
---

## Что и зачем

Второй этап LT-093 по [архитектуре](/.claude/docs/starter-architecture.md): общий Tree-код генерации
библиотеки используется из @letar/nx и тонкого адаптера @letar/generators.

## Приёмка

- [x] Именованный new-lib зарегистрирован в generators.json и доступен из установленного tarball.
- [x] TS и React варианты используют внешний scope и локальные presets; нет приватных зависимостей.
- [x] Проверяются имя/путь/scope и занятость каталога/имени проекта до любых записей Tree.
- [x] Letar-адаптер использует общий код с internal-профилем, golden output сохранён.
- [x] Тесты tarball проверяют schema, шаблоны и настоящий запуск Nx new-lib во внешнем workspace.

## План

1. Владение: libs/nx-starter/src/{generators/new-lib,utils}, коллекция, exports и tests;
   точечные изменения libs/generators/src/generators/new-lib и dependencies обоих пакетов.
2. Сначала golden fixtures нынешних TS/React new-lib и тесты отказа на занятом имени.
3. Выделить переносимый Tree-код; scope/пути/контекст передавать явно, Letar defaults оставить адаптеру.
4. Проверить пакетную типизацию public API, schema и файлы из tarball, внешний scope и отсутствие
   реального чтения libs Letar. Внешние tsc/lint/test без глобального nx.
5. Повторить golden diff, scoped format/lint/typecheck/test обоих проектов и deps checks.
   README/CHANGELOG/версии и lock синхронизировать; публикацию не выполнять.

## Журнал

- 2026-11-23: выделена из LT-093; начинается после пакетной основы LT-103.

## Итог

- Общий Tree-код и именованный new-lib опубликованы в структуре tarball @letar/nx 0.1.1 (публикация в npm не выполнялась).
- Внутренний @letar/generators 0.2.1 вызывает общий код с явными путями к прежним шаблонам; TS/React golden snapshots совпадают.
- Проверены scope/name/directory, пересечения корней, коллизии Nx/npm, регистр, Windows reserved names и отсутствие записей при отказах.
- Scoped format/lint/typecheck:tsgo и 170 тестов зелёные. Внешний tarball: 2 настоящих вызова Nx new-lib, 4 ожидаемых отказа CLI, require/import API и типизация, lint/typecheck/test/format:check трёх проектов прошли.
- Внутренний nx g прошёл dry-run. Исправлено exports.default для require-загрузчика Nx; оба загрузчика проверены.
- Все 8 проверок группы deps прошли (старые предупреждения peer/implicit deps остаются), docs-index целостен.
- Внешний fixture: os.tmpdir()/letar-nx-package-RrqpjY; проверена Windows, Linux и приложение/БД/обновления относятся к следующим этапам.
  Общий new-lib, адаптер Letar, golden TS/React и внешняя tarball-проверка готовы
