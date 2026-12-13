---
id: FM-033
title: Синхронизировать PlainText subpath в приватных потребителях
status: done
size: S
area: ""
priority: 2
blocked_by:
  - "consumer-agents: добавить paths и закоммитить в своих submodule"
owner: ""
stage: ""
source: "FM-030: локальный lib-subpath-paths после публичного выпуска forms3.1.1"
created: 2026-11-22
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

После выпуска forms 3.1.1 публичные потребители получили alias `@letar/forms/plain-text`.
Локальный lib-subpath-paths нашёл ещё восемь tsconfig в приватных submodule без этого
подпути. Их владельцы добавляют alias сами и коммитят изменения внутри submodule;
координатор не включает чужую незавершённую работу в релиз.

## Приёмка

- Во всех восьми tsconfig добавлен `@letar/forms/plain-text` рядом с rich-text, путь
  ведёт к `libs/forms/src/entries/plain-text.ts` с корректной относительной глубиной.
- Коммиты submodule отправлены, gitlink и lock согласованы в root отдельными коммитами.
- `node scripts/check-lib-subpath-paths.mjs` не сообщает о пропущенном PlainText.

## План

## Журнал

- 2026-12-14: Повторная проверка node scripts/check-lib-subpath-paths.mjs охватила 503 конфигурации. Подпуть @letar/forms/plain-text отсутствует в восьми. Остальные замечания проверки относятся к другим подпутям.
- 2026-12-14: Повторно выполнен node scripts/check-lib-subpath-paths.mjs. Из 503 конфигураций 11 имеют пропуски разных путей, в восьми отсутствует именно @letar/forms/plain-text. Submodule не менялись.
- 2026-12-14: По отчёту координатора 8/8 исправлений отправлены в приватные origin/main и сверены ls-remote. Gitlinks в cfa1c8ba3 на отдельной ветке codex/fm033-plain-text от origin/main, без push корня. Проверка lock --ref подтвердила 152/153, оставшаяся версия 0.3.29 проверена через git show по SHA.

## Итог

У восьми потребителей добавлен plain-text. Пропусков подпутей форм нет. Три замечания относятся к другим библиотекам.
