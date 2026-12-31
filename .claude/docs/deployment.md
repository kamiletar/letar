# Деплой

Этот документ описывает процесс деплоя всех приложений в монорепозитории.

Для Deploy MCP 0.8.1 на действующем сервере сначала установи dashboard-agent с маршрутом
`/api/deploy/app/pinned`. Старый агент отклонит запрос до начала сборки.

## Временный режим: только s2 (с 13 декабря 2026)

Deploy MCP с версии 0.8.2 отправляет production-запросы только на s2. Архивный
`BUILD_ON_S1_APPS` не меняет маршрут. Staging и `run_e2e` заблокированы до обращения
к агенту. Для обязательного E2E доступно только чтение ранее записанного результата
через `GET /api/e2e/status` на s2. Если подтверждения нет, выпуск блокируется.
Для применения изменений нужен перезапуск процесса MCP.

Корневой `.dockerignore` исключает кеши и индексы Nx для локальной сборки, production
и staging, а также `**/.next/cache`. Оставляй в контексте `.next/standalone` вместе
с вложенными `node_modules`, `.next/static` и `public`. BuildKit может передавать только
нужные для COPY файлы, поэтому выигрыш зависит от Dockerfile и кеша сборщика.

Режим относится к сборке и выкладке приложений. Все согласованные выкладки Deploy Agent
выполняет напрямую на s2, включая сборку production-образов.
Приложения с отдельным регламентом превью продолжают выкладываться по своему регламенту на s2.
Доступность s1 для сборки, staging, E2E и registry остаётся отдельным условием перехода.
Описания трёхсерверной схемы ниже оставлены для восстановления.

С 27 декабря 2026 года новый s3 обслуживает Traefik, медиа и GlitchTip. Регламент на s3 включает
[резервное копирование](/.claude/docs/backup-architecture.md#новый-s3-с-27-декабря-2026-года) и
[проверку сервисов](/tasks/done/2026-12/LT-528-s3-services.md). IPFS отложен решением владельца.

В отчёте отмечай staging/E2E как не выполненные, если они не запускались: typecheck и smoke
их не заменяют. Не меняй конфигурацию гейтов и не подменяй результаты. Если выпуск зависит
от недоступного сервиса, укажи блокировку, не переноси сервис автоматически на s2.
Возврат штатного маршрута согласуй после настройки и проверки нужных сервисов.

## ⚠️ КРИТИЧНО: Где запускать деплой

Выпуск проводит Deploy Agent. Перед запуском сверь разрешение владельца, SHA
и [проверки первого выпуска](first-release.md). Для ручного восстановления нужен
[отдельно согласованный резервный маршрут](direct-s2-and-recovery.md).
Локально `deploy-affected.sh` не запускай.

[Двухфазная сборка](#сборка-на-s1-релиз-на-s2-plan-infra-7md-157)
и [staging gate](#e2e-ранер-и-деплой--staging-gated-пайплайн-planmd-18)
документируют схему до приостановки s1 и s3.

## Production серверы

**Путь:** `/home/deploy/letar` — репозиторий на production серверах

> **Примечание:** Путь изменён с `/root/lena` для совместимости с backup-инструментами (relisio sync).
> Переменная `WORKSPACE_PATH` в `.env.docker` dashboard должна указывать на этот путь.

### Распределение приложений по серверам

Список приложений сверяй с [deploy-affected.sh](/deploy-affected.sh) и
[конфигурацией инфраструктуры](/libs/infra-config/src/index.ts) на выпускаемой ревизии.
Присутствие хоста в конфигурации не подтверждает его доступность.
При восстановлении схемы учитывай прежнее распределение ролей. На s1 размещались
staging, E2E, сборка и registry, на s3 — хранилище. Прежние адреса для подключения не используй.

⚠️ **`git fetch` на сервере падает `upload-pack: not our ref <sha>` из-за промежуточного bump submodule.**
`deploy-affected.sh` начинает с `git fetch origin`, а тот по умолчанию докачивает и submodule-коммиты,
на которые ссылаются **все** новые коммиты letar, а не только итоговый. Если в середине диапазона лежит
bump на SHA, которого нет в origin submodule (закоммитили внутри submodule, не запушили, потом
перебили — 2026-09-19 `3d989166c` → `d13de0244` у domwellbes), fetch падает, а деплой любого приложения
на этом сервере останавливается до `git submodule update`. Итоговое состояние при этом синхронно, и
`check-submodule-push-state.sh` без флага был зелёным: он смотрит только на HEAD. С 2026-10-01 pre-push хук сам гоняет `--range` по всем коммитам диапазона ([разбор](/.claude/docs/git-multi-agent-incidents.md)). Обход — один раз на сервере
`git fetch origin --recurse-submodules=no` (конфиг не трогать), затем обычный деплой: `git pull` уже
ничего не докачивает и в submodule не лезет. Профилактика: пушить submodule раньше bump, см.
[git.md](/.claude/rules/git.md) («Порядок push нерушим»).

## Сборка на s1, релиз на s2 (PLAN-INFRA-7.md §157)

> Архивная схема. Перед работой проверь [действующий режим](#временный-режим-только-s2-с-13-декабря-2026).

Production-сборка приложений уезжает с s2 на s1 (12 ядер, 31 ГБ RAM против 8 ядер и 15 ГБ у s2, на
котором при этом работают 47 контейнеров). На s2 остаётся **релиз**: скачать готовый образ и
запустить. Включается **по приложениям** — список `BUILD_ON_S1_APPS` в
[libs/infra-config/src/index.ts](/libs/infra-config/src/index.ts); приложения вне списка идут
прежним однохостовым путём. Контракт `deploy_app({ app, target: "production" })` не меняется.

```
deploy_app(prod) ─► агент на s1 ─► deploy-affected.sh --app X --remote-release
                                    │  git pull · bun install · zenstack:generate
                                    │  ssh s2 «dump X <sha>»          (только если есть миграции)
                                    │  prisma migrate deploy          (через туннель к БД s2)
                                    │  nx build · typecheck · sourcemaps → GlitchTip
                                    │  docker build · docker push → registry.s1.letar.best/X:<sha>
                                    └► ssh s2 «release X <sha>»
                                         deploy-release-entry.sh → deploy-release.sh
                                         git pull · docker pull · перетегирование в X:<sha>/X:latest
                                         rollout / up -d · healthcheck · маркер деплоя
```

**Смотреть ход деплоя — на s1**: `deploy_status({ server: "s1", deployId })`. Лог release-фазы идёт
обратно по SSH в тот же вывод, `::phase:`-маркеры `build` → `rollout` → `wait-healthy` те же.

### Почему на s2 ничего не пришлось менять в compose и deploy-engine

`deploy-release.sh` перетегирует скачанный образ в **локальные** `<app>:<sha>` и `<app>:latest` — ровно
те, которые читают `docker-compose.production.yml` (`image: <app>:${DEPLOY_TAG:-latest}`) и
`libs/deploy-engine`. Registry для них невидим.

### Канал s1 → s2

Один ограниченный SSH-ключ. В `authorized_keys` пользователя `deploy` на s2 он стоит с параметрами:
`restrict` (запрещено всё, что не разрешено), `port-forwarding` + `permitopen="127.0.0.1:*"`
(разрешён проброс только на loopback s2 — туннель к Postgres приложения, сами БД снаружи не видны),
`command="…/scripts/deploy-release-entry.sh"` (единственное исполнимое действие). Shell по ключу
получить нельзя. Точка входа принимает ровно `dump <app> <sha>` и `release <app> <sha>`, остальное
отвергает с кодом 2 — белый список проверяет
[scripts/deploy-release-entry.test.mjs](/scripts/deploy-release-entry.test.mjs) (`bun test`, в CI).

Настройка — **один раз, руками владельца** (меняет authorized_keys на проде):

```bash
bash scripts/setup-release-channel.sh           # ключ на s1, строка на s2, known_hosts, проверка
bash scripts/setup-release-channel.sh --check   # только проверка
```

Отзыв доступа — удалить строку с комментарием `s1-build-to-s2-release` из
`/home/deploy/.ssh/authorized_keys` на s2.

⚠️ Туннель к БД поднимается на локальный порт **порт_БД + 20000** (`5455` → `25455`): staging-БД на
s1 занимают порты, пересекающиеся с прод-портами s2 (`5455`, `5456`), и прямой проброс на тот же
номер попал бы в чужую базу.

### Registry

`registry.s1.letar.best` (`infra/registry/`, basic-auth на уровне Traefik). Учётные данные —
`REGISTRY_USER`/`REGISTRY_PASS` из SOPS-секретов dashboard-agent; **оба** скрипта делают
`docker login --password-stdin` сами при каждом запуске, ничего настраивать на хостах руками не
нужно. Образы — кеш, а не источник истины (воспроизводимы из git), бэкап не нужен; ночной ретеншн
тегов — job `registry-gc-s1`.

### Что не поддерживается

- **s1 или registry недоступны → прод-деплой приложений из `BUILD_ON_S1_APPS` не выполняется.**
  Решение владельца (2026-09-06): аварийного однохостового пути не строим. В крайнем случае
  приложение временно убирается из списка (коммит) — это тот же откат, что и штатный.
- `dashboard` и `dashboard-agent` в список входить не могут: они перезапускают сами себя, а
  release-фаза идёт по SSH-сессии, которую такой перезапуск оборвал бы.
- `seed: true` в этом режиме выполняется **на s1** (nx и prisma на s2 после переезда не будут
  нужны), БД — через тот же туннель.
- Общий Nx-кеш: production и staging разведены (`.nx/cache-prod` / `.nx/cache-staging`, гейт §157
  задача №1), иначе прод получил бы cache hit на staging-бандл с чужими `NEXT_PUBLIC_*`.
- Для release-фазы на s2 предусмотрен автономный бандл `deploy-engine.mjs`. Его нужно установить и
  проверить до снятия `node_modules` со сборочными зависимостями.
  [Сборка и установка CLI](/libs/deploy-engine/README.md#автономный-cli-для-release-фазы-на-s2).

## E2E-ранер и деплой — staging-gated пайплайн (PLAN.md §18)

> Архивная схема. Перед работой проверь [действующий режим](#временный-режим-только-s2-с-13-декабря-2026).

Скрипт сборки проверяет типы и на staging, и в production, в том числе при резервном SSH.
Deploy MCP проверяет staging-гейт отдельно. Списки маршрутизации и гейта читаются из SHA
`origin/main`, а скрипт сборки сверяет с этим SHA фактический HEAD после обновления чекаута.

**Обновлено сессия D:** ночной cron на s1 (до 2026-09-19 — на старом s3; `0 2 * * *`, полный прогон по SSH) остаётся как был —
это отдельный процесс, не про конкретный деплой. Отдельно появился **воркфлоу через `deploy-mcp`**,
завязанный на конкретный коммит и конкретное приложение:

```
deploy_app({ app, target: "staging" })                                  → s1: образ <app>:staging,
                                                                            контейнер на своём хостовом
                                                                            порту (docker-compose.staging.yml)
run_e2e({ app, baseUrl: "https://<app>-stage.s1.letar.best" })          → s1: nx e2e <app>-e2e против baseUrl
                                                                            (BASE_URL — конвенция всех
                                                                            playwright.config.ts)
                                                                            → пишет .last-e2e-status/<app>.json
deploy_app({ app })                                                      → target production (по умолчанию):
                                                                            deploy-mcp читает
                                                                            .last-e2e-status/<app>.json на s1.
```

**Гейт fail-closed для всех приложений из списка** (`E2E_GATED_APPS` в
`libs/infra-config/src/index.ts` — актуальный состав смотри там, здесь не дублируется) —
**ОТКАЗЫВАЕТ**, если данных нет / прогон упал / коммит другой / старше 24ч (включая ошибку самой
проверки статуса — «не могу проверить» тоже блокирует, не пропускает). `deploy_app` в этом случае
возвращает `isError` до вызова `/api/deploy/app` — деплой на прод не запускается вообще, ни на шаг.

⚠️ До 2026-09-22 существовало два режима одновременно (2026-07-28, инцидент archetest v0.25.5):
warn-only (только предупреждал) для всех gated-приложений вне отдельного списка `HARD_GATED_APPS`
(fail-closed, строгое подмножество). Владелец их схлопнул в один список, всегда fail-closed: «мы
же договорились, что у нас теперь всё HARD_GATED_APPS без исключений» — держать warn-only для
приложений, которые всё равно не должны там годами оставаться, было только риском рассинхрона.

`baseUrl` передаётся явно в `run_e2e` — намеренно, максимально близко к прод-окружению: **реальный
HTTPS-домен** `<app>-stage.s1.letar.best`, не `localhost`. Cookie/CORS/OIDC-редиректы на `localhost`
живут в другом security-контексте браузера (нет `Secure`-cookie, нет настоящего cross-origin между
staging-приложением и `auth.letar.best`) — тестирование против `localhost` не проверяет именно то,
что чаще всего ломается при релизе. Домен — **один лейбл** (`<app>-stage`, дефис, не точка) —
попадает под DNS wildcard `*.s1` (с 2026-09-19; раньше — `*.s3 CNAME s3.letar.best`, см.
`server-provision.md`), новая DNS-запись не нужна (`<app>.stage.s1.letar.best`, с точкой, НЕ
подходит — DNS-wildcard матчит только один лейбл перед `.s1.letar.best`). ⚠️ Дальше по тексту —
историческая схема с NPM на старом s3; боевой прокси на обоих новых серверах — Traefik
([infra/traefik/README.md](/infra/traefik/README.md)). NPM на s3 (был поднят, порты 80/81/443
публичны) → Proxy Host на этот домен, TLS через стандартный Let's Encrypt HTTP-01 (не wildcard,
не DNS-01 — обычный флоу NPM, т.к. каждый staging-домен создаётся отдельным Proxy Host с
собственным сертификатом) → форвард на хостовый порт staging-контейнера через docker-хост-гейтвей
(`172.17.0.1:<port>` по умолчанию, а не имя контейнера — NPM и staging-compose в разных Docker
сетях, `docker network connect` ломает `compose down` staging-сети). Настройка Proxy Host'а —
задача deploy-agent-dev/владельца, deploy-mcp и dashboard-agent её не автоматизируют.

### Staging-данные: анонимизированный снепшот прод, не seed-фикстуры

Публичные турнирные модели (`Player`/`Team`/`Match`/`Standings`/`Poem` и т.п. — везде
`@@allow('read', true)` в schema.zmodel) копируются из прод БД как есть: это ровно то, что должен
увидеть e2e/QA, и анонимизация тут не нужна и не имеет смысла. Приватные модели (аккаунты,
сессии, заявки с контактами) требуют дисциплины 152-ФЗ:

1. **`pg_dump` на s2 с исключением секретных таблиц** флагами `-T` — `Account`/`Session`/
   `Verification`/`consentLog`/`PushSubscription` не должны попадать в дамп вообще (OAuth-токены,
   session-токены, аудит согласий реальных пользователей — исключение на этапе дампа, не удаление
   после, минимизирует окно, когда сырые секреты вообще где-то лежат вне прод-БД).
2. Восстановление в `grandslamcup-staging-db` на s1 (после того как staging-деплой уже прогнал
   миграции — схема должна существовать до `pg_restore --data-only`).
3. **`bun apps/grandslamcup/scripts/anonymize-staging-db.ts`** (запускать с `DATABASE_URL`,
   указывающим на staging) — псевдонимизирует `User.email/name/image/telegramChatId`, чистит
   контактные поля неподтверждённых `RosterApplication`, и на всякий случай (defence in depth)
   ещё раз чистит секретные таблицы, если pg_dump их всё же затянул. Скрипт отказывается работать,
   если `DATABASE_URL` не похож на staging-хост — защита от случайного запуска на проде.

Это должно выполняться при каждом обновлении staging-снепшота (не только один раз) — задача для
deploy-agent-dev при первичной настройке пайплайна на новом приложении, кандидат на автоматизацию
отдельным шагом в будущем (не в скоупе Сессии D).

Gate живёт в `deploy-mcp` (`libs/deploy-mcp/src/server.ts`, `evaluateE2eGate()`) — это единственное
место, видящее оба сервера сразу. `deploy-affected.sh` по-прежнему не знает про e2e — вся логика
gate на уровне MCP-инструмента `deploy_app`.

⚠️ **Ограничение честно названо в PLAN.md §18:** из-за инлайна `NEXT_PUBLIC_*` в сборку gate
гарантирует «этот коммит прошёл e2e на staging-сборке», а не «этот конкретный production-артефакт
протестирован» (build once/promote — вне скоупа Фазы 1–2).

**Fail-closed гейт реализован 2026-07-28** (см. выше). Состав списка с тех пор рос (`studio` —
2026-08-06, `auth-hub` — 2026-08-28, всё оставшееся — 2026-09-22 разом); актуальный смотри в
`libs/infra-config/src/index.ts` (`E2E_GATED_APPS`).

Полная инфраструктура e2e-ранера (контейнеры, порты, настройка нового приложения, обновление
репозитория на s1) — [e2e-testing.md § «E2E-ранер на s1»](/.claude/docs/e2e-testing.md#архив-e2e-ранер-на-s1).
API-роут `/api/e2e/run` + `/api/e2e/status` — `apps/dashboard-agent/src/routes/e2e.ts`,
MCP-инструменты `run_e2e`/`e2e_status` — `libs/deploy-mcp/README.md`.

## Docker сети

Все веб-приложения используют Docker сети для коммуникации:

- **kami-network** - общая сеть для большинства production-приложений на s2 (kami, dashboard,
  driving-school, archetest и др.) и Nginx Proxy Manager. Переименована из `premium-network`
  (название осталось от decommissioned `premium-rosstil`/`imot`, сняты с поддержки 2026-07-05).
- **mandala-network** - используется приложением mandala (если есть)
- **driving-school-network** - используется приложением driving-school (если есть)

> ⚠️ Фактическое переименование Docker-сети на сервере (пересоздание сети + переподключение
> всех контейнеров) выполняется отдельным заходом через deploy-agent-dev — правки в коде (docker-compose,
> deploy-engine) сами по себе сеть на сервере не переименовывают.

## Конфигурация Nginx Proxy Manager

> **Полная документация:** [`infra/nginx-proxy-manager/README.md`](/infra/nginx-proxy-manager/README.md)
>
> **Docker Compose:** [`infra/nginx-proxy-manager/docker-compose.yml`](/infra/nginx-proxy-manager/docker-compose.yml)

NPM используется как обратный прокси. При добавлении нового приложения в NPM:

| Настройка             | Значение                                   |
| --------------------- | ------------------------------------------ |
| Scheme                | `http`                                     |
| Forward Hostname      | Имя контейнера (например, `dashboard-app`) |
| Forward Port          | Порт приложения (3000, 3001, 3002, и т.д.) |
| Websockets Support    | ✅ Включить                                |
| Block Common Exploits | ✅ Включить                                |

**Для SSE/real-time функций** (dashboard), добавь в Advanced tab:

```nginx
proxy_buffering off;
proxy_cache off;
proxy_read_timeout 86400s;
```

### Текущие хосты (актуально на 2026-06-20 — устарело, см. предупреждение)

⚠️ **Таблицы ниже не перепроверялись с 2026-06-20 и минимум частично неверны (найдено 2026-08-12,
не исправлено — нужна живая сверка, не косметическая правка):**

- **`s1.letar.best` выведен из эксплуатации 2026-06-20** — тем же днём, которым помечена
  «актуальность» этой таблицы. Раздел `#### s1.letar.best` ниже описывает сервер, которого
  больше нет — оставлен как исторический снимок, не как рабочая инструкция.
- Таблица s2 содержит `premium-rosstil-app`/`imot-app` — оба приложения удалены из монорепо
  2026-07-05 (`project_premium_rosstil_imot_removed`), порты 3000/3001 либо освобождены, либо
  переиспользованы — таблица не говорит, что из двух.
- Таблица не содержит приложений, заведённых после 2026-06-20 (как минимум `domwellbes`,
  `dsperevod`, `studio`, `synth`, `aprel8008`, `aboi`, `poster-microtext-desktop`,
  `form-develop-app` — по данным `apps/*` на 2026-08-12), то есть заведомо неполна независимо от
  вопроса актуальности старых строк.

Источник истины на сегодня — сама конфигурация NPM (`http://<host>:81`, креды в KeePassXC), не эта
таблица. Живая пересверка (снять реальный список Proxy Hosts с обоих активных NPM-инстансов —
s2 и mail — и сравнить построчно) в этой сессии не делалась: это отдельная по объёму задача, не
косметическая правка чисел.

#### s1.letar.best (исторический снимок, сервер выведен из эксплуатации 2026-06-20)

| Домен             | Приложение | Порт |
| ----------------- | ---------- | ---- |
| npm.s1.letar.best | localhost  | 81   |

#### s2.letar.best

| Домен                         | Приложение               | Порт |
| ----------------------------- | ------------------------ | ---- |
| _(коммерческий домен)_        | premium-rosstil-app      | 3000 |
| _(коммерческий домен)_        | imot-app                 | 3001 |
| dash.letar.best               | dashboard-app            | 3002 |
| _(коммерческий домен)_        | driving-school-app       | 3003 |
| mandala.letar.best            | mandala-app              | 3004 |
| kami.letar.best               | kami-app                 | 3005 |
| pravda.letar.best             | pravda-app               | 3007 |
| animatrona.letar.best         | animatrona-landing-app   | 3008 |
| animatrona-tracker.letar.best | animatrona-tracker-app   | 3009 |
| auth.letar.best               | auth-hub-app             | 3010 |
| anime.letar.best              | animatrona-web-app       | 3011 |
| kamikeythe.letar.best         | kami-key-the-landing-app | 3011 |
| archetest.letar.best          | archetest-app            | 3012 |
| time.letar.best               | time-app                 | 3013 |
| letar.best                    | letar-landing-app        | 3015 |
| gsc.letar.best                | grandslamcup-app         | 3016 |
| gsc-test.letar.best           | grandslamcup-staging-app | 3016 |
| forms-example.letar.best      | form-example-app         | 3022 |
| forms.letar.best              | form-docs-app            | 3020 |
| stats.letar.best              | umami-app                | 3033 |
| svoichuzhie.letar.best        | svoichuzhie-app          | 3021 |
| npm.s2.letar.best             | localhost                | 81   |

## Telegram API — прокси через mail сервер

**Проблема:** IP-диапазоны `api.telegram.org` (149.154.x, 91.108.x) заблокированы провайдером ДЦ на s1/s2 — как для хостовых процессов, так и для Docker контейнеров.

**Решение:** обратный прокси на **mail сервере (31.56.180.161, `mail.letar.best`)** через Nginx Proxy Manager.

⚠️ **2026-07-30:** обнаружено, что этот раздел документировал только план — сама NPM на mail
сервере фактически не была развёрнута (там крутились только Maddy и animatrona-relay, порты
80/443 не были даже открыты в UFW), а IP в этом файле указывал на несуществующий/устаревший адрес
`193.37.68.73`. Из-за этого `dashboard` после деплоя падал в цикл `ConnectTimeoutError` при
отправке Telegram-уведомлений — DNS `tg-proxy.letar.best` резолвился в правильный сервер, но там
физически некому было слушать 443. Поднято по факту в этот же день: NPM в `/root/nginx-proxy-manager`
на mail сервере (не в git — сервер отдельный от `kami-network`/деплоя летар), `ufw allow 80,443,81`,
proxy hosts созданы через API NPM (`POST /api/nginx/proxy-hosts` + `/api/nginx/certificates`, не
через UI). Бэкап настроен по образцу `/opt/maddy/backup.sh` — `/opt/npm-backup.sh` на mail сервере,
cron `30 3 * * *`, ротация 14 дней, rsync на s2 в `/home/deploy/letar/backups/nginx-proxy-manager-mail/`.

### Домены прокси

| Домен                 | Назначение                             | Куда проксирует             |
| --------------------- | -------------------------------------- | --------------------------- |
| `tg-proxy.letar.best` | **Исходящие** запросы к Bot API        | `https://api.telegram.org`  |
| `tg-in.letar.best`    | **Входящие** webhook от Telegram Cloud | конкретное приложение на s2 |

### Использование в приложениях

Все приложения, отправляющие запросы к Telegram Bot API, должны использовать переменную:

```env
# .env.docker
TELEGRAM_API_ROOT=https://tg-proxy.letar.best
```

Вместо хардкода `api.telegram.org`:

```typescript
// ✅ Правильно — через прокси
const apiRoot = process.env.TELEGRAM_API_ROOT ?? 'https://api.telegram.org'
await fetch(`${apiRoot}/bot${token}/sendMessage`, ...)

// ❌ Неправильно — прямой вызов не работает с s1/s2
await fetch(`https://api.telegram.org/bot${token}/sendMessage`, ...)
```

Библиотека **grammy** поддерживает через `apiRoot`:

```typescript
const bot = new Bot(token, { client: { apiRoot: process.env.TELEGRAM_API_ROOT } })
```

### Nginx конфиг (mail сервер)

Не файл `http.conf`, а обычные Proxy Hosts NPM (админка `http://31.56.180.161:81`, креды в
KeePassXC):

- `tg-proxy.letar.best` — Proxy Host, forward `https://api.telegram.org:443`, SSL forced.
- `tg-in.letar.best` — Proxy Host с Custom Location per-приложение. Каждый webhook-путь
  (`/grandslamcup/<секрет>` и т.д.) — отдельная запись в "Custom Locations" с
  `advanced_config`, который делает `rewrite ^/<путь>/.*$ /api/telegram/webhook break;` перед
  `proxy_pass` на `https://<app>.letar.best`. **При добавлении нового webhook-приложения** —
  добавить новую Custom Location через UI или `PUT /api/nginx/proxy-hosts/<id>` (id узнать через
  `GET /api/nginx/proxy-hosts`), не редактировать nginx-конфиг руками.

### Кто использует

- `apps/dashboard` — `TELEGRAM_API_ROOT` для Telegram-уведомлений (первый реальный потребитель,
  на котором 2026-07-30 обнаружилось, что прокси не был поднят)
- `apps/grandslamcup` — `TELEGRAM_API_ROOT` + `TELEGRAM_WEBHOOK_URL=https://tg-in.letar.best/grandslamcup/...`
- `apps/mandala`, `apps/driving-school`, `apps/svoichuzhie`, `apps/auth-hub` — `TELEGRAM_API_ROOT`
  в `docker-compose.production.yml`, ещё не подтверждено, что реально слали уведомления до
  2026-07-30 (прокси до этого момента физически не существовал)

## Docker-based деплой (Next.js приложения)

Все Next.js приложения используют **Docker Compose** для production деплоя через скрипт `deploy-affected.sh`.

### Быстрый деплой

```bash
# Деплой всех затронутых приложений (сравнение с последним деплоем)
./deploy-affected.sh

# Деплой конкретного приложения
./deploy-affected.sh --app svoichuzhie
./deploy-affected.sh --app aprel8008
./deploy-affected.sh --app dashboard
./deploy-affected.sh --app mandala
./deploy-affected.sh --app driving-school
./deploy-affected.sh --app kami

# Dry run (показать что будет задеплоено)
./deploy-affected.sh --dry-run

# Пропустить git pull
./deploy-affected.sh --skip-git

# Принудительная пересборка (пропустить Nx кэш)
./deploy-affected.sh --app dashboard --skip-cache

# Чистая установка (удалить node_modules, переустановить)
./deploy-affected.sh --app dashboard --clean

# Деплой + запуск seed после успешного деплоя
./deploy-affected.sh --app aboi --seed
```

### Процесс деплоя

Скрипт `deploy-affected.sh` автоматически:

1. **Определяет изменения** - Использует Nx affected для поиска изменённых приложений с последнего деплоя
2. **Устанавливает зависимости** - Запускает `bun install --frozen-lockfile`
3. **Генерирует схемы** - Запускает `nx zenstack:generate <app>` и `nx db:generate <app>` (если есть БД)
4. **Запускает базу данных** - Поднимает PostgreSQL контейнер если не запущен
5. **Проверяет миграции** - `prisma migrate status`: если применять нечего — шаги 6–7 пропускаются
6. **Дамп перед миграцией** - `pg_dump | gzip` в `/home/deploy/pre-migrate-dumps/<app>-<sha>-<ts>.sql.gz` (ротация: последние 3 на приложение). Дамп не удался → **деплой приложения прерывается** (миграция без бэкапа запрещена; явный обход — `SKIP_PREMIGRATE_DUMP=1`)
7. **Применяет миграции** - `prisma migrate deploy`. Ошибка миграции → **деплой приложения прерывается**, старый контейнер не трогается (до 2026-07-09 был только warning и деплой продолжался — исправлено)
8. **Собирает приложение** - Использует Nx кэш: `nx build <app>`
9. **Собирает Docker образ** - Production образ из `Dockerfile.production`, два тега: `<app>:latest` (или `:staging`) **и `<app>:<short-sha>`** для отката
10. **Деплоит контейнеры** - Запускает `docker compose up -d --force-recreate app`
11. **Показывает логи** - Выводит логи контейнера для задеплоенного приложения

### Откат (rollback) без пересборки

Каждая сборка получает тег `<app>:<short-sha>`. На s2 сохраняются текущий и минимум три предыдущих
подтверждённых релиза с защитой на семь суток. [Планировщик](/infra/s2-cleanup/README.md#хранение-локальных-образов)
только показывает кандидатов. Успех сборки сам по себе не подтверждает работоспособность релиза.

```bash
# На сервере: посмотреть доступные версии
docker images <app>

# Откатиться на предыдущую версию (пример: driving-school на abc1234)
cd /home/deploy/letar/apps/<app>
docker compose -f docker-compose.production.yml --env-file .env.docker up -d --force-recreate app \
  # предварительно указав образ: проще всего временно перетегировать
docker tag <app>:<sha> <app>:latest && docker compose -f docker-compose.production.yml --env-file .env.docker up -d --force-recreate app
```

⚠️ Откат образа **не откатывает миграции БД** — если миграция уже применена, старый код должен быть с ней совместим (для этого миграции должны быть backward-compatible) либо восстанавливай БД из pre-migrate дампа (`/home/deploy/pre-migrate-dumps/`).

### ⚠️ Healthcheck — никогда `localhost`, только `127.0.0.1` или `0.0.0.0`

`/etc/hosts` внутри Docker-контейнера обычно резолвит `localhost` в `::1` (IPv6) **раньше**
`127.0.0.1`. Next.js по умолчанию слушает только `0.0.0.0` (IPv4) — IPv6-listener'а нет. Если
healthcheck-команда использует `wget http://localhost:<port>/...`, `busybox wget` (тот, что в
Alpine-образах) **не делает fallback на IPv4** при неудаче по IPv6 — здоровый, полностью рабочий
контейнер стабильно получает `connection refused` и уходит в `unhealthy`, при этом внешний трафик
через nginx (отдельный сетевой путь, IPv4 к опубликованному порту) продолжает работать нормально.

Прецедент: `svoichuzhie` был `unhealthy` в `docker ps` **4 дня подряд**, пока сайт реально работал
для пользователей — маскировало настоящую диагностику (потрачено время на гипотезы про memory
throttling/утечку event loop, прежде чем нашли одну строку). Правильная команда:

```yaml
# ❌ НЕ ТАК
healthcheck:
  test: ['CMD-SHELL', 'wget -qO- http://localhost:3021/api/health || exit 1']

# ✅ ТАК — 127.0.0.1 или 0.0.0.0, никогда localhost
healthcheck:
  test: ['CMD-SHELL', 'wget -qO- http://127.0.0.1:3021/api/health || exit 1']
```

### Необходимые файлы для каждого приложения

Каждое деплоируемое приложение требует:

- `Dockerfile.production` — Multi-stage Docker сборка
- `docker-compose.production.yml` — PostgreSQL + Next.js app сервисы (если есть БД)
- `.env.docker.enc` **или** `.env.docker` — переменные окружения

> **SOPS:** если для приложения есть `.env.docker.enc` в git, `deploy-affected.sh` автоматически
> расшифровывает его в `.env.docker` перед деплоем. Требует `SOPS_AGE_KEY_FILE` на сервере.
> Подробнее: [secret-manager.md](/.claude/docs/secret-manager.md)

### Сервисы Docker Compose

Пример для приложения с базой данных:

```yaml
services:
  db:
    image: postgres:17-alpine
    ports: ['<port>:5432'] # Разный порт для каждого приложения
    volumes: ['postgres_data:/var/lib/postgresql/data']

  app:
    image: <app-name>:latest
    depends_on: [db]
    ports: ['<port>:3000'] # Разный порт для каждого приложения
    environment:
      - DATABASE_URL=postgresql://lena_user:${DB_PASSWORD}@db:5432/${DB_NAME}
```

#### ⚠️ Чеклист секции `db:` — обязательно для миграций

`deploy-affected.sh` прогоняет `prisma migrate deploy` **с хоста** (не изнутри контейнера) перед
пересборкой образа. Если секция `db:` не соответствует любому из пунктов ниже — деплой падает на
шаге миграций, а не на билде (найдено на `form-example`, 2026-07-15, три независимых бага за один
rollout — см. `apps/form-example/PLAN_COMPLETED.md`):

- [ ] **`ports:` обязателен и публикует уникальный host-порт** (`'<port>:5432'`) — скрипт
      парсит `ports:` секции регэкспом и коннектится на `localhost:$DB_PORT` для миграций.
      Без `ports:` (только внутренняя сеть) — `P1001: Can't reach database server at localhost:5432`.
      Не ставь комментарий МЕЖДУ `ports:` и первой строкой порта — парсер берёт следующую строку
      буквально (`grep -A 1 "ports:"`), комментарии — только НАД блоком `ports:`.
- [ ] **`.env.docker` содержит именно `DB_PASSWORD`**, не только `POSTGRES_PASSWORD` — скрипт
      строит `DATABASE_URL` для миграций из переменной `DB_PASSWORD` (даже если compose использует
      `POSTGRES_PASSWORD` для самого Postgres-сервиса). Разошедшиеся имена → пустой пароль в URL →
      `P1000: Authentication failed`. Если оба нужны — держи одинаковое значение в обеих переменных.
- [ ] **`prisma/migrations/` существует и не пуста** до первого `letar.rollout`/production-деплоя.
      Если схема раньше накатывалась через `prisma db push` (без истории миграций) — `migrate
deploy` против непустой БД падает `P3005: database schema is not empty`. Нужен baseline:
      сгенерировать первую миграцию локально (`nx db:migrate <app> -- --name init`). ⚠️ **Не**
      `migrate dev --create-only` — в Prisma 7 команда интерактивна и падает в агентской сессии
      («environment is non-interactive»). Неинтерактивный путь — `prisma migrate diff` → SQL в
      папку миграции → закоммитить (подробный рецепт с флагами Prisma 7 —
      [database.md](/.claude/rules/database.md)), затем на
      проде выполнить `prisma migrate resolve --applied <migration_name>` (только пометка в
      `_prisma_migrations`, без реального DDL — схема там уже такая).

Для приложений без БД (dashboard):

```yaml
services:
  app:
    image: dashboard:latest
    ports: ['3002:3000']
    environment:
      - BETTER_AUTH_SECRET=${BETTER_AUTH_SECRET}
      - BETTER_AUTH_URL=${BETTER_AUTH_URL}
```

### Переменные окружения

⚠️ **ВАЖНО: Конвенция .env файлов**

| Файл              | Назначение                                          | Git              |
| ----------------- | --------------------------------------------------- | ---------------- |
| `.env`            | **Минимальный** — только порт и публичные настройки | ✅ Отслеживается |
| `.env.local`      | Локальная разработка (секреты, API ключи)           | ❌ В gitignore   |
| `.env.docker`     | **Production** — все переменные для Docker          | ❌ В gitignore   |
| `.env.docker.enc` | Зашифрованная копия `.env.docker` (SOPS + age)      | ✅ Отслеживается |

**НИКОГДА не добавляй секреты в `.env`** — он коммитится в git!

Для приложений с `.env.docker.enc` — управлять секретами через SOPS.
Подробнее: [secret-manager.md](/.claude/docs/secret-manager.md)

Для `NEXT_PUBLIC_*` переменных (встраиваются при билде):

- На production билд происходит на сервере, где `.env.docker` копируется или используется
- Локально используй `.env.local`

Создай `.env.docker` в директории каждого приложения:

```bash
# База данных (если есть)
DB_PASSWORD=<secure-password>
DB_NAME=<app_name>

# Auth (Better Auth)
BETTER_AUTH_SECRET=<random-secret>
BETTER_AUTH_URL=https://your-domain.com

# OAuth провайдеры (если используются)
VK_CLIENT_ID=<vk-id>
VK_CLIENT_SECRET=<vk-secret>
# ... и т.д.
```

### Состояния деплоя

Скрипт отслеживает деплои в `.last-deploy-commit` для определения затронутых приложений при последующих запусках.

### Ручные команды

```bash
# Просмотр логов
cd apps/svoichuzhie # или apps/aprel8008, apps/dashboard
docker compose -f docker-compose.production.yml logs -f app

# Перезапуск конкретного сервиса
docker compose -f docker-compose.production.yml restart app

# Остановка всех сервисов
docker compose -f docker-compose.production.yml down

# Пересборка и редеплой
docker compose -f docker-compose.production.yml up -d --build --force-recreate
```

## Добавление нового приложения в Dashboard

При создании нового приложения нужно зарегистрировать его в двух местах:

### 1. Реестр приложений Dashboard (DeployedApp)

Dashboard хранит список приложений в PostgreSQL (`DeployedApp` таблица). Без этого приложение не появится в выпадающем списке «Выберите приложение» при создании Proxy Host.

**Добавить в seed.ts** (`apps/dashboard/prisma/seed.ts`), в массив `s2Apps` или `s1Apps`:

```typescript
{
  name: 'my-app',               // имя приложения (уникальное)
  displayName: 'My App Name',   // отображаемое имя в UI
  containerName: 'my-app-app',  // имя Docker контейнера
  port: 3025,                   // внутренний порт контейнера
  type: 'WEB' as const,
  domain: 'my-app.letar.best',
},
```

После коммита и пуша — применить к production БД напрямую через psql:

```bash
# Получить server ID
docker exec dashboard-db psql -U dashboard_user -d dashboard \
  -c "SELECT id FROM \"Server\" WHERE name = 's2-letar';"

# Вставить приложение
docker exec dashboard-db psql -U dashboard_user -d dashboard -c "
INSERT INTO \"DeployedApp\" (id, name, \"displayName\", \"containerName\", port, type, domain, \"serverId\", \"createdAt\", \"updatedAt\")
VALUES (gen_random_uuid(), 'my-app', 'My App Name', 'my-app-app', 3025, 'WEB', 'my-app.letar.best', '<server_id>', NOW(), NOW())
ON CONFLICT (name, \"serverId\") DO UPDATE SET domain = EXCLUDED.domain;
"
```

> **Примечание:** seed.ts нельзя запустить напрямую с сервера (`bun prisma/seed.ts`) — нет сгенерированных типов Prisma. Используй прямой SQL через `docker exec`.

### 2. Nginx Proxy Manager

После добавления в реестр — создай Proxy Host в Dashboard UI (`dash.letar.best/nginx/proxy-hosts`):

- **Domain:** `my-app.letar.best`
- **Forward Host:** `my-app-app` (имя контейнера)
- **Port:** `3025` (внутренний порт)
- **SSL:** Let's Encrypt

Не забудь обновить таблицу в [nginx-proxy-manager/README.md](/infra/nginx-proxy-manager/README.md).

### 3. GlitchTip (трекинг ошибок)

Подключи новое приложение сразу, не откладывай до первого прод-инцидента — фикс
`AuditLog.metadata` в dsperevod (2026-08-27) обнаружился только по скриншоту пользователя именно
потому, что приложение не было подключено и ошибка нигде не всплыла раньше живых жалоб.

```bash
nx g @letar/generators:glitchtip-integrate <app>              # публичное приложение
nx g @letar/generators:glitchtip-integrate <app> --allowPrivate --skipChecks  # приватный submodule
```

Генератор создаёт `instrumentation.ts`/`instrumentation-client.ts`, добавляет зависимость и
`nx.implicitDependencies` в `package.json`, `tsconfig.json`-пути, плейсхолдеры переменных в
`.env.docker`/`.env.staging` (+ `.example`) и `docker-compose.*.yml`. DSN — из GlitchTip UI
(Settings → Client Keys) или batched Django-shell на s3, см. [infra/glitchtip/README.md](/infra/glitchtip/README.md).
После заполнения DSN перешифруй `.env.docker.enc`/`.env.staging.enc` через sops
([secret-manager.md](/.claude/docs/secret-manager.md)) и допиши строку в таблицу
«Подключённые приложения» там же.

⚠️ Если у приложения уже есть свой `instrumentation.ts` (кастомная логика, как в aboi с
регистрацией CDEK-вебхука) — генератор его не трогает и только предупреждает, GlitchTip-вызов
(`initServer`/`onRequestError` из `@letar/glitchtip/server`) нужно дописать вручную рядом с
существующим кодом, не заменяя его.

⚠️ **Известный ложноположительный `@nx/enforce-module-boundaries`:** eslint иногда ругается
`Static imports of lazy-loaded libraries are forbidden` на статический импорт
`@letar/glitchtip/client` в `instrumentation-client.ts`, считая его конфликтующим с динамическим
`await import('@letar/glitchtip/server')` в `instrumentation.ts` — то же самое workspace-lib
`@letar/glitchtip`, разные подпути (client/server), баг детектирования Nx-демона, не реальная
проблема границ. Подтверждено воспроизведением на 3 из 7 приложений одной сессии (aprel8008,
driving-school, svoichuzhie — но НЕ dashboard/domwellbes/dsperevod с идентичным кодом),
нестабильность не объяснена причиной, только фиксом. Обход — `eslint-disable-next-line` прямо
над импортом в `instrumentation-client.ts`:

```ts
// Известная ложная блокировка Nx-демона на static(/client)+dynamic(/server) паре подпутей
// @letar/glitchtip, см. PLAN-INFRA-4.md §70.
// eslint-disable-next-line @nx/enforce-module-boundaries
import { initClient } from '@letar/glitchtip/client'
```

Не пытайся «починить» это перестройкой project-графа (`nx reset` может упереться в `EPERM`, если
в репо параллельно работает другой агент) — воспроизводится нестабильно и независимо от кэша,
проще сразу поставить disable-комментарий по образцу выше.

---

## Заметки по Dashboard

Dashboard имеет специальные требования к деплою:

- **Нет базы данных** - использует Better Auth с credentials из env переменных
- **Доступ к Docker socket** - требует монтирования `/var/run/docker.sock`
- **Доступ к воркспейсу** - требует монтирования директории воркспейса в read-only
- **Команды хоста** - использует `nsenter` для выполнения команд на хосте (требует `pid: host` и `privileged: true`)
- **Auth:** Роли ADMIN и VIEWER настраиваются через env переменные `DASHBOARD_ADMIN_*` и `DASHBOARD_VIEWER_*`
- **Self-deploy:** Dashboard может деплоить себя через кнопку; использует `systemd-run` для надёжного перезапуска контейнера
- **Автозапуск мониторинга:** `/api/monitoring/auto-start` - публичный эндпоинт, вызывается после перезапуска контейнера

Пример docker-compose.production.yml для dashboard:

```yaml
services:
  app:
    image: dashboard:latest
    ports: ['3002:3000']
    pid: 'host'
    privileged: true
    environment:
      WORKSPACE_DIR: ${WORKSPACE_PATH:-/home/deploy/letar}
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ${WORKSPACE_PATH:-/home/deploy/letar}:/workspace:ro
```

## Порты приложений

> **Каноничный источник истины** — эта таблица. При любом расхождении с кодом — исправляй код, не таблицу.

### Правила работы с портами

⚠️ **КРИТИЧНО: три правила которые нельзя нарушать:**

1. **HOST-порт в `docker-compose.production.yml` ОБЯЗАН совпадать с портом из таблицы ниже.**

   ```yaml
   # ✅ Правильно (svoichuzhie, порт 3021)
   ports:
     - '3021:3021' # HOST:CONTAINER — оба одинаковые

   # ❌ Неправильно — HOST 3023 ≠ зарегистрированный 3021
   ports:
     - '3023:3021'
   ```

2. **Перед добавлением нового приложения — зарезервируй порт в этой таблице** и только потом пиши docker-compose. Не бери "первый попавшийся".

3. **CONTAINER-порт должен совпадать с `PORT=` в `.env` приложения.** HOST-порт = порт из таблицы = то, что NPM видит при проксировании.

### Верификация перед деплоем

```bash
# Проверить нет ли конфликта на сервере перед деплоем
/c/Windows/System32/OpenSSH/ssh.exe -i ~/.ssh/id_rsa deploy@s2.letar.best "ss -tlnp | grep <PORT>"

# Полная карта занятых портов
/c/Windows/System32/OpenSSH/ssh.exe -i ~/.ssh/id_rsa deploy@s2.letar.best "docker ps --format '{{.Names}}\t{{.Ports}}' | sort"
```

### Таблица портов (актуально 2026-06-20, синхронизировано с `docker ps`)

⚠️ **Строки `premium-rosstil` (3000) и `imot` (3001) удалены из таблицы** — оба приложения
выведены из монорепо 2026-07-05. Освободились ли порты 3000/3001 фактически на сервере или
были переиспользованы другим приложением без обновления этой таблицы — не проверено (то же
ограничение, что и у таблицы Proxy Host выше, § «Текущие хосты»). Не считай 3000/3001
автоматически свободными — сверься с `docker ps` на сервере перед тем как их занимать.

| Приложение           | Внешний порт                                                                      | Внутренний порт | Сервер |
| -------------------- | --------------------------------------------------------------------------------- | --------------- | ------ |
| dashboard            | 3002                                                                              | 3002            | s2     |
| driving-school       | 3003–3004                                                                         | 3003–3004       | s2     |
| kami                 | 3005                                                                              | 3005            | s2     |
| pravda               | 3007                                                                              | 3007            | s2     |
| animatrona-landing   | 3008                                                                              | 3008            | s2     |
| umami                | 3009                                                                              | 3000            | s2     |
| auth-hub             | 3010                                                                              | 3010            | s2     |
| kami-key-the-landing | 3011                                                                              | 3011            | s2     |
| archetest            | 3012                                                                              | 3012            | s2     |
| time                 | 3013                                                                              | 3013            | s2     |
| letar-landing        | 3015                                                                              | 3015            | s2     |
| grandslamcup         | 3016                                                                              | 3016            | s2     |
| aira-web             | 3017                                                                              | 3017            | s2     |
| grandslamcup-staging | 3018                                                                              | 3016            | s2     |
| aboi                 | 3019                                                                              | 3018            | s2     |
| form-docs            | 3020                                                                              | 3020            | s2     |
| svoichuzhie          | 3021                                                                              | 3021            | s2     |
| form-example         | 3022                                                                              | 3022            | s2     |
| aprel8008            | 3023                                                                              | 3023            | s2     |
| mandala              | 3025                                                                              | 3004            | s2     |
| animatrona-tracker   | 3026                                                                              | 3010            | s2     |
| mugcup               | 3128 (staging, host=container); prod — rollout без host-порта                     | 3128            | s2     |
| dsperevod            | ⚠️ **КОНФЛИКТ** — занял 3021 (svoichuzhie). Нужно назначить свободный порт (3027+) | 3019            | s2     |

### Свободные порты (s2)

`3006`, `3014`, `3024` (используется svoichuzhie временно), `3027`, `3028`, `3029`, `3030+`

> Следующее новое приложение → берёт первый свободный из этого списка и сразу регистрирует здесь.

## Явное отключение фоновых заданий

Production-приложение с `src/jobs/` обязано явно задать в зашифрованном dotenv
`JOBS_ENABLED=true`. Для намеренного отключения допустимо `JOBS_ENABLED=false` вместе
с непустым `JOBS_DISABLED_REASON` (например, ожидание проверки SMTP владельцем).
Отсутствующий/ошибочный флаг и отключение без причины блокируют деплой до сборки и
миграций. Проверка не исполняет dotenv и не печатает значения. Причина используется
preflight и не требует передачи в контейнер. Регрессия: `bash scripts/check-jobs-env.test.sh`.

Значение с пробелами обязательно заключать в кавычки:
`JOBS_DISABLED_REASON="Ожидание проверки SMTP владельцем"`. Сам preflight не исполняет
dotenv, однако последующие шаги deploy используют `source`; нецитированный текст
с пробелами остановит релиз до миграций.

## Бэкапы

⚠️ **Dashboard-agent НЕ подхватывает новые БД автоматически!** Каждое приложение с PostgreSQL нужно вручную зарегистрировать.

**Полная документация:** [backup-architecture.md](/.claude/docs/backup-architecture.md)

**При добавлении нового приложения с БД** — обязательно выполнить чеклист:

1. Добавить в `APP_CONFIG` (`apps/dashboard-agent/src/lib/database.ts`)
2. Добавить в `SERVER_APPS` (`apps/dashboard-agent/src/lib/server-config.ts`)
3. Маунт `.env.docker` как секрет в docker-compose dashboard-agent
4. Задеплоить dashboard-agent

**При добавлении uploads** — обязательно bind mount `./uploads:/app/apps/<app>/uploads` (не anonymous volume!). Resilio Sync бэкапит автоматически.

## Troubleshooting

### next build падает с EAI_AGAIN / ECONNREFUSED при prerender

**Причина:** `deploy-affected.sh` экспортирует `DATABASE_URL=localhost:<port>` для `prisma migrate deploy`. `next build` запускает prerender-воркеры как отдельные дочерние процессы — они **не наследуют** переменные окружения хост-процесса. Результат: `EAI_AGAIN svoichuzhie-db` или `ECONNREFUSED localhost:5446` в страницах с `generateStaticParams` или page-level DB-запросами.

**Диагностика:** `prisma migrate` проходит успешно, но `nx build` падает именно при prerender. Характерно для приложений, которые обращаются к БД напрямую на уровне страниц (не только внутри Server Actions).

**Решение — выбрать одно:**

1. **`force-dynamic`** (SSR, полностью SEO-совместимо — Googlebot получает полный HTML как при static):

   ```typescript
   export const dynamic = 'force-dynamic'
   ```

2. **ISR + try/catch fallback** (рекомендуется если нужен revalidate):
   ```typescript
   export const revalidate = 3600

   export async function generateStaticParams() {
     try {
       const posts = await db.post.findMany(...)
       return posts.map(p => ({ slug: p.slug }))
     } catch {
       return [] // build пройдёт без БД; страницы будут рендериться on-demand
     }
   }
   ```

**Обязательный критерий приёмки:** `nx build <app>` должен проходить **локально без запущенной БД** — это точный симулятор поведения prerender-воркеров.

> **SEO-справка:** `force-dynamic` ≠ CSR. Это SSR: Googlebot при каждом кроуле получает полностью готовый HTML (в отличие от CSR, где индексируется пустая оболочка). С SEO-точки зрения равнозначно статической странице.

---

### Submodule "not our ref" — git submodule update падает

**Симптом:** `deploy-affected.sh` завершается ошибкой вида `error: Server does not allow request for unadvertised object <sha>` или `fatal: not our ref <sha>`.

**Причина:** SHA коммита в `.gitmodules` / gitlink в letar указывает на коммит, который не был запушен в приватный submodule-репо. Это происходит когда коммит создан локально в submodule, letar уже зафиксировал этот SHA, но `git push` в приватный репо не был выполнен.

**Исправление:**

```bash
# Проверить какой SHA зафиксирован в letar
git submodule status

# Запушить конкретный SHA в приватный репо (fast-forward безопасен)
git -C apps/<submodule> push origin <sha>:refs/heads/main

# Убедиться что push прошёл
git -C apps/<submodule> log origin/main -1 --oneline
```

После этого деплой продолжится с `--skip-git` или обычным способом.

---

### Env-переменные пропадают при self-deploy через dashboard-agent (nsenter → sudo сбрасывает env)

**Симптом:** `deploy-affected.sh`, запущенный вручную по SSH под пользователем `deploy` с явным `export VAR=...`, работает; тот же деплой через `deploy_app` (dashboard-agent → `nsenter` на хосте) падает, как будто переменная не задана — даже если она явно передана в `env:` при спавне процесса в Node.

**Причина:** в начале `deploy-affected.sh` есть блок:

```bash
if [ "$(id -u)" = "0" ] && [ "${DEPLOY_AS_ROOT:-0}" != "1" ] && id deploy >/dev/null 2>&1; then
  exec sudo -u deploy -H -- bash "$0" "$@"
fi
```

Когда скрипт запускается через `nsenter` из контейнера dashboard-agent, эффективный uid = 0 (root внутри host-namespace) → срабатывает эта ветка → `sudo -u deploy` **сбрасывает окружение** (env reset — стандартное поведение sudo без `--preserve-env`/sudoers `env_keep`). Любая переменная, переданная в `env:` спавна из Node, теряется на этом переключении пользователя.

**Почему по SSH под `deploy` всегда работало:** `id -u` != 0 → ветка `if` не срабатывает, `sudo` не вызывается, переменные из SSH-сессии доживают без вмешательства.

**Исправление (уже применено, `1160e9e`):** дефолт-значение прямо в скрипте, после sudo-блока:

```bash
export SOPS_AGE_KEY_FILE="${SOPS_AGE_KEY_FILE:-/home/deploy/.age/letar-key.txt}"
```

`--preserve-env=VAR` в `sudo` — сознательно **не выбран**: без `SETENV` в sudoers он не игнорирует флаг, а **падает** («not allowed to preserve the environment»), рискуя уронить весь деплой. Дефолт в скрипте работает при любом способе запуска и не трогает sudoers на сервере.

**Правило на будущее:** любая новая env-переменная, нужная `deploy-affected.sh` при запуске через `dashboard-agent`/`deploy-mcp` (не только по прямому SSH), должна иметь дефолт в самом скрипте после sudo-блока — полагаться на проброс через `spawn(..., { env })` недостаточно.

---

### ✅ Self-деплой dashboard-agent обрывался на recreate-шаге — исправлено (2026-07-30, коммит `12b2ac30`)

**Ключевой факт:** `deploy-mcp`/`deploy_app` работает через SSH-туннель (`:13100`) **в тот же самый контейнер dashboard-agent**, который выполняет и оркеструет деплой. Это не отдельная инфраструктура — деплой-агент деплоит сам себя. Тот же класс проблемы касается и `dashboard` (process supervisor UI на 3002).

**Было:** при `deploy_app(dashboard-agent, production)` скрипт доходил до `docker compose up -d` → останавливал старый контейнер `dashboard-agent` → в этот момент обрывался сам процесс `deploy-affected.sh` (он жил в cgroup старого контейнера) → новый контейнер оставался в статусе `Created`, но не стартовал. `deploy_status` после этого падал с `fetch failed`.

**Три итерации фикса в `deploy-affected.sh` (каждая нашла отдельный баг, найдено живыми прогонами на s2):**

1. `nohup setsid` detached-скрипт (обобщение уже существовавшего для `dashboard` паттерна) — **не сработало**: `setsid` отвязывает процесс от сессии/терминала, но не от **cgroup** контейнера. При `docker stop`/`rm` все процессы в cgroup контейнера убиваются вместе с ним независимо от сессии.
2. `systemd-run --unit=... --collect` (transient-юнит в `system.slice`, отдельной от cgroup докера) — **не сработало**: без `sudo` `systemd-run` требует polkit-авторизацию (`Interactive authentication required`), непривилегированный `deploy` не может стартовать unit в `system.slice`. Вдобавок вызов стоял в `then`-блоке `if` — под `set -e` его ошибка убивала весь скрипт, не доходя до fallback.
3. `sudo -n systemd-run` + вызов перенесён в условие `if` (падение внутри условия `set -e` не триггерит) — **сработало**. Деплой прошёл полностью автоматически: контейнер пересоздался штатно, лог detached-скрипта (владелец `root`, подтверждает запуск от sudo) показал полный цикл `Creating → Created → Starting → Started`.

**Механизм (актуальный код):** `deploy-affected.sh` для `app = dashboard | dashboard-agent` не вызывает `docker compose up -d --force-recreate` напрямую, а пишет restart-скрипт во `/tmp` и запускает его через `sudo -n systemd-run --unit=... --collect` — скрипт живёт в `system.slice`, независимо от cgroup контейнера, ждёт 3с, останавливает/удаляет старый контейнер, поднимает новый. Fallback на `nohup setsid` сохранён на случай отсутствия `systemd-run`/`sudo`, с явным предупреждением в логе, что он не решает self-deploy.

**Если снова всплывёт зависание в `Created`:** проверить `/tmp/dashboard-agent-restart-*.log` (или `dashboard-restart-*.log`) на s2 — если файла нет вообще, значит упал сам вызов `systemd-run`/`sudo` (искать в выводе `deploy-affected.sh` строку сразу после `⚠️ ... self-deploy: detached restart`); если файл есть, но обрывается на "Recreate" — тот же cgroup-баг вернулся другим путём.

---

### Submodule на сервере отстаёт — untracked-файлы блокируют checkout

**Симптом:** `git pull --recurse-submodules` обновляет основной репо, но для отдельных submodule падает:

```
error: The following untracked working tree files would be overwritten by checkout:
	next-env.d.ts
Please move or remove them before you switch branches.
Aborting
fatal: Unable to checkout '<sha>' in submodule path 'apps/<submodule>'
```

**Причина:** внутри submodule на сервере накопились untracked-файлы (артефакты сборки/тестов — `next-env.d.ts`, `playwright/.auth/*.json` и т.п.), которые git не может молча перезаписать при смене SHA submodule.

**Где встречалось:** `driving-school`/`driving-school-e2e` на s3 (2026-07-10) — не блокирует деплой других приложений (submodule обновляется независимо), но сам submodule остаётся на старом коммите до ручной чистки.

**Исправление (вручную на сервере):**

```bash
cd apps/<submodule>
git status --short          # найти untracked-файлы
git clean -fd <файл>         # или rm -f <файл>, если это точно артефакт, не рабочая правка
cd ../..
git submodule update --recursive
```

⚠️ Перед `git clean`/`rm` — убедиться, что файл действительно generated-артефакт (e2e-фикстуры, `.next`-типы), а не чья-то незакоммиченная работа на сервере.

---

## Seed базы данных

`nx db:seed` нельзя запускать напрямую на сервере — скрипт не найдёт `DATABASE_URL`, потому что `.env.docker` доступен только внутри контейнера.

### ✅ Правильный способ: флаг --seed при деплое

```bash
./deploy-affected.sh --app aboi --seed
```

Скрипт сам построит корректный `DATABASE_URL` из `.env.docker` + `docker-compose.production.yml` и передаст его в `nx db:seed`.

### ✅ Seed с аргументами через штатный деплой: `seedArgs`

Сиды, умеющие больше append-only (`--sync-texts` правит тексты уже существующих записей,
`--dry-run` — только отчёт), запускаются штатно: `deploy_app({ app, seed: true, seedArgs: [...] })`
или `./deploy-affected.sh --app <app> --seed --seed-arg --sync-texts [--seed-arg --dry-run]`.
Белый список (`--sync-texts`, `--dry-run`), правила и ограничения — в
[libs/deploy-mcp/README.md § Аргументы сида](/libs/deploy-mcp/README.md#аргументы-сида-seedargs).
Коротко: `--sync-texts` без `--dry-run` скрипт сам сначала гоняет как dry-run; каждый вызов — полный
деплой; агент должен быть новой версии (≥0.19.0), иначе MCP отменит деплой.

### ✅ Запуск seed вручную (без деплоя)

Нужно явно передать `DATABASE_URL`, собранный из реальных credentials:

```bash
# 1. Узнать DB_PASSWORD из .env.docker
grep DB_PASSWORD apps/<app>/.env.docker

# 2. Узнать POSTGRES_USER и POSTGRES_DB из docker-compose.production.yml
grep -E 'POSTGRES_USER|POSTGRES_DB' apps/<app>/docker-compose.production.yml

# 3. Узнать внешний порт БД
grep -A1 'ports:' apps/<app>/docker-compose.production.yml | grep '5432'

# 4. Запустить seed с явным DATABASE_URL
DATABASE_URL='postgresql://<user>:<password>@localhost:<port>/<db>' nx db:seed <app>
```

**Аргументы сида руками** (первый раз так и делали, 2026-09-26): на s2, из `~/letar/apps/<app>`,
`DATABASE_URL` берётся у работающего контейнера приложения, docker-внутренний хост заменяется на
`127.0.0.1` и проброшенный порт БД (внутри docker-сети хост с хоста не резолвится):

```bash
DATABASE_URL=$(docker exec <контейнер-app> printenv DATABASE_URL | sed 's#@[^/]*/#@127.0.0.1:<порт-БД>/#')
export DATABASE_URL
tsx prisma/<seed-файл>.ts --sync-texts --dry-run   # сперва отчёт
tsx prisma/<seed-файл>.ts --sync-texts             # затем запись
```

Имя контейнера — из `docker ps`, порт БД — из `docker-compose.production.yml`. Запуск руками — только
когда деплой не нужен или недоступен.

**Пример для aboi:**

```bash
DATABASE_URL='postgresql://aboi_user:<DB_PASSWORD>@localhost:5444/neyroaboi_prod' nx db:seed aboi
```

### ❌ Не работает

```bash
nx db:seed aboi              # DATABASE_URL не определён → SASL auth error
nx run aboi:db:seed          # То же самое
```

### Проблемы с базой данных

```bash
# Проверить логи PostgreSQL
docker compose -f docker-compose.production.yml logs -f db

# Подключиться к базе данных
docker compose -f docker-compose.production.yml exec db psql -U lena_user -d <db_name>

# Пересоздать контейнер БД (⚠️ потеря данных!)
docker compose -f docker-compose.production.yml down -v
docker compose -f docker-compose.production.yml up -d
```

### Проблемы с миграциями

```bash
# Применить миграции вручную
cd apps/<app-name>
docker compose -f docker-compose.production.yml exec app npx prisma migrate deploy

# Просмотреть статус миграций
docker compose -f docker-compose.production.yml exec app npx prisma migrate status
```

### Проблемы с сетями

```bash
# Список сетей Docker
docker network ls

# Создать сеть вручную
docker network create kami-network

# Подключить контейнер к сети
docker network connect kami-network <container_name>
```

## Как запросить деплой

Для EXDN перед заявкой и повторно перед сборкой из корня Letar с приватным приложением выполни
`git fetch origin main`, затем `bun scripts/check-domain-auction-release.mjs <полный-SHA-EXDN>`.
Бери SHA из заявки на выпуск. Проверка сравнивает его с опубликованной main Letar и сверяет
версию приложения с bun.lock. При ошибке останови выпуск EXDN и сообщи расхождение.
Если объекта нет локально, обнови соответствующий чекаут и повтори проверку.

```
send_message(
  project_key: "c-web-letar",
  sender_token: "<текущий токен Rust>",
  thread_id: "deploy-<app-name>",
  sender_name: "<твоё-имя-агента>",
  to: ["deploy-agent-dev"],
  subject: "deploy-request: <app-name>",
  body_md: "app: <app-name>\nreason: <что сделал>\ncommit: <hash>",
  topic: "deploy",
  importance: "high",
  ack_required: true
)
```

## Перед запросом деплоя

1. Сверь SHA, версию и зависимости. Проверь сборку и тесты затронутого проекта.
2. Закоммить только свои файлы по [правилам Git](/.claude/rules/git.md).
3. Проверь разрешение на push и публикацию SHA подмодулей до отправки корня.

4. **Если добавил/поменял импорт из `libs/*`** (особенно новую для этого приложения библиотеку) —
   дополнительно прогони `nx build <app>`. `typecheck:tsgo` резолвит `libs/*` через TS project
   references и может быть зелёным, даже если прод-билд (`next build`/Turbopack) не может
   разрешить транзитивный импорт — например когда библиотека реэкспортирует другую `@letar/*`-либу,
   не подключённую в `tsconfig.json`/`next.config.mjs` (`transpilePackages`) текущего приложения.
   Прецедент: `SortablePhotoGrid` (`@letar/admin-ui`) реэкспортировал `@letar/format-utils`, которая
   была подключена только в `mandala` — typecheck прошёл, а прод-билд в `aboi`/`aprel8008` упал на
   `Module not found` (2026-07-21).
5. Только потом отправляй запрос

## Уведомление в Claude Code

Только при наличии инструментов `ccd_session_mgmt`. В остальных сессиях проверяй inbox.

Письмо в Agent Mail само сессию не будит: простаивающий deploy-агент увидит его только при
следующем `fetch_inbox`. После `send_message` с `deploy-request` подтолкни его напрямую
(проверено 2026-10-15: `delivered` — простаивающая сессия просыпается и сама зовёт `fetch_inbox`):

1. `mcp__ccd_session_mgmt__list_sessions` → строка с `title: "Deploy agent"`. Нет такой строки —
   сессия не запущена, толчка не будет: просто жди ответ по обычному правилу ниже.
2. `mcp__ccd_session_mgmt__send_message(session_id: "<id из списка>", message: …)`.

Текст толчка — **только** сигнал, без команд:
`Новый deploy-request в Agent Mail (тред deploy-<app>), проверь inbox.`
Приложение, коммит и причину deploy-агент берёт из самого письма, а не из толчка: иначе в обход
`ack_required` и треда можно было бы приказать деплою что угодно.

- Один толчок на один запрос. Повторный — только если нет ответа больше 10 минут.
- Результат `queued` — норма: агент занят, толчок выполнится после его текущего хода.
- Толчок не заменяет письмо и не отменяет `ack_required`.
- Заголовок сессии deploy-агента должен оставаться `Deploy agent` — по нему её находят.

## Ожидание результата

После отправки запроса:

- Продолжай работу над другими задачами
- Deploy Agent сразу отвечает в тот же `thread_id` коротким подтверждением приёма
  (`🔄 Принято в работу: ...`) — это не финальный статус, а сигнал «запрос увиден, не потерян».
  Молчание сразу после отправки, до этого первого ответа, — норма (секунды), не повод считать
  Deploy Agent недоступным.
- Финальный результат (успех/ошибка) придёт отдельным `reply_message` в тот же тред, когда
  деплой действительно завершится — это может занять минуты (сборка, миграции, health-check).
- Проверяй inbox периодически
- ⛔ Оба ответа Deploy Agent (`🔄 Принято в работу` и итоговый `Результат деплоя`) приходят с
  `ack_required: true` — подтверждай каждый через `acknowledge_message` сразу, как прочитала
  (см. [agent-mail.md](/.claude/rules/agent-mail.md)), не оставляй неотвеченными

## Если Deploy Agent не отвечает

Если прошло больше 10 минут и нет ответа:

1. Проверь `fetch_inbox` — может быть ответ уже пришёл
2. Спроси пользователя: "Deploy Agent не отвечает, запустить деплой самостоятельно?"
3. Только с явного разрешения пользователя деплой напрямую

## Исключение

Если ты сам Deploy Agent (имя агента = `deploy-agent-dev`) — ты выполняешь деплой: через инструменты `deploy_*` сервера `letar`, SSH — резервный канал. Порядок вызовов, `target`, `seed` и сверка env с БД —
[rules-extracted-details § Deploy Agent](/.claude/docs/rules-extracted-details.md#deploy-agent-как-деплоит-сам-deploy-agent-dev).
