# GlitchTip

Self-hosted трекинг ошибок (PLAN-INFRA.md §70). Sentry-совместимый DSN/протокол — переезд на
настоящий Sentry в будущем, если понадобится, это смена одной строки в SDK-конфиге приложений, без
правок кода.

Развёрнут на **s3** (185.130.251.234, с 2026-09-19 — новый сервер-хранилище; до разноса это был
старый s3 188.127.235.141, отключён, staging-инстансы приложений переехали на s1). Причина того же
класса, что у `animatrona-pin-queue` ([§63](/docs/plans/PLAN-INFRA-4.md)) — держать сервис в git и на диске
одинаковым, а не разводить их: каталог клонируется из `letar` прямо на сервере
(`/home/deploy/letar/infra/glitchtip`), не копируется вручную и не заводится отдельным
`git init`.

## Домен и маршрут

`https://errors.s3.letar.best` — через Traefik (labels на контейнере `web`, сеть
`traefik-network`, тот же паттерн, что у `studio-staging-app`). Сертификат — существующий
wildcard `*.s3.letar.best` (DNS-01, собственный acme-dns), отдельно ничего выпускать не нужно.

NPM на s3 **не используется** — контейнера нет вообще, Traefik сам держит `80`/`443` с
2026-08-08 (проверено `ss -tlnp`/`docker ps` 2026-08-10). См. также обновлённые
[infra/traefik/README.md](/infra/traefik/README.md) и
[infra/nginx-proxy-manager/README.md](/infra/nginx-proxy-manager/README.md).

## Секреты — `.env` (не в git)

```bash
DB_PASSWORD=$(openssl rand -base64 24)
SECRET_KEY=$(openssl rand -hex 32)
cat > .env <<EOF
DB_PASSWORD=${DB_PASSWORD}
SECRET_KEY=${SECRET_KEY}
EOF
chmod 600 .env
```

`infra/*/.env` уже в `.gitignore` (см. `.claude/rules/env-files.md`).

## Первый запуск

```bash
docker compose up -d
docker compose logs -f web   # ждать "Application startup complete"
```

Первый пользователь регистрируется через `https://errors.s3.letar.best/register` — становится
суперюзером автоматически (только для самой первой регистрации, `ENABLE_ORGANIZATION_CREATION`
по умолчанию `False`, дальше organizations заводит только он).

## Подключённые приложения

| Приложение             | Проект (slug)          | Окружения                                                                                                                                                                                                                                        |
| ---------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `studio`               | `studio`               | staging + production                                                                                                                                                                                                                             |
| `dashboard`            | `dashboard`            | production (staging-инстанса нет) — задеплоено и проверено живьём (клиентская ошибка дошла), 2026-08-12                                                                                                                                          |
| `time`                 | `time`                 | staging + production — задеплоено и проверено живьём (клиентская ошибка дошла), 2026-08-12                                                                                                                                                       |
| `archetest`            | `archetest`            | staging + production — DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-12), деплой-запрос отправлен, ответа нет                                                                                                                              |
| `grandslamcup`         | `grandslamcup`         | staging + production — DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-12), деплой-запрос отправлен, ответа нет                                                                                                                              |
| `mandala`              | `mandala`              | staging + production — DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                          |
| `pravda`               | `pravda`               | staging + production — DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                          |
| `aira-web`             | `aira-web`             | staging + production — `.env.staging.enc` заведён впервые (файла не было), DSN в обоих (2026-08-12), деплой-запрос отправлен                                                                                                                     |
| `auth-hub`             | `auth-hub`             | staging + production — DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                          |
| `form-docs`            | `form-docs`            | только production (staging-compose нет) — DSN в `.env.docker.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                          |
| `form-example`         | `form-example`         | только production (staging-compose нет, есть локальный dev `docker-compose.yml` без GlitchTip) — DSN в `.env.docker.enc` (2026-08-12), деплой-запрос отправлен                                                                                   |
| `animatrona-landing`   | `animatrona-landing`   | только production — DSN в `.env.docker.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                                                |
| `kami-key-the-landing` | `kami-key-the-landing` | только production — DSN в `.env.docker.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                                                |
| `letar-landing`        | `letar-landing`        | только production — DSN в `.env.docker.enc` (2026-08-12), деплой-запрос отправлен                                                                                                                                                                |
| `animatrona-tracker`   | `animatrona-tracker`   | только production — не на SOPS-пайплайне (`.env.docker` только plaintext на сервере), DSN передан BlackCove для ручного добавления, не задеплоено                                                                                                |
| `kami`                 | `kami`                 | только production — не на SOPS-пайплайне, DSN передан BlackCove для ручного добавления, не задеплоено                                                                                                                                            |
| `dashboard-agent`      | `dashboard-agent`      | production, Fastify (не Next.js) — серверная интеграция через `@letar/glitchtip/server`, новый `captureException()` в библиотеке; не на SOPS-пайплайне, DSN передан BlackCove для ручного добавления, не задеплоено                              |
| `domwellbes`           | `domwellbes`           | staging + production — приватный submodule с ПДн, подключён с явным `--allowPrivate` (MU6, PLAN_PUBLIC_MOBILE.md), DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-26), не задеплоено                                                        |
| `dsperevod`            | `dsperevod`            | staging + production — приватный submodule (бюро переводов, 152-ФЗ), подключён с явным `--allowPrivate` после разбора прод-инцидента (500 на любом audit-логе), DSN в `.env.docker.enc`/`.env.staging.enc` (2026-08-27), деплой-запрос отправлен |
| `aboi`                 | `aboi`                 | staging + production — приватный submodule, подключён с `--allowPrivate` (2026-08-27), DSN в `.env.docker.enc`/`.env.staging.enc`; `instrumentation.ts` дописан вручную поверх существующей регистрации CDEK-вебхука, не задеплоено              |
| `aprel8008`            | `aprel8008`            | staging + production — приватный submodule, подключён с `--allowPrivate` (2026-08-27), DSN в `.env.docker.enc`/`.env.staging.enc`, не задеплоено                                                                                                 |
| `driving-school`       | `driving-school`       | staging + production — приватный submodule, подключён с `--allowPrivate` (2026-08-27), DSN в `.env.docker.enc`/`.env.staging.enc`, не задеплоено                                                                                                 |
| `svoichuzhie`          | `svoichuzhie`          | staging + production — приватный submodule, подключён с `--allowPrivate` (2026-08-27), DSN в `.env.docker.enc`/`.env.staging.enc`, не задеплоено                                                                                                 |

DSN приложения выдаёт `ProjectKey` при создании проекта в организации — не секрет (тот же принцип,
что у настоящего Sentry: ключ предназначен для клиентского бандла), но с 2026-08-11 хранится в
`.env.docker`/`.env.staging` через `${VAR}` (см. PLAN-INFRA.md §70 п.5), не литералом в
`docker-compose.*.yml`.

✅ **2026-09-04: бэкфилл `release` + `productionBrowserSourceMaps` на все 22 ранее подключённых
приложения** (23-е, `studio`, было эталоном и уже имело оба с начала сессии) — `release:
process.env.(NEXT_PUBLIC_)GLITCHTIP_RELEASE` в `instrumentation(-client).ts`,
`GLITCHTIP_RELEASE`/`NEXT_PUBLIC_GLITCHTIP_RELEASE` в `docker-compose.production.yml` +
`docker-compose.staging.yml` (где есть), `productionBrowserSourceMaps: true` в `next.config.*`.
Коммиты сделаны, submodule запушены только с одобрения владельца (см. `.claude/rules/git.md`) —
если эта строка ещё не обновлена дальше, деплой мог не состояться. `dashboard-agent` (Fastify) —
только серверная часть (`release` в `initServer`, без sourcemaps/next.config — им неоткуда
взяться). Подробности — `PLAN-INFRA-4.md` §70 п.6.

Новое приложение подключается генератором — `nx g @letar/generators:glitchtip-integrate <app>`,
см. `libs/glitchtip/README.md` § «Подключение к приложению».

## Разбор ошибок агентом

Org slug (для API, отличается от отображаемого имени организации «Letar») — `kami`.

Команда `/infra:glitchtip-errors <app> [environment]` — разбор issues/стектрейсов и (по
просьбе пользователя) закрытие групп через MCP-сервер `glitchtip-mcp` (`libs/glitchtip-mcp/`,
REST API `/api/0/...`). Токен и org slug читаются из `infra/glitchtip/.env.local` (не в git);
токен создаётся только через GlitchTip UI (Settings → Auth Tokens, права `project:read` +
`event:read`, для смены статуса групп — ещё запись) — API намеренно не
даёт токену создавать другие токены. Подробности — [glitchtip-mcp/README.md](/libs/glitchtip-mcp/README.md).

## Пропущенные приложения

`form-develop-app`, `form-develop-app-shadcn`, `synth` — dev-песочницы без
`docker-compose`/`.env.docker` и без production-деплоя вообще (аудит 2026-08-27). Подключать
GlitchTip им физически некуда — оставлены как есть, до появления реального деплоя.

## Что не сделано (см. PLAN-INFRA.md §70)

- SMTP не настроен — `EMAIL_URL=consolemail://`, письма только в лог контейнера. Подключение к
  Maddy на mail-сервере — отдельная задача, не блокирует основной функционал (события и алерты
  видны в самом UI).
- ✅ Загрузка sourcemaps в CI — сделано (2026-09-04). `scripts/glitchtip-upload-sourcemaps.mjs`
  (корень репо) + шаг в `deploy-affected.sh`, подробности — `PLAN-INFRA-4.md` §70 п.6.
  У каждого вызова Sentry CLI (`inject` и `upload`) свой таймаут в 120 секунд. При необходимости
  его можно изменить через `GLITCHTIP_SOURCEMAPS_TIMEOUT_MS`. При ненулевом коде, сигнале или
  таймауте шаг пишет причину сбоя. Деплой предупреждает об ошибке, удаляет `.js.map` из
  `.next/static` и продолжает сборку образа.
- Прод (s2) частично тронут: `studio-app` на s2 получил `GLITCHTIP_DSN`/`GLITCHTIP_ENVIRONMENT` в
  `docker-compose.production.yml`, но сам GlitchTip-сервис живёт только на s3 — прод-контейнер
  studio шлёт события через интернет на s3, не в изолированный контур. Для одного
  некоммерческого приложения-пилота это приемлемо; для следующих приложений с ПДн в проде — решить
  отдельно (варианты: GlitchTip на s2 рядом с прод-приложениями, либо VPN/private-сеть между
  серверами).
