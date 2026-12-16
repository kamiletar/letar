# Archetest

Общие правила — в корневом AGENTS.md.

## Выпуск банка вопросов

Локальный переход на банк 4 и расчёт 2 проверен в [AT-080](tasks/done/2026-12/AT-080-bank-rehearsal.md).
Порядок сверки, выпуска и отката описан [в справке по банку](docs/question-bank-discrepancies.md#порядок-выпуска-банка-4).
Для выбора следующей задачи используй общую очередь Archetest.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
