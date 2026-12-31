# Changelog

Все значимые изменения в Dashboard Agent документируются здесь.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 0.20.5 — 2026-12-31

- DG-011. Проверки входа и расписаний больше не опрашивают выведенное из эксплуатации приложение Aboi.

## 0.20.4 — 2026-12-28

- Исправлено кодирование фильтра возраста при очистке Docker build cache.
- Планировщик регистрирует ошибку cron-роута агента и отправляет уведомление, даже если сам HTTP-ответ имеет статус 200 (DG-010).

## 0.20.3 — 2026-12-27

- Обновлены зависимости `@fastify/rate-limit` до `11.3.1`, `imapflow` до `2.15.2`, `systeminformation` до `6.5.0` (LT-522).

## 0.20.2 — 2026-12-12

- Маршрут `/api/deploy/app/pinned` требует полный SHA и передаёт его скрипту сборки. Старый маршрут сохранён.

## [Unreleased]

### Planned

- Отправка метрик в Dashboard
- WebSocket для real-time

## [0.20.1] — 2026-12-12

### Fixed

- В реестр приложений добавлен Notebook на s2 в соответствии с `@letar/infra-config`.

## [0.20.0] — 2026-10-07

### Added

- **`GET /api/e2e/wait`** — long-poll версия `/api/e2e/status` (параметры `app`, `runId`, `sinceLine`,
  `waitSeconds` по умолчанию 60, кап 120с под Fastify/nginx-таймауты на туннеле). Держит запрос, пока
  в логе не появятся строки после `sinceLine` или прогон не завершится; ответ — снапшот `/status`.
  Каркас ожидания — `lib/long-poll.ts` (`waitUntil`, `parseWaitMs`); снапшот вынесен в `buildSnapshot`.
  Клиент — инструмент `e2e_wait` в `libs/deploy-mcp`.

## [0.19.1] — 2026-09-30

### Removed

- **Бэкап Nginx Proxy Manager на s2** — задача `nginx-backup-s2`, маршрут `POST /api/nginx/backup`,
  `GET /api/nginx/backups` и `lib/nginx-backup.ts`. NPM снят с s2 и s3 (боевой прокси — Traefik с
  2026-08-31), архивировать нечего. Задача добавлена в `RETIRED_JOB_IDS`: с живого
  `cron-jobs.json` она уйдёт при первой загрузке конфигурации после деплоя.

## [0.19.0] — 2026-09-26

### Added

- **`POST /api/deploy/app`: необязательное `seedArgs`** (`lib/seed-args.ts`, `routes/deploy.ts`) —
  аргументы сида из белого списка (`--sync-texts`, `--dry-run`), уходят в `deploy-affected.sh` как
  `--seed-arg <arg>`. Только вместе с `seed: true`; `--dry-run` только с `--sync-texts`. Принятые
  `seedArgs` возвращаются в ответе эхом — по нему `deploy-mcp` отличает старого агента, который
  неизвестное поле молча игнорирует. Разбор — `libs/deploy-mcp/README.md § Аргументы сида`.

## [0.18.4] — 2026-09-23

### Fixed

- **Фильтрованный `run_e2e` больше не пишет зелёный статус гейта** (`routes/e2e.ts`,
  `lib/e2e-last-status.ts`). Прогон с `grep`/`project` проверяет не весь набор, но записывал
  `passed: true` в `.last-e2e-status/<app>.json` — прод-гейт принимал точечную проверку одного теста
  за полный зелёный прогон (domwellbes, 2026-09-23). Теперь зелёный фильтрованный прогон файл не
  трогает, красный пишет `passed: false, filtered: true` с фильтрами. Полные прогоны пишут
  `filtered: false`. `workers` фильтром не считается.

## [0.18.3] — 2026-09-23

### Changed

- **Лимит e2e-прогона — 30 минут вместо 15** (`routes/e2e.ts`, `E2E_RUN_TIMEOUT_MS`). Полный набор
  domwellbes при workers=4 шёл ~15 минут и убивался на 91%: гейт в `deploy_app(production)` не мог
  стать зелёным в принципе. Смысл таймаута прежний — зависший прогон помечается failed.

## [0.18.1] — 2026-09-22

### Added

- **Таблица маршрутов Next.js хранится отдельно от лога деплоя** (`PLAN-INFRA-6.md` §157). Лог
  капится `MAX_OUTPUT_LINES = 2000`, старые строки вытесняются; деплой с s1-сборкой даёт ~2200
  строк (kami), а «Route (app)» печатается шагом `nx build` в начале фазы `build` — то есть в
  вытесняемой части. Теперь `appendOutput` вынимает блок «Route (app)» … легенда «(Static)/
  (SSG)/(Dynamic)» из потока по мере поступления в `DeployStatus.routeTables` (до 4 блоков по
  ≤ 600 строк; сквозные `fromLine`/`toLine`, флаг `complete`). `GET /api/deploy/status` отдаёт
  поле; `deploy_status({ routeTable: true })` в deploy-mcp берёт таблицу оттуда, даже когда её
  строки уже вытеснены из `output`. Общий лимит лога намеренно **не поднят**: каждая персистация
  в Redis (debounce 1 с) пишет весь деплой одним JSON, лимит ×3 утроил бы этот трафик и память
  20 записей истории, а таблица занимает килобайты.
- Модуль `lib/deploy-route-table.ts` (чистая функция `captureRouteTableLine`) + тесты; тест
  `deploy-history.spec.ts` — таблица переживает вытеснение через настоящий `appendOutput`.

### Changed

- `GET /api/deploy/wait` и `GET /api/deploy/history` поле `routeTables` не отдают (поллинг и
  краткая история остаются лёгкими); записи, восстановленные из Redis без поля, получают `[]`.

## [0.18.0] — 2026-09-21

### Added

- **Production-деплой на s1: «сборка здесь, релиз на s2»** (`PLAN-INFRA-6.md` §157). `POST
  /api/deploy/app` на s1 больше не отвергает `staging: false`, а запускает `deploy-affected.sh` с
  `--remote-release`. Допустимость приложения решает сам скрипт по `BUILD_ON_S1_APPS`
  (`libs/infra-config`): список здесь не дублируется, агент собран изолированно от монорепо.
  Пока список пуст, любой production-запрос на s1 заканчивается отказом скрипта, а не деплоем.

### ⚠️ Порядок выката

- До включения первого приложения в `BUILD_ON_S1_APPS` должен быть настроен канал s1→s2
  (`scripts/setup-release-channel.sh`, запускает владелец) — иначе скрипт остановится на проверке
  ключа `~/.ssh/s1_release_ed25519`.

## [0.17.0] — 2026-09-19

### Changed

- **Роль сервера `s3` → `s1`** (`PLAN-INFRA-6.md` §188). После разноса старого s3 роль
  «staging + e2e-раннер» живёт на s1 (`185.56.162.213`), а настоящий s3 — хранилище без агента.
  Ключ `s3` убран из `CronServer` и `getCurrentServer()` (теперь `'s1' | 's2'`), guard'ы в
  `routes/deploy.ts` и `routes/e2e.ts` проверяют `'s1'`.
- `docker-compose.s3.yml` → `docker-compose.s1.yml`: `SERVER_NAME=s1.letar.best`,
  `DEPLOY_SERVER_NAME=s1`, токен `AGENT_TOKEN_S1`, локальный env-файл `.env.s1-e2e.local`.
- Cron-задачи: `server: 's1'` вместо `'s3'`; id `traefik-backup-s3`, `next-cache-cleanup-s3`,
  `nx-cache-cleanup-s3`, `registry-gc-s3` → `-s1`. Старые id добавлены в `RETIRED_JOB_IDS`
  (иначе остались бы в живом `cron-jobs.json` и дублировали запуск); расписание/`enabled`,
  правленные через UI, у новых id — дефолтные.

### ⚠️ Порядок выката

- **Переименовать на сервере `.env.s3-e2e.local` → `.env.s1-e2e.local`** (если файл есть) до
  деплоя: `env_file` с `required: false` при отсутствии файла молча не прокинет
  `DEV_SESSION_TOKEN` в e2e-раннер.
- `AGENT_TOKEN_S3` в `.env.docker.enc` переименован в `AGENT_TOKEN_S1` (значение то же) —
  деплой без нового `.enc` упадёт на `${AGENT_TOKEN_S1:?…}`.
- Код и `docker-compose.s1.yml` должны ехать одним деплоем: старый контейнер запущен со
  `SERVER_NAME=s3.letar.best`, а новый код `s3` не распознаёт (fallback `s2`).

## [0.16.5] — 2026-09-06

### Added

- **Плановый ретеншн тегов Docker Registry (s3)** — job `registry-gc-s3` (`50 4 * * *`),
  TS-порт `scripts/registry-gc.sh` (`lib/registry-gc.ts` + `routes/registry-gc.ts`,
  `POST /api/cron/registry-gc`). `fetch` вместо `curl`/`jq`, `garbage-collect` через
  `dockerode` (`container.exec()`), не `docker-cli`. Секреты `REGISTRY_USER`/`REGISTRY_PASS` —
  в `.env.docker.enc`. Закрывает разрыв, описанный в `infra/registry/README.md`
  (`PLAN-INFRA-6.md` §157).

## [0.16.4] — 2026-09-06

### Changed

- **Рефакторинг: `lib/cron.ts` (1187 строк) разнесён на 7 тематических модулей** —
  `cron-types.ts`, `cron-default-jobs.ts`, `cron-config.ts`, `cron-logs.ts`,
  `cron-logs-redis.ts`, `cron-execution.ts`, `cron-scheduler.ts`. Сам `cron.ts` остаётся тонкой
  точкой входа с реэкспортами, внешние импорты (`src/index.ts`, `src/routes/cron.ts`) не менялись.
  Поведение не менялось.

## [0.16.3] — 2026-09-06

### Fixed

- **Гонка старта: восстановление состояния из Redis падало раньше готовности клиента.** На s2 при
  каждом рестарте агента обе функции восстановления писали в лог
  `Stream isn't writeable and enableOfflineQueue options is false` и молча продолжали с пустым
  состоянием: история деплоев (`rehydrateFromRedis`) и логи выполнения cron
  (`rehydrateExecutionLogsFromRedis`). Причина — `createRedisClient` работает в режиме
  `lazyConnect: true` и вызывает `connect()` **не дожидаясь результата**, поэтому `getRedis()`
  отдаёт клиент со статусом `connecting`; вместе с `enableOfflineQueue: false` (осознанный выбор
  после инцидента 2026-08-08, см. `lib/with-timeout.ts`) команда в этом окне отклоняется
  немедленно. `try/catch` ошибку честно ловил, но **повторной попытки не было** — через доли
  секунды Redis уже отвечал, а состояние в памяти оставалось пустым и затиралось первым же новым
  персистом. Практическое следствие: после self-deploy агента `deploy_status` через deploy-mcp
  отвечал `Deploy <id> not found in history`, затем `No deploys yet` — финальный статус
  собственного деплоя нельзя было получить штатным путём.
- Новое в `lib/redis.ts`: `waitForRedisReady(client, timeoutMs)` (ждёт события `ready`, выходит
  досрочно по `end`) и `getRedisWhenReady(label, timeoutMs)` — клиент, гарантированно готовый
  принять команду, либо `null`. Обе функции восстановления переведены на него.
  ⚠️ Офлайн-очередь ioredis **не возвращена** — предыдущий фикс менял бесконечное зависание на
  быстрый отказ, и это по-прежнему верный размен; недостающая часть была в том, чтобы не
  отправлять команду до готовности.
- Ожидание ограничено по времени (`REDIS_READY_TIMEOUT_MS = 3000`): агент обязан подниматься при
  полностью лежащем Redis. Проверено вживую — при недоступном Redis старт занимает 3.0с, дальше
  не блокируется, предупреждение печатается **один раз** (второй вызов уходит мгновенно: в
  `@letar/redis-client` уже взведён флаг `connectionFailed`). Внешние границы `withTimeout` у
  вызывающих подняты до `REDIS_READY_TIMEOUT_MS + 2000` — при равных значениях таймаут срабатывал
  бы ровно в момент готовности клиента и снова терял состояние.
- `rehydrateExecutionLogsFromRedis()` в `index.ts` получила границу по времени (`withTimeout`),
  которой у неё не было вовсе: вызов стоит внутри `try/catch`, выполняющего `process.exit(1)`, —
  то есть повисший Redis имел право не пустить агента подняться (доктрина `lib/with-timeout.ts`).
- Тесты `lib/redis.spec.ts` (7): готовность сразу, ожидание события `ready`, отказ по таймауту,
  досрочный выход по `end` (и статусом, и событием), снятие слушателей в обоих исходах.
  Дополнительно проверено на живом Redis: в одном процессе старый путь (`getRedis()` + команда)
  воспроизводит ровно прод-ошибку, новый за 13мс восстанавливает 2 записи истории и логи cron.
- ✅ **Подтверждено на проде** (s2, образ `80b3c8c45`, деплой 86с, `exitCode: 0`): в логах старта
  нового контейнера `[deploy] Восстановлено 1 записей истории деплоя из Redis` и
  `[Cron] Восстановлено 188 записей логов выполнения из Redis (41 задач)`, ни одной строки
  `Stream isn't writeable`. Эффект проявился **уже на этом деплое**, хотя ожидался только на
  следующем: старый контейнер успевает персистить запись о своём деплое до смены, а новый — уже
  с фиксом — читает её на старте. Со стороны deploy-mcp `deploy_wait` впервые досмотрел
  self-deploy до конца и отдал финальный статус с полным списком фаз (полутора часами ранее на
  том же месте — `not found in history` → `No deploys yet` и добивание через SSH).

## [0.16.2] — 2026-09-06

### Added

- Плановая чистка `.nx/cache` (`lib/nx-cache-cleanup.ts`, cron-задачи `nx-cache-cleanup-s2`/`-s3`,
  `40 4 * * *`) — удаляет записи `.nx/cache/<hash>` старше `NX_CACHE_CLEANUP_DAYS` (по умолчанию
  2 дня, тот же порог, что у `next-cache-cleanup.ts`). Найдено при разборе инцидента 100%-диска
  на s2 06.09.2026: `.nx/cache` занимал 64GB — больше, чем Docker images (13GB) и build cache
  (17GB) вместе взятые, и для него не было вообще никакой чистки, ни разовой, ни плановой.
  Разбор — `.claude/docs/docker-prune-cold-layer-network-flake.md` (дополнение).

## [0.16.1] — 2026-09-06

### Added

- Per-app канареечный мониторинг доставки email для domwellbes (`lib/domwellbes-email-canary.ts`,
  новая cron-задача `domwellbes-email-canary-check`, `15 * * * *`): в отличие от общей
  `email-canary-check` (технический `canary@letar.best`), эта проверка шлёт через РЕАЛЬНЫЙ
  SMTP-аккаунт приложения (`getAppSmtpConfig('domwellbes')`, читает уже смонтированный
  `/secrets/domwellbes.env`) на выделенный служебный ящик `canary-domwellbes@letar.best` и ждёт
  получения через IMAP (`waitForCanaryMessage`, экспортирован из `email-canary.ts` для
  переиспользования). Найдено поводом: провижининг login-canary аккаунта domwellbes 28.08.2026
  упёрся в `501 5.1.1 User does not exist` — ящик не существовал вовсе (разобрано 05.09.2026,
  фикс — `.claude/docs/maddy-creds-create-missing-imap-acct.md`). `GET
  /api/cron/domwellbes-email-canary-check/status` — снимок состояния без нового прогона.
- `getAppSmtpConfig()` в `app-secrets.ts` — читает `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/
  `SMTP_USER`/`SMTP_PASSWORD` приложения из того же файла, что и `CRON_SECRET`.

## [0.16.0] — 2026-09-04

### Added

- Наблюдатель за `@letar/jobs`-задачами тиража §75 (PLAN-INFRA-4.md): новая cron-задача
  `jobs-observer-check` (`*/15 * * * *`, `lib/jobs-observer.ts`) опрашивает `GET /api/jobs/status`
  шести приложений (`dashboard`, `driving-school`, `dsperevod`, `aboi`, `time`, `svoichuzhie`) и
  алертит `CRON_FAILED` на два сигнала, ни один из которых сама задача не показывает наружу
  тревогой: `autoSchedule: false` при включённой задаче (та самая находка пилота 13.08.2026 —
  забытый `JOBS_ENABLED` даёт полную тишину без единой ошибки) и пропущенный тик (ожидавшийся
  `nextRunAt` прошёл с запасом, а `lastRunAt` его не догнал). Оба дебаунсятся тем же
  `shouldRepeatAlert`, что email-канарейка и свежесть бэкапов — алерт не молчит навсегда, пока
  проблема жива. `GET /api/cron/jobs-observer-check/status` — снимок состояния без нового опроса.
  Первый шаг из открытых пунктов §75 («`dashboard-agent`: режим наблюдателя»); монтирование
  `.env.docker` пяти уже мигрированных приложений и retire их дубль-записей в
  `DEFAULT_CRON_JOBS` намеренно не трогались — это отдельный шаг после того, как наблюдатель
  подтвердит себя на проде.

## [0.15.32] — 2026-09-03

### Fixed

- Cron `s2-pageview-count`/`s2-ssl-check`/`dashboard-heartbeat` дёргали удалённые
  `/api/cron/*`-роуты (404 каждые 10 мин, GlitchTip-алерт) — коммит `8ebecdfe` того же дня убрал
  их из `DEFAULT_CRON_JOBS`, но не добавил в `RETIRED_JOB_IDS`, а `loadAllCronJobs()` не удаляет
  запись из живого `cron-jobs.json` сама по себе. Добавлены в `RETIRED_JOB_IDS`.

## [0.15.31] — 2026-09-03

### Changed

- Документация: `schedule` в `DEFAULT_CRON_JOBS` явно помечен как только стартовое значение —
  решение владельца (PLAN-INFRA-3.md §56), расписание живёт исключительно в UI дашборда
  (`PATCH /api/cron/jobs/:id`) и код его не перетирает. Поведение `loadAllCronJobs()` не менялось,
  только комментарии — оно и раньше не сверяло `schedule`.

## [0.15.30] — 2026-08-31

### Added

- Реестр `LOGIN_CANARY_<APP>_EMAIL`/`_PASSWORD` (9 пар) добавлен в `apps/dashboard/.env.docker.enc`.
- Все 9 канареечных аккаунтов провижинены на проде через `/api/admin/login-canary-setup`
  (`emailVerifiedSet: true` везде).

### Verified

- Живая проверка сквозной цепочки алерта: временный сброс `emailVerified` на `dsperevod`,
  2 подряд `login-canary-check` → `alerted: true` → `AUTH_LOGIN_CANARY_FAILED` подтверждённо
  дошёл до Telegram. PLAN.md §71 п.3.3 закрыт полностью.

## [0.15.29] — 2026-08-28

### Fixed

- `login-canary-setup`: реальный прогон по всем 9 приложениям после фикса `0.15.28` дал
  `signUpOk: true` везде, но `emailVerifiedSet: false` с `relation "user" does not exist` — прямой
  SQL-запрос `markEmailVerified()` обращался к таблице `"user"` (нижний регистр), а фактическое
  имя таблицы во всех 9 приложениях — `"User"` (ZenStack/Prisma без `@@map(...)` использует имя
  модели как есть). Исправлено на `"User"`.

## [0.15.28] — 2026-08-28

### Fixed

- `login-canary-check`/`login-canary-setup` (0.15.27) не работали для 4 из 9 приложений:
  `auth-hub`/`animatrona-tracker` не имели порта/хоста в реестре `server-config.ts`
  (rollout-профиль без фиксированного контейнера — внутренний порт всегда `3010`, добавлен явно);
  остальные (`aboi`, `domwellbes`, `dashboard`, `svoichuzhie`, `dsperevod`, `mandala`) получали
  `403 MISSING_OR_NULL_ORIGIN` или необработанное исключение (mandala — 500 с пустым телом,
  better-auth без явного `trustedOrigins` крашится на отсутствующем `Origin`, а не отдаёт 403) —
  оба HTTP-вызова теперь шлют заголовок `Origin` со значением `BETTER_AUTH_URL` приложения,
  прочитанным из уже смонтированного `/secrets/<app>.env` (`getAppOrigin()` в `app-secrets.ts`) —
  без хардкода доменов в публичном коде (часть из 9 приложений — приватные submodule).

## [0.15.27] — 2026-08-28

### Added

- Синтетическая канареечная проверка входа (PLAN.md корня §71 п.3.3) — новая cron-задача
  `login-canary-check` (каждые 30 минут, `lib/login-canary.ts`): POST `/api/auth/sign-in/email`
  канареечными учётными данными на каждое из 9 приложений с реальным credential-входом (aboi,
  domwellbes, mandala, animatrona-tracker, dashboard, auth-hub, driving-school, svoichuzhie,
  dsperevod — остальные приложения либо только SSO через Ключницу, либо только другие OAuth).
  Дополняет `account-issuer-check.ts` (ловит один конкретный класс регрессии) — эта проверка
  ловит любую поломку входа тем же способом, каким её обнаружил бы реальный пользователь: любой
  ответ, отличный от HTTP 200, — провал. Алерт `AUTH_LOGIN_CANARY_FAILED`, порог 2 неудачи подряд
  (как у `email-canary.ts`), повтор при каждом удвоении числа неудач через `alert-policy.ts`.
  Учётные данные — реестр `LOGIN_CANARY_<APP>_EMAIL`/`_PASSWORD` в `apps/dashboard/.env.docker.enc`
  (читается из уже смонтированного `/secrets/dashboard.env`, новых mount'ов в
  `docker-compose.production.yml` не потребовалось — все 9 приложений уже были смонтированы для
  `database.ts`).
- `POST /api/admin/login-canary-setup` (`lib/login-canary-setup.ts`) — одноразовый провижининг
  канареечного аккаунта в одном приложении: регистрирует через `/api/auth/sign-up/email` самого
  приложения (пароль хешируется его собственным алгоритмом, включая bcrypt driving-school), затем
  напрямую в БД снимает `emailVerified`, чтобы канарейка не получала `EMAIL_NOT_VERIFIED` вместо
  реальной проверки входа. Идемпотентен — повторный вызов на существующий аккаунт не ошибка.

## [0.15.26] — 2026-08-28

### Fixed

- `errorResponse<T>()` (введён в `0.15.23`) фактически не был применён к `routes/deploy.ts` —
  запись в `CHANGELOG.md`/`PLAN.md` про «`deploy.ts` (20)» отражала намерение, а не код: файл
  выпал из прошлой правки. Теперь все 20 мест (ранние return'ы валидации + catch-блоки) реально
  заменены на `errorResponse(...)`. Два места (`error: deploy.error`, тип `string | undefined`)
  потребовали `?? 'Unknown error'` — `errorResponse<T>` принимает обязательный `string`, литерал
  раньше пропускал `undefined` благодаря опциональности `ApiResponse.error`. Control flow не
  менялся.

## [0.15.25] — 2026-08-28

### Changed

- Дедуп завершения разовых docker-команд (`pull`/`restart`/`compose-up`) в `routes/deploy.ts` —
  повторяющийся блок `running = false` + `endTime` + опциональный `error` + `flushPersist`
  (6 повторений, по 2 на каждый из трёх хендлеров) вынесен в `finishDeploy()`
  (`lib/deploy-history.ts`). Не тронут `attachDeployProcessHandlers` в `lib/deploy-process.ts` —
  похожий, но не идентичный паттерн для long-running `nsenter`-процесса (там ещё
  `appendOutput` с текстом, `exitCode`, `currentProcess = null`, `releaseHostLock()`).

## [0.15.24] — 2026-08-28

### Changed

- Декомпозиция `routes/deploy.ts` (927 строк) — три независимые заботы вынесены в отдельные
  модули: `lib/deploy-history.ts` (ring-buffer истории деплоев, long-poll `EventEmitter`),
  `lib/deploy-history-redis.ts` (best-effort персистентность в Redis, `rehydrateFromRedis`),
  `lib/deploy-process.ts` (жизненный цикл `nsenter`-процесса деплоя, `runDockerCommand`).
  `routes/deploy.ts` (659 строк) — теперь только регистрация HTTP-роутов и вызовы этих
  модулей. Логика и поведение не менялись, комментарии-объяснения (например про
  `withTimeout` вокруг `rehydrateFromRedis`) перенесены вместе с кодом.

## [0.15.23] — 2026-08-28

### Changed

- Рефакторинг: общий литерал ошибки `{success: false, error, timestamp: new
  Date().toISOString()}` (ранние return'ы валидации и catch-блоки, не подошедшие под
  `apiHandler<T>` целиком) вынесен в `errorResponse<T>(error)` (`lib/api-handler.ts`) —
  компаньон `apiHandler<T>`. Заменено 56 мест в тех же 10 файлах `routes/`: `deploy.ts` (20),
  `cron.ts` (10), `e2e.ts` (9), `env.ts` (6), `docker.ts` (5), `database.ts` (2),
  `traefik.ts`/`nginx.ts`/`git.ts`/`acme-dns.ts` (по 1). Control flow не менялся, только
  сам литерал.

## [0.15.22] — 2026-08-28

### Changed

- Рефакторинг: общий try/catch → `ApiResponse<T>` (обычный успех/исключение, без
  ранних return'ов и без вычисления `success`/`error` из полей результата) вынесен
  в `apiHandler<T>(fn)` (`lib/api-handler.ts`) и применён к 27 GET/POST-хендлерам в
  `system.ts` (9), `docker.ts` (8 из 11), `database.ts` (3 из 4), `git.ts` (2 из 3),
  `cron.ts` (1 из 6), `traefik.ts`/`acme-dns.ts`/`nginx.ts` (по 1 из 2), `email-canary.ts`
  (1 из 2). Осознанно НЕ тронуты (задокументировано, не унифицировано ради унификации):
  ранние return-валидации до вызова бизнес-логики без исключения (`docker.ts`
  control/images-pull/prune, весь `cron.ts` кроме списка задач), `success`/`error`,
  вычисляемые из вложенных полей результата, а не из факта исключения (`git.ts` pull,
  `database.ts` backup, `traefik/acme-dns/nginx.ts` backup), и `deploy.ts` целиком —
  там try/catch не единственная логика хендлера, обобщение потеряло бы читаемость.

## [0.15.21] — 2026-08-28

### Changed

- Рефакторинг: 8 идентичных регистраций `POST /api/cron/<name>` (`docker-prune`,
  `next-cache-cleanup`, `staging-idle-shutdown`, `backup-freshness-check` ×3,
  `log-scan`, `health-check`, `email-canary-check`, `account-issuer-check`) вынесены
  в общий `defineCronRoute<T>(fastify, path, runner)` (`lib/cron-route.ts`). Поведение
  не менялось — та же схема тела, тот же `try/catch` в `ApiResponse<T>`. GET
  `/api/cron/email-canary-check/status` не тронут — другая форма (sync-геттер, нет схемы тела).

## [0.15.20] — 2026-08-28

### Added

- Ежедневная cron-проверка `account-issuer-null-check` (04:00 s2): подключается к БД каждого
  из 14 приложений с моделью Account (`lib/account-issuer-check.ts`) и выполняет
  `SELECT count(*) FROM "Account" WHERE issuer IS NULL`. Дополняет статический гейт схемы
  (`scripts/check-better-auth-schema.mjs`) — тот ловит отсутствие поля `issuer` в
  `schema.zmodel`, эта проверка ловит соседний класс отказа: поле есть, но одна из строк
  осталась с `issuer = NULL` (see PLAN.md корня §71 п.3.2). Алерт `AUTH_ACCOUNT_ISSUER_NULL`
  шлётся в dashboard с первой же находки, повтор — тем же паттерном удвоения, что у
  `backup-freshness.ts` (§62): не спамит, но и не замолкает навсегда, пока проблема жива.
- `domwellbes` добавлен в `APP_CONFIG` (`lib/database.ts`) — раньше отсутствовал, из-за чего
  `dashboard-agent` не мог подключиться к его БД ни для бэкапов, ни для новой проверки.

## [0.15.19] — 2026-08-28

### Added

- Новая cron-задача `next-cache-cleanup` (s2+s3, ежедневно 04:30): удаляет `apps/<app>/.next/cache`
  для приложений, не пересобиравшихся ≥2 дня — отдельный от Docker build cache источник места в
  host-чекауте, замер s2 показал ~34GB суммарно, часть протухла месяцами

## [0.15.18] — 2026-08-28

### Added

- Новая cron-задача `staging-idle-shutdown` (s3, ежечасно): гасит staging-контейнеры (app+db),
  не пересоздававшиеся ≥24ч (`docker stop`, не `rm` — volume остаётся). Закрывает основной вклад в
  занятую память s3 (до 16 постоянных staging-инстансов, ~6.5Gi RSS без пользы), см.
  `.claude/docs/s3-staging-host-memory-pressure.md`

## [0.15.17] — 2026-08-25

### Changed

- Точный пин `dockerode` заменён на диапазон `^5.0.1` (продолжение PLAN-INFRA-4.md §107)

## [0.15.16] — 2026-08-22

### Fixed

- Ещё две зависимости держали собственный пин, расходящийся с корневым `package.json`: `pg`
  `^8.14.0`→`^8.23.0`, `@fastify/cors` `^11.0.0`→`^11.3.0`. Тот же класс проблемы, что чинили
  для `imapflow`/`dockerode`/`fastify`/`node-cron`/`cron-parser`/`systeminformation` в
  `0.15.14`/`0.15.15`. `typecheck` и полный прогон `test` (111 тестов, 15 файлов) зелёные после
  апгрейда — используемый в коде API `pg.Client` (`lib/database.ts`) и регистрация
  `@fastify/cors` (`src/index.ts`) не изменились.

## [0.15.15] — 2026-08-22

### Fixed

- Пять зависимостей держали собственный пин, расходящийся с корневым `package.json`:
  `cron-parser` `^5.0.0`→`^5.10.0`, `dockerode` `^4.0.6`→`5.0.1` (мажорный апгрейд), `fastify`
  `^5.2.3`→`^5.12.0`, `node-cron` `^3.0.3`→`^4.6.0` (мажорный апгрейд), `systeminformation`
  `^5.25.11`→`^5.33.1`. Тот же класс проблемы, что чинили `imapflow` в `0.15.14` —
  версии зависимостей задаются только в корневом `package.json`. `typecheck` и полный
  прогон `test` (111 тестов, 15 файлов, включая `email-canary`/`cron`/`docker`) зелёные после
  апгрейда — используемый в коде API `dockerode`/`node-cron` не изменился.

## [0.15.14] — 2026-08-22

### Fixed

- `imapflow` держал собственный пин `^1.4.7`, расходящийся с корневым `^1.7.1`
  (`apps/domwellbes` уже был на `^1.7.1`) — bun хостил рядом обе версии в `node_modules/.bun`.
  Выровнено на `^1.7.1`, `bun.lock` теперь резолвит единственную версию `imapflow@1.7.1` во всех
  четырёх местах.

## [0.15.13] — 2026-08-22

### Fixed

- **Три cron-эндпоинта (`time`, `svoichuzhie`, `driving-school`) никогда не вызывались агентом**,
  хотя `CRON_SECRET` был на месте и `.env.docker` смонтирован — их id просто не было в
  `DEFAULT_CRON_JOBS`. У `time`/`svoichuzhie` пробел был двойной: ни того, ни другого приложения
  не было в `APP_REGISTRY` (`server-config.ts`) — `getAppUrl()` не смог бы их вызвать даже после
  регистрации задачи. Добавлены `time-notifications` (`* * * * *`, каждую минуту — уведомления о
  вехах чувствительны к `5min`-подписке), `svoichuzhie-cleanup` (`0 * * * *`, порог зависания
  заказа — 2 часа) и `driving-school-reminders` (`0 * * * *`). Порт/host `time`/`svoichuzhie`
  добавлены и в канон `@letar/infra-config`, синхронизацию подтверждают
  `server-config.guard.spec.ts`/`app-registry.guard.spec.ts`. Найдено аудитом чек-листа
  `.claude/docs/cron-endpoint-registration-checklist.md` (заведён после того же класса бага в
  domwellbes, задача №68).

## [0.15.12] — 2026-08-22

### Refactor

- **`waitForCanaryMessage` (email-canary) переведена на общий helper `withImapDeadline`
  (`@letar/email`).** Тот же приём (слушатель `'error'` + `Promise.race` с жёстким дедлайном +
  безусловный `client.close()`) независимо появился в `domwellbes` (RFQ email-поллинг) —
  вынесено в библиотеку, поведение не меняется. См.
  `.claude/docs/imapflow-error-listener-hang-pitfall.md`.

## [0.15.11] — 2026-08-19

### Fixed

- **`~/.ssh` в `docker-compose.production.yml` создавал буквальный каталог `~` вместо
  примонтированных SSH-ключей.** Self-deploy dashboard-agent идёт через `nsenter` в хост
  (`deploy-affected.sh` сам отмечает: "HOME may not be set"), а без переменной `HOME` docker
  compose не раскрывает тильду — трактует её как обычный сегмент относительного пути. В
  результате на сервере копился пустой каталог `apps/dashboard-agent/~/.ssh/` (найдено аудитом
  бэкапов), а реальный `/root/.ssh` внутри контейнера не монтировался вовсе — git remote
  операции, если до них доходило, работали бы без ключей. Утечки SSH-ключей не было: каталог
  создавался пустым, ключи в него не копировались.
  - Фикс — явный абсолютный путь `/home/deploy/.ssh:/root/.ssh:ro` вместо `~/.ssh:/root/.ssh:ro`.
  - Артефакт на сервере (`/home/deploy/letar/apps/dashboard-agent/~/`) — ручная уборка,
    не автоматизирована этим фиксом.

## [0.15.10] — 2026-08-14

### Added

- **Автоматическая ежедневная чистка Docker (`docker-prune`, 04:00 МСК).** Новая cron-задача
  (`lib/docker-prune.ts`, `POST /api/cron/docker-prune`) вызывает `pruneImages`/`pruneBuilder`
  без `-a` и без фильтров — удаляет только dangling-образы (осиротевшие слои после того, как
  `deploy-affected.sh` переставляет тег `:latest`/`:staging` на новый билд) и неиспользуемый
  build-кэш. Ничего с активным тегом или ссылкой контейнера не трогает — SHA-теги для отката
  (retention последних 3 в `deploy-affected.sh`) в безопасности.
  - **Причина:** `deploy-affected.sh` снимает старые SHA-теги, но `docker rmi` по тегу не
    удаляет слои под общими тегами — они просто теряют все теги и остаются dangling до ручной
    чистки. При ~20 приложениях с частыми деплоями копилось неограниченно: диск s2 дошёл до
    91% (157G/174G), ручная чистка `docker image prune -a` вернула 19GB.

## [0.15.9] — 2026-08-14

### Fixed

- **Дедуп DISK_HIGH алертов — по устройству, не по точке монтирования.** Docker пробрасывает в
  контейнер `dashboard-agent` несколько bind-mount'ов (`/etc/hostname`, `/etc/resolv.conf`,
  `/home/deploy/letar`, `/home/deploy/lego` и т.п.), физически лежащих на одном разделе хоста.
  Дебаунс по `disk:${mount}` создавал отдельный алерт на каждую точку монтирования при
  переполнении одного диска — до двух десятков одинаковых Telegram-уведомлений за одно
  превышение порога. Теперь дедуп по `disk.fs` (устройство): один алерт на физический диск.

## [0.15.8] — 2026-08-12

### Added

- **`aboi-birthday-promo`** — новая cron-задача в `DEFAULT_CRON_JOBS` (`0 8 * * *`), вызывает
  `aboi:/api/cron/birthday-promo`.
- **`aboi-approve-referrals`** — новая cron-задача (`0 3 * * *`), вызывает
  `aboi:/api/cron/approve-referrals`. Миграция последнего cron-эндпоинта aboi со старого
  паттерна (внешний crontab + `Authorization: Bearer`) на `verifyCronSecret()`.

### Fixed

- **`aboi` не имел `port`/`host` в `APP_REGISTRY`/`APP_PORTS`/`APP_HOSTS`** — был зарегистрирован
  только с `server: 's2'`, поэтому `getAppUrl('aboi', ...)` бросал бы «Неизвестное приложение»
  при любой попытке dashboard-agent вызвать `aboi` по HTTP (cron/алерты). Не всплывало раньше,
  потому что ни одна cron-задача aboi не была зарегистрирована в этой системе. Добавлено
  `port: 3018, host: 'aboi-app'` в канон (`libs/infra-config`) и локальную копию
  (`server-config.ts`), guard-тесты обоих зелёные.

## [0.15.6] — 2026-08-12

### Removed

- 6 задач `studio-*` (send-reminders, recurring-invoices, close-stale-timers,
  check-budget-alerts, biweekly-hourly-invoices, check-long-timers) убраны из
  `DEFAULT_CRON_JOBS` и добавлены в `RETIRED_JOB_IDS` — переехали в планировщик
  `@letar/jobs` внутри самого studio (PLAN-INFRA.md §75). ⚠️ Деплоить не раньше studio
  с `JOBS_ENABLED=true` — иначе окно, где задачи не выполняет никто.

## [0.15.2] — 2026-08-08

### Changed

- `acme-dns-backup.ts`/`nginx-backup.ts` смигрированы на общий `tar-backup.ts` (вынесен в
  0.15.0). Публичный API не изменился. Устранён унаследованный дефект — зависающий `mkdir` при
  `ENOENT` вместо явной ошибки.

## [0.15.1] — 2026-08-08

Хотфикс: 0.15.0 не стартовал на s3 (crash loop). Причина **не в 0.15.0** — дефект лежал в
`routes/deploy.ts` и ждал сервера без Redis; s3-инстанс был на версии двухнедельной давности,
поэтому первый же деплой свежей версии его и вскрыл.

### Fixed

- `deployRoutes` делал `await rehydrateFromRedis()` **при регистрации плагина**. При недоступном
  Redis команда не падает сразу: у ioredis `enableOfflineQueue: true` по умолчанию, команда уходит
  в очередь до подключения. `await` держится **дольше 10 секунд** → Fastify убивает плагин по
  своему таймауту (`AVV_ERR_PLUGIN_EXEC_TIMEOUT`) → crash loop всего агента.
  ⚠️ Уточнение по логу с s3 (2026-08-08, после фикса): промис в итоге **отклоняется** —
  `MaxRetriesPerRequestError`, — просто позже, чем Fastify готов ждать. Первая формулировка здесь
  была «не завершался НИКОГДА»; это неточно и сбило бы отладку: искать надо не вечно висящий
  запрос, а слишком медленный.
  ⚠️ Форма отказа важнее самого отказа: не «работаем без Redis», как обещает библиотека, а смерть
  приложения. `try/catch` внутри `rehydrateFromRedis` не спасал — исключения не происходило вовсе.

### Added

- `lib/with-timeout.ts` + тесты. История деплоев необязательна (кеш в памяти), поэтому
  восстановление ограничено 3 секундами и продолжает старт без неё.

### Правило, вынесенное из инцидента

**Сетевой вызов на пути старта приложения обязан иметь границу по времени.** Без неё любая внешняя
зависимость получает право не пустить сервис подняться — включая необязательную, без которой он
спроектирован работать.

⚠️ Не закрыто: `enableOfflineQueue: false` в `@letar/redis-client` был бы корневым фиксом (сейчас
обещание «graceful degradation» ложно для любого, кто дождётся команды до подключения), но меняет
поведение всех потребителей, включая хранилище сессий `@letar/auth`. Отдельное решение, не хотфикс.

## [0.15.0] — 2026-08-08

Бэкап секретов Traefik на s3 (PLAN-INFRA.md §48 M2). Заведён сразу после переезда s3 с NPM на
Traefik: до него утверждение «на s3 бэкапить нечего — там нет прод-БД» было верным и записано в
`backup-architecture.md`, а M2 сделало его ложным. Пробел создался не забывчивостью, а изменением
состава системы — секунду назад его действительно не было.

### Added

- `lib/traefik-backup.ts` + `routes/traefik.ts` (`POST /api/traefik/backup`,
  `GET /api/traefik/backups`). Архивирует три источника, все обязательные: файл аккаунтов lego с
  тремя per-name аккаунтами acme-dns (`media`/`ipfs`/`gateway`), `infra/traefik/acme/acme.json`
  (приватные ключи всех сертификатов s3) и `infra/traefik/auth/` (`basicAuth` дашборда).
  ⛔ Первый источник невосстановим **без владельца**: регистрация в acme-dns закрыта, новый аккаунт
  выдал бы новые `fulldomain` и потребовал бы вручную переделать три `CNAME` у регистратора.
- `traefikTarget()` в `backup-freshness.ts` + `POST /api/cron/traefik-backup-freshness-check`.
  Отдельная цель, а не расширение `acmeDnsTarget()`: **другой сервер**, и свежий архив на s2 не
  должен закрывать отсутствие архива на s3.
- Cron-задачи `traefik-backup-s3` (03:45) и `traefik-backup-freshness-check` (каждые 6ч), обе с
  `server: 's3'`.
- Монтирование `/home/deploy/lego:/home/deploy/lego:ro` в `docker-compose.s3.yml` — файл лежит вне
  workspace.

### Changed

- `lib/tar-backup.ts` — общая механика tar-бэкапов вынесена из копипасты. В агенте уже лежали две
  почти идентичные реализации (`acme-dns-backup.ts`, `nginx-backup.ts`), обе **без тестов**; третья
  копия превратила бы совпадение в систему. Новый модуль покрыт тестами (`tar-backup.spec.ts`),
  сохраняет инвариант «отсутствие любого источника — ошибка, а не неполный архив» и права `600`.
  ⚠️ Две старые реализации пока живут своими копиями: миграция ждёт тестов на их текущее поведение,
  переписывать рабочие прод-бэкапы вслепую опаснее временного дублирования.

### Fixed

- **Унаследованный дефект, найденный тестами:** в старых бэкапах каталог создавался через
  `spawn('mkdir', …)`, и ошибка запуска процесса не обрабатывалась вовсе — висел только
  `mkdir.on('close')`. При `ENOENT` промис не резолвился **никогда**: бэкап не падал, а молча
  зависал до таймаута вызывающего. На Linux `mkdir` всегда есть, поэтому дефект не проявлялся.
  В `tar-backup.ts` каталог создаётся через `fs/promises`, ошибка возвращается явно.
  ⚠️ В `acme-dns-backup.ts`/`nginx-backup.ts` дефект **остаётся** — чинится их миграцией на общий
  модуль.

## [0.14.0] — 2026-08-08

Аудит `health-check.ts`/`log-scan.ts` на тот же класс дефекта, что §62 (email-канарейка) и
0.13.0 (`backup-freshness.ts`): вызов `postDashboardAlert()` без проверки boolean-возврата.
Дедупликация в этих двух файлах устроена иначе, чем в email-canary/backup-freshness (см.
`lib/json-state-file.ts` — level-triggered по метрике/БД, edge-triggered переход состояния
контейнера, `restarting` вообще без дебаунса), поэтому общий счётчик `shouldRepeatAlert` из
`lib/alert-policy.ts` сюда не подошёл — фикс сделан точечно под каждый механизм, без изменения
самой семантики "когда алертить".

### Fixed

- **`checkMetricThresholds` (CPU/память/диск).** `state.metricsAlerted[key]` выставлялся в
  `isOver` безусловно, не дожидаясь исхода `postDashboardAlert()`. Недоставленный алерт помечал
  метрику как «уже уведомили» — до восстановления ниже порога повтора не было. Теперь состояние
  продвигается в `true` только если алерт реально доставлен; иначе следующий прогон, пока метрика
  всё ещё над порогом, повторяет попытку.
- **`checkContainers` (`CONTAINER_DOWN`).** `state.containerStates[name]` записывал новое
  (не-`running`) состояние контейнера сразу после вызова алерта, независимо от доставки. Из-за
  этого следующий прогон уже не видел перехода `running → exited` и не повторял алерт. Теперь
  состояние продвигается только при успешной доставке. `CONTAINER_RESTARTED` не тронут — он и так
  не дебаунсится, алертит каждый прогон, пока контейнер в `restarting`.
- **`checkDatabases` (`DATABASE_DOWN`)** — тот же фикс, что для метрик.
- **`log-scan.ts`.** Курсор `lastSeenAt[container]` продвигался до конца новых строк независимо
  от исхода `postDashboardAlert()`. Недоставленный алерт терял найденные строки с ошибками
  навсегда — они уходили за курсор и больше не считались «новыми». Теперь курсор продвигается
  только при успешной доставке; иначе те же строки попадут в «новые» на следующем сканировании.

## [0.13.0] — 2026-08-08

Перенос той же пары дефектов и того же фикса из версии 0.12.0 (email-канарейка) в
`backup-freshness.ts` — проверку свежести бэкапов Maddy и acme-dns. Общая формула повтора
алерта вынесена в `lib/alert-policy.ts` (`shouldRepeatAlert`), используется обоими модулями.

### Fixed

- **Алерт о стухшем бэкапе отправлялся ровно один раз и замолкал навсегда.** Булев флаг
  `alerted` взводился при первом обнаружении и не сбрасывался, пока не появлялся свежий файл —
  даже если бэкап продолжал стареть дальше (или переставал приезжать вовсе много дней подряд).
  Заменён на счётчик `consecutiveFailures` + `alertedAtFailures`: уведомление повторяется при
  каждом удвоении числа подряд-неудачных прогонов (порог — 1, дальше 2, 4, 8… с учётом того, что
  проверка гоняется раз в 6 часов, а не раз в час, как email-канарейка).
- **Факт вызова `postDashboardAlert` не отличался от факта доставки.** Состояние писало
  «уже алертили», даже если dashboard отверг запрос или был недоступен. Теперь исход отправки
  пишется в `lastAlertDelivered`, и недоставленный алерт повторяется на следующем же прогоне.
- **Слияние состояния при первом прогоне после деплоя.** На диске лежит состояние старой формы
  (`{ alerted: boolean }`, без новых полей) — `loadJsonState` теперь мержится с дефолтом
  (`{ ...defaultFreshnessState(), ...loadJsonState(...) }`), а не подставляется как есть, иначе
  новые поля пришли бы `undefined` и логика повтора сравнивала бы с `NaN`.

## [0.12.0] — 2026-08-08

Починка email-канарейки по итогам разбора §62 `PLAN-INFRA.md`: она была красной 17 дней при
полностью исправной почте, и об этом никто не узнал.

### Fixed

- **External-нога искала письмо только в INBOX** и потому не была зелёной ни разу с рождения
  (1682 неудачи = все прогоны с 22.07). Gmail принимал все письма и клал их в спам: 1684 письма
  в папке «Спам», ноль во входящих. Теперь письмо ищется **во всех папках** ящика; найденное в
  спаме считается доставленным и отдельно помечается флагом `deliveredToSpam` + предупреждением
  в dashboard — доставка формально есть, но до человека письмо не дойдёт.
- **Получатель внешней ноги приходил скрытой копией** — отсутствие адреса в `To:`/`Cc:` при
  повторяющейся каждые 15 минут теме и было главным спам-признаком. Оба получателя переведены
  в `To:` одного письма.
- **Алерт отправлялся ровно один раз и замолкал навсегда.** Булев флаг `alerted` взводился при
  первом пересечении порога и сбрасывался только успехом, которого не было. Заменён на
  `alertedAtFailures` — уведомление повторяется при каждом удвоении числа неудач (3, 6, 12, 24…).
- **Факт отправки алерта не отличался от факта доставки.** `postDashboardAlert` глотал ошибку и
  возвращал `void`, поэтому состояние записывало «уже алертили» даже когда в БД dashboard не
  появлялось ни одной записи (проверено: за 22.07 и 02.08 записей нет вовсе). Теперь функция
  возвращает `boolean`, исход пишется в `lastAlertDelivered`, и недоставленный алерт повторяется
  на каждом прогоне.
- **`\Seen` не проставлялся ни разу за 17 дней** — 1695 писем, все непрочитанные. `messageFlagsAdd`
  вызывался внутри активного `for await (… client.fetch())`, за ним сразу шли `return` и
  `logout()`. Вынесен из цикла итерации, выполняется отдельным локом.

### Changed

- **Расписание — раз в час вместо каждых 15 минут.** 96 писем в сутки в оба ящика избыточны для
  проверки «ходит ли почта вообще», и сама по себе такая частота — спам-признак: одинаковые письма
  каждые 15 минут. Порог алерта снижен с 3 неудач до 2, поэтому время до уведомления выросло не
  вчетверо, а с 45 минут до 2 часов.
- Поиск письма переведён с клиентского перебора конвертов (`fetch({ seen: false })`) на серверный
  `SEARCH` по теме — размер ящика больше не влияет на проверку.
- Служебный ящик `canary@letar.best` **чистится за собой**: найденное письмо удаляется, заодно
  сносятся канареечные письма старше суток. Раньше ящик рос на 96 писем в день и не чистился
  ничем. Чужой (внешний) ящик не трогается — только пометка прочитанным.
- `CanaryLegState` расширен полями `alertedAtFailures`, `lastAlertAt`, `lastAlertDelivered`,
  `lastFolder`; булево `alerted` убрано. Состояние старой формы на диске подхватывается слиянием
  с дефолтом — без него новые поля были бы `undefined` и логика повторов молчала бы навсегда.

### Added

- `email-canary.spec.ts` — 10 тестов на логику повторного алерта и распознавание спам-папки
  (по IMAP special-use `\Junk`, независимо от языка имени папки).
- `dashboard-alert.spec.ts` — 3 теста на то, что доставка подтверждается только по 2xx.

## [0.11.1] — 2026-08-07

### Fixed

- **`nx typecheck` падал тремя ошибками** (`TS6305` + два каскадных `TS7006`) — существующий
  техдолг, воспроизводился на чистом HEAD. Причина одна: `references` в `tsconfig.json` вёл на
  solution-конфиг `libs/redis-client`, где `tsconfig.spec.json` стоит последним и потому побеждает
  при выборе цели редиректа — TypeScript перенаправлял исходник библиотеки в `out-tsc/spec/`,
  который не собирает ни один таргет. Провалившийся редирект делал модуль `any`, отсюда
  `TS7006` в `cron.ts`. Убраны `references` на библиотеки, а с ними `rootDir`/`outDir` (дают
  `TS6059` на исходниках либ); `declaration` оставлен — без него `@nx/esbuild` не резолвит entry
  point. Рантайм-код не тронут. Детали — `PLAN_COMPLETED.md`.

## [0.10.0] — 2026-08-07

### Added

- **Бэкап acme-dns** (`lib/acme-dns-backup.ts`, `routes/acme-dns.ts`, PLAN-INFRA.md §48) —
  `POST /api/acme-dns/backup`, `GET /api/acme-dns/backups`. Архивирует базу выданных
  поддоменов (`infra/acme-dns/data/`) и файл аккаунтов lego
  (`/home/deploy/lego/acme-dns-accounts.json`) в `backups/acme-dns/`, ротация 14 авто-бэкапов,
  архив `chmod 600` (содержит учётные данные). Оба источника **обязательны**: отсутствие
  любого — ошибка, а не повод сделать бэкап из того, что нашлось. От сервиса зависит
  продление всех сертификатов зоны `letar.best`, а файл аккаунтов невосстановим —
  регистрация в acme-dns закрыта, новый аккаунт потребовал бы правки боевой `CNAME`.
- Cron-задачи `acme-dns-backup-s2` (`30 3 * * *`) и `acme-dns-backup-freshness-check`
  (`15 */6 * * *`), обе на s2. Разнесены с существующими бэкапами по минутам, чтобы не
  толкаться с `nginx-backup-s2` и `s2-database-backup`.
- `POST /api/cron/acme-dns-backup-freshness-check` — проверка свежести бэкапа acme-dns.
- Монтирование `/home/deploy/lego:ro` в контейнер агента (файл аккаунтов лежит вне workspace).
- Тесты `lib/backup-freshness.spec.ts` (14 кейсов) — выбор самого свежего файла, порог
  устаревания, дебаунс алерта, изоляция целей друг от друга. Раньше модуль тестов не имел.

### Changed

- `lib/backup-freshness.ts` обобщён с одной жёстко зашитой цели (Maddy) на список целей
  (`FreshnessTarget`): каталог, паттерн имени, порог, файл состояния и текст подсказки стали
  параметрами. Поведение проверки Maddy не изменилось — те же env-переменные, тот же путь
  состояния, тот же роут `/api/cron/backup-freshness-check`. Переменные окружения теперь
  читаются при вызове, а не при импорте модуля.

## [0.9.15] — 2026-07-30

### Added

- Cron-задача `studio-check-long-timers` (`*/15 * * * *`, s2) — дёргает
  `/api/cron/check-long-timers` studio: Web Push владельцу «таймер идёт дольше 2 часов»
  (studio Фаза 11 §11.7, блок H; анти-дубль на стороне studio через
  `TimeEntry.longTimerNotifiedAt`, поэтому частота опроса влияет только на задержку
  первого уведомления).

## [0.9.14] — 2026-07-30

### Added

- Структурированный прогресс деплоя (PLAN-INFRA.md §38, Этапы 1–3) — вместо исключительно
  прозы в логе:
  - `DeployStatus.phases[]` — парсится из `::phase:name:start/ok/fail` маркеров, которые
    теперь печатает `deploy-affected.sh` (build/rollout/wait-healthy/nginx-reload), и из уже
    существующих `[step-id]` строк `libs/deploy-engine` (zero-downtime rollout: doctor,
    wait-healthy, smoke-test, nginx-reload-1/2 и т.д.) — обе формы разбирает одна функция
    `applyPhaseLine` (`src/routes/deploy.ts`).
  - `GET /api/deploy/wait?deployId=&waitSeconds=` — long-poll вместо ручного опроса по
    таймеру: держит запрос открытым, отпускает раньше `waitSeconds` (капается сервером на
    120с) при терминальном статусе, смене фазы или смене признака залипания. Возвращает
    хвост лога (20 строк), не полный курсорный лог.
  - `stalled`/`stalledSince` в `/api/deploy/status` и `/api/deploy/wait` — watchdog залипания
    по порогу молчания, специфичному для текущей фазы (`build` легитимно молчит минутами,
    `nginx-reload` — секунды). Только диагностика, не убивает процесс.
  - `libs/deploy-mcp`: новый MCP-инструмент `deploy_wait`, зеркалит `deploy_status`
    (`deploy_status` не изменён).
  - Этап 4 (очередь деплоев на сервере) сознательно не реализован — опционален и рискованнее,
    вне скоупа этой сессии.

## [0.9.13] — 2026-07-30

### Added

- `src/lib/metrics-exporter.ts` + `src/routes/metrics.ts` (`GET /metrics`) — Prometheus
  exporter: CPU/память/диск(per-mount)/сеть(per-iface)/контейнеры(per-name) в текстовом
  формате Prometheus exposition, тонкая обёртка над `system.ts`/`docker.ts` без дублирования
  сбора метрик. Закрывает backlog «Интеграции» (Prometheus exporter) и заодно «Grafana
  datasource» — Grafana читает этот же формат через встроенный Prometheus datasource, Telegraf
  тоже умеет скрейпить его напрямую (`inputs.prometheus`), отдельные реализации под них не
  потребовались. Авторизация — существующий Bearer `AGENT_TOKEN`, без исключений в
  `authMiddleware` (Prometheus поддерживает bearer token в scrape-конфиге).

## [0.9.12] — 2026-07-30

### Added

- `src/lib/log-scan.ts` + `src/routes/log-scan.ts` (`POST /api/cron/log-scan`) — проактивное
  сканирование хвоста логов запущенных контейнеров на строки с ошибками
  (error/exception/fatal/panic/ECONNREFUSED/EACCES/ENOTFOUND/OOM, паттерн настраивается
  `LOG_SCAN_ERROR_PATTERN`) и алерт `CRON_FAILED` при находке — закрывает пробел из backlog
  «Мониторинг логов контейнеров»: pull-доступ к логам уже был
  (`GET /api/docker/containers/:id/logs`), автоматического обнаружения новых ошибок не было.
  Курсор "последняя обработанная строка" на контейнер (ISO timestamp) персистится в
  `/home/deploy/letar/log-scan-state.json` — событийная (edge-triggered) семантика, не
  boolean-дебаунс `health-check.ts`, чтобы не пропускать повторные независимые всплески ошибок.
  Первая встреча контейнера не алертит накопленную историю логов — курсор инициализируется на
  момент первого прогона. Cron-задача `log-scan` добавлена в `DEFAULT_CRON_JOBS`
  (`*/10 * * * *`, s2).

## [0.9.11] — 2026-07-30

### Changed

- `src/lib/server-config.ts`: `SERVER_APPS`/`APP_PORTS`/`APP_HOSTS` слиты в один
  `APP_REGISTRY` (сервер + опциональные порт/host на приложение) вместо трёх параллельных
  `Record`'ов в двух файлах — закрывает backlog «Регистрация нового приложения разбросана по
  3 местам» (частично: `app-registry.ts` стал тонким реэкспортом производных
  `APP_PORTS`/`APP_HOSTS` + `getAppUrl`, канон `@letar/infra-config` по-прежнему хранит их
  раздельно — межпроектная унификация вне scope этой сессии). Guard-тесты
  (`server-config.guard.spec.ts`, `app-registry.guard.spec.ts`) прошли без изменений —
  производные экспорты дают идентичные значения.

### Added

- `src/lib/history.ts`: история сетевого трафика (`networkRx`/`networkTx`, байт/сек) в
  ring-буфере метрик наравне с cpu/memory/disk — `getNetworkInfo()` уже отдавал live-снимок,
  но без исторического ряда. Закрывает backlog «Мониторинг сетевого трафика» на уровне
  сбора/API (`GET /api/system/history` теперь включает `networkRx`/`networkTx` в `stats` и
  `data`); отображение в UI `dashboard` — отдельная задача (не в scope: `apps/dashboard`
  вне файловой резервации этой сессии).

### Note

- Backlog-пункт «Мониторинг логов контейнеров» — при ревизии оказался частично закрыт
  раньше: `GET /api/docker/containers/:id/logs` (`lib/docker.ts:getContainerLogs`) уже
  существовал как pull-based доступ к логам. Реального пробела — только в
  проактивном сканировании логов на ошибки с алертингом (по аналогии с
  `lib/health-check.ts`) — такого пока нет, оставлено в PLAN.md как отдельный, более узкий
  backlog-пункт вместо общего "мониторинг логов".

## [0.9.10] — 2026-07-30

### Fixed

- `deploy-affected.sh`: живой прогон 0.9.9 упал сразу — голый `systemd-run` без `sudo`
  требует polkit-авторизацию (`Interactive authentication required`), непривилегированный
  `deploy` не может стартовать unit в `system.slice` напрямую. Хуже того, вызов стоял в
  `then`-блоке `if`, поэтому его ненулевой exit-код под `set -e` убивал весь
  `deploy-affected.sh`, ни разу не дойдя до fallback (диагностировал BlackCove, message
  #875, проверил вручную: `sudo -n systemd-run` работает на s2, голый — нет). Исправлено:
  вызов перенесён в условие `if` (не убивает скрипт при падении) + добавлен `sudo -n`.
  **Подтверждено живым прогоном** (BlackCove, message #879) — self-deploy `dashboard-agent`
  прошёл полностью автоматически, закрывает backlog «Self-deploy обрывает сам себя»
  (`PLAN.md`).

## [0.9.9] — 2026-07-30

### Fixed

- `deploy-affected.sh`: живой прогон 0.9.8 показал, что предыдущий фикс self-deploy
  (nohup+setsid) не сработал — BlackCove диагностировал (message #870), что `setsid`
  отвязывает процесс только от сессии/терминала, но не от **cgroup**: при `docker stop`/
  `docker rm` собственного контейнера все процессы в его cgroup убиваются независимо от
  сессии. Detached restart-скрипт обрывался ровно на "Recreate", не успев стартовать.
  Заменено на `systemd-run --unit=... --collect` — транзиентный systemd-юнит выполняется
  в `system.slice`, полностью отдельной от cgroup докера, с fallback на прежний
  nohup+setsid, если `systemd-run` недоступен на хосте (с явным предупреждением, что
  fallback не решает self-deploy). Не проверено живым деплоем — следующий self-deploy
  `dashboard-agent` станет проверкой.

## [0.9.8] — 2026-07-30

### Fixed

- `deploy-affected.sh` (корневой скрипт, не код приложения): self-deploy
  `dashboard-agent` обобщён из уже существовавшего для `dashboard` паттерна
  detached-рестарта (nohup+setsid) — раньше `dashboard-agent` попадал в обычную ветку
  `docker compose ... up -d --force-recreate app`, которая пересоздавала контейнер
  синхронно; поскольку сам процесс деплоя запускается через nsenter внутри этого же
  контейнера, `force-recreate` обрывал деплой на середине, новый контейнер застревал
  в статусе `Created` (backlog «Self-deploy обрывает сам себя», найдено BlackCove
  2026-07-22, повторно проявилось при деплое 0.9.7 2026-07-29). Заодно исправлено имя
  контейнера в цикле ожидания healthcheck перед reload nginx — `dashboard-agent` (без
  суффикса `-app`, в отличие от остальных приложений).

## [0.9.7] — 2026-07-30

### Changed

- `lib/history.ts`: `getHistory()` при downsampling (>500 точек в ответе) теперь усредняет
  значения внутри временных бакетов вместо взятия каждой N-й точки. Раньше кратковременные
  скачки CPU/памяти/диска между выбранными точками пропадали из графика при запросе истории
  за 7d/30d; закрывает пункт бэклога «Агрегация за интервалы» (`PLAN.md`).

## [0.9.6] — 2026-07-30

### Docs

- **Оценка унификации дебаунс-паттерна алертов** (`lib/email-canary.ts` vs
  `lib/backup-freshness.ts` vs `lib/health-check.ts`) — по запросу проверена возможность
  вынести общий generic-хелпер `runDebouncedCheck<TState>` поверх `loadJsonState`/`saveJsonState`.
  Вывод: нет — три реализации различаются не деталями, а типом триггера: email-canary — счётчик
  `consecutiveFailures` с порогом `ALERT_THRESHOLD` на две независимые ноги; backup-freshness —
  один плоский `alerted`, level-triggered; health-check — level-triggered `Record<string, boolean>`
  для порогов CPU/память/диск/БД, но ОТДЕЛЬНО edge-triggered переход состояния контейнеров
  (`Record<string, string>` с предыдущим значением, не просто boolean, плюс `restarting` вообще
  не дебаунсится). Единый хелпер либо не покрыл бы edge-triggered случай, либо превратился в
  конфигурационный комбайн сложнее прямого кода. Решение и критерий пересмотра — расширенный
  комментарий в `lib/json-state-file.ts`. Код логики не менялся.

## [0.9.5] — 2026-07-30

### Docs

- **Оценка унификации Redis-backed history (`routes/deploy.ts` vs `lib/cron.ts`)** — по запросу
  проверена, достаточно ли похожи два места с паттерном «ring-buffer в памяти → best-effort
  персист в Redis → rehydrate при старте → пометка running-записей как interrupted/error», чтобы
  оправдать общий `createRedisBackedHistory<T>` уже на двух потребителях. Вывод: нет — формы
  хранения расходятся по существу (плоский глобальный ring-buffer с индексом-LIST и одним ключом
  на элемент в deploy.ts, vs N независимых per-job ring-buffer с индексом-SET и одним ключом на
  группу в cron.ts), плюс разная стратегия персиста (дебаунс vs немедленно). Решение и критерий
  возврата к вопросу — комментарий в `lib/redis.ts`. Код не менялся.

## [0.9.4] — 2026-07-30

### Added

- **`@fastify/rate-limit`** — глобальный лимит `RATE_LIMIT_MAX`/`RATE_LIMIT_WINDOW_MS`
  (по умолчанию 600 запросов/мин на IP) поверх `AGENT_TOKEN`, закрывает Backlog
  «Безопасность → Rate limiting». `127.0.0.1`/`::1` в `allowList` — не режет собственные
  cron-вызовы агента на себя же (`app: 'dashboard-agent'` в `cron.ts`).
- **`lib/ip-whitelist.ts`** — опциональный whitelist `ALLOWED_IPS` (точные IP или IPv4 CIDR
  через запятую), preHandler до `authMiddleware`. Не задан — проверка выключена, поведение
  не меняется. Закрывает Backlog «Безопасность → Whitelist IP адресов».
- **Redis-персистентность логов cron-задач** (`lib/cron.ts`) — `executionLogs` теперь
  персистится в Redis (`dashboard-agent:cron:logs:<jobId>`, TTL 30 дней) по тому же паттерну,
  что `deployHistory` в `routes/deploy.ts` (0.8.3): `rehydrateExecutionLogsFromRedis()` при
  старте восстанавливает историю, записи в статусе `running` при рестарте помечаются `error`.
  Закрывает половину Backlog «Логи cron-задач в памяти, `CronExecutionLog` в БД dashboard —
  мёртвая модель» — выбран путь «переживает рестарт через Redis в самом dashboard-agent»
  вместо записи в БД `dashboard` (та архитектура и так pull-based — `dashboard` не хранит
  копий метрик/логов агента, только на лету запрашивает через `RemoteServerClient`).
  Модель `CronExecutionLog` в схеме `dashboard` при этом остаётся неиспользуемой — решение
  об её удалении миграцией вне scope dashboard-agent (см. PLAN.md Backlog).

## [0.9.3] — 2026-07-30

### Refactor: синхронизация `app-registry.ts` `APP_PORTS` с каноном `@letar/infra-config`

Значения портов в локальной копии `APP_PORTS` (обязательна — `Dockerfile.production` изолирован от `libs/`) теперь сверяются с каноном `@letar/infra-config` guard-тестом `app-registry.guard.spec.ts`, по тому же паттерну, что уже применялся к `SERVER_APPS`/`server-config.guard.spec.ts`. Набор приложений в локальной копии не менялся — только источник истины для номеров портов.

## [0.9.2] — 2026-07-30

### Added

- **`lib/health-check.ts` + `routes/health-check.ts`** — `POST /api/cron/health-check`
  (крон каждые 5 мин, s2), закрывает Backlog «Алерты при превышении порогов» (P2):
  проверяет CPU/память/диск против порогов (`HEALTH_CPU_THRESHOLD`/`HEALTH_MEMORY_THRESHOLD`/
  `HEALTH_DISK_THRESHOLD`, по умолчанию 90%), состояние Docker-контейнеров (переход
  running→exited/dead и состояние `restarting` как индикатор crash-loop) и доступность БД
  (контейнер запущен, но подключение не проходит). Алертит через существующий
  `postDashboardAlert()` типами `CPU_HIGH`/`MEMORY_HIGH`/`DISK_HIGH`/`CONTAINER_DOWN`/
  `CONTAINER_RESTARTED`/`DATABASE_DOWN` — эти типы существовали в `DashboardAlertType` и схеме
  `dashboard` с самого начала, но ни разу не вызывались. Дебаунс (один алерт на непрерывный
  эпизод) через `json-state-file.ts`, тот же паттерн, что `email-canary.ts`/
  `backup-freshness.ts`.

---

Продолжение в ./CHANGELOG_2026_08_09.md
