---
id: FD-019
title: Перевести демо базовых полей на RU и EN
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

**Точка входа** — src/app/demo/<имя>/page.tsx, имена каталогов — basic, string, number, select, date, specialized, auto-fields, plain-text. Пути src/ и content/ даны от apps/form-docs/.

## Приёмка

- [x] Пройти каждый указанный /demo/<имя>?lang=ru и ?lang=en, сверить текст, одно доступное действие и состояние ошибки либо пустого результата. Старый URL открывает EN. Проверить числовой ввод и дату, не меняя сериализацию значений.
- [x] В журнале есть фактическая проверка и результат по правилам [маршрута](../../README.md#forms-ux).

## План

1. Воспроизвести исходное состояние по сценарию приёмки. Для изменения кода сначала зафиксировать недостающий результат падающей проверкой.
2. Подключить словарь FD-013 к видимым текстам, подписям для скринридера, плейсхолдерам, подсказкам, кнопкам, ошибкам и подтверждениям этой группы. Сохранить публичные URL, идентификаторы API, значения enum и технические термины. Не дублировать общий провайдер.
3. Повторить сценарий, проверить соседний путь и приложить результат к карточке.

## Журнал

- 2026-12-14: Red: Chromium 390 px, /demo/number?lang=ru показал английский Submit и не показал «Числовые поля». В промежуточном прогоне FD-014 были сообщения несовпадения React/Emotion при гидратации общего Chakra-контейнера, проверяются вместе с переиспользованием EmotionRegistry из plain-text.
- 2026-12-14: Green в локальной production-сборке, node .claude/artifacts/forms-ux/fields/base-demo-locales.cjs: 16/16 — basic, string, number, select, date, specialized, auto-fields, plain-text, каждый RU и EN. Проверены ошибки email, slug, Vue, EditIntent, сохранение PlainText, JSON с quantity=42, priceKopecks=15000 и датой 2026-02-14. Старые URL number и plain-text открывают EN. Без JS виден fallback и 0 форм, после гидратации data-demo-ready. В матрице и повторном fields-all нет предупреждений гидратации Emotion. Скриншот .claude/artifacts/forms-ux/fields/fd-019-number-ru.png. dprint check и git diff --check прошли.

## Итог

Восемь базовых демо переведены на RU/EN. Сериализация чисел и дат подтверждена, формы монтируются после гидратации, старые URL сохраняют EN.
