---
id: LT-104
title: "Стартер: общий new-lib и адаптер Letar"
status: ready
size: M
area: tooling
priority: 3
blocked_by:
  - LT-103
owner: ""
stage: ""
source: LT-093
created: 2026-11-23
updated: 2026-11-23
---

## Что и зачем

Второй этап LT-093 по [архитектуре](/.claude/docs/starter-architecture.md): общий Tree-код генерации
библиотеки используется из @letar/nx и тонкого адаптера @letar/generators.

## Приёмка

- [ ] Именованный new-lib зарегистрирован в generators.json и доступен из установленного tarball.
- [ ] TS и React варианты используют внешний scope и локальные presets; нет приватных зависимостей.
- [ ] Проверяются имя/путь/scope и занятость каталога/имени проекта до любых записей Tree.
- [ ] Letar-адаптер использует общий код с internal-профилем, golden output сохранён.
- [ ] Тесты tarball проверяют schema, шаблоны и настоящий запуск Nx new-lib во внешнем workspace.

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
