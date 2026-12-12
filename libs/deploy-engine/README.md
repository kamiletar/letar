# @letar/deploy-engine

Lib + CLI на хосте для zero-downtime деплоя (PLAN.md §18.6, Фаза 3). Реализует
docker-rollout-паттерн поверх текущего production-compose вместо Kamal (причина решения —
§18.6: NPM/registry-трение Kamal постоянное, а нужная нам часть — health-check + переключение

- rollback по sha-тегу — ограниченный объём работы).

**Сессия E:** каркас — `doctor`, `status`, executor-инъекция, схема deploy-manifest.
**Сессия G:** `rollout` — docker-rollout-паттерн, unit-тестирован против мокнутого executor'а;
branching в `deploy-affected.sh` по opt-in label (пока dead code — ни один production-compose ещё
не выставляет `letar.rollout: 'true'`). Найденный конфликт с `apps/dashboard` (точное сравнение
имени контейнера) — устранён (`findContainerByName`, см. «Ограничения» ниже),
`apps/time/docker-compose.production.yml` мигрирован под rollout-профиль (`doctor --app time` —
6/7 required ✅). **Живой пилот (включение label + прод-деплой с curl-мониторингом) не
проводился** — следующий шаг, требует супервизии в реальном времени. `rollback` — сессия H, тем же
принципом.

## Архитектура

- **Executor-инъекция.** Все shell/файловые операции идут через интерфейс
  `DeployEngineExecutor` (`runCommand`/`readFile`/`writeFile`/`fileExists`). Продакшен —
  `createNodeExecutor()` (`node:child_process` `execFile`, не `exec` — аргументы отдельным
  массивом, без shell-интерполяции). В тестах — in-memory реализация, без живого Docker/ФС.
- **`doctor`** — читает `apps/<app>/docker-compose.production.yml`, проверяет готовность
  сервиса `app` к rollout: нет `container_name`/`ports`, есть network alias `<app>-app` на
  `kami-network`, есть `healthcheck`, `image` использует `${DEPLOY_TAG:-latest}` (не
  хардкод-тег), есть opt-in label `letar.rollout: 'true'`. `stop_grace_period` — info-проверка,
  не блокирует готовность. `rollout` откажется работать без пройденного `doctor`.
- **`status`** — читает `.deploy-manifest/<app>.json` (история деплоев: `deployId`, `sha`,
  `imageTag`, `migrationsApplied[]`, `timestamp`), возвращает последнюю запись + возраст.
  Манифест — источник «предыдущего sha» для будущего `rollback` (сессия H).
- **`rollout`** — docker-rollout-паттерн: `doctor` (гейт) → резолв старого контейнера по
  compose-лейблам (`docker ps --filter label=com.docker.compose...`, не по имени — до scale-up
  существует ровно один) → `docker compose up -d --no-recreate --scale app=2` → повторный
  такой же `docker ps`, из результата вычитается уже известное старое имя → это и есть новый
  контейнер (**не** конвенция `<project>-app-2` — нумерация Compose не детерминирована: после
  нескольких rollout-циклов старый контейнер может быть `-app-3`, тогда новый станет `-app-4`) →
  poll `docker inspect --format '{{.State.Health.Status}}'` нового контейнера до `healthy` →
  reload-сигнал прокси (см. `proxyKind` ниже) → `docker stop`+`docker rm` старого → повторный
  reload-сигнал. Останавливается на первом неуспешном шаге (`RolloutResult.steps[]`, каждый шаг —
  `{ id, ok, detail? }`): `doctor` → `resolve-old-container` → `scale-up` →
  `resolve-new-container` → `wait-healthy` → `smoke-test` → `nginx-reload-1` → `stop-old` →
  `rm-old` → `nginx-reload-2`. Пока НЕ пишет deploy-manifest (свяжется в сессии H вместе с
  `rollback`).
- **`proxyKind`** (§48 M3 шаг 4): `npm` — `docker exec <npmContainerName> nginx -s reload` дважды
  (резолвит alias на оба IP, затем убирает старый). `traefik` — reload-шаги становятся no-op
  (`ok: true`, без `docker exec`): Traefik docker-провайдер сам следит за событиями контейнеров
  (`watch`), подхватывает новый контейнер с тем же service-лейблом сразу после healthy и убирает
  старый сразу после `docker rm` — явного сигнала аналога `nginx -s reload` у Traefik не
  существует. Шаги сохраняют те же id (`nginx-reload-1`/`nginx-reload-2`) — переименовывать под
  `proxyKind: 'traefik'` не стали, чтобы не плодить два набора id в одном и том же
  `RolloutResult.steps[]`.
  - **Библиотечная функция `runRollout` дефолтится на `'npm'`, если `proxyKind` не передан** —
    это низкоуровневый API, автоопределение живёт на уровень выше (`detectProxyKind`, `cli.ts`).
  - **CLI (`rollout` subcommand) без `--proxy-kind` автоопределяет прокси** через
    `detectProxyKind()` — смотрит на реально запущенные контейнеры хоста
    (`docker ps --format '{{.Names}}'`): `nginx-proxy-manager`/`npm` → `proxyKind: 'npm'`,
    иначе `traefik` → `proxyKind: 'traefik'`, иначе исторический дефолт
    `npm`/`nginx-proxy-manager`. Не полагается на per-app label `letar.proxy-kind` в compose —
    переход s2/s3 на Traefik произошёл одномоментно на уровне сервера (NPM снят и с s2
    2026-08-08, и с s3 2026-08-31), а label расставлен только у `animatrona-landing` из 20
    приложений с `letar.rollout: true`. Без автоопределения каждый rollout остальных 19 падал на
    `nginx-reload-1` (`docker exec nginx-proxy-manager ...` бьёт в контейнер, которого больше
    нет) — cleanup-шаги (`stop-old`/`rm-old`) не выполнялись, старый контейнер оставался висеть
    рядом с новым (найдено 2026-09-01 на domwellbes и mandala). `--proxy-kind`/label
    `letar.proxy-kind` по-прежнему форсируют явный выбор, если он нужен.

## CLI

```bash
# из корня репозитория
bun run libs/deploy-engine/src/cli.ts doctor --app grandslamcup
bun run libs/deploy-engine/src/cli.ts status --app time
bun run libs/deploy-engine/src/cli.ts rollout --app time --deploy-tag abc1234

# через Nx
nx run @letar/deploy-engine:cli -- doctor --app grandslamcup
```

### Автономный CLI для release-фазы на s2

1. Из чекаута с установленными зависимостями собрать `nx run @letar/deploy-engine:bundle-cli`.
   Результат `dist/deploy-engine/deploy-engine.mjs` включает зависимости CLI.
2. При подготовке s2 доставить этот файл пользователю `deploy` в
   `~/.local/lib/letar/deploy-engine.mjs`. Обновлять файл атомарной заменой после копирования.
   `DEPLOY_ENGINE_BUNDLE` позволяет явно указать путь к установленному бандлу.
3. Из корня чекаута s2 проверить `bun run ~/.local/lib/letar/deploy-engine.mjs status --app <имя>`.
   Для запуска нужны Bun и рабочий чекаут с compose-файлами. Для rollout также нужен Docker.

`scripts/deploy-release.sh` выбирает установленный бандл. До его установки release-фаза может
запускать CLI из чекаута с `node_modules`. Явно указанный путь должен существовать.

`doctor`/`rollout` выходят с кодом `0` при успехе, `1` при провале (диагностика — per-check/
per-step ✅/❌/⚠️ с деталями). `status` печатает JSON. `rollout` принимает `--proxy-kind npm|traefik`
(без флага — автоопределение по `detectProxyKind()`, см. «Архитектура» выше), `--npm-container`
(по умолчанию — то, что определил `detectProxyKind()`, либо `nginx-proxy-manager` при явном
`--proxy-kind npm` без автоопределения; игнорируется при `--proxy-kind traefik`),
`--project-name` (по умолчанию = `--app`), `--env-file` (по умолчанию `.env.docker`).

Корень репозитория — `process.cwd()` по умолчанию, переопределяется `DEPLOY_ENGINE_REPO_ROOT`
(тот же паттерн, что `DEPLOY_MCP_REPO_ROOT` в `libs/deploy-mcp`) — на случай запуска не из корня
(например, будущий вызов из dashboard-agent через `nsenter` в host-namespace, как
`apps/dashboard-agent/src/routes/deploy.ts`).

## API

```typescript
import {
  appendManifestEntry,
  composePathForApp,
  createNodeExecutor,
  getStatus,
  latestEntry,
  readManifest,
  runDoctor,
  runRollout,
} from '@letar/deploy-engine'

const executor = createNodeExecutor()
const report = await runDoctor(executor, 'grandslamcup') // { app, composePath, ready, checks[] }
const status = await getStatus(executor, 'time') // { app, latest, totalDeploys, ageMs }
const result = await runRollout(executor, 'time', { npmContainerName: 'nginx-proxy-manager' })
```

## Ограничения

- Только `doctor` + `status` + `rollout` (без записи манифеста) + чтение/запись deploy-manifest.
  `rollback` — не реализован, сессия H (PLAN.md §18.6).
- `doctor`/`rollout` работают только с production-compose. Staging остаётся на force-recreate
  (маршрутизация через `172.17.0.1:host-port`, простой некритичен) — вне скоупа.
- **✅ Блокер миграции `time` устранён (сессия G, продолжение):** `doctor`'ская проверка
  `no-container-name` требует убрать `container_name` из compose сервиса `app` (нужно для
  `--scale app=2`), а `apps/dashboard` раньше искал контейнер приложения по **точному** имени
  (`DeployedApp.containerName`, роуты `api/apps/[app]/{stats,status,logs}` + legacy
  `CONTAINER_NAME_MAP`) — без `container_name` реальное имя контейнера становится `<project>-app-1`
  (дефолтная нумерация compose), точное совпадение ломалось, и Dashboard тихо терял docker
  stats/logs/status. Исправлено: `apps/dashboard/src/lib/server-client/find-container.ts` —
  `findContainerByName()` принимает точное имя ИЛИ `<name>-N` с числовым суффиксом (не любой
  префикс — не ловит несвязанные контейнеры вроде `<name>-worker`); подключено во всех 4 местах
  точного сравнения. `apps/time/docker-compose.production.yml` мигрирован под rollout-профиль
  (`doctor --app time` — 6/7 required ✅, label намеренно ещё закомментирован).
