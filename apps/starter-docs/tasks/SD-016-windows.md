---
id: SD-016
title: Провести установку Node.js и Bun в PowerShell
status: ready
size: S
area: docs
priority: 1
blocked_by:
  - SD-010
owner: ""
stage: Хабр
source: SD-009
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

Чистая Windows. Нужна рабочая последовательность без предустановленных утилит и изменения системных политик.

Точка входа — _components/prepare-guide.tsx → #windows, общий #tools-check из SD-010.

## Приёмка

- [ ] Проверить #windows по прямой ссылке. В PowerShell скопировать проверки по отдельности. Сценарий «bun не найден» содержит понятное действие и повтор проверки. Полный чистый запуск — SD-035.

## План

1. Покажи установщик Windows на https://nodejs.org/en/download с выбором совместимой ветки и npm, затем открытие PowerShell из папки проектов.
2. Дай ссылку https://bun.sh/docs/installation на Windows и выбор совместимой версии. Поясни повторное открытие PowerShell и как проверить путь через Get-Command bun. При блокировке npx.ps1 используй npx.cmd, политику не меняй. При запросе прав на школьном ПК направь к владельцу.
3. Возврат к #tools-check и затем #create. Не предлагай WSL для обычного старта.

## Журнал

## Итог
