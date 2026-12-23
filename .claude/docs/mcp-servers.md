# MCP серверы

**ВАЖНО:** Всегда используй MCP серверы для актуальной документации вместо предположений о знаниях.

## Ревизия 2026-09-14: 22 записи в `.mcp.json` → 4

Каждая сессия Claude Code поднимает **все** записи `.mcp.json`, нужны они этой сессии или нет.
При нескольких параллельных сессиях (обычная практика в этом репозитории) это давало десятки
процессов и заметный расход RAM: `cmd /c bunx tsx` — цепочка процессов на каждый из 9 наших
TS-серверов, `pg-wrapper.mjs` порождал ещё дочерний Node или Python на каждую из 8 баз (3 из них
поднимали `uvx postgres-mcp` ради Pro-инструментов — EXPLAIN/health-check/подбор индексов, за всю
историю вызванных ~9 раз и регулярно не укладывавшихся в 30-секундный таймаут подключения).

Замер «до» (несколько живых сессий): 385 процессов, ~966 МБ working set, из них python 28,
uv/uvx 28, cmd 108.

**Решение:** 9 наших TS-серверов (studio-time, studio, umami, glitchtip, deploy, form, synth,
domwellbes-assist ×2) слиты в один процесс `letar`; 8 Postgres-серверов — в один процесс
`letar-db`, без Python. `chakra-ui`, `next-devtools` и проектный `context7` удалены — 25/17/39
вызовов за 1779 сессий, next-devtools к тому же регулярно падал на старте (см. ниже), context7
дублирует desktop-расширение (`mcp__Context7__*`). `nx-mcp` остался, но с закреплённой версией.

Итог: 4 записи в `.mcp.json` (`nx-mcp`, `letar`, `letar-db`, `agent-mail`), 3 stdio-процесса на
сессию вместо 21.

## Доступные MCP серверы

| MCP Сервер     | Реализация                                                      | Назначение                                                                                 |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **nx-mcp**     | `bunx nx-mcp@<закреплённая версия>`                             | Операции с Nx воркспейсом, проекты, таргеты, документация                                  |
| **letar**      | `.claude/mcp/letar.ts` (объединяет 9 наших фабрик, см. ниже)    | Тайм-трекер, деплой, формы, студия, аналитика, GlitchTip, синтезатор, наставник domwellbes |
| **letar-db**   | `.claude/mcp/letar-db.ts` (реестр `.claude/mcp/databases.json`) | SQL/схема ко всем Postgres-базам монорепо                                                  |
| **agent-mail** | HTTP, `http://127.0.0.1:8765/mcp`                               | Координация нескольких Claude Code сессий (см. ниже)                                       |

В Codex подключение задаётся в локальном `.codex/config.toml` секцией `[mcp_servers.letar-db]`.

### Локальный помощник Letar

Используй существующее подключение `letar` в Codex и Claude Code. По умолчанию из модуля
доступен `assistant_status`. [Маршрут помощника](/.claude/docs/letar-assistant.md) описывает
выбор режима, список инструментов и откат. Кеш графа привязан к рабочей копии.
Для ручной сборки выполни `bun scripts/assistant/graph.ts build` из корня.

После обновления фабрики переподключи `letar` через `/mcp` в Claude Code или открой новую сессию Codex.
В той же рабочей копии проверь `bun .claude/mcp/smoke.ts letar` и
`bun .claude/mcp/smoke-call.ts letar assistant_status`. Настройки и секреты клиентов держи локально.
Укажи `command = "bun"` (или абсолютный путь к Bun), `args = [".claude/mcp/letar-db.ts"]`
и `cwd` с абсолютным путём к корню Letar. Удали секции `postgres-*`, которые запускают удалённый
`pg-wrapper.mjs`. Доступ к базам определяется реестром `databases.json`. После перезапуска Codex
проверь, что сервер отдаёт инструменты `dbs`, `sql` и `schema`.

Документация любых внешних библиотек (React, TanStack и т.п.) — desktop-расширение Context7
(в Codex — `resolve_library_id`, затем `query_docs`), не отдельный проектный сервер.

### Nx MCP в Claude Code и Codex

Единая команда для Letar на Windows — `cmd /c bunx nx-mcp@0.25.5 C:/web/letar --no-minimal`.
В Claude Code её задаёт `.mcp.json`. Для Codex в локальном `.codex/config.toml`
используй такую же команду. Файл настроек Codex исключён из Git.

```toml
[mcp_servers.nx-mcp]
command = "cmd"
args = ["/c", "bunx", "nx-mcp@0.25.5", "C:/web/letar", "--no-minimal"]
```

При обновлении меняй оба запуска и пример ниже. Перезапусти подключение MCP и сверь
`tools/list`. У версии 0.25.5 в Letar [полный режим](https://nx.dev/docs/reference/nx-mcp)
даёт `nx_docs`, `nx_workspace`, `nx_workspace_path`, `nx_project_details`, `nx_available_plugins`,
`nx_generators` и `nx_generator_schema`. Набор инструментов CI зависит от окружения.
Проверь `nx_workspace_path` и `nx_project_details` для `@letar/forms`. Если доступен
только `nx_docs`, проверь флаг и активный процесс. В Nx 24.1.1 команда `nx mcp` запускает
`nx-mcp@latest` (см. [гонку распаковки](#bunx-race)).

**HTTP 500 в `nx_docs`, 21 декабря 2026.** Поиск отправляет текст запроса на
`https://nx.dev/api/query-ai-embeddings`. При прямом POST с нейтральным вопросом
и без локальных ключей сервис дважды вернул 500 с сообщением об отклонённом API-ключе.
Не публикуй тело ошибки. Локальные инструменты графа работают независимо от этого запроса.
При повторении сбоя используй [официальную документацию Nx](https://nx.dev/docs)
и локальные `nx show projects`, `nx show project <имя> --json`. Для проверки восстановления
повтори `nx_docs` с общим вопросом без приватных данных.

## letar — объединённый сервер наших TS-инструментов {#letar}

`.claude/mcp/letar.ts` — скрипт вне графа Nx (как раньше `pg-wrapper.mjs`), запускается напрямую
`bun` (без `bunx`/`cmd`). Каждая часть строится своей обычной фабрикой (`createXMcpServer` из
`libs/*`, `apps/synth`, `apps/domwellbes`), подключается к внутреннему in-memory MCP-клиенту (тот
же приём, что `libs/mcp-test-kit` использует в тестах — `InMemoryTransport.createLinkedPair()`),
и наружу отдаётся один слитый список инструментов/ресурсов/промптов. **Код библиотек и их
`server.spec.ts` не меняются** — они по-прежнему тестируются через `connectedClient` напрямую.

Изоляция сбоев: если файл части отсутствует (приватный submodule `apps/domwellbes` может не быть
на диске — CI, чужая машина) или падает при импорте/старте — эта часть пропускается со строкой
в stderr, остальные части продолжают работать.

### Части и их инструменты

| Часть       | Источник                              | Инструменты (префикс)                                                                                                                              |
| ----------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| studio-time | `libs/studio-time-mcp`                | `time_*` — тайм-трекер, см. [time-tracking.md](/.claude/rules/time-tracking.md); `time_log` — см. ниже                                             |
| studio      | `libs/studio-mcp`                     | `studio_client_*`/`studio_project_*`/`studio_recurring_*`/`studio_invoice_*`                                                                       |
| umami       | `libs/umami-mcp`                      | `umami_*` — см. ниже                                                                                                                               |
| glitchtip   | `libs/glitchtip-mcp`                  | `glitchtip_*` (`glitchtip_set_issue_status` — единственная запись, только по просьбе пользователя)                                                 |
| deploy      | `libs/deploy-mcp`                     | `deploy_*`, `run_e2e`, `e2e_status`, `e2e_wait` — см. ниже                                                                                         |
| form        | `libs/form-mcp`                       | `list_fields`, `get_field_props`, `get_field_example`, `get_form_pattern`, `get_directives`, `generate_form` + resources `form-docs://*` + prompts |
| synth       | `apps/synth/src/mcp`                  | `load_patch`, `play_demo`, `send_midi_sequence`, `generate_chord_pattern`, `highlight_param`, `focus_section`, `dim_all`                           |
| assist      | `apps/domwellbes/src/mcp` (submodule) | `assist_*` — наставник domwellbes, см. ниже                                                                                                        |

**Переименования во внешнем списке** (внутри своих лиц имена не менялись, только то, что видит
наружу `letar`): у deploy `list_servers`/`git_status`/`agent_health` стали `deploy_list_servers`/
`deploy_git_status`/`deploy_agent_health` — были голыми именами без префикса, риск столкновения
с чужим сервером. Всё остальное уже было с уникальным префиксом.

### ⚠️ Строгие входные схемы: неизвестный аргумент — ошибка, а не тишина {#strict-input-schemas}

`z.object` по умолчанию **молча отбрасывает** ключи, которых нет в схеме. Вызов с опечаткой или
выдуманным флагом проходит валидацию и выполняется с дефолтами: `run_e2e({ extraArgs })` запустил
весь набор Playwright вместо точечного прогона (2026-09-19). Поэтому инструменты с побочным
эффектом или с фильтрами объявлены как `z.strictObject` — лишний ключ даёт `isError: true` с
`Input validation error` до обращения к внешнему сервису (2026-09-21).

| Библиотека        | Строго                                                                                                                                                              | Не строго и почему                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `deploy-mcp`      | всё с аргументами: `deploy_app`, `deploy_infra`, `deploy_cancel`, `deploy_status`, `deploy_wait`, `run_e2e`, `e2e_status`, `e2e_wait`, `git_status`, `agent_health` | `list_servers` — без аргументов                                                                                         |
| `studio-mcp`      | все мутации и списки с фильтрами (`*_create`/`*_update`/`*_set_*`/`*_toggle`/`*_delete`/`*_send`/`*_mark_paid`/`*_cancel`, `*_list`, `time_entries`)                | `*_get` — единственный аргумент `id`, терять нечего                                                                     |
| `studio-time-mcp` | все, кроме `time_fix_internal_billable`                                                                                                                             | `time_fix_internal_billable` — без аргументов                                                                           |
| `umami-mcp`       | `umami_find_website`, `umami_get_website_stats`, `umami_create_website`                                                                                             | `umami_list_websites` — без аргументов                                                                                  |
| `glitchtip-mcp`   | `glitchtip_list_issues`, `glitchtip_get_issue_event`, `glitchtip_set_issue_status`                                                                                  | `glitchtip_list_projects` — без аргументов                                                                              |
| `form-mcp`        | —                                                                                                                                                                   | опубликован в npm, его вызывают внешние клиенты, лишние поля там не наша территория; инструменты — read-only справочник |

Где опасность конкретно: `studio_client_update`/`studio_project_update` — «полная замена»,
опечатка в необязательном поле молча стирает значение; `studio_recurring_delete({ id, dryRun })`
удалил бы по-настоящему; `studio_invoice_mark_paid({ id, amount })` закрыл бы счёт целиком, потому
что поле называется `amountKopecks`; `deploy_app({ app, staging: true })` ушёл бы в production;
`time_*({ session_ref })` писал бы время в таймер сессии по умолчанию.

Через `letar` схема доезжает как есть: агрегатор отдаёт клиенту `inputSchema` части без правок
(в JSON Schema появляется `additionalProperties: false`). Исключение — `assist_*`: `letar` сам
добавляет параметр `target` и вырезает его перед пересылкой, поэтому строгость части assist его не
затрагивает.

**Новый инструмент:** с мутацией или фильтром — `z.strictObject`, тест «валидный вызов + лишний
ключ» через `connectedClient`/`expectValidationError` (образцы — блоки «строгие входные схемы» в
`server.spec.ts` каждой библиотеки; красный тест первым, см.
[mcp-tool-handler-testing-pattern](/.claude/docs/mcp-tool-handler-testing-pattern.md)). Сознательно
принимать лишние поля — только если клиенты действительно шлют их штатно.

### ⚠️ Внутренний in-memory клиент режет любой вызов на 60с {#internal-client-timeout}

`letar` вызывает каждую часть через внутренний SDK-`Client`, а у `client.callTool()` без опции
`timeout` стоит `DEFAULT_REQUEST_TIMEOUT_MSEC = 60000`. Long-poll инструменты (`deploy_wait`/`e2e_wait` до
120с, `assist_wait`) на 60-й секунде обрывались с «Request timed out» — текст без нашего префикса
(`❌ deploy_wait на …`), потому что исключение бросает SDK до того, как часть-фабрика ответила.
Тот же ответ приходил и «раньше срока» (клиент отсчитывает 60с от вызова, а не от начала ожидания
в агенте). Проявилось 2026-09-21 на деплое letar-landing после консолидации 2026-09-14 (до неё
каждая часть была отдельным процессом без внутреннего hop'а).

Фикс — `INTERNAL_CALL_OPTIONS` в `.claude/mcp/letar.ts` (`timeout` 10 мин) на всех четырёх
вызовах. **Новая часть/long-poll инструмент:** собственный лимит ставь в самой части (как
`timeoutMs` в `agentRequest`), а не в агрегаторе; агрегатор лишь страхует от вечного зависания.
⚠️ Проверка — реальным вызовом дольше 60с: короткие тесты через `connectedClient` эту ловушку не
видят. Сообщение вида «Не удалось достучаться до агента … Unable to connect» — отдельная история
(fetch к SSH-туннелю не дотянулся), с этим таймаутом не связано.

### `time_log`: реальный интервал, а не «последние N минут» {#time-log-interval}

До 2026-09-23 `time_log` принимал только `minutes` и ставил запись на `[сейчас − minutes, сейчас]`.
Созвон 21:06–22:29 МСК, записанный в 22:42, встал на 21:19–22:42 и перекрылся с идущим с 22:30
таймером той же сессии — двойной учёт.

Теперь интервал задаётся любыми двумя из `startedAt`/`endedAt`/`minutes` (ISO-8601; **без зоны —
московское время**, с `Z`/`+03:00` — как есть); один `minutes` — прежнее поведение, один
`startedAt` — до текущего момента. studio (`resolveLogInterval` в `apps/studio/src/lib/time-mcp.ts`)
отвергает конец в будущем (допуск 60 с), длительность ≤ 0 или > 1440 мин и все три параметра
сразу. Пересечение с записями того же исполнителя, включая идущий таймер, запись **не блокирует**
— приходит строкой `⚠️` в ответе. Ответ показывает, куда запись встала на самом деле
(`23.09, 21:06–23.09, 22:29 МСК (83 мин)`).

Знаешь время события — передавай `startedAt`/`endedAt`, не `minutes`. Подробнее —
[README studio-time-mcp](/libs/studio-time-mcp/README.md).

### Наставник domwellbes: dev/prod через параметр `target`

Раньше — два отдельных stdio-процесса (`domwellbes-assist-mcp` и `domwellbes-assist-mcp-prod`),
переключение требовало почти всегда рестарта сессии (Claude Code не даёт реконнектить один
project-сервер из `.mcp.json` без рестарта всей сессии). Теперь один набор инструментов
`assist_*`, и у каждого — необязательный параметр `target: "dev" | "prod"` (по умолчанию `dev`).
Секреты (`ASSIST_MCP_SECRET`/`ASSIST_MCP_SECRET_PROD`, `ASSIST_BASE_URL`/`ASSIST_BASE_URL_PROD`)
берутся из `apps/domwellbes/.env.local` через `loadEnvCascade`, ровно как раньше. Если
`ASSIST_MCP_SECRET_PROD` не задан — `target: "prod"` в схеме инструмента просто не появляется,
недоступен только этот вариант, dev продолжает работать.

## letar-db — Postgres-сервер {#letar-db}

`.claude/mcp/letar-db.ts` + реестр `.claude/mcp/databases.json` (без секретов — только пути к
env-файлам, имена переменных, режим доступа и параметры туннеля). Три инструмента:

| Инструмент | Описание                                                                                                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dbs`      | Список зарегистрированных баз: имя, режим (`rw`/`ro`), поднят ли SSH-туннель                                                                                                                                      |
| `sql`      | Выполняет SQL на указанной базе (параметр `db`) — на `ro`-базах всегда в `READ ONLY` транзакции с `ROLLBACK`, на `rw` без обёртки (нужно для `CREATE INDEX CONCURRENTLY`/`VACUUM`). Вывод обрезается до 500 строк |
| `schema`   | Без `table` — список таблиц публичной схемы; с `table` — колонки и индексы                                                                                                                                        |

### Доступные базы

| База              | Режим | БД             | Подключение                       |
| ----------------- | ----- | -------------- | --------------------------------- |
| `domwellbes`      | rw    | domwellbes     | 5444 (dev)                        |
| `studio`          | rw    | studio_dev     | 5446 (dev)                        |
| `driving-school`  | rw    | driving_school | 5432 (dev)                        |
| `kami`            | ro    | lena_kami      | 5437 (dev), `MCP_LOCAL_URL`       |
| `grandslamcup`    | ro    | grandslamcup   | 5453 (dev)                        |
| `kami-prod`       | ro    | lena_kami      | туннель 5455 → 185.28.85.195:5437 |
| `studio-prod`     | ro    | studio         | туннель 5456 → 185.28.85.195:5455 |
| `domwellbes-prod` | ro    | domwellbes     | туннель 5457 → 185.28.85.195:5456 |

Прод-записи читают `MCP_PROD_RO_URL` из **локального** `apps/<app>/.env.docker` (роль `<app>_ro`, только
SELECT). Значение хранится и в `.env.docker.enc`; нет локального файла — `sops -d` из `.enc`, затем
`touch` на `.enc`, чтобы он остался новее plain (иначе хук `pre-commit-sops.sh` перешифрует копию поверх
`.enc`). Все три записи проверены 2026-10-01: чтение всех таблиц есть, записи нет.

`rw` = раньше `--pro restricted` (Postgres MCP Pro в режиме restricted — писать можно, DDL не
блокируется кодом; это НЕ было read-only, вопреки внешнему виду прежнего названия). `ro` = раньше
плоский `server-postgres` (каждый запрос всегда шёл в `BEGIN TRANSACTION READ ONLY`). **Запрет
записи в прод держится в коде** (`mode: "ro"` в реестре), не в разрешениях Claude Code — поэтому
`mcp__letar-db__*` можно смело держать в общем allow-листе.

**Добавить базу** — запись в `databases.json`, без рестарта сессии (реестр перечитывается на
каждый вызов `dbs`/`sql`/`schema`). Остальные БД монорепо (mandala, archetest, time,
animatrona-tracker, dashboard, form-develop) можно добавить по аналогии.

⚠️ **Хост SSH-туннеля — только литеральный IP, не `s2.letar.best`.** Под TUN-VPN хостнейм
резолвится в Fake-IP из диапазона `198.18.0.0/15`, SSH туда не доходит вовсе — тот же класс
ловушки, что [electron-net-fetch-tun-vpn](/.claude/docs/electron-net-fetch-tun-vpn.md).

⚠️ **Прод и dev легко перепутать по имени базы.** Для проверки прод-состояния использовать
только `<app>-prod`.

**Timestamp/timestamptz/date отдаются сырым текстом** (`pg.types.setTypeParser`) — закрывает
известный сдвиг TZ старых `postgres-*` MCP.

### Пример

```typescript
mcp__letar - db__sql({ db: 'domwellbes', sql: 'SELECT count(*) FROM "User"' })
mcp__letar - db__schema({ db: 'kami', table: 'Product' })
```

## Гонка распаковки `bunx @latest` {#bunx-race}

`bunx pkg@latest` использует одну общую temp-папку на все сессии
(`%LOCALAPPDATA%\Temp\bunx-<hash>-<pkg>@latest`) — при параллельном старте нескольких сессий
пакет перераспаковывается заново, и одна из сессий может подхватить процесс в момент, когда
файл рантайма ещё не на месте. Это была настоящая причина регулярных падений `next-devtools`
(`Cannot find module`/`ENOENT` на разные файлы каждый раз) — **не** отсутствие запущенного Next
dev-сервера, как можно было бы предположить. `nx-mcp@latest` подвержен тому же риску. Фикс —
закреплённая версия в `.mcp.json` (`nx-mcp@<версия>`, не `@latest`) — конкретная версия уже
лежит в кэше и не перераспаковывается. Обновлять версию вручную, когда нужно.

## Context Mode {#context-mode}

В Claude Code с активным хуком `pretooluse.mjs` прямой `WebFetch` блокируется.
Для загрузки внешнего URL используй `fetch_and_index(url, source)` и затем `search(queries)` из context-mode.

Плагин `context-mode` автоматически перехватывает вывод MCP-инструментов и сжимает его до попадания в контекст (315 KB → 5.4 KB, 98% сжатие). Работает прозрачно через хук.

```bash
/context-mode:stats   # Статистика экономии токенов за сессию
/context-mode:doctor  # Диагностика если что-то не работает
/context-mode:upgrade # Обновить плагин
```

### Инструменты для явного использования

| Инструмент              | Применение                                         |
| ----------------------- | -------------------------------------------------- |
| `execute`               | Запуск кода (10 языков) — только stdout в контекст |
| `execute_file`          | Обработка файла без загрузки содержимого           |
| `batch_execute`         | Несколько команд/запросов за один вызов            |
| `index`                 | Индексирование markdown-документов в SQLite FTS5   |
| `search(queries:[...])` | Батчевый поиск — несколько запросов сразу          |
| `fetch_and_index`       | URL → markdown → индекс                            |

Особенно полезен при: grep по большим файлам, Playwright снапшотах, анализе логов, GitHub API с длинными списками.

**Правило использования `index`:** Индекс эфемерный — живёт только в текущей сессии. Используй `index` точечно перед работой с конкретным файлом/библиотекой, потом ищи через `search`.

---

## Agent Mail MCP {#agent-mail}

На Windows Letar использует [Agent Mail Rust 0.3.41](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/releases/tag/v0.3.41)
по прежнему адресу `http://127.0.0.1:8765/mcp`. Сервер слушает только loopback.
Задача Планировщика Windows `Letar Agent Mail Rust` запускает его при входе и перезапускает
при сбое. Обёртка задачи опрашивает `/health/readiness` каждые три секунды и
поддерживает свежесть асинхронной проверки SQLite при простое. Данные хранятся в
`%LOCALAPPDATA%/Letar/AgentMailRust/mailbox`.

17 декабря 2026 года сервер запущен с пустой базой проекта `c-web-letar`.
46 фиксированных имён получили новые токены, записанные в приватную таблицу.
История, резервы и временные профили остались в остановленном Python-окружении.

Для существующего имени используй [порядок старта сессии Agent Mail](/.claude/rules/agent-mail.md#старт-сессии).
Команда `rust_session.py` проверяет токен через `unretire_agent`. Вызовы
`register_agent` и `macro_start_session` отключены в Rust-сервере, потому что
повторная регистрация заменяет токен. Для нового имени предусмотрен `create_agent_identity`.
Поля `send_message.sender_token` и `reply_message.sender_token` принимают актуальный токен.

### Откат на Python

Нативный запуск управляется задачей Планировщика и файлом
`%LOCALAPPDATA%/Letar/AgentMailRust/rust.enabled`. Для отката останови задачу,
проверь, что порт свободен, и убери этот признак. Восстанови старые токены из
`agent-fixed-names-python-backup.md` в каталоге установки. Затем верни политику
перезапуска и запусти исходные контейнеры по сохранённому файлу
`python-containers-before.json`. Контейнеры и их SQLite-том сохранены, в том
числе хранилище архива в слоях контейнеров.

Перед поиском исторических писем проверь `STORAGE_ROOT` каждого старого контейнера
через `docker inspect`, затем пути его слоя через `docker diff`. У обоих контейнеров
Windows-значение `C:/Program Files/Git/data/mailbox` на Linux разрешилось в
`/app/C:/Program Files/Git/data/mailbox`. В этих слоях нашлись более свежие письма,
чем в архиве общего тома `/data`. Для сверки делай отдельные копии исходников и
сопоставляй письма с SQLite по проекту, отправителю, теме, времени и телу. Одинаковый
ID встречался у разных писем, поэтому автоматическая дедупликация по ID здесь
непригодна.

---

## Deploy (@letar/deploy-mcp) {#deploy-mcp}

> В [режиме только s2](deployment.md#временный-режим-только-s2-с-13-декабря-2026)
> описания s1 и s3 относятся к прежней инфраструктуре. К прежним адресам не подключайся.

Структурированный слой над REST API `dashboard-agent` для управления деплоем — деплой
через типизированные инструменты вместо сырого SSH + парсинга stdout. Полная документация:
[libs/deploy-mcp/README.md](/libs/deploy-mcp/README.md).

Внутри `letar` (см. выше). В первую очередь для **deploy-agent-dev** (deploy agent).

### Tools

| Инструмент            | Описание                                                                                                                                                                                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deploy_list_servers` | Серверы + маппинг «приложение → сервер» (из `@letar/infra-config`)                                                                                                                                                                                                                                         |
| `deploy_agent_health` | Health-check (`GET /health`) — «сервер недоступен» vs «токен неверный»                                                                                                                                                                                                                                     |
| `deploy_git_status`   | Ветка, незапушенные/входящие коммиты — проверять перед деплоем                                                                                                                                                                                                                                             |
| `deploy_status`       | Статус деплоя + логи по курсору `sinceLine`; `phases[]`/`stalled`; `grep`/`regex`/`context`/`routeTable` — поиск по логу и таблица маршрутов Next.js (агент ≥ 0.18.1 хранит её отдельно от капнутого лога), ответ ≤ ~30 тыс. символов ([README](/libs/deploy-mcp/README.md#поиск-по-большому-логу-деплоя)) |
| `deploy_wait`         | Long-poll вместо ручного поллинга — отпускает раньше `waitSeconds` (≤120с) при смене фазы/терминале (PLAN-INFRA.md §38)                                                                                                                                                                                    |
| `deploy_cancel`       | Отмена текущего деплоя (SIGTERM)                                                                                                                                                                                                                                                                           |
| `deploy_app`          | Запуск деплоя (`target`: `production`\|`staging`; staging → s1) + e2e-gate                                                                                                                                                                                                                                 |
| `run_e2e`             | Playwright e2e на s1 против staging-контейнера (Фаза 2); строгая схема: только `app`/`baseUrl`/`project`/`grep`/`workers`                                                                                                                                                                                  |
| `e2e_status`          | Статус e2e-прогона + персистентный `lastStatus` (что читает gate)                                                                                                                                                                                                                                          |
| `e2e_wait`            | Long-poll вместо серии `e2e_status` — отпускает раньше `waitSeconds` (≤120с) при новых строках лога после `sinceLine` или завершении прогона                                                                                                                                                               |

### Таблица маршрутов Next.js: две копии регулярок, синхронность стережёт скрипт {#route-table-regex-sync}

Блок «Route (app)» … легенда «(Static)/(SSG)/(Dynamic)» из лога деплоя распознают две независимые
копии трёх констант — `ROUTE_HEADER_RE`, `LEGEND_RE`, `BLANK_RE`:
`apps/dashboard-agent/src/lib/deploy-route-table.ts` (агент вынимает блок из потока лога в
`DeployStatus.routeTables`) и `libs/deploy-mcp/src/log-tools.ts` (разбор лога и запасной путь для агента
старше 0.18.1). Агент собран изолированно от монорепо (`Dockerfile.production`) и не может
импортировать из `libs/`, поэтому дубль **намеренный** — в общую библиотеку его не выносят.

⚠️ Цена дубля: Next.js изменит формат вывода, кто-то поправит одну копию — агент и `deploy-mcp` начнут
молча искать разные блоки. Ни typecheck, ни lint, ни тесты каждой стороны этого не видят: у каждой свои
фикстуры, зелёные по построению. Поэтому в общем раннере есть проверка `route-table-regex-sync`
(`scripts/check-route-table-regex-sync.mjs`, уровень **gate**, в CI видна целиком):

```bash
bun scripts/check-all.mjs --only=route-table-regex-sync
```

- Сравнивается **исходный текст** литералов (тело и флаги), а не поведение: эквивалентная по смыслу
  регулярка в другой записи — тоже расхождение, правку нельзя сделать «наполовину».
- Потерянная константа (переименована в одной копии), объявление дважды, незакрытый или не
  компилирующийся литерал и отсутствующий файл — тоже красная, а не молчаливая зелень. Переименовал
  константу — правь список `CONSTANTS` в скрипте.
- Меняешь формат распознавания таблицы — правь **обе** копии в одном коммите. Остальные регулярки
  `log-tools.ts` (`TOP_ROUTE_RE`, `CHILD_PATH_RE`) агент не дублирует, сторож их не касается.
- Тесты сторожа (`scripts/check-route-table-regex-sync.test.mjs`) запускаются шагом `Scripts tests` в CI.

### `BUILD_ON_S1_APPS`, `E2E_GATED_APPS` перечитываются при каждом деплое {#build-on-s1-fresh}

⚠️ Процесс `letar` долгоживущий: `letar.ts` один раз делает `import()` для `libs/deploy-mcp/src/server.ts`,
тот статически берёт `@letar/infra-config`, и массив `BUILD_ON_S1_APPS` вычисляется при этом импорте.
Приложение, добавленное в список позже (пилоты §157 PLAN-INFRA-7.md), процесс не знал: `deploy_app`
отправлял сборку на s2 (прод-хост) вместо s1, без единой ошибки. Ловили руками — по времени старта
процесса (`Get-CimInstance Win32_Process`) против времени коммита (пилоты 1–3, mandala 2026-09-22).

Тот же механизм у e2e-гейта, и последствие тяжелее: приложение, добавленное в `E2E_GATED_APPS` после
старта процесса, деплоилось вообще без проверки (fail-open) — вместо блокировки. Список гейта перечитывается
так же, как `BUILD_ON_S1_APPS` (2026-09-22, `deploy-mcp` 0.7.2).

⚠️ До 2026-09-22 гейтов было два — warn-only `E2E_GATED_APPS` и fail-closed `HARD_GATED_APPS`
(строгое подмножество, инвариант закреплялся тестом). Владелец их схлопнул в один список, всегда
fail-closed — держать отдельный warn-only список для приложений, которые всё равно не должны там
годами оставаться, было только риском рассинхрона (история — комментарий у константы в
`libs/infra-config/src/index.ts`).

Решение принимается в `deploy_app` (`resolveDeployServer`, `evaluateE2eGate`), поэтому там же списки и перечитываются:

- `build-on-s1.ts` (`readDeployLists`) читает `libs/infra-config/src/index.ts` **текстом** один раз на
  `production`-вызов и разбирает два массива как литералы строк. Не `import()` с cache-busting: у Bun
  (рантайм `letar.ts`) и у vite-node (тесты) разная семантика кеша модулей по query-строке, чтение файла
  одинаково везде. Имя файла историческое — сначала в нём читался один `BUILD_ON_S1_APPS`.
- Читается файл рабочего дерева (тот же, что импортирован), а не `origin/main`: правка списка в общем
  чекауте видна сразу после коммита, без `git fetch` на каждый деплой. Ограничение — если список изменили
  только удалённо и `git pull` в чекауте deploy-mcp не сделан, инструмент увидит старый файл; на этот случай
  `deploy-affected.sh --remote-release` на s1 сам отказывает приложению, которого нет в списке на s1.
- ⛔ **Нет молчаливого отката на s2 и нет молчаливого «гейта нет».** Файл не прочитан, объявления нет или
  массив записан не литералом (spread, константа, вычисление) — `deploy_app` возвращает `isError` с причиной
  и не обращается к агенту. Формат записи — контракт: комментарий у `BUILD_ON_S1_APPS` в `infra-config` его
  называет, охранный тест `build-on-s1.spec.ts` роняет CI, если разбор реального файла разошёлся с двумя
  импортированными константами.
- `staging` списки не читает (всегда s1, без гейта) и битым файлом не блокируется.
- Расхождение с тем, что процесс запомнил при старте, видно в ответе строкой «<СПИСОК> перечитан из файла…»
  — объясняет, почему маршрут или гейт не те, что дал бы устаревший список; строка есть и в отказе гейта.
- Описание инструмента `deploy_app` больше не интерполирует `E2E_GATED_APPS`: описание регистрируется один
  раз при старте, перечисленный в нём список устаревал бы (и вводил бы в заблуждение) так же, как массив.

Что **не** покрыто: остальные константы `infra-config` (`SERVERS`, `SERVER_APPS`) по-прежнему фиксируются
при старте. Сам код `deploy-mcp` (не списки) по-прежнему подхватывается только перезапуском. Процесс,
стартовавший **до** изменения (0.7.0 — списки маршрута; 0.7.2 — списки гейтов), нового кода не содержит — ему
нужен один последний перезапуск; после него правки списков рестарта не требуют.

Тест — `server.tools.spec.ts` («BUILD_ON_S1_APPS перечитывается при каждом вызове» и «E2E_GATED_APPS
перечитывается при каждом вызове»): сервер создаётся один раз, файл правится между вызовами
того же настоящего `Client` (подход — [mcp-tool-handler-testing-pattern](/.claude/docs/mcp-tool-handler-testing-pattern.md));
путь к файлу подменяется опцией `createDeployMcpServer({ infraConfigPath })`.

### Соединение и секреты

- **SSH-туннель** `ssh -L <localPort>:localhost:3100 -N deploy@<host>` (s2 → 13100, s1 → 13101), поднимается лениво.
- **Bearer-токен** читается из `apps/dashboard-agent/.env.docker` (или расшифровывается из `.env.docker.enc` через `sops`) — не хранится в `.mcp.json`.
- **Диагностика:** начинай с `deploy_agent_health` — различает недоступность сервера и неверный токен.

## Umami (@letar/umami-mcp) {#umami-mcp}

Доступ к self-hosted Umami (`stats.letar.best`) через её REST API. Полная документация:
[libs/umami-mcp/README.md](/libs/umami-mcp/README.md). Внутри `letar` (см. выше).

| Инструмент                                        | Описание                                   |
| ------------------------------------------------- | ------------------------------------------ |
| `umami_list_websites`                             | Все сайты, заведённые в Umami              |
| `umami_find_website({ domain })`                  | Проверить, заведён ли домен                |
| `umami_get_website_stats({ websiteId, period? })` | Статистика сайта за период (1h/24h/7d/30d) |
| `umami_create_website({ name, domain })`          | Завести новый сайт в Umami                 |

## Form (@letar/form-mcp) {#form-mcp}

MCP для AI-ассистентов, работающих с @letar/forms и @letar/zenstack-form-plugin. Полный контекст
о 40+ field-компонентах, паттернах форм и директивах. **npm:** `@letar/form-mcp` — тот же пакет
публикуется отдельно и работает как самостоятельный сервер вне монорепо. Внутри `letar` (см. выше).

### Tools

| Инструмент          | Описание                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_fields`       | Список 40+ типов полей, фильтр по категории (text, number, date, select, special)                                                                   |
| `get_field_props`   | Пропсы и документация конкретного поля                                                                                                              |
| `get_field_example` | TSX код-пример использования поля                                                                                                                   |
| `get_form_pattern`  | Полные примеры: crud-create, crud-edit, multi-step, offline, i18n, from-schema, declarative, server-action                                          |
| `get_directives`    | Описание директив zenstack-form-plugin — возвращает и основной `@meta("form.*", value)` (поле `example`), и legacy `@form.*` (поле `legacyExample`) |
| `generate_form`     | Генерация кода формы по спецификации полей                                                                                                          |

### Resources

Документация доступна через `form-docs://` URI: `fields`, `form-level`, `schema-generation`,
`offline`, `i18n`, `zenstack`, `api-reference`.

### Prompts

`create-form`, `add-field`, `migrate-form`.

## Конфигурация

Все MCP серверы настроены в `.mcp.json`:

```json
{
  "mcpServers": {
    "nx-mcp": { "command": "cmd", "args": ["/c", "bunx", "nx-mcp@0.25.5", "C:/web/letar", "--no-minimal"] },
    "letar": { "command": "bun", "args": [".claude/mcp/letar.ts"] },
    "letar-db": { "command": "bun", "args": [".claude/mcp/letar-db.ts"] },
    "agent-mail": { "type": "http", "url": "http://127.0.0.1:8765/mcp" }
  }
}
```

После изменения `.mcp.json` требуется перезапуск Claude Code — за исключением новой базы в
`databases.json` (letar-db) или другой части в `letar`, которые подхватываются самим скриптом
без правки `.mcp.json`, но **процесс всё равно перезапускается только с новой сессией** (Claude
Code не даёт реконнектить project-сервер без рестарта).

✅ **`.mcp.json` версионируется** — в нём нет секретов: пароли БД лежат в `.env.local`/`.env.docker`
(gitignored), `databases.json` содержит только пути к этим файлам, токен деплой-агента читается
из `apps/dashboard-agent/.env.docker`. `root@185.28.85.195` для туннелей — не секрет, SSH-доступ
туда требует ключа из `~/.ssh/`.

## Смоук-проверка без Claude {#smoke}

`.claude/mcp/smoke.ts` поднимает `letar`/`letar-db` как реальный дочерний stdio-процесс и печатает
`listTools`/`listResources`/`listPrompts`:

```bash
bun .claude/mcp/smoke.ts letar
bun .claude/mcp/smoke.ts letar-db
```

`.claude/mcp/smoke-call.ts` — разовый вызов конкретного инструмента:

```bash
bun .claude/mcp/smoke-call.ts letar-db sql '{"db":"domwellbes","sql":"select 1"}'
```

## ⚠️ typecheck — отдельный скрипт, не `nx run-many` {#typecheck}

`.claude/mcp/*.ts` — вне графа Nx (нет `project.json`), поэтому `nx run-many -t typecheck:tsgo`
их не видит и никогда не видел. Найдено при миграции `@modelcontextprotocol/sdk` v1→v2
(PLAN-INFRA-7.md §184): годами копившееся расхождение типов, скрытое тем, что смоук-проверка
выше гоняет реальный процесс и типы не проверяет — `letar.ts` возвращал `Promise<unknown>` из
хендлеров `tools/call`/`resources/read`/`prompts/get` вместо строго типизированного
`CallToolResult`/`ReadResourceResult`/`GetPromptResult`, `letar-db.ts` падал `TS2769` на
`registerTool('dbs', ...)` — оба функционально работали (Bun выполняет `.ts` без проверки типов),
но без сети безопасности.

Гейт — `bun scripts/check-mcp-typecheck.mjs` (зарегистрирован в `scripts/check-all.mjs` как
`mcp-typecheck`, `severity: gate`), вызывает `tsgo --noEmit -p .claude/mcp/tsconfig.json`. Этот
`tsconfig.json` — отдельный от `tsconfig.base.json` файл именно для этой папки: `rootDir` поднят
до корня репозитория (`"../.."`) — иначе `TS6059`, потому что `letar-db.ts` импортирует
`libs/pg-url/src/lib/feature.ts` относительным путём с расширением `.ts` (нужным Bun для
разрешения ESM-спецификатора), для чего конфигу нужен `allowImportingTsExtensions: true`
(безопасно только вместе с `noEmit: true`, который здесь и так стоит).

Правишь хендлер `setRequestHandler`/`registerTool` в этих файлах — аннотируй явный возвращаемый
тип (`Promise<CallToolResult>` и т.п. из `@modelcontextprotocol/server`). Без явной аннотации
TS расширяет литералы (`type: 'text'` → `string`) до того, как успевает подобрать нужную
перегрузку — тот же механизм, что в разделе [«Диагностика TS2769 в новом туле»](/.claude/docs/mcp-server-pattern.md#диагностика-ts2769-в-новом-туле) выше по
экосистеме `libs/*-mcp`, только здесь это не сама либа, а её потребитель-агрегатор.
