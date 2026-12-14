---
id: FM-029
title: Деплой form-docs с документацией стабильной версии forms
status: done
size: S
area: docs
priority: 3
blocked_by: []
owner: forms-coordinator-dev
stage: ""
source: FM-003, выпуск волны 1 (2026-10-22)
created: 2026-10-22
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Страницы form-docs переписаны под forms 3.0 (подпути, `extraFields`, `SortableGroupList`, установка без тега, полная таблица peer — коммиты 440f4e780, 9f80b3e9a, 0af328038), но на сайте старая версия до деплоя. Деплой только запросом `deploy-agent-dev` (тред `deploy-form-docs`).

## Приёмка

- [x] Обновление документации включено в согласованный стабильный выпуск 2026-11-22
- [x] На сайте страница Installation: шесть обязательных peer, подпути по таблице

## План

## Журнал

- 2026-11-22: После подготовки forms 3.1.1/form-mcp 2.7.0 проверяются сборки form-docs
  и form-example; обновлены PlainText и доступность DirtyGuard. Деплой будет запрошен
  через deploy-agent-dev после публикации npm. Прямой деплой не выполняется.
- 2026-11-22: Npm-публикация завершена, latest=next для обеих новых версий. Подготовлены
  form-docs 0.6.20/form-example 0.1.28, scoped format/lint/typecheck PASS. Production build:
  docs 167/167, example 60/60 PASS; docs повторно после добавления chakra-provider в
  transpilePackages. Из-за сторонних next-intl ошибок Nx graph использован эквивалентный
  next build --webpack из каталогов приложений. БД и db/template/reset не затрагивались.
  Health-check s1: SSH-туннель недоступен; s2 здоров. Стандартный staging gate пока недоступен.
- 2026-11-23: Deploy Agent выпустил form-docs 0.6.20 и form-example 0.1.28 на s2: release 12b833e64 + deploy-fix 963724fd7. Builds 167/167 и 60/60, отдельные typecheck PASS, rollout Traefik PASS, контейнеры healthy. HTTPS docs /en, /ru, PlainText ru/en и example /examples/plain-text, /examples/dirty-guard: HTTP200. Seed=false, pending migrations нет. Staging/E2E не выполнены по прямому указанию владельца из-за недоступного s1. Проверка полноты Installation остаётся владельцу FM-029.

## Итог

14.12.2026 проверены опубликованные /ru/docs/installation и /en/docs/installation. В обеих таблицах обязательны react, @chakra-ui/react, @tanstack/react-form, framer-motion, react-icons и zod. В инструкциях указаны подпути sortable, table-editor, rich-text, data-grid, debug и offline. Деплой подтверждён сообщением Agent Mail №2858.
