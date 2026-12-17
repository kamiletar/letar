# AGENTS.md

Общие инструкции для Claude Code, Codex и других агентов в монорепозитории Letar.

## Общайся со мной на русском

## Передача серии аудита Letar

Если отдельная задача не указана, с навыком `repo` продолжи [серию аудита](tasks/README.md#передача-аудита-letar).
Из корня Letar выполни `bun scripts/tasks.mjs show LT-224`. При возобновлении выбирай первую доступную
карточку по порядку серии, проверяя владельца, зависимости и резервы. Запиши проверку каждого шага.
После LT-227 и остальных доступных шагов покажи остаток и общую очередь, затем остановись.
После завершения серии её приоритет снимается. К прежнему адресу s1 не подключайся.

## Передача серии локальных моделей

При поручении продолжить ночные эксперименты Qwen используй навык `repo` и
[ночной маршрут](tasks/README.md#ночная-серия-локальных-моделей). Из корня Letar начни с
`bun scripts/tasks.mjs show LT-334`. Сверь состояние, зависимости, владельца и резервы.
В ночной сессии продолжай локальные тесты, сбор проверенных выборок и обучение без паузы между
задачами. Останавливайся по прямой команде Ками. Если закончились доступные карточки, создай
следующий измеримый эксперимент и сразу продолжи. Записывай каждый результат в задачи и
[журнал лаборатории](/.claude/docs/qwen-night-lab.md).

## Документация

- [Сверка архивного main от 17 декабря](/.claude/docs/letar-main-reconciliation-2026-12-17.md) — решения по 239 коммитам и точка отсчёта следующей синхронизации.
- [Гонки генерации типов Chakra](/.claude/docs/chakra-typegen-shared-node-modules-race.md) — общие декларации, жёсткие ссылки Bun и последовательные проверки приложений.
- [Сборка standalone](/.claude/docs/nextjs-standalone-tracing.md) — зависимости сервера и экспериментальные маршруты Go.
- [Диагностика сборки Domwellbes](/.claude/docs/serwist-domwellbes-webpack-build-blocked.md) — Webpack, Serwist и пререндеринг страниц ошибок.
- [Vite и tsconfig для Vitest](/.claude/docs/vitest-setup-file-tsconfig-graph-gap.md) — setup-файлы, `references` и публичный CI без приватных submodule.
- [Авторизация](/.claude/docs/auth.md) — подключение к Ключнице и синхронизация вкладок OIDC-клиента.

- [Архитектура стартера Letar](/.claude/docs/starter-architecture.md) — пакеты, публичные зависимости, игровой домен, права и обновления без замены пользовательского кода.

- Личный сайт Kami (`apps/kami`) — приватный submodule: его доки и справка навыка лежат внутри (`apps/kami/docs/`, `apps/kami/.claude-skill/`).

- [SSR-скрипты и порядок popstate](/.claude/docs/react-ssr-scripts-and-popstate-order.md) — React 19 при смене layout, CookieBanner, next-themes и ранний корневой обработчик истории.
- [Лишний JS публичного root](/.claude/docs/nextjs-public-client-barrel-performance.md) — узкие workspace-импорты, Chakra optimizePackageImports, prefetch и честное сравнение Lighthouse без нарушения SSE.

- [Таймеры Claude Code и Codex](/.claude/docs/time-tracker-drift-incidents.md) — heartbeat, восстановление после простоя и привязка к идентификатору сессии.

- [Детали правил без paths](/.claude/docs/rules-extracted-details.md) — вынесено из постоянного контекста: деплой самого deploy-agent-dev, запись встречи в таймер, вторая сессия того же приложения в Agent Mail.
- [Agent Mail: особенности сервера](/.claude/docs/agent-mail-server-quirks.md) — identity, контакты и локальный default `open`, миграция существующих агентов и сохранение патча при пересоздании контейнера.

- [Сигналы окружения и Keystatic](/.claude/docs/node-env-not-production-signal.md) — staging, приватные env и согласование хранилища между сервером и браузером.

- [UX авторского редактора](/.claude/docs/authoring-save-and-media-ux.md) — сохранение без потери контекста, аудитория, авторские переходы и единая загрузка медиа.

- [E2E тестирование](/.claude/docs/e2e-testing.md) — полный staging gate, изолированные fixtures и секреты вне Playwright trace.

- [Media server: видео и закрытое аудио](/.claude/docs/media-server.md) — докачка, приватное хранение, Range, проверка доступа и защита ffmpeg от плейлистов.
- [Liquid Glass, генерация музыки и 3D](/.claude/docs/creative-tools.md) — подборка инструментов и примеры первых проверок для будущих проектов.

- [Печать результатов в PDF](/.claude/docs/print-to-pdf-dark-theme-pattern.md) — полный отчёт Archetest, изоляция портала, честный ноль, тёмная тема и повторная печать.

- [auth-hub: единый вход и регистрация](/.claude/docs/auth-hub-unified-entry-ux.md) — UX-исследование, выбор способов, ссылка/код/пароль и план проверки с пользователями.

- [Локализованные и общие ссылки Next.js](/.claude/docs/nextjs-intl-plain-link-drops-locale-prefix.md) — выбор Link для `[locale]` и общего `/sign-in`, исключения intl proxy и язык возврата.

- [archetest: протокол содержательного ревью](/apps/archetest/docs/question-review/REVIEW_PROTOCOL.md) — конструкт, покрытие, ключи, компенсации, когнитивные интервью и границы интерпретации.
- [archetest: ревью пакета INA/HYI](/apps/archetest/docs/question-review/adhd-review-2026-10-16.md) — разбор всех 14 вопросов, исходные хеши, дефекты ключей и направления переработки.

- [archetest: литературный аудит банка](/apps/archetest/docs/question-review/literary-audit-2026-10-16.md) — покрытие вопросов, журнал редакторских правок и проверка неизменности скоринга.
- [archetest: аудит читаемости вопросов](/apps/archetest/docs/question-review/readability-audit-2026-12-11.md) — порядок вопроса и пояснения, длина заголовков и примеры для редактуры.

- [archetest: восстановление теста](/apps/archetest/docs/quiz-progress-recovery.md) — локальный черновик отдельно от очереди отправки, исходная выборка и изоляция аккаунтов.
- [archetest: аудит интерфейса и механик](/apps/archetest/docs/ux-audit-2026-12-12.md) — гостевой путь, достоверность отображения, мобильная навигация и развитие профиля.

- [Гонки взаимных post-update политик](/.claude/docs/zenstack-cross-table-post-update-write-skew.md) — общая блокировка связанных строк, прямой ORM и проверка на двух соединениях.
- [Регрессия post-update ZenStack 3.10.3](/.claude/docs/zenstack-post-update-null-comparison-regression.md) — обход запрета смены nullable роли, сравнительное репро и пины семейства 3.9.8.

- [forms 3.0: подключаемые поля и optional peer](/.claude/docs/forms-pluggable-fields-optional-peers.md) — ключ `extraFields`, строгий `AppForm.Field`, правило «ядро не тянет optional peer» и smoke без TipTap/dnd-kit.

- [Версии Electron](/.claude/docs/electron-version-drift.md) — манифесты приложений, настройки упаковки и проверка дрейфа.

- [Уборка worktree с submodule и junction](/.claude/docs/worktree-removal-junction-submodule.md) — отказ `git worktree remove`, порядок `--force` → ветка → prune и безопасное снятие junction `node_modules`, чтобы не снести реальные зависимости.

- [Node-импорты instrumentation](/.claude/docs/nextjs-instrumentation-runtime-guard.md) — положительная ветка NEXT_RUNTIME для исключения sharp из edge в webpack dev.

- [React PDF в скриптах tsx](/.claude/docs/react-pdf-hyphenate-esm-only-exports-tsx-seed-crash.md) — экспорты языковых словарей и отдельный JSX-конфиг seed.

- [Данные для дообучения Qwen](/.claude/docs/qwen-training-data.md) — исключить ответы Codex и Claude, проверять происхождение и права до обучения.
- [Ночная лаборатория локальных моделей](/.claude/docs/qwen-night-lab.md) — результаты, проверяемые артефакты и восстановление ночного цикла.

Карта документации и найденных ловушек: [INDEX.md](/.claude/docs/INDEX.md).
Перед работой в незнакомой области найди в ней нужный раздел. Правила, которые
применяются к конкретным файлам, находятся в `.claude/rules/`.

- [VK Audio Downloader](/.claude/docs/vk-audio-downloader.md) — Python CLI для библиотек VK, доступ к audio API и докачка.
- [aboi: категории и рекурсивная шапка](/.claude/docs/aboi-category-prices-recursive-hero.md) — фиксированные цены за изделие, форматы и SVG-рекурсия.
- [Сбой отправки emailOTP](/.claude/docs/better-auth-emailotp-silent-send-failure.md) — подтверждение доставки кода и защита формы от ложного успеха.
- [Semgrep в submodule и исторических снимках](/.claude/docs/semgrep-per-submodule-rules-pattern.md) — правила, границы проверки и явный `--project-root` для выгрузки внутри монорепо.

- [ESLint flat config и артефакты](/.claude/docs/eslint-flat-config-ignores-not-gitignore.md) — явные ignores для временных каталогов `.next-*`, артефактов агентов и Serwist-бандлов.
- [Babel для веба и Metro](/.claude/docs/babel-web-and-metro.md) — веб-конфиги на Babel 8, разрешение Babel 7 в Metro и Worklets.

- [Точные пины и scoped overrides](/.claude/docs/root-pin-peer-drift.md) — проверка резолвинга, peer-зависимостей и временных переопределений для security advisories.
- [Транзитивный build и dev-БД](/.claude/docs/nx-build-transitive-dev-db-reset.md) — проверка зависимых db-targets и изоляция создания шаблонной БД от пользовательских локальных файлов.

## Быстрый старт

**Приложения:** Используй MCP `nx_workspace` для списка приложений и портов. Подробнее: [environment](/.claude/docs/environment.md)

### Структура репо

`letar` — **публичный** монорепо. Приватное подключено **git submodules**; актуальный список
всегда получай командой `git config -f .gitmodules --get-regexp path`
(приложения и их `-e2e`, `libs/driving-school-db`, `.claude/private`). Подробнее:
[repo-structure](/.claude/docs/repo-structure.md).

**Клонирование с приватными:** `git clone --recurse-submodules git@github.com:kamiletar/letar.git`

**Работа с submodule:** изменяешь код → коммит/пуш внутри submodule → `git add <path> && git commit -- <path>` в letar для фиксации SHA.

**Git hooks (установить один раз после клонирования):**

```bash
bash scripts/hooks/install.sh
```

Ставит связку pre-commit хуков и одного pre-push (ниже — основные; полный набор — в шапке
`scripts/hooks/install.sh`):

- `pre-commit-scope-guard.sh` — блокирует голый `git commit`/`git add -A`, затянувший файлы из
  нескольких несвязанных `apps/*`/`libs/*`: типовая причина, по которой один агент коммитит чужую
  незакоммиченную работу другого. Обход для легитимных multi-scope коммитов —
  [git.md § Работа рядом с другими агентами](/.claude/rules/git.md).
- `pre-commit-syntax-check.sh` — блокирует коммит staged `.ts/.tsx`, которые не парсятся (только
  парсер, доли секунды, проверяет содержимое **индекса**); обход осознанного WIP —
  `GIT_ALLOW_SYNTAX_ERRORS=1`. Разбор — [git-multi-agent-incidents](/.claude/docs/git-multi-agent-incidents.md).
- `pre-commit-semgrep.sh` — статический анализ безопасности по staged-файлам.
- `pre-commit-dprint-check.sh` — блокирует коммит файлов не в стиле dprint (например после
  случайного Prettier-форматирования голой `nx format`).
- `pre-commit-deps-integrity.sh` — целостность зависимостей (патчи + peer-диапазоны), запускается
  **только** если в staged-наборе есть `bun.lock`/`package.json`; обычный коммит по коду не платит
  ничего. См. раздел «Проверки целостности» ниже.
- `pre-commit-docs-index.sh` — gate `docs-index-integrity` («новый док → две записи»: `AGENTS.md` +
  `INDEX.md`, ссылки живы), **только** если в коммите есть `.claude/docs/*.md` или `AGENTS.md`;
  проверяет **индекс**, незастейдженная запись не считается. Обход — `GIT_SKIP_DOCS_INDEX=1`.
- `pre-commit-sops.sh` — авто-шифрует `.env.docker` → `.env.docker.enc`, если доступен sops +
  age-ключ; подробнее — [secret-manager](/.claude/docs/secret-manager.md).
- `pre-push-lock-versions-check.sh` — блокирует push `main`, если в отправляемом коммите версии
  workspace в `bun.lock` не совпадают с `package.json` (package.json submodule — по записанному SHA);
  иначе `--frozen-lockfile` на сервере роняет деплой ВСЕХ приложений. Обход —
  `GIT_ALLOW_LOCK_VERSION_DRIFT=1 git push`. Тот же скрипт в режиме `--index` сверяет lock в
  `pre-commit-deps-integrity.sh` по записанному, а не по рабочему дереву. Разбор —
  [bun-lock-drift](/.claude/docs/bun-lock-drift-unpushed-commits-blocks-all-deploys.md).
- `pre-push-submodule-check.sh` — блокирует push letar, если записанный SHA submodule ещё не
  существует на его origin. Такой push ломает **не приложение-виновника, а весь деплой сразу**
  (`upload-pack: not our ref` внутри `git submodule update` — до выбора приложения). Обход —
  `GIT_ALLOW_UNPUSHED_SUBMODULES=1 git push`; проверить руками —
  `bash scripts/check-submodule-push-state.sh`. Разбор —
  [git-multi-agent-incidents](/.claude/docs/git-multi-agent-incidents.md).

### Проверки целостности монорепо

Проверки в `scripts/check-*` (патчи зависимостей, peer-диапазоны, намеренные пины версий,
дрейф electron, subpath-пути `@letar/*`, шаблоны `.gitignore` в submodule, неотправленные
коммиты submodule, брошенные worktree) собраны под общий раннер — актуальный состав всегда
у `--list`, не по этому списку:

```bash
bun scripts/check-all.mjs
```

`--list` — реестр с уровнями, `--group=deps` — подмножество, `--only=<id>` — точечно, `--ci` —
режим CI. Уровень **gate** роняет прогон, **warn** (накопленный долг) и **отчёт** — нет; до
2026-08-28 это различие существовало только в комментариях внутри самих скриптов.

Запускается автоматически в двух точках: pre-commit (узко — см. `pre-commit-deps-integrity.sh` и
`pre-commit-docs-index.sh` выше) и шаг `Integrity checks` в [ci.yml](/.github/workflows/ci.yml).

⚠️ **Зелёный CI на этих проверках ≠ зелено везде.** Приватные submodule в CI намеренно не
выкачиваются, поэтому `electron-drift` не видит `poster-microtext-desktop`, а `lib-subpath-paths` —
tsconfig приватных приложений. Раннер печатает «неполное покрытие» вместо того, чтобы молча
зеленеть на отсутствующих файлах ([verification-pitfalls](/.claude/docs/verification-pitfalls.md)),
но полное покрытие даёт только локальный прогон.

⚠️ **Не добавляй submodule пути в `.gitignore`** — Nx уважает gitignore и спрячет проекты из графа.

### Релиз npm-пакетов

Выпуск — вручную по тегу, не через `nx release`: поднять версию и `CHANGELOG.md`, коммит, push (только с одобрения владельца), тег `<пакет>-v<версия>` по порядку из `scripts/data/npm-published-packages.json` (`forms-core` → `forms-react` → `forms`, `forms-query`, `zenstack-form-plugin`, `form-mcp`). CI на тег запускает [publish-npm.yml](/.github/workflows/publish-npm.yml): сборка и проверки без прав на публикацию, затем `npm publish --provenance` по OIDC (токена npm нет). Letar Starter публикуется в `latest`, остальные пакеты — в `next`. PR проверяет [npm-packages.yml](/.github/workflows/npm-packages.yml). Процедура, разовые шаги владельца и найденные ловушки — [npm-publish-from-monorepo](/.claude/docs/npm-publish-from-monorepo.md).

### Технологический стек

Версии и диапазоны зависимостей смотри в [package.json](/package.json) корня и манифесте
нужного проекта. Точные версии разрешённых зависимостей записаны в [bun.lock](/bun.lock).

- **Node:** 24 | **Монорепо:** Nx | **Фреймворк:** Next.js | **UI:** React и Chakra UI
- **БД:** PostgreSQL + Prisma + ZenStack | **Формы:** @letar/forms + Zod
- **Тесты:** Vitest, Playwright | **Линтинг:** oxlint + ESLint | **Формат:** dprint | **PM:** Bun

### Методология

- **TDD:** Red → Green → Refactor
- **Планирование:** В проектах с `tasks/` (корень; приложения по мере перевода) задачи ведутся файлами: `bun scripts/tasks.mjs next <проект>`, формат — [tasks-per-file](/.claude/docs/tasks-per-file.md). В остальных — прежние `PLAN.md` и `PLAN_TESTING.md`. Просят то, чего нет в очереди, — сразу заводи задачу
- **Коммиты:** Делай автоматически после готовых изменений. Подними версию в package.json
- **Shared-first:** При написании любого компонента, хука или утилиты — сразу оценивай, нужно ли это другим приложениям. Если да — создавай в `libs/` и экспортируй через `@letar/*`, а не дублируй в `apps/`.
- **Приватность нового приложения:** До генерации выясни у Ками, где будет храниться код. Если он уже указал вариант, используй его. См. [шаг выбора приватности](/.agents/skills/create-new-app/SKILL.md#шаг-0--выбрать-приватность-репозитория).
- **Не создавай новые приложения/библиотеки руками:** `nx g @letar/generators:new-app <name>` (чистый Next.js + Chakra v3 каркас, без boilerplate, который потом вычищаешь) и `nx g @letar/generators:new-lib <name>` — см. `libs/generators/README.md`.
- **Документируй:** Найденные особенности добавляй в `.claude/docs/`. **Превентивно обновляй существующие doc-файлы** когда поведение системы изменилось, и **создавай новые** когда появился значимый паттерн/решение которого ещё нет в docs — не жди явного запроса. Это касается в том числе **UI/UX паттернов**: компонентов Chakra UI, паттернов форм, анимаций, адаптивной вёрстки, accessibility-решений. После изменения doc-файла добавь ссылку в раздел «Документация» этого файла если её ещё нет.

**Перед коммитом:** `nx run-many -t format --projects=<твои проекты>` → `nx lint` → `nx typecheck:tsgo`

⚠️ **`--projects` обязателен.** Голая `nx run-many -t format` заходит внутрь семи приватных
submodule (2089 файлов) и трогает чужие файлы, даже когда правок ноль; форма без
`--projects`/`--exclude` блокируется хуком `.claude/hooks/validate-bash.js`. Нужен прогон по
всему публичному репо — `dprint fmt` из корня (у него `cwd` в корне, `excludes` работают).
Разбор — [dprint-worktree-submodule-scope](/.claude/docs/dprint-worktree-submodule-scope.md).

⚠️ **Голая `nx format` (без `run-many -t`) — другая команда, она запускает Prettier мимо dprint**
и тоже блокируется хуком. Имена совпали случайно, не перепутай синтаксис. Второй канал той же
порчи — свой `targets.format` в `project.json` с `prettier --write` (480 файлов за один прогон):
[prettier-dprint-conflict-root-cause](/.claude/docs/prettier-dprint-conflict-root-cause.md),
запрет — [formatting.md](/.claude/rules/formatting.md).

⚠️ `lint` автоматически запускает oxlint первым (fast-fail), затем ESLint. `typecheck:tsgo` в 9-38x быстрее обычного typecheck.

**Окружение:** Windows (нативный), `nx` и `bun` глобальные (❌ НЕ `bunx nx`/`npx nx`). При передаче аргументов в underlying tool: `nx e2e app-e2e -- --project=chromium`
⚠️ `nx dev <app>` падает с `could not find bin metadata file` — у шима `node_modules/.bin/<name>.exe` нет парного `.bunx`; без `bun install --force` в общем чекауте: [bun-bin-shim-missing-bunx](/.claude/docs/bun-bin-shim-missing-bunx.md)

**MCP серверы:** nx-mcp, **letar** (объединяет studio-time/studio/umami/glitchtip/deploy/form/synth/
domwellbes-assist в один процесс), **letar-db** (все Postgres-базы), context-mode (плагин),
agent-mail. Документация внешних библиотек — desktop-расширение Context7, не проектный сервер.
Подробнее: [MCP серверы](/.claude/docs/mcp-servers.md)

⚠️ **Ревизия 2026-09-14: 22 записи в `.mcp.json` → 4.** Прежде чем возвращать в список что-то
удалённое — проверь, что инструмент будет вызываться, а не просто числиться (у выброшенных было
25–39 вызовов за 1779 сессий). Браузерная работа идёт через встроенный Claude Browser,
семантический поиск — через Grep и субагента Explore. Что с чем слито и почему, а также почему
`nx-mcp` обязан запускаться с `--minimal false` (иначе `nx_workspace` просто нет в списке
инструментов) — [mcp-servers.md](/.claude/docs/mcp-servers.md).

**⚠️ WebFetch заблокирован context-mode:** хук `pretooluse.mjs` блокирует `WebFetch` и перенаправляет на `mcp__context-mode__fetch_and_index(url, source)` + `mcp__context-mode__search(queries)`. Используй именно эти инструменты для загрузки внешних URL.

### Координация агентов (MCP Agent Mail)

**Таймер в Codex:** во все инструменты `time_*`, принимающие `sessionRef`, передавай явно
`CODEX_THREAD_ID` из окружения текущего чата. MCP-процесс может быть общим для нескольких чатов;
heartbeat хука использует идентификатор чата, поэтому PID MCP-процесса для привязки не подходит.

**ОБЯЗАТЕЛЬНО:** При начале работы пройди [старт сессии Agent Mail](/.claude/rules/agent-mail.md#старт-сессии) для активного сервера. На Rust фиксированное имя возобновляется с сохранением токена.

**Context Mode:** Автоматически сжимает вывод MCP (98% экономия). Команды: `/context-mode:stats`, `/context-mode:doctor`, `/context-mode:upgrade`. Подробнее: [MCP серверы](/.claude/docs/mcp-servers.md#context-mode)

**Артефакты (скриншоты, экспорты, временные файлы):** Сохраняй в `.claude/artifacts/` — папка в .gitignore, не засоряет git status. Используй `save_to_disk` с путём в эту папку.

**Комментарии в коде пиши на русском языке** — все комментарии, JSDoc, описания и пояснения в коде.

**⛔ Запрещены `export default`** — используй только именованные экспорты (`export function`, `export const`). **Исключения:** Next.js App Router файлы (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`).

**Критичные импорты:**

```typescript
// Формы — @letar/forms (ЕДИНСТВЕННЫЙ рекомендуемый подход)
import { ChakraFormField, FormGroup, useAppForm } from '@letar/forms'
// Валидация — Zod v4
import { z } from 'zod/v4'
// Генерируемые файлы — src/generated/
import { GenderFormSchema } from '@/generated/form-schemas/enums/Gender.form'
// ZenStack v3 — enhanced клиент из lib/db
import { getEnhancedPrisma } from '@/lib/db'
```

> Полный список импортов см. [Формы и валидация](/.claude/docs/forms.md)

**Воркфлоу:** Редактируй `schema.zmodel` → `nx zenstack:generate` → `nx db:push`. См. [База данных](/.claude/docs/database.md).

**Формы:** `schema.zmodel` `@meta("form.*", value)` (единственный синтаксис: legacy `/// @form.*`-комментарии убраны в zenstack-form-plugin 4.0.0) → `nx zenstack:generate` → `createForm()` инстанс → `form-mcp` MCP → `@letar/forms`. Каждое приложение **ОБЯЗАНО** иметь свой `createForm` инстанс (образец: `driving-school`). Если фичи нет — делегируй через agent-mail (`.claude/rules/form-delegation.md`). ⚠️ **Перед работой прочитай** `libs/forms/README.md`.

**Data Fetching:** Гибридный подход — React 19 хуки для форм, TanStack Query для списков. См. [Data Fetching](/.claude/docs/data-fetching.md).

**Мультитенантность:** `driving-school` — эталон реализации Better Auth Organizations + ZenStack access policies. См. `.agents/skills/zenstack-helper/reference/zenstack-better-auth.md`.

**Команды:** `nx dev|build|test|lint|format|typecheck:tsgo <app>`, `nx zenstack:generate|db:push|db:migrate|db:studio <app>`, `nx e2e <app>-e2e`. Подробнее: [environment](/.claude/docs/environment.md)

---

**Scope:** `@letar/*`

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- You have access to the Nx MCP server and its tools, use them to help the user
- When answering questions about the repository, use the `nx_workspace` tool first to gain an understanding of the workspace architecture where applicable.
- When working in individual projects, use the `nx_project_details` mcp tool to analyze and understand the specific project structure and dependencies
- For questions around nx configuration, best practices or if you're unsure, use the `nx_docs` tool to get relevant, up-to-date docs. Always use this instead of assuming things about nx configuration
- If the user needs help with an Nx configuration or project graph error, use the `nx_workspace` tool to get any errors

<!-- nx configuration end-->
