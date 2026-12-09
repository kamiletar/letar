---
id: LT-103
title: "Стартер: пакет Nx, публичные конфиги и tarball"
status: done
size: M
area: tooling
priority: 3
blocked_by:
  - LT-092
owner: letar-dev
stage: LT-103
source: LT-093
created: 2026-11-23
updated: 2026-11-23
closed: 2026-11-23
---

## Что и зачем

Первый самостоятельный этап LT-093 по [архитектуре](/.claude/docs/starter-architecture.md).
Создать собираемый @letar/nx и проверить публичные конфиги из установленного tarball.
Генераторы переносятся в LT-104/LT-105; preset и CLI остаются LT-094.

## Приёмка

- [x] Проект letar-nx создан штатным new-lib; dist содержит JS, declarations, коллекции и assets.
- [x] Явные exports для корня, ESLint, Vitest, TypeScript, dprint, agents, compatibility и package.json.
- [x] Exact публичные зависимости; в tarball нет workspace-ссылок и исходного дерева Letar.
- [x] Короткие обёртки работают во внешнем workspace: lint, typecheck, test и format:check через Nx.
- [x] Сборка и проверки переносимы без cp/rm/bash, README явно указывает незавершённые генераторы.

## План

1. Создать libs/nx-starter штатным @letar/generators:new-lib, задать имя @letar/nx / letar-nx.
2. Реализовать именованные фабрики конфигов, JSON presets, agents и tooling compatibility manifest.
3. Настроить Node-сборку и копирование JSON/Markdown/templates без внутренних runtime-импортов.
4. Проверить tarball в os.tmpdir: установка реальных npm-зависимостей, закрытые private subpaths,
   разрешение всех exports, реальные Nx lint/typecheck/test/dprint.
5. Выполнить format, lint, typecheck:tsgo, test и deps integrity; обновить README/CHANGELOG и коммит.

## Журнал

- 2026-11-23: выделена из LT-093 до её старта: перенос app/lib и golden-diff превышает один M.
- 2026-11-23: TDD: тесты сначала упали на отсутствующих модулях; затем 4 проверки конфигов прошли.
- 2026-11-23: Проверены 4 unit-теста; format, oxlint/ESLint, typecheck:tsgo и build:npm. Tarball установлен во внешний Windows workspace: exports и закрытые subpaths, настоящий локальный Nx lint/typecheck/test/format:check зелёные. Deps gates (8) и docs-index зелёные; фоновые предупреждения репо без изменений. Linux, генераторы и приложение здесь не проверялись.

## Итог

Создан @letar/nx 0.1.0 / letar-nx: публичные конфиги, agents, tooling compatibility manifest, ESM/declarations/assets сборка и внешний tarball smoke. Генераторы остаются LT-104/LT-105, коллекции пока пусты. Публикация не выполнялась.
