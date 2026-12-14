---
id: FD-020
title: Перевести демо динамических форм на RU и EN
status: done
size: M
area: forms-ux
priority: 2
blocked_by:
  - FD-013
owner: form-docs-dev
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

FD-013 передаёт локаль, но эти примеры содержат собственные подписи. Нужен предсказуемый язык от заголовка до результата.

**Точка входа** — src/app/demo/<имя>/page.tsx, имена каталогов — calculated, conditional, depends-on, field-watchers, groups, matrix-choice, table-editor, comparison. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [x] Пройти каждый указанный /demo/<имя>?lang=ru и ?lang=en, сверить текст, одно доступное действие и состояние ошибки либо пустого результата. Старый URL открывает EN. Изменить зависимый селект и строку таблицы. Введённые данные не должны зависеть от перевода ключей.
- [x] В журнале есть фактическая проверка и результат по правилам [маршрута](../../README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Подключить словарь FD-013 к видимым текстам, подписям для скринридера, плейсхолдерам, подсказкам, кнопкам, ошибкам и подтверждениям этой группы. Сохранить публичные URL, идентификаторы API, значения enum и технические термины. Не дублировать общий провайдер.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

- 2026-12-14: Red: Chromium 390 px, /demo/conditional?lang=ru показал Submit, у селекта присутствует Customer Type, русская подпись «Тип клиента» отсутствовала.
- 2026-12-14: Промежуточный green на локальной production-сборке: node .claude/artifacts/forms-ux/fields/dynamic-demo-locales.cjs прошёл 16/16 RU/EN для calculated, conditional, depends-on, field-watchers, groups, matrix-choice, table-editor, comparison. Comparison без query EN. Селект меняет ветку; введённые значения сохраняются. Редактирование qty с 2 на 7 подтверждено JSON с исходными ключами, сохранён формат телефона. Скриншот .claude/artifacts/forms-ux/fields/fd-020-table-ru.png. Подписи библиотечных TableEditor и FormComparison ждут повторного прогона на новой сборке FM-058.
- 2026-12-14: Итоговый green на build30, node .claude/artifacts/forms-ux/fields/dynamic-demo-locales.cjs --with-library: 16/16 RU/EN, legacy EN, встроенные подписи FormComparison и TableEditor на 1366 px, mobile TableEditor на 390 px. На промежуточной сборке проверка упала на двух мобильных кнопках добавления, FM-058 оставил одну. Постоянная регрессия apps/form-docs-e2e/src/table-editor-i18n.spec.ts: Chromium и WebKit 8/8, с клавиатуры добавляется одна строка. Firefox не запускался из-за отсутствующего бинаря firefox-1572. Общий DragHandle и объявления dnd-kit вне резерва TableEditor, перемещение строк не входило в проверку. Скриншот .claude/artifacts/forms-ux/fields/fd-020-table-ru.png.

## Итог

Восемь динамических демо переведены и проверены на RU/EN. Подтверждены смена зависимого селекта, редактирование строки, JSON и локализованные TableEditor/FormComparison.
