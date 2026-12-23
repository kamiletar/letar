# @letar/nx

Переносимая основа стартера, Nx-проект `letar-nx`, версия `0.5.6`.
Пресет создаёт самостоятельный workspace через `create-letar`.

Вопросы по Letar Starter можно задать в [чате Letar Family в Telegram](https://t.me/letar_family).

[Порядок unit и E2E-тестирования](src/agents/base.md#обязательные-тесты) входит в общие
инструкции сгенерированного workspace.

Для создания самостоятельного workspace используй CLI `create-letar` той же версии.
Сборка tarball и команда установки описаны в `libs/create-letar/README.md` исходного репозитория.
При прямом вызове `nx g @letar/nx:preset --workspaceName=my-project` пресет создаёт
`apps/web` на Next.js и Chakra UI. После установки зависимостей `bun run dev` запускает
главную страницу без базы и Docker.

Флаг `--example=games` создаёт учебное приложение с PostgreSQL и библиотеку домена,
связанную с ним через `workspace:*`. CLI использует тот же выбор профиля.

В обоих профилях `AGENTS.md` открывает маршрут к правилам и
`docs/working-with-agents.md`. Команда `bun run check` запускает проверку форматирования,
линт, типизацию, тесты и проверку очереди задач. Шаблон отчёта привязывает проверки, diff и превью к Git SHA.

## Очередь задач и ченджлог

`bun run tasks next` показывает очередь, `bun run tasks help` перечисляет команды,
`bun run tasks:check` проверяет формат. Проверка входит в `bun run check`.
Рабочие очереди распознаются по `tasks/tasks.json` в корне, приложениях и библиотеках.
Начальные файлы очереди и `CHANGELOG.md` создаются при установке и обновлении с 0.4.3.
Существующие файлы сохраняются. Очередь с Markdown-задачами без настроек можно зарегистрировать
через `tasks/tasks.json` с текущим префиксом ID. Образец настроек и команды есть в
`tasks/README.md` нового workspace.

Заметные изменения пиши в `[Unreleased]` ченджлога, а при выпуске переноси под заголовок версии
с датой. Команда сама определяет периодичность выпусков. Для нового приложения или библиотеки
можно скопировать `node_modules/@letar/nx/generators/preset/files-workflow/CHANGELOG.md`.

## Генерация библиотеки

После установки локального tarball в Nx workspace:

```bash
nx g @letar/nx:new-lib catalog --scope=my-games
nx g @letar/nx:new-lib widgets --scope=my-games --directory=packages/domain --react
bun install
nx run-many -t format --projects=catalog,widgets
nx run-many -t lint,typecheck,test --projects=catalog,widgets
```

`scope` обязателен, без `@`; `directory` — родительский относительный каталог, по умолчанию `libs`.
Имя, scope и сегменты пути принимают kebab-case. Занятые каталоги, пересечения корней проектов,
имена Nx/npm и зарезервированные имена каталогов Windows отклоняются до записи Tree.
Существующие файлы и корневые настройки не изменяются. Добавьте каталог в `workspaces`
корневого package.json и подключите библиотеку к потребителю через `workspace:*`.

В корне нужны локальные Nx, ESLint, TypeScript, Vitest, dprint, `@types/node` и этот плагин.
TS-вариант создаёт функцию и тест; React-вариант — компонент с JSX, тест серверного рендеринга,
peer React 19 и exact devDependencies React/React DOM/типов из compatibility baseline.
Оба варианта используют публичные presets, стабильный `tsc` и явные Nx targets.
Команды инструментов исполняются из каталога библиотеки, поэтому достаточно локальных bin workspace.

`generateLibrary(tree, options, context)` и типы `NewLibOptions`/`LibraryContext` экспортируются
из корня. Профиль `internal` принимает пути шаблонов явно и используется адаптером Letar;
через публичную CLI-схему этот профиль недоступен. В пакете нет шаблонов или чтения файлов Letar.

## Генерация приложения

```bash
nx g @letar/nx:new-app catalog --scope=my-games --port=3100
bun install
nx run catalog:format
nx dev catalog
```

Добавьте `apps/*` в корневые Bun workspaces перед установкой. Опция `directory` меняет
родительский каталог приложения. Порт по умолчанию 3000, допустимы целые числа от 1 до 65535.
`displayName` задаёт заголовок страницы, `description` — её метаданные. В каркасе есть локальные
Chakra provider, тема и toaster. Targets `dev` и `build` используют webpack для совместимости
первой отрисовки Chakra и Emotion с Next.js. Production-сборку можно запустить через `nx start catalog`.

`generateApplication(tree, options, context)`, `NewAppOptions` и `ApplicationContext` доступны
из корня пакета. Профиль `minimal` использует упакованные шаблоны и версии из compatibility
manifest. Внутренний адаптер передаёт свои шаблоны, дополнительные слои и параметры рендеринга.

## Вход и аккаунты

Нейтральное приложение и генератор `new-app` включают автономный почтовый вход.
`--auth hub` создаёт клиент Ключницы. `--auth none` оставляет приложение без входа.
Пример `games` сохраняет учебный сценарий с собственной схемой.

В существующем workspace сначала обнови `@letar/nx` по инструкции ниже и выполни:

```sh
bun run nx g @letar/nx:auth --project=web --mode=email --dry-run
bun run nx g @letar/nx:auth --project=web --mode=email
bun install
```

Для Ключницы передай `--mode=hub`. Просмотр показывает новые файлы и изменение layout и
манифеста приложения. При пересечении с текущими страницами, API, зависимостями или
пользовательским layout генератор перечислит пути и остановится. Повтор для уже подключённого
профиля сохраняет изменения команды. При наличии своей авторизации перенеси её вручную,
сохранив идентификаторы аккаунтов, сессии и прикладные связи. Обновление стартера само
прикладные auth-файлы не переписывает.

Перенеси значения из `apps/web/auth.env.example` в локальный `apps/web/.env.local`.
Задай отдельную PostgreSQL для контура входа и `BETTER_AUTH_URL` с точным origin
приложения. Сгенерируй случайный `BETTER_AUTH_SECRET` длиной от 32 символов и задай секреты
в окружении запуска. Миграцию выполняй из корня workspace после проверки DSN:

```sh
bun run --cwd apps/web auth:migrate
bun run --cwd apps/web auth:allow user@example.test "Тестовый пользователь"
bun run dev
```

Автономный режим отправляет письмо только адресам, которым выдан доступ.
`auth:allow` создаёт запись для адреса после подтверждения, что приглашение разрешено.
Пользователь подтверждает владение почтой ссылкой или шестизначным кодом.
Для локальной проверки используй MailHog и SMTP на порту 1025. В production задай SMTP URL
провайдера с TLS и учётными данными, адрес отправителя на подтверждённом домене и HTTPS origin.

В режиме Ключницы зарегистрируй приложение как отдельного OIDC-клиента с точным callback
`https://<origin-приложения>/api/auth/callback/letar-auth`. Укажи адрес discovery,
`OIDC_CLIENT_ID` и `OIDC_CLIENT_SECRET`, выполни `auth:migrate`. Доступом управляет
Ключница, а локальные сессии хранит приложение. Страница `/sign-in` начинает вход,
`/account` доступна после серверной проверки сессии.

При обновлении общего кода проверь совместимые версии Better Auth и `@letar/email-auth`,
обнови манифест приложения и `bun.lock`. Приватное приложение подключай в отдельный
workspace через `bun run letar-attach-app <имя> <git-url>`. Для проверки чистого окружения
используй отдельные БД, почтовый ящик и origin, прогони миграцию, вход и выход во второй
вкладке, затем подтверждение ссылки в отдельном браузере.

## Подготовка Docker-образа

В самостоятельном workspace вызови `bun run nx g @letar/nx:deploy --project=web`.
Генератор добавляет Dockerfile, Compose, health endpoint и инструкцию в `deploy/README.md`.
Для импортированного приложения укажи его Nx-имя. При наличии своего Next config генератор покажет,
как подключить общий standalone-профиль с сохранением настроек приложения.
Команды `bun run deploy:init` и `bun run deploy:plan` сохраняют профиль VPS и показывают план локально.
`deploy:plan --remote` проверяет Ubuntu 24.04 amd64 по SSH. `deploy:bootstrap` подготавливает рабочую область
и при необходимости устанавливает Docker/Compose после подтверждения. `bun run deploy` собирает образ
локально и выпускает приложение по SSH. Профили PostgreSQL 17 поддерживают отдельный том Compose или
внешний DSN. Перед миграцией проверяется резервная копия. Для эксплуатации доступны `deploy:status`
и `deploy:rollback`.
Для закрытого превью есть `deploy:open` через SSH, а `deploy:route` подключает постоянный домен
через Caddy или показывает проверенный upstream для существующего прокси.

## Подключение конфигов

ESLint flat-config, пользовательские расширения применяются последними:

```javascript
import { createEslintConfig } from '@letar/nx/eslint'

const config = createEslintConfig([
  { files: ['**/*.ts'], rules: { '@typescript-eslint/no-unused-vars': 'warn' } },
])
// Передайте config как default export обёртки eslint.config.mjs.
```

Vitest:

```javascript
import { createVitestConfig } from '@letar/nx/vitest'

const config = createVitestConfig({ test: { environment: 'node' } })
// Передайте config как default export обёртки vitest.config.mjs.
```

TypeScript: `{ "extends": "@letar/nx/typescript/base.json", "include": ["src/**/*.ts"] }`.
Для React-приложения добавьте JSX/DOM в пользовательский tsconfig.

dprint: `{ "extends": "./node_modules/@letar/nx/configs/dprint.json", "includes": ["src/**/*.ts"] }`
в корневом dprint.json. Пользовательский wrapper задаёт свои includes/excludes;
общий preset содержит только настройки форматирования и фиксированные plugins.
dprint разрешает файловые пути: это путь установленного пакета, соответствующий публичному
`@letar/nx/dprint.json`. Node exports для него не нужны.
Plugins dprint имеют фиксированные версии, при первом запуске нужен доступ к plugins.dprint.dev.

`@letar/nx/agents/base.md` — исходный текст правил; пользовательский AGENTS.md должен явно
указывать, какой снимок прочитать. Пакет сам не изменяет AGENTS.md.
`@letar/nx/compatibility.json` фиксирует точные версии инструментов и зависимостей генераторов.
Пресет поставляет схему игрового каталога, PostgreSQL Compose, начальную миграцию,
демо-данные и вход по почте и паролю. Проверка с чистой БД входит в режим `LETAR_STARTER_TEST_DATABASE=1`
цели `create-letar:test:package`.

ESLint 10, TypeScript 6, Vitest 5, Nx 24 и Node 24 — поддерживаемые линии.
Vitest — optional peer: runtime остальных конфигов его не импортирует.
Каждому инструменту нужны собственные зависимости в пользовательском package.json.
Конфиги не запускают БД и не требуют инфраструктуры Letar.

## Навыки команды и проекты

Пресет добавляет `idea-to-roadmap`, `repo`, `update-deps`, `update-starter`, `new-app`, `new-lib`,
`project-skill`, `end-session`, `zenstack`, `better-auth`, `forms`, `transcribe-call`, `task-handoff`,
`nextjs-expert`, `nx-monorepo`, `chakra-theming` и `test-coverage-analyzer` в `.agents/skills/`
для Codex и `.claude/skills/` для Claude Code.
Генераторы `new-app` и `new-lib` создают навык рядом с проектом и корневой навык `project-<имя>`.
Открывайте любой из них согласно рабочему каталогу чата. Для задач уровня репозитория,
например обновления общих зависимостей, аудита или CI, используйте `repo` и общую очередь.

Для новой идеи опишите её в чате своими словами. Корневой `AGENTS.md` направляет агента
к `idea-to-roadmap`: сначала согласуйте первый выпуск, затем создайте дорожную карту и ведите
реализацию по одной задаче с проверками и приёмкой.

```bash
bun run nx g @letar/nx:skills --no-interactive
bun run nx g @letar/nx:skills --project=catalog --no-interactive
bun run nx g @letar/nx:skills --skill=e2e-test-writer --no-interactive
```

Первая команда добавляет недостающие навыки workspace, вторая работает с существующим
Nx-проектом. Третья восстанавливает выбранный навык для обоих клиентов. С версии 0.5.9 все 32 навыка входят в стандартный набор.
Генератор сохраняет локальные инструкции. Для дополнений команды можно создать `docs/skills/<имя>.md`.

| Задача                 | Навыки стандартного набора                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| Тесты и безопасность   | `e2e-test-writer`, `auth-policy-validator`, `security-auditor`                                         |
| Возможности приложения | `tanstack-query`, `i18n-multilingual`, `image-optimization`, `pwa-offline`, `ecommerce-patterns`       |
| Лендинги и интерфейсы  | `marketing-copy`, `offer-strategy`, `art-direction`, `landing-page-design`, `mobile-ui`, `ui-ux-audit` |
| Индексация             | `search-indexing-check`                                                                                |

Подключение навыка добавляет инструкции. Зависимости приложения, например Playwright, устанавливаются отдельно по необходимости.

С 0.5.2 редактируйте `.agents/skills/project-catalog/SKILL.md` в каталоге проекта.
Claude Code открывает этот же файл по относительной ссылке. Справку в `references/` храните
рядом с общим навыком. Проверка из корня workspace завершается с ошибкой при расхождении.

```sh
bun run nx g @letar/nx:skills --project=catalog --check --no-interactive
```

Для старых проектов сравните оба файла `SKILL.md` и их справочники. Перенесите дополнения
и связанные файлы в `.agents/skills/project-catalog/`, проверьте относительные ссылки.
Когда тексты совпадут, выполните `bun run nx g @letar/nx:skills --project=catalog --link`
и повторите проверку. При разных текстах команда остановится до записи. Сохраните изменения
в Git проекта. В каждой оболочке обновите submodule до согласованного SHA и зафиксируйте gitlink.

Навык `end-session` проверяет миграции и состав коммита, останавливает ресурсы сессии и
сохраняет открытые вопросы. Для находок по DRY и декомпозиции он готовит отдельное задание,
которое можно запустить в новом чате или поставить в очередь проекта.

Приватное приложение подключайте из корня стартера:

```sh
bun run letar-attach-app catalog <git-url>
bun install
```

Команда добавляет submodule в `apps/catalog` и `project-catalog` в корневые каталоги навыков
Codex и Claude Code. Для уже подключённого приложения вызовите её с одним именем каталога.
Корневой навык читает правила workspace и проектные инструкции по месту. Проектные навыки
фиксируйте в приватном репозитории. Общие дополнения команды задавайте в корневом `AGENTS.md`
или в файле, на который он ссылается. Они применяются ко всем корневым навыкам проекта.

Формы, связанные пакеты и генератор схем устанавливаются из npm согласно `compatibility.json`.
Профиль `games` показывает их связку с Better Auth, ZenStack и PostgreSQL. Вход и политика
доступа настраиваются в каждом приложении. Другому монорепозиторию можно дать доступ только к
нужному приложению и необходимым зависимостям.

### Базовые инструкции навыков и правила команды

Встроенные навыки остаются видимыми в `.agents/skills/` и `.claude/skills/`. Их `SKILL.md`
направляет к базовому тексту в установленном `@letar/nx`. База обновляется вместе с пакетом.
Дополнения и переопределения для обоих клиентов храни одним файлом `docs/skills/<имя>.md`.
Например, в `docs/skills/end-session.md` можно указать очередь команды и правила учёта времени.

При переходе на 0.4.4 миграция заменяет только копии, совпадающие с шаблонами публичной 0.4.3,
с учётом LF и CRLF. Отредактированные копии, отдельные навыки команды и дополнения в
`docs/skills/` сохраняются. Обновлённые общие инструкции направляют к актуальной базе даже
при наличии собственной копии. При желании перенеси её дополнения в `docs/skills/<имя>.md`,
чтобы применять их в Codex и Claude Code из одного файла.

### Подключение form-mcp

Пресет и миграция добавляют локальный справочник форм `form-mcp` в `.codex/config.toml`
и `.mcp.json`. Обе настройки запускают опубликованный пакет через Bun. Существующие
серверы, включая собственную настройку `form-mcp`, сохраняются. Новый сеанс Codex
читает настройки доверенного проекта. Claude Code может запросить подтверждение подключения.

Если существующий файл нельзя дополнить автоматически, добавь запись в соответствующий раздел.
Для Codex:

```toml
[mcp_servers.form-mcp]
command = "bun"
args = ["x", "--package", "@letar/form-mcp@2.7.0", "form-mcp"]
```

Для Claude Code добавь в `mcpServers` запись:

```json
{
  "form-mcp": {
    "type": "stdio",
    "command": "bun",
    "args": ["x", "--package", "@letar/form-mcp@2.7.0", "form-mcp"]
  }
}
```

Для правил обновления зависимостей используй `docs/skills/update-deps.md`. Базовый навык
сверяет совместимость пакетов, ведёт обычные обновления через Bun и направляет обновление
самого Starter через миграцию Nx.

## Обновление существующего стартера

В корне проекта выполни:

```sh
bun run update-starter
```

Без аргумента команда берёт текущую версию из npm-канала `next`. Для точного выпуска передай
версию, например `bun run update-starter 0.5.0`. Команда устанавливает пакеты, применяет миграции
Nx, запускает `generate`, если он настроен, и выполняет `bun run check`. После успешных проверок
она обновляет `.letar/starter.json`. При ошибке исправь её и повтори команду. Повтор продолжает
переход на версию из `package.json`. Сгенерированный план в `.nx/` доступен для разбора.
Изменения можно просмотреть и зафиксировать в Git после обновления.

В проекте из `0.4.3` при первом переходе выполни одну команду после публикации `0.4.4`:

```sh
bun x --package @letar/nx@0.4.4 letar-update-starter 0.4.4
```

Этот переход установит и скрипт `update-starter` в проект.

В 0.5.0 навык `update-starter` доступен в Codex и Claude Code. Миграция добавляет
навык в существующий workspace и сохраняет его локальные инструкции. Для подключения
почтового входа после обновления используй [генератор auth](#вход-и-аккаунты).

### Пошаговое обновление и диагностика

Политика поддержки и шаги входят в `@letar/nx/compatibility.json`.
С 0.5.3 в начале сессии агент запускает `node node_modules/@letar/nx/cli/check-update.js`.
Начиная с 0.5.6 команда сравнивает `starterVersion` с версией `@letar/nx@latest` в публичном npm.
В более ранних версиях первая смена канала требует явной версии из `latest` в команде
`bun run update-starter <версия>`.
Срок следующей проверки хранится локально в `.nx/letar-update-<версия>` (семь дней,
при ошибке реестра — сутки). Если есть `migrations.json` и версия установленного
плагина отличается от `starterVersion`, проверка пропускается до финализации.
Агент предлагает отдельную сессию. Установка требует явного запроса пользователя.

Переходы с `0.1.8`, `0.2.0`, `0.3.1`, `0.4.0`, `0.4.1`, `0.4.2`, `0.4.3`, `0.4.4`, `0.5.0`, `0.5.1`, `0.5.2`, `0.5.3`, `0.5.4` или `0.5.5` на `0.5.6` используют Node 24 от 24.22.1,
Nx 24.0.6 и закреплённый Bun 1.5.0. Совместимые версии Bun перечислены
в `@letar/nx/compatibility.json`.
`0.0.0-fixture` — неопубликованный тестовый baseline. Список поддержанных переходов
явный. При незнакомом манифесте или пропуске версии шаг останавливается.

Проверь исходную версию по `.letar/starter.json`, сохрани текущую работу в Git и
убедись, что предыдущий план Nx закончен. Когда точная целевая версия доступна в
твоём registry, выполни из корня проекта:

```bash
bun run nx migrate @letar/nx@0.5.6 --no-interactive
```

Просмотри изменения `package.json` и сформированный план `migrations.json`. Установи
пакеты, посмотри ручные шаги и запусти миграции:

```bash
bun install
bun run nx g @letar/nx:upgrade-plan
bun run nx migrate --run-migrations --agentic=false --create-commits=false --skip-install
bun install
bun run dprint fmt migrations.json
```

Первый шаг добавляет корневой `package.json` в `namedInputs.shared` файла `nx.json`,
сохраняя пользовательские ключи и дополнительные входы кэша. Второй обновляет
`.letar/AGENTS.base.md` по записанному хешу. При конфликте снимка команда показывает,
как сравнить его с `node_modules/@letar/nx/agents/base.md` и перенести локальные
дополнения в `AGENTS.md` или `AGENTS.local.md`.
После устранения конфликта повтори `migrate --run-migrations` с теми же флагами.
Миграции `install-workspace-skills` и `install-idea-to-roadmap-skill` обновляют снимок и добавляют
недостающие навыки workspace. В существующем проекте ссылка на новый навык появляется в
`.letar/AGENTS.base.md`, который открывается из пользовательского `AGENTS.md`.
Для навыков ранее созданных проектов используй `skills --project=<имя>`.
Файл `migrations.json` и отметки выполненных шагов позволяют продолжить после сбоя.
Для отмены сохрани нужные правки, восстанови файлы обновления из своего checkpoint
и переустанови зависимости по его lockfile.

Приведи сгенерированный план к формату репозитория через `bun run format migrations.json`.
Проект с командой `generate` сначала обнови через `bun run generate`.
Выполни проверки из README проекта и явно подтверди их:

```bash
bun run nx g @letar/nx:upgrade-finalize --checks-passed
```

Финализация сверяет установленные версии, результаты шагов и актуальное содержимое
управляемых файлов. Она обновляет версии в `.letar/starter.json` и сохраняет
`templateVersion` исходного проекта. Просмотри итоговый diff и зафиксируй изменения.
При необходимости сохрани `migrations.json` для других веток workspace.

Приложения, библиотеки, ZModel, SQL, документация и локальные правила принадлежат проекту.
Миграции Nx работают с настройками и снимком правил. Для изменения БД подготовь
SQL локально через `bun run db:migrate:dev --name <имя>`, проверь миграцию, целевой
`DATABASE_URL` и резервную копию. Выпуск SQL выполняется отдельно командой
`bun run db:migrate`. Для локальной проверки перехода есть
`LETAR_STARTER_TEST_UPGRADE=1` у `create-letar:test:package`. Режим
`LETAR_STARTER_TEST_DATABASE=1` добавляет проверку сохранности данных в PostgreSQL.

## Разработка и проверка

Из корня Letar:

```bash
nx run-many -t format --projects=letar-nx
nx lint letar-nx
nx typecheck:tsgo letar-nx
nx test letar-nx
nx run letar-nx:build:npm
nx run letar-nx:test:package
```

Сборка `dist/` содержит только JS, declarations, JSON/Markdown/assets и publish manifest.
Скрипт поддерживает копирование `files/` и `files-*` вместе с dotfiles для следующих генераторов.
Внешняя проверка устанавливает tarball в `os.tmpdir()`, запускает оба варианта new-lib с разными scope
и глубиной пути, а также new-app во вложенном каталоге. Проверяет ошибки CLI-схемы, lint, typecheck,
Vitest и dprint через локальный Nx. Затем собирает приложение, запускает Next и проверяет HTTP-ответ.
Временный workspace сохраняется для диагностики. Источники Letar ему не нужны.
Публикация и Linux smoke относятся к следующим этапам; данный target ничего не публикует.

Архитектурный контракт: `.claude/docs/starter-architecture.md` в исходном репозитории Letar.
