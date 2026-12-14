---
id: FD-012
title: Указать язык русских и английских страниц в исходном HTML
status: ready
size: M
area: forms-ux
priority: 2
blocked_by: []
owner: ""
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

На /ru и /ru/docs/installation в исходном документе lang=en. Основание https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html

**Точка входа** — src/app/layout.tsx, src/app/[lang]/layout.tsx, src/app/demo/layout.tsx, src/lib/i18n.ts. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [ ] Проверить ответ сервера до JS для /ru, /ru/docs/installation, /en и /en/docs/installation. Один html и правильный lang, смена языка в обе стороны, /demo/fields-all и sitemap.xml доступны. Выполнить локальную сборку без запуска зависимых DB-задач.
- [ ] В журнале есть фактическая проверка и результат по правилам [маршрута](README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Перенести владение html и body к корневым layout сегментов [lang] и demo, вынести общую оболочку и метаданные. Переместить редирект src/app/page.tsx в новую группу src/app/(redirect)/page.tsx с собственным корневым layout и проверить / → /en. Сохранить отдельные маршруты без локали, стили, DocsAnalytics, canonical и alternates. Не вкладывать второй html. Язык основного документа брать из проверенного сегмента.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

## Итог
