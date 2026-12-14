---
id: FD-007
title: Сохранять выбор стека между главной и справочником
status: done
size: M
area: forms-ux
priority: 1
blocked_by:
  - FD-005
owner: form-docs-dev
stage: ""
source: UI/UX-аудит Letar Forms 2026-12-14, маршрут в tasks/README.md
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Состояние Framework и Skin есть только в части примеров. После выбора Angular на странице чисел посетитель теряет контекст при переходе к началу.

**Точка входа** — src/components/skin/skin-context.tsx, framework-switcher.tsx, skin-code-switcher.tsx, src/lib/skin.ts и src/app/[lang]/docs/layout.tsx. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [ ] Открыть /ru/docs/fields/number?fw=angular, сменить на Vue, обновить и вернуться из другой страницы. Проверить шесть ключей, старую ссылку React shadcn, конфликт fw с variant, заблокированный storage и отсутствие hydration errors. При конфликте fw отбрасывает несовместимый variant.
- [ ] В журнале есть фактическая проверка и результат по правилам [маршрута](README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Расширить SkinProvider на главную и документацию, без вложенных провайдеров. Сохранить fw и skin, ввести параметр variant для точного ключа FD-005 и общий переключатель. Валидный URL важнее сохранённого выбора, затем React Chakra. Для старого fw=vue без варианта использовать vue-headless. Не подменять код отсутствующего варианта. Сохранить SSR, чужие параметры и хеш.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

- 2026-12-14: Red: bun test apps/form-docs/tests/adapter-selection.test.ts — отсутствовал выбор адаптера. Green: 14/14, 26 assertions. Chromium localhost:3020 отдельно RU 320 и EN 1366: 6 ключей, конфликт fw/variant, старые skin=shadcn и fw=vue, смена Angular → Vue, reload, переход docs → главная → установка → назад, запрет storage, соседние параметры и хеш. Обе ширины без прокрутки, на уровне документации ошибок гидратации нет. Демо-iframe изолирован в этом прогоне после независимой ошибки Emotion во время HMR. Скриншоты .claude/artifacts/forms-ux/install/fd-007-*.png.

## Итог

Общий выбор стека в документации и на главной, полные URL, совместимость старых ссылок и сохранение состояния.
