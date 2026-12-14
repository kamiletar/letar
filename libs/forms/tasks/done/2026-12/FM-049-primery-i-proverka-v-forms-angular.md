---
id: FM-049
title: Паритет Combobox в forms-angular
status: done
size: M
area: forms
priority: 3
blocked_by: []
owner: forms-dev
stage: ""
source: FM-004
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Проверить renderOption, loadOptions, loadSelected, onCreate, onUpdate, pending, dependsOn, клавиатуру и позиционирование. Добавить регрессии и запись о целевой версии.

## Приёмка

Тесты пакета и проверки проекта.

## План

## Журнал

- 2026-12-14: abb520f6e. Nx format, lint и 190 тестов прошли. В Chromium у нижнего края окна список раскрыт вверх, ширина поля и панели 248 px, End прокрутил 50 вариантов, ArrowUp и Enter выбрали предпоследний. Штатный typecheck:tsgo блокируют ошибки RichText в rich-text-actions.ts и field-rich-text-impl.component.ts. Изолированная диагностическая компиляция с @tiptap/core 3.35.2 проходит. В рабочей конфигурации разрешаются core 3.35.0 и StarterKit 3.35.2. После согласования зависимостей повторить штатную проверку. Целевая версия 0.6.0 в Unreleased.
- 2026-12-14: Владелец согласовал локальное обновление. @tiptap/core и starter-kit 3.35.2, bun install с замороженным lock для Angular, штатный nx typecheck:tsgo прошёл без подмены путей.

## Итог

Combobox принят. Проверка типов Angular разблокирована, версия 0.6.0.
