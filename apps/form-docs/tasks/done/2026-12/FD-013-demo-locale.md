---
id: FD-013
title: Передавать язык страницы во встроенные демонстрации
status: done
size: M
area: forms-ux
priority: 2
blocked_by:
  - FD-010
  - FD-011
owner: form-docs-dev
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Из русской статьи iframe открывается с английскими полями, ошибками и кнопками.

**Точка входа** — src/components/demo-container.tsx, src/app/demo/_components/submitted-data-preview.tsx и страницы demo/fields-all, multi-step, validation. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [x] В RU и EN открыть статьи с этими примерами и прямые ссылки /demo/fields-all?lang=ru и /demo/multi-step?lang=en. Проверить подписи, ошибки и успешную отправку. При неизвестном языке остаётся рабочий EN.
- [x] В журнале есть фактическая проверка и результат по правилам [маршрута](../../README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Задать единый параметр lang=ru|en и локализованное название iframe. Создать общий словарь и провайдер демо с lang на контейнере. Перевести три указанные формы, сообщения схемы, прогресс, кнопки и подтверждение. Сохранить короткие старые URL с EN по умолчанию и имена ключей JSON.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

- 2026-12-14: Red: статическая проверка исходного DemoContainer на передачу lang= упала, iframe использовал только /demo/${demo}. Живой запрос RU в исходной версии совпал с паузой dev-сервера и вернул ERR_CONNECTION_RESET.
- 2026-12-14: Green, node .claude/artifacts/forms-ux/fields/demo-locale.cjs: Chromium прошёл прямые RU fields-all и EN multi-step на 390 px, EN fallback неизвестного языка, все шесть RU/EN iframe в статьях fields, multi-step и validation на 1366 px. Проверены локализованные title и параметр iframe, видимые ошибки, успешная отправка и неизменные JSON-ключи. Скриншот .claude/artifacts/forms-ux/fields/fd-013-fields-ru.png. dprint check и git diff --check для изменённых файлов прошли.

## Итог

Передаётся локаль статьи, встроенные и прямые демо полей, шагов и валидации переведены. Старые URL и любой неизвестный язык открывают рабочий английский вариант.
