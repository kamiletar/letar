# Archetest

Общие правила — в корневом AGENTS.md.

## Передача лендинга и разделения страниц

Серия завершена в AT-131. [Порядок из 24 шагов](tasks/README.md#лендинг-и-разделение-страниц) сохраняется для сверки.
Если потребуется заново проверить серию, используй навыки `archetest` и `landing-page-design`.
Для проверки двух состояний главной используй [приёмку с сохранённым прогрессом](docs/app-patterns.md#главная-с-сохранённым-прогрессом-at-166167).
Из корня Letar `C:/web/letar` выполни `bun scripts/tasks.mjs show AT-091`. Затем по таблице идёт AT-088.
При возобновлении сверяй статусы, владельца, прямые зависимости и резервы. Продолжай свою начатую задачу по журналу
или бери первую доступную из таблицы, пропуская закрытые и занятые другими. Общая `next` включает другие направления.
Записывай проверку каждого шага и переходи к следующему без подтверждения. При блокере укажи условие возврата
и продолжай только независимые шаги этой серии. Работай локально с синтетическими данными, без публикации.
После проверки лендинга в AT-131 покажи результаты и остаток очереди, затем остановись. Приоритет завершённой серии снимается.

## Передача серии после аудита

Серия [отчёта и истории](tasks/README.md#серия-после-аудита) завершена в
[AT-104](tasks/done/2026-12/AT-104-entry-journey.md). Порядок от AT-082 сохранён для сверки.
Для новых поручений используй общую очередь, а для проверки отчёта и истории — [план тестирования](PLAN_TESTING.md#сквозная-проверка-отчёта-и-истории).

## Выпуск банка вопросов

Локальный переход на банк 4 и расчёт 2 проверен в [AT-080](tasks/done/2026-12/AT-080-bank-rehearsal.md).
Порядок сверки, выпуска и отката описан [в справке по банку](docs/question-bank-discrepancies.md#порядок-выпуска-банка-4).
После завершения приоритетной серии для нового поручения используй общую очередь Archetest.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
