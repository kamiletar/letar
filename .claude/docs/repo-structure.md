# Структура репозитория

## Публичный letar + приватные submodules

Основной репо `kamiletar/letar` — **публичный**. Несколько приложений и их зависимости вынесены в **приватные submodules**.

Точный список путей для текущей ревизии хранится в [.gitmodules](/.gitmodules).

```bash
git config -f .gitmodules --get-regexp path
git submodule status --recursive
```

Проверяй приложение, его e2e и библиотеки по отдельности. Приватные инструкции остаются внутри подмодуля.

## Клонирование

**С приватными submodules** (если есть доступ):

```bash
git clone --recurse-submodules git@github.com:kamiletar/letar.git
```

**Только публичная часть:**

```bash
git clone git@github.com:kamiletar/letar.git
# submodule папки будут пустыми
```

**Обновить submodule после клонирования:**

```bash
git submodule update --init --recursive
```

## Создание проектов

Перед созданием приложения проверь [выбор приватности](/.agents/skills/create-new-app/SKILL.md#шаг-0--выбрать-приватность-репозитория).
Если Ками уже указал, где хранить код, используй этот вариант. Для приложений и библиотек
используй [генераторы Letar](/libs/generators/README.md) из корня репозитория.

```bash
nx g @letar/generators:new-app <name>
nx g @letar/generators:new-lib <name>
```

## Git-хуки и проверки целостности

После клонирования установи хуки командой `bash scripts/hooks/install.sh`.
[Установщик](/scripts/hooks/install.sh) перечисляет проверки и условия их запуска.
Для подмодулей и устаревших копий см. [проверку установки](precommit-hook-install-staleness.md).

- Перед коммитом проверяются состав изменений, синтаксис TS/TSX, Semgrep и dprint.
  Для манифестов и lock-файла запускается проверка зависимостей, для документации — проверка индекса.
  Хук SOPS при наличии sops и age-ключа шифрует `.env.docker`.
- Перед push проверь, что версии в `bun.lock` соответствуют отправляемым манифестам и что
  SHA подмодулей доступны на их origin. Неопубликованный SHA блокирует обновление всего репозитория.
  См. [сверку Git](git-audit.md) и [дрейф lock-файла](bun-lock-drift-unpushed-commits-blocks-all-deploys.md).
  Для ручной проверки используй `bash scripts/check-submodule-push-state.sh`.

`bun scripts/check-all.mjs` запускает проверки целостности. Состав и уровни смотри через
`--list`, для группы используй `--group=deps`, для одной проверки — `--only=<id>`.
В [CI](/.github/workflows/ci.yml) используется `--ci`. Только уровень `gate` блокирует прогон.
При отсутствии приватных подмодулей перепроверь [покрытие локально](verification-pitfalls.md),
в частности для `electron-drift` и `lib-subpath-paths`.

## Работа с submodule

### Изменение кода в submodule

Проверь ветку, HEAD и локальные изменения в обоих репозиториях.
Коммить только свои пути внутри подмодуля. Перед отправкой указателя из Letar
убедись, что SHA опубликован на origin подмодуля. Для push нужно согласование владельца.
Сверку диапазона и gitlink выполняй по [инструкции Git](git-audit.md).

### У каждого submodule свой `.gitignore`

Корневой `.gitignore` монорепо на вложенный независимый репозиторий **не действует** — submodule
видит только собственный. Заводишь новый — клади `.gitignore` до первого `git add .`, иначе в
initial commit уедут `node_modules/`, `.next/`, `dist/`. Генератор `new-app --private` кладёт его
сам. Образец и список того, что должно быть в файле, — [git.md § Работа с приватными submodule](/.claude/rules/git.md); разбор инцидента, из-за которого это записано, — в
[git-multi-agent-incidents](/.claude/docs/git-multi-agent-incidents.md).

Для воспроизведения ревизии используй записанные SHA. Обновление до вершин удалённых
веток меняет состав сборки и требует отдельной сверки каждого пути.

## infra/ — инфраструктурные каталоги и ручные скрипты

Вне `apps/`/`libs/` — каталоги с деплой-конфигами и ручными скриптами, не входящими в Nx-граф.
Каждый каталог с нетривиальной ручной операцией документирован собственным `README.md`:

- [`infra/migrations/README.md`](/infra/migrations/README.md) — конвенции ручных скриптов
  переноса данных (owner-миграции, merge аккаунтов): клиент БД, `DATABASE_URL`/`DRY_RUN`,
  идемпотентность, транзакционность, аудит
- [`infra/animatrona-relay/README.md`](/infra/animatrona-relay/README.md),
  [`infra/animatrona-gateway/README.md`](/infra/animatrona-gateway/README.md),
  [`infra/animatrona-pinner/README.md`](/infra/animatrona-pinner/README.md),
  [`infra/animatrona-pinner3/README.md`](/infra/animatrona-pinner3/README.md),
  [`infra/animatrona-pin-queue/README.md`](/infra/animatrona-pin-queue/README.md) — топология
  приватной IPFS-сети (relay/gateway/пиннеры/pin-queue), деплой на конкретные серверы, PeerId
- [`infra/agent-mail/README.md`](/infra/agent-mail/README.md) — установка сервера координации
  агентов (MCP Agent Mail)
- [`infra/staging/README.md`](/infra/staging/README.md) — синхронизация production БД на
  staging (`sync-db-staging.sh`)
- [`infra/redis/README.md`](/infra/redis/README.md) — общий Redis-инстанс для нескольких
  приложений
- [`infra/nginx-proxy-manager/README.md`](/infra/nginx-proxy-manager/README.md) — reverse-proxy
  конфигурация

`infra/media-server/` — полноценный сервис (не разовый скрипт), задокументирован отдельно в
[media-server.md](/.claude/docs/media-server.md).

## Особенности

### .gitignore и Nx

⚠️ **НЕ добавляй пути submodule в `letar/.gitignore`** — Nx уважает .gitignore при сканировании проектов, и приватные проекты исчезнут из `nx show projects` / `nx affected`.

Submodule в Git — это **gitlink** (SHA-указатель), не директория с файлами. Git физически не закоммитит working tree submodule в родительский репо, даже если ты `git add` всю папку. Поэтому safety net в .gitignore не нужна.

### Generated файлы

Файлы в `src/generated/` некоторых приватных libs (например, `libs/driving-school-db/src/generated/prisma/`) **ДОЛЖНЫ быть закоммичены** в приватный репо (это типы Prisma). Не добавляй `src/generated/` в .gitignore приватных submodule'ов.

### .env.local / .env.docker

Эти файлы:

- НЕ tracked в letar (через корневой .gitignore)
- НЕ tracked в приватных submodule (через их .gitignore-шаблон)
- Лежат локально на диске в working tree
- На сервер попадают не копированием, а расшифровкой закоммиченного `.env.docker.enc` при
  деплое — см. [secret-manager.md](/.claude/docs/secret-manager.md). Команда `/sync-env`
  устарела и не используется

### CI/CD

Публичный [CI](/.github/workflows/ci.yml) работает без приватных подмодулей.
Сверяй [покрытие проверок](verification-pitfalls.md) перед выводами о приватных приложениях.

## Релиз npm-пакетов

[Порядок версий, тегов и публикации](npm-publish-from-monorepo.md).
Порядок пакетов задан в [реестре](/scripts/data/npm-published-packages.json),
выпуск по тегу выполняет [publish-npm.yml](/.github/workflows/publish-npm.yml).

## Миграция со старой структуры

Раньше монорепо называлось `lena`, scope `@lena/*`, релизы делались копированием исходников в отдельные публичные репо-зеркала (`kamiletar/letar-forms` и т.д.). Это устарело — теперь letar сам публичный, релизы напрямую из него.

Старые публичные зеркала (`kamiletar/letar-forms`, `kamiletar/letar-form-mcp`, `kamiletar/zenstack-form-plugin`, `kamiletar/animatrona`) можно удалить.

### Миграция server-папок

Server рабочие папки переименованы с `/home/deploy/lena` на `/home/deploy/letar`. Инструкция по физическому переносу на серверах (s1, s2, mail): [server-migration-letar](/.claude/docs/server-migration-letar.md).

### Android applicationId

Android-приложения Letar и нативные модули используют единый префикс `com.letar`. При переносе проверяйте applicationId, namespace, пути Kotlin и имена JNI вида `Java_com_letar_…`. Для уже выпущенного приложения смена applicationId имеет последствия.

- Старые установки на устройствах будут видны как «другое приложение» (по applicationId).
- Пользователи должны переустановить приложение; локальное состояние (Settings, IndexedDB, скачанное видео) **не мигрирует автоматически**.
- В Google Play (если выкладывались) — нужен новый листинг под новый applicationId.

## Куда девать вместо этого

- **Запись про одно приватное приложение** → в карточку проекта, его действующий план или
  `apps/<app>/docs/plans/PLAN_COMPLETED.md` этого приложения (внутри submodule).
- **Сквозная запись** (затрагивает несколько приложений сразу, включая публичные) →
  в `.claude/private/PLAN-JOURNAL.md`.
- **Реквизиты 152-ФЗ, РКН, ИП, домены** → в `.claude/private/COMPLIANCE.md`.
- **В публичном файле** на месте вынесенного — короткая нейтральная строка-указатель без
  коммерческих деталей, например: «Журнал — в приватных доках
  (`.claude/private/PLAN-JOURNAL.md`)».

## Технический барьер

Домены коммерческих приложений и ИНН в публичных файлах ловит gate `public-domains`
(`scripts/check-public-domains.mjs`): на коммите (хук `pre-commit-public-domains.sh`, проверяет
индекс) и в CI (`bun scripts/check-all.mjs --ci`). Запрещённые домены хранятся там хешами в
`scripts/data/private-domains.sha256`, чтобы список сам не стал утечкой. Появился новый
коммерческий домен — `node scripts/check-public-domains.mjs --add <домен>`. Обход для
осознанного случая — `GIT_SKIP_PUBLIC_DOMAINS=1 git commit`. Гейт смотрит все tracked текстовые файлы, не только `*.md`. Домены, нужные функционально
(маршрутизация Traefik/nginx, redirect URI, служебные e2e-фикстуры), перечислены с причиной в
`scripts/data/public-domains-allowlist.txt` — для `*.md` allowlist не действует. Новый домен в
коде: сперва env или нейтральное значение (`example.com`), в allowlist — только если домен
действительно нужен файлу. ⚠️ Установленные копии хука (`.git/hooks`) — снимок на момент
`install.sh`: после этой правки переустанови (`bash scripts/hooks/install.sh`), иначе хук по-прежнему
пропускает не-md.

## Почему это отдельное правило

Дисциплина не масштабируется на десятки агентов сама по себе — без явного правила утечки
коммерческих деталей в публичный репо возвращаются в течение недель. См. замер в `PLAN-JOURNAL-1.md` §27
(277 упоминаний приватных приложений на момент аудита 2026-07-28).
