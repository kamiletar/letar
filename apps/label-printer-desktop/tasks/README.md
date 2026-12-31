# Очередь задач Label Printer Desktop

Electron-приложение для печати этикеток на принтерах TSC. Поддерживает базу товаров, шаблоны, пакетную печать, статистику и обновления.

## Решение о поддержке

31.12.2026. Сохраняем курс на [завершение поддержки](../SUPPORT.md). Срок и обязательства ещё согласуются.
Отдельный [черновик приложения для DataMatrix](../DATAMATRIX.md) не входит в план выпуска Desktop.
Оба документа без номера до активации LT-573. Не начинать выпуск 1.0 или закрытие карточек по этой записи.

## Старт

`bun scripts/tasks.mjs next label-printer-desktop` из корня letar. Затем `show LP-NNN`,
`start LP-NNN --owner label-printer-desktop-dev`, `note`, `done --summary`.
Формат: [tasks-per-file](/.claude/docs/tasks-per-file.md). Статусы живут только в шапках задач.

## Текущий фокус

Сначала сверить обязательства и порядок завершения поддержки. LP-001 и LP-002 сохранены в выдаче
`next` до отдельного решения по ним. Не начинать автоматически.

## Ожидания

- Ждут kami: LP-003 (принтер и сканер под рукой), LP-004 (сертификат подписи).
- Ожидания: `bun scripts/tasks.mjs waiting label-printer-desktop --on kami`.

## Правила

1. Нет ответа в планах и решение не твоё — `tasks new … --status blocked --blocked-by "kami: …"`
   и бери следующую.
2. Без слова владельца: `git push`, `bun install` и `bun.lock`. Деплой — только заявкой
   `deploy-agent-dev`.
3. Печать и железо в песочнице агента не проверяются: GUI Electron и принтер проверяет владелец (`.claude/rules/electron.md`).
4. Один пункт — один коммит: версия в `package.json`, запись в `CHANGELOG.md`, перед коммитом
   `format`, `lint`, `typecheck:tsgo`.

## Справка

- `PLAN.md` (13 КБ), `PLAN_COMPLETED.md` (67 КБ) заморожены: целиком не читать, `grep -n '^#' <файл>` и `Read` с `offset` по полю `source`
  выбранной задачи.
- `FAQ.md` — вопросы пользователей, не заморожен.
- `PLAN_TESTING.md` и `CHANGELOG.md` не заморожены; журнал изменений ищется `grep`.
