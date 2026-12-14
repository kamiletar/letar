---
id: SD-016
title: Провести установку Node.js и Bun в PowerShell
status: done
size: S
area: docs
priority: 1
blocked_by:
  - SD-010
owner: starter-docs-dev-habr
stage: Хабр
source: SD-009
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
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

- 2026-12-14: Chromium: Enter по Windows открывает #windows. Проверены PowerShell, отдельные команды проверки, Get-Command bun и обход блокировки npx.ps1 через npx.cmd. На хосте Node 24.22.1 и Bun 1.4.5 уже были установлены. Чистая Windows проверяется по SD-035.

## Итог

Инструкция для PowerShell включает установку совместимых версий и восстановление при типовых ошибках.
