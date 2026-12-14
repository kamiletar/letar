---
id: FD-005
title: Собрать проверенные команды установки для шести вариантов стека
status: ready
size: S
area: forms-ux
priority: 1
blocked_by: []
owner: ""
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
---

## Что и зачем

На /ru/docs/installation сейчас только React с Chakra. Нужен единый источник, чтобы выбор Vue или Angular исключал установку React.

**Точка входа** — src/lib/skin.ts, новый src/lib/adapter-install.ts, README.md и package.json в libs/forms, libs/forms-react, libs/forms-shadcn, libs/forms-vue, libs/forms-vue-shadcn, libs/forms-angular. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [ ] Табличным тестом сопоставить шесть списков с Quick Start соответствующих пакетов. Проверить @lucide/vue у vue-shadcn, отсутствие React у Vue и Angular и отсутствие Chakra у headless. Неверный ключ разрешается в react-chakra.
- [ ] В журнале есть фактическая проверка и результат по правилам [маршрута](README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Экспортировать типизированные записи с ключами react-chakra, react-shadcn, react-headless, vue-headless, vue-shadcn, angular. Для каждой хранить npm-пакет, аргументы установки из её README, минимальные условия, ссылку на npm и примечания RU/EN. Сохранить кавычки диапазонов, Tailwind 4, Angular 22 и оговорку vue-demi только для Vue 3. Не менять зависимости.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

## Итог
