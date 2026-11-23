---
id: LT-105
title: "Стартер: minimal new-app и профиль Letar"
status: ready
size: M
area: tooling
priority: 3
blocked_by:
  - LT-104
owner: ""
stage: ""
source: LT-093
created: 2026-11-23
updated: 2026-11-23
---

## Что и зачем

Третий этап LT-093 по [архитектуре](/.claude/docs/starter-architecture.md): внешний минимальный
Next/Chakra app и внутренний Letar app используют общий каркас через явные профили.

## Приёмка

- [ ] Именованный new-app доступен из tarball; минимальный внешний app собирается.
- [ ] Локальные provider/theme/toaster, явные targets, валидированный порт с default 3000.
- [ ] Нет обязательных @letar/ui/chakra-provider/analytics/env-load, tasks/deploy/Agent Mail.
- [ ] Internal-профиль сохраняет существующие порты, imports, зависимости и withDb/private output.
- [ ] Отказ при занятом имени не оставляет частичного Tree; проверены packaged templates/schema.

## План

1. Владение: libs/nx-starter/src/generators/new-app и общий Tree-код; точечный Letar new-app адаптер.
   Не переносить DEFAULT_APP_LIBS, реальные fs-обходы libs, ports/tasks/env/deploy в public runtime.
2. Сначала golden fixtures внутреннего app: обычный, явный/автопорт, withDb/private.
3. minimal-профиль: Next/Chakra без БД/auth/форм, внешние пути/scope, стабильный tsc и dprint.
   Версии из compatibility manifest, обязательные peers exact из чистого внешнего lock.
4. Подключить internal-профиль с сохранением golden output и существующих тестов Letar.
5. Реальный Nx new-app из tarball: lint/typecheck/test/build и HTTP smoke минимального app.
   Проверить публичные imports и exports; scoped проверки, README/CHANGELOG/версии и коммит.
6. Сверить все пункты LT-093 и закрыть родительский этап после выполнения LT-103/LT-104/LT-105.
   Preset/CLI, игровые модели и migrations не реализовывать здесь.

## Журнал

- 2026-11-23: выделена из LT-093; начинается после LT-104.

## Итог
