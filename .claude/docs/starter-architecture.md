# Архитектура обновляемого стартера Letar

Принято в LT-092, 2026-11-23. Разделы 1–10 описывают первую реализацию и игровой пример.
LT-093 разделена до старта на LT-103 (пакет/конфиги), LT-104 (общий new-lib),
LT-105 (minimal/internal new-app). LT-094 добавляет CLI и самостоятельный workspace.
Дальнейшее развитие зафиксировано в [разделе 11](#11-самостоятельные-проекты-и-vps)
и [LT-091](/tasks/done/2026-12/LT-091-game-library-starter.md).

## 1. Пакеты и владение исходниками

Первый выпуск — линия `0.1.x`, одинаковая версия двух новых пакетов. Имена проверены в npm
2026-11-23: HTTP 404 означает отсутствие опубликованного пакета, но не подтверждает возможность
его регистрации. Право публикации и trusted publishing проверяются в LT-102 до первого тега.

| npm / Nx-проект                                        | Исходники Letar                                          | Публичный контракт                                                                              |
| ------------------------------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@letar/nx` / `letar-nx`                               | `libs/nx-starter/`                                       | `generators.json`: `preset`, `new-app`, `new-lib`; `migrations.json`; конфиги и правила агента  |
| `create-letar` / `create-letar`                        | `libs/create-letar/`                                     | bin `create-letar`, тонкая Node CLI, exact `create-nx-workspace`; вызывает preset той же версии |
| `@<scope>/game-library` / `game-library`               | внутри созданного workspace: `apps/game-library/`        | Пользовательское Next.js-приложение, private                                                    |
| `@<scope>/game-library-domain` / `game-library-domain` | внутри созданного workspace: `libs/game-library-domain/` | Пользовательская private TypeScript-библиотека: URL-фильтры и сортировки                        |

`scope` по умолчанию равен валидированному имени workspace; `letar` не зашит в имена пользовательских
пакетов. Создание: `bunx create-letar@0.1.3 my-games` после публикации. До неё — tarball/локальный
registry с теми же именами и версиями; команду не выдавать за уже доступную.

Новые проекты создавать через `@letar/generators:new-lib`, затем настраивать npm-контракт.
Плагин содержит `src/generators/{preset,new-app,new-lib}/`, `src/migrations/`, `src/configs/`,
`src/agents/`, `src/compatibility/`, `src/utils/`. Шаблон предметного приложения находится только
в `src/generators/preset/files/`; копия демонстрационного приложения в Letar не является источником.
`preset` использует `new-app` для нейтрального приложения или профиля `--example=games`.

Публикуемые subpath exports плагина: `.` (типизированные функции генерации для адаптера),
`./eslint` (именованная фабрика конфига), `./typescript/base.json`, `./dprint.json`,
`./vitest` (именованная фабрика), `./agents/base.md`, `./compatibility.json`, `./package.json`.
Пути коллекций Nx указывают на собранный JS; JSON schema, шаблоны и Markdown входят в tarball.
Приватные `src/*` наружу не экспортируются. CLI не экспортирует runtime API.
Nx entry points и конфиги проверяются из установленного tarball, а не по TS paths исходного Letar.

Порядок выпуска: существующие forms-core → forms-react → forms; forms-query и
zenstack-form-plugin должны быть доступны до релиза стартера; затем `@letar/nx` → `create-letar`.
Теги `nx-starter-v<V>` и `create-letar-v<V>` зарегистрированы в
[`npm-published-packages.json`](/scripts/data/npm-published-packages.json) и CI.
Пакеты выпускаются одной версии, сначала в канал `next`. Первую публикацию и последующее
продвижение в `latest` подтверждает владелец.
[Руководство выпуска](/.claude/docs/npm-publish-from-monorepo.md#первый-выпуск-стартера).

## 2. Что переносим из Letar

| Текущий источник                 | Общая часть `@letar/nx`                                                           | Что остаётся внутри Letar                                                      |
| -------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `new-lib`, naming/tree utilities | Виртуальный Tree, отказ при занятом имени, TS/React-варианты, scope/пути из опций | Адаптер `libs/generators/src/generators/new-lib/generator.ts` с Letar defaults |
| `new-app`                        | Минимальный Next/Chakra-каркас, явные project targets, provider/theme, TS-конфиг  | Адаптер `new-app/generator.ts`, внутренние templates и DEFAULT_APP_LIBS        |
| `utils/lib-paths.ts`             | Контекст зависимостей передаётся аргументом; разрешение package exports           | Чтение соседних `libs/*/package.json` с реального диска, `@letar/source`       |
| `utils/ports.ts`, task queue     | Валидируемая опция порта; default 3000 во внешнем workspace                       | Поиск занятых портов Letar и `scripts/tasks.mjs`                               |
| Корневые lint/format/TS/test     | Минимальные публичные presets, явные inputs и outputs Nx                          | Приватные ignores, внутренние ESLint plugins и workspace targets               |
| `--withDb`                       | Генерация по npm provider `@letar/zenstack-form-plugin`                           | Относительный `../../libs/.../dist/index.js` и внутренние env/deploy scripts   |

Не публиковать текущий `@letar/generators` целиком. Его `package.json` private, new-app читает
исходное дерево Letar, подключает недоступные npm-пакеты и ссылается на корневые скрипты.
`@letar/chakra-provider`, `@letar/ui`, `@letar/analytics`, `@letar/env-load` — все HTTP 404 в npm.
Для стартера: небольшие локальные Providers/theme, Chakra UI напрямую, локальный toaster,
`@next/env` для Node-команд. Аналитика, MDX, OAuth, загрузка файлов, submodules, Agent Mail,
таймеры, SOPS, Umami, серверы и deploy-agent не входят в базовую зависимость.

Общий код используется минимум адаптером `new-lib` Letar и внешним генератором, с golden-diff
проверкой. `new-app` подключает общий каркас через явный профиль, сохраняя внутренние интеграции.
Пакет плагина не импортирует `@letar/generators`, apps или generated-файлы приложения.
Публичные пакеты не получают `workspace:*` после pack; пользовательская app → private domain lib
использует реальные `workspace:*` dependencies. Обратный импорт lib → app запрещён.

В пакетной основе LT-103 presets экспортируют именованные `createEslintConfig` и
`createVitestConfig`; расширения wrapper применяются последними. dprint wrapper использует
файловый `extends: ./node_modules/@letar/nx/configs/dprint.json` и собственные includes/excludes:
массивы файлов не входят в расширяемый preset. Проверка tarball запускает локальный Nx по
полю `bin.nx` установленного package.json, не предполагает старый путь `nx/bin/nx.js`.
Линт нового проекта использует run-commands: старый executor `@nx/eslint:lint` отсутствует в Nx 24.

В LT-104 корневой API экспортирует `generateLibrary` и типы `NewLibOptions`/`LibraryContext`.
Публичный генератор требует scope без `@`, принимает родительский directory (по умолчанию libs)
и создаёт private source-пакет с явными targets. Корневые workspaces/dependencies остаются
ответственностью вызывающего preset или владельца workspace. Имя Nx равно name, npm — @scope/name.
Общий код проверяет пути, зарезервированные Windows имена и коллизии Nx/npm/каталогов до записей.
Внутренний адаптер передаёт свои шаблоны и сохраняет полный TS/React golden output;
публичный runtime не читает соседние библиотеки Letar. Профиль internal отсутствует в CLI schema.
React smoke использует серверный рендеринг: jsdom, plugin-react и Testing Library внешнему каркасу
не требуются. Tarball gate проверяет реальные CLI-вызовы, schema и инструменты обоих вариантов
в os.tmpdir(), без глобального Nx и исходников Letar. Пока проверена только Windows, не Linux.
Корневой export пакета содержит `import` и `default` условия: загрузчик внутренних TS-генераторов
Nx обращается к workspace-зависимости через require. Только `import` проходит Vitest, но ломает
настоящий `nx g` сообщением «No exports main defined». Поэтому проверяются оба загрузчика и
dry-run внутренней коллекции с именованной фабрикой, дополнительно к golden-тестам.

В LT-105 `generateApplication` подключён к публичному `new-app` и внутреннему адаптеру Letar.
Минимальный профиль использует версии Next, Chakra, Emotion и React из того же compatibility manifest.
Он создаёт локальные provider, theme и toaster, явные dev/build/start, lint/typecheck/test и dprint targets.
Порт целочисленный, 1–65535, по умолчанию 3000. Валидаторы имени и каталога общие с new-lib.
Dev/build используют webpack по рекомендации Chakra для SSR с Emotion. Typecheck использует `tsc`.
Внутренний профиль принимает пути шаблонов и их параметры, а адаптер сам находит порт и создаёт очередь
задач и фавикон. Четыре эталона фиксируют весь результат генерации, включая режимы withDb и private.
Проверка tarball включает настоящий `nx g`, форматирование, lint, typecheck, тест, production build
и запрос к сгенерированному приложению по HTTP.

В LT-094 `create-letar` вызывает `createWorkspace('npm')` пакета `create-nx-workspace@24.0.6`,
ставит `@letar/nx` своей версии и запускает локальный Nx с именованным `preset`. Такой порядок
поддерживает локальный tarball пресета и установку из registry через один путь. По умолчанию CLI
создаёт нейтральное приложение, игровой профиль выбирается через `--example games`. CLI отклоняет
существующий каталог до генерации, создаёт каркас рядом во временном каталоге и выполняет
финальную установку Bun в целевом пути. Это сохраняет корректные workspace junction на Windows.
Порядок упаковки и команда установки из tarball описаны в `libs/create-letar/README.md`.

Нейтральный пресет создаёт `apps/web`. Профиль `games` дополнительно использует `new-lib`,
накладывает шаблоны из `src/generators/preset/files/` и подключает библиотеку через `workspace:*`.
Шаблон lib экспортирует Zod-контракт `q/page`,
который использует главная страница. Для изменения примера правь соответствующую папку `files/app`
или `files/domain`, общие обёртки находятся в `files/root`. `bun run setup` создаёт `.env.local`
с секретом и реквизитами Compose при первом запуске. Для игры `bun run setup:games` вызывает
подготовку окружения, Compose, генерацию клиентов, миграции и seed. Генерация клиентов, форм и сборка
работают без подключения к БД и без Docker.

## 3. Версии и уровень подтверждения

Базовая комбинация взята из установленного Letar после LT-087, а не из случайного `latest`.
В шаблон и release compatibility manifest записывать точные версии прямых зависимостей;
транзитивные фиксировать `bun.lock`. Новая установка не обновляет их автоматически.

| Компонент                            | Базовая версия                                             |
| ------------------------------------ | ---------------------------------------------------------- |
| Node / Bun                           | `24.22.1` / `1.4.4` (Node 24 LTS, одна поддержанная линия) |
| Nx, `@nx/*`, create-nx-workspace     | `24.0.6`, одинаковая версия семейства                      |
| Next / React / React DOM             | `16.4.6` / `19.3.1` / `19.3.1`                             |
| Chakra / Zod                         | `3.38.0` / `4.6.7`                                         |
| ZenStack, всё используемое семейство | `3.10.3`                                                   |
| Prisma CLI, client, adapter-pg       | `7.10.1`                                                   |
| Better Auth / pg                     | `1.7.27` / `8.23.1`                                        |
| forms-core / forms-react / forms     | `0.31.0` / `0.26.2` / `3.1.1`                              |
| forms-query / zenstack-form-plugin   | `0.4.1` / `4.4.5`                                          |
| TanStack Query / TypeScript          | `5.108.2` / `6.0.3`                                        |
| Vitest / dprint                      | `5.1.1` / `0.64.3`                                         |

Все указанные npm-версии доступны; forms latest/next уже `3.1.1`, прежняя заметка о `3.0.0`
устарела. Не переходить на Prisma `latest` (`8.0.0-rc.34`) или TypeScript 7 в рамках стартера.
Обязательные peers форм устанавливаются явно; optional peers TipTap/dnd-kit/data-grid в базу
не включать. В LT-093/094 дописать exact версии остальных инструментов и peers из чистого lock.
`typecheck` внешнего проекта использует стабильный `tsc`, без обязательного native-preview.

Подтверждено в Letar: генерация/сборка и HTTP smoke Flora, typecheck 23 потребителей,
3092 теста после обновления ZenStack. Это проверка исходного стека, а не готового внешнего стартера.
Обязательные дополнительные ворота: tarball + внешний workspace (LT-093/094), DB/auth (LT-095),
полный CRUD/upgrade (LT-101). До этих проверок не объявлять комбинацию сертифицированным релизом.

Пин 3.9.8 снят. Для nullable-сравнений в post-update нужны явные NULL-ветви и проверка причины
`rejected-by-policy`, а не произвольного исключения. Политики стартера не вводят роль оператора.
При следующем обновлении: отдельная задача → exact candidate → policy/генерация/build/внешний
smoke → compatibility manifest/lock → релиз, с сохранением предыдущего baseline.

## 4. Модели и права

Все сущности имеют непрозрачный строковый `id`. Справочники не хранятся копиями строк в игре.
Модель пользователя и auth-таблицы описываются в schema.zmodel вместе с доменом.

| Модель                    | Поля и ограничения                                                                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Game`                    | title 1–160, description до 5000, ownerId nullable только для seed, createdAt/updatedAt; одинаковые названия допустимы                                                 |
| `Genre`, `Studio`         | name 1–100, nameKey unique глобально (trim + NFKC + lowercase), ownerId nullable для seed                                                                              |
| `Platform`                | code unique, name, family enum `PC/XBOX/PLAYSTATION`, generation nullable Int; PC без поколения, консоли с поколением                                                  |
| `GameGenre`, `GameStudio` | Явные join-модели с unique пары FK; управление только через владельца Game                                                                                             |
| `PlatformRelease`         | gameId, platformId, year nullable Int 1970–2100, localCoop/onlineCoop nullable Boolean, localMaxPlayers/onlineMaxPlayers nullable Int 2–64; unique(gameId, platformId) |
| `LibraryEntry`            | userId, releaseId, status enum `PLANNED/PLAYING/COMPLETED/ON_HOLD`, rating nullable Int 0–10, note до 5000; unique(userId, releaseId)                                  |

В первом выпуске одна версия игры на платформу и одна личная запись на версию. Региональные
издания/ремастеры — отдельная игра; несколько копий/прохождений не моделируются.
`null` у года/кооператива значит «неизвестно», не «нет». Для каждого режима: false/null требует
maxPlayers=null; true допускает неизвестный максимум (null) или 2–64. Не угадывать максимум.
Связанные ограничения проверяются общей Zod refinement на клиенте и сервере; скалярные ограничения
и межполевые инварианты дополнительно закрепить в БД миграцией, где генератор их не выражает.

| Объект                               | Чтение                                                        | Создание                                   | Изменение / удаление                                          |
| ------------------------------------ | ------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------- |
| Game, Genre, Studio                  | Всем, включая гостя                                           | Вошедший, ownerId берётся из сессии        | Только автор; seed с ownerId=null неизменяем через приложение |
| PlatformRelease, связи Game          | Вместе с публичной игрой                                      | Только автор родительской игры             | Только автор игры; gameId и platformId версии неизменяемы     |
| Platform                             | Всем                                                          | Только seed/оператор БД вне публичного API | Только seed/миграция; в UI справочник read-only               |
| LibraryEntry                         | Только владелец                                               | Вошедший для себя, на существующую версию  | Только владелец, userId и releaseId неизменяемы               |
| User, Account, Session, Verification | Только внутренний auth-контур; профиль — явный безопасный DTO | Better Auth                                | Better Auth; общий CRUD endpoint для этих моделей отсутствует |

Сервер проверяет права и на корневые, и на nested операции. ownerId задаётся только при create,
не меняется после; клиент не передаёт роль или ownerId. Автор игры может выбирать существующие
публичные Genre/Studio/Platform, но это не даёт права их изменять. Семантика одна в UI, серверных
actions и ZenStack; скрытая кнопка не заменяет ORM-тест. Ненулевой ownerId обязателен в allow
проверке, чтобы гость не получил доступ к seed через сравнение null.

Удаление Game каскадно удаляет её release и join-строки, но FK LibraryEntry→PlatformRelease
использует Restrict: любая личная запись запрещает удаление используемой версии/игры целиком,
без частичного удаления. Ответ «Версия используется в библиотеке», без раскрытия владельцев.
Genre/Studio/Platform нельзя удалить, пока есть ссылки; автоматической отвязки нет.
LibraryEntry удаляется независимо. Удаление пользователя через UI не входит в первый выпуск;
owner FK Restrict, auth-сессии/аккаунты могут каскадно удаляться при отдельной процедуре удаления.
При замене списка версий транзакция различает новые/изменённые/удалённые строки по id; чужие id,
смена gameId/platformId, удаление занятой версии отвергают всю операцию. Платформа существующей
версии неизменяема независимо от наличия личных записей: для другой платформы создаётся новая
версия. Удаление неиспользуемой версии допустимо, конкуренцию с добавлением LibraryEntry
разрешает FK Restrict внутри транзакции; отдельной cross-table post-update политики не нужно.

## 5. Формы, сервер и библиотека приложения

Форма приложения — `src/components/app-form.tsx`: один `createForm({ dirtyGuard: true, ... })`.
Справочники через AutoFields; игра — явная компоновка generated полей и `AppForm.Group.List`
для release, с Button.Add/Remove. Повторяемые группы уже есть в forms 3.1.1; sortable/TipTap
не нужны. Поля максимума видны только для включённого режима. Смена режима на «Нет» или
«Неизвестно» очищает максимум через useFieldActions той же строки. Сервер отклоняет сочетание
выключенного или неизвестного режима с заданным максимумом.
`Form.Group.List` использует штатные контексты/индексные пути, не набор отдельных форм.
Вложенный DTO объединяет generated схемы через Zod; generated файлы не редактируются.

App-specific Select.Genre/Studio/Platform регистрируются в createForm; loaders берут options
и selected IDs из серверных DTO через forms-query. Create-from-select для Genre/Studio возвращает
ID и сохраняет текущий выбор. Выбор чужой записи не показывает кнопку её редактирования.
Повторяемые ошибки имеют путь `releases.<index>.<field>`; сервер хранит соответствие строки/id
из исходного запроса. При отказе значения и строки не сбрасываются; при успехе обновляется baseline.
На клиенте адаптер Standard Schema возвращает массивный путь `releases[<index>].<field>`.
Редактор выводит такие ошибки рядом с версией после попытки сохранения. Серверный `ActionFailure`
с точечным путём попадает в соответствующее поле через `useActionFormErrors`.
dirtyGuard выключен у логина, фильтров и одноклик-действий.

Карточка и первая страница каталога читаются серверными компонентами.
В `features/games/game-data.ts` обновление родительской записи с условием по `updatedAt` начинает транзакцию и не даёт устаревшей форме
перезаписать более свежую. После этого записи версий сверяются по id, а ссылки на справочники
синхронизируются. Любой отказ откатывает родительское обновление вместе с остальными записями.
Ограничение PostgreSQL защищает от удаления версии даже при конкурентном добавлении в библиотеку.
После записи или удаления Server Action выполняет `revalidatePath` для каталога и карточки.

В пресете список справочника ищет по нормализованному имени и выводит по 30 записей. Поля
жанров и студий оборачивают поисковый Combobox в зарегистрированные `Select.Genre` и
`Select.Studio`. Поиск загружает до 30 совпадений, а подпись выбранного значения догружается
по ID. Модальное окно редактирования находится рядом с родительской формой, поэтому отправка
короткой автоформы не отправляет форму игры. Страница `/references/selection` показывает
множественный выбор через повторяемые поля `Group.List`.

Мутации — типизированные Server Actions с валидацией и enhanced ZenStack-клиентом, без общего
публичного ORM CRUD handler. Базовый app не требует `@zenstackhq/server/tanstack-query` endpoints.
Для списков — TanStack Query и узкие read endpoints/DTO. Server errors передавать поддержанным
формами `ActionFailure`/server-errors контрактом; raw SQL, внутренние токены и стеки не выдавать.
Успех инвалидирует query keys каталога/деталей/личной записи после завершённой транзакции.
Ключ личного списка содержит userId; смена аккаунта очищает private cache.

`game-library-domain/src/index.ts` экспортирует `parseCatalogFilters`, `serializeCatalogFilters`,
`normalizeCatalogFilters` и тип `CatalogFilters`. Это браузерно-безопасная библиотека на Zod,
используется панелью фильтров и серверным read endpoint. Она не содержит ORM where, auth,
дублирующего status enum или импортов generated; ORM-преобразование остаётся в app.
В LT-098 `filter-panel.tsx` передаёт значения в этот контракт, а `list-data.ts` строит
relation-предикаты. Первая выдача готовится на сервере. Дальнейшие изменения URL используют
запросы TanStack Query к `/api/game-lists/[scope]`. Списки и totals читаются в одной транзакции PostgreSQL.

## 6. Выдача и URL

Два списка: `/catalog` возвращает Game с подходящими release, `/library` — личные LibraryEntry.
Один контракт URL: `q`, повторяемые `genre`, `studio`, `platform`, `family`, `yearFrom`, `yearTo`,
`localCoop`, `onlineCoop`, `localPlayers`, `onlinePlayers`, `sort`, `page`, `pageSize`.
`localCoop/onlineCoop` допускают `yes/no/unknown`, отсутствие — любой режим. players означает
«поддерживает не менее N игроков» и требует true + maxPlayers >= N, unknown не подходит.
Год без верхней/нижней границы разрешён, при заданной границе unknown не подходит.
Разные значения одного справочника — OR; разные поля — AND. platform и family тоже AND.
Фильтры жанра/студии относятся к Game, все платформенные фильтры объединены в одном release.some.
В личном списке проверяется именно release выбранной записи, не соседняя версия игры.

`q` — trim, до 120 символов, регистронезависимая подстрока title. Справочники передаются по id,
families — по enum. Повторы удаляются, массивы сортируются; неизвестные query keys игнорируются,
невалидные значения возвращают ошибку фильтра (параметризованный endpoint — 400), а не расширяют
выдачу молча. page >=1, pageSize ∈ 12/24/48 (default 24), default page=1.
Сортировки каталога: title-asc, title-desc, newest; библиотеки: added-desc, title-asc, rating-desc
(null last). Всегда вторичный order по id; totals считаются по тем же правам/предикатам до page.
Пустая страница за пределами totals отображается честно, без скрытой смены URL.
Изменение фильтра сбрасывает page; поиск с debounce заменяет history, применённые фильтры
добавляют history entry. Reload/Back/Forward восстанавливают контролируемое состояние из URL.

Seed-контрпример: игра A имеет PC/2001/local=false и PS5/2024/local=true/max=4.
Фильтр PC+2024+local=yes не находит A; PS5+2024+local=yes находит. В библиотеке PC-запись A
не проходит фильтр PS5, даже если существует другая версия той же игры.

## 7. Локальный запуск и данные

Нейтральный профиль стартера 0.5.0 использует `@letar/email-auth` и автономные
аккаунты в PostgreSQL. Приложение Ками может выбрать OIDC-клиент Ключницы
через `--auth hub`. Оба варианта подтверждают изменение сессии на сервере
перед обновлением соседней вкладки. Почтовый профиль отдельно сообщает о
подтверждении письма в другом браузере.

Для готовых проектов подключение выполняется через `@letar/nx:auth --dry-run`
и затем явное применение. Пересечения с существующими файлами отображаются
до применения. Правила эксплуатации и настройки режимов описаны в
[инструкции генератора](/libs/nx-starter/README.md#вход-и-аккаунты).

Для учебного профиля `games` действует следующая схема.

Поддержка первого выпуска: Node 24, Bun 1.4.4, Docker Compose v2; Windows PowerShell и Linux.
PostgreSQL 17-alpine с pinned digest из проверенной fixture, именованный volume, порт 55432
с возможностью override. Доступный локально образ: digest
`sha256:ff4ccc02b97e0ebb6b328ef9ff92522f95586f83be6801896b615088defc8ad2`;
LT-095 подтверждает его на чистой DB, LT-101 — на обеих ОС. Compose не поднимается автоматически
при создании, build/typecheck не вызывают db:push/reset/migrate или создание шаблонной БД.

Путь пользователя: create → `bun run setup` (создать .env.local из example со случайными
секретом, паролем и именем Compose-проекта, существующий файл сохранить) → `bun run db:up` → `bun run generate` →
`bun run db:migrate` (deploy уже приложенной initial migration) → `bun run db:seed` → `bun run dev`.
Разработка новых миграций — отдельная `db:migrate:dev`, production — deploy, никогда db:push.
Скрипты — Node/локальные binaries через bun scripts; нет bash/cp/rm, глобальных nx или сервисов Letar.
Порт приложения 3000 настраиваем, DATABASE_URL только server-side. Prisma config загружает env
через @next/env; БД соединения создаются лениво, чтобы build не требовал живую DB.

LT-095 поставляет начальную SQL-миграцию из Prisma schema с дополнительными `CHECK`
и триггерами неизменяемых полей. Триггеры используют `IS DISTINCT FROM` для nullable ownerId.
Проверка тарболлов с `LETAR_STARTER_TEST_DATABASE=1` использует новый Compose-проект и свободный
порт. Она проверяет регистрацию, вход, выход, права гостя и двух пользователей, ограничение
удаления используемой версии и повторный seed после создания пользовательских записей.

Better Auth email/password без обязательного SMTP/OAuth; регистрация сразу позволяет вход.
Приложение имеет собственный cookie prefix и trusted origin из BETTER_AUTH_URL. Account включает
issuer по контракту Better Auth 1.7. Для auth — отдельный нативный PrismaClient + adapter-pg;
prismaAdapter не получает ZenStackClient. Для доменных данных — ZenStack ORM с проверенной
серверной сессией. Seed — единственный прикладной bypass политик; DB-операции Better Auth
ограничены его auth-таблицами по архитектуре, из публичных actions raw client недоступен.

Seed использует вымышленные CC0-данные без чужих обложек/API/паролей: платформы, жанры, студии,
несколько игр и release с разными режимами. Для системных записей ownerId=null. Личных записей,
общего demo-логина и заранее известных паролей нет. Идемпотентность через стабильные seed IDs/
unique keys; повторный запуск не меняет пользовательские записи и их правки. На production
демонстрационный seed запрещён; обязательный справочник платформ поставляется отдельным
идемпотентным seed:platforms. Production разрешается только явной командой без demo-данных.

## 8. Обновляемые файлы и manifest

С 0.5.3 в начале сессии агент запускает `node node_modules/@letar/nx/cli/check-update.js`.
Команда сравнивает `starterVersion` с числовой версией `@letar/nx@next` в публичном npm.
Срок следующей проверки хранится локально в `.nx/letar-update-<версия>` (семь дней,
при ошибке реестра — сутки). Если есть `migrations.json` и версия установленного
плагина отличается от `starterVersion`, проверка пропускается до финализации.
Агент предлагает отдельную сессию. Установка требует явного запроса пользователя.

| Категория              | Пути созданного проекта                                                                                                     | Обновление                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Зависимости пакета     | `node_modules/@letar/nx` configs/agents                                                                                     | Замена пакета после проверки версии                                                          |
| Метаданные стартера    | `.letar/starter.json`                                                                                                       | Только после успешных миграций и проверок                                                    |
| Тонкие wrappers        | root eslint/dprint/TS/Nx configs, package scripts                                                                           | Структурные точечные миграции сохраняют неизвестные ключи                                    |
| Снимок общих правил    | `.letar/AGENTS.base.md`                                                                                                     | Проверка baseline hash; при чужой правке — конфликт, без перезаписи                          |
| Пользовательские файлы | `apps/**`, `libs/**`, schema.zmodel, prisma/migrations, compose/env, `AGENTS.md`, `AGENTS.local.md`, `README.md`, `docs/**` | Сохранять при обновлении. Разрешены явно описанные codemod с проверкой исходного содержимого |
| Generated              | `apps/game-library/src/generated/**`                                                                                        | Перегенерация из пользовательской схемы, gitignored                                          |

`AGENTS.md` — пользовательская точка входа с указанием прочитать `.letar/AGENTS.base.md` и
`AGENTS.local.md` (локальные дополнения, gitignored). С 0.4.0 `CLAUDE.md` подключает `AGENTS.md`,
а навыки workspace в `.agents/skills/` и `.claude/skills/` принадлежат команде после генерации.
Миграция добавляет отсутствующие файлы. Общий файл указывает версию стартера.
В LT-099 проверен Codex на сгенерированном проекте. Корневой `AGENTS.md` направляет его к общей
части и локальным дополнениям. Пакетная проверка сверяет версию правил, хеш управляемого файла,
ссылки в документации и принадлежность пользовательских файлов. Для других клиентов
`README.md` объясняет, как явно указать точку входа.

Manifest schemaVersion=1: `starterVersion`, `templateVersion`, `pluginPackage`, `pluginVersion`,
`createdWith` (Node/Bun/Nx), `compatibility` (exact прямые зависимости), `managedFiles`
(path, strategy, baseline sha256), `completedMigrations`. Источник целевого релиза —
`@letar/nx/compatibility.json`, не npm latest. templateVersion показывает происхождение кода,
при tooling update не означает, что app заменена новым шаблоном.

Обновление: пользовательский checkpoint → `nx migrate @letar/nx@<target> --no-interactive` →
ревью package.json/migrations.json → bun install → `nx g @letar/nx:upgrade-plan` →
`nx migrate --run-migrations --agentic=false --create-commits=false --skip-install` →
generate + lint/typecheck/test/build → `nx g @letar/nx:upgrade-finalize --checks-passed`.
Флаг финализации — подтверждение разработчика, что проверки прошли. Финализация дополнительно
сверяет состояние шагов, целевой снимок и вход кэша. `upgrade` в compatibility manifest
перечисляет допустимые исходные версии, Node/Nx, шаги и стратегии управляемых файлов.
Команды идут через локальный bun script `nx`; нет автоматических push/commit/stash/reset.
Использовать штатный Nx migrations.json и packageJsonUpdates, без второго движка миграций.
Каждый шаг идемпотентен; completedMigrations записываются после успешного шага, общий version
обновляется только finalize. Сбой/неузнанный wrapper даёт путь и ручной шаг, не ложный успех.
Миграции tooling не применяют SQL и не меняют пользовательскую DB; DB upgrade — отдельный
проверяемый план с backup и явной командой.

Первый контракт поддержки: соседний minor N-1→N внутри Nx 24/Node24, patch без переопределения
пользовательского кода. Breaking API/права/неавтоматизируемые изменения до 1.0 — новый minor с
manual steps; после 1.0 — major. Неизвестные версии и пропуск поддержанного перехода отвергаются.
Для перехода к 0.3.0 исходные версии workspace — 0.1.8 и 0.2.0. Пакетный тест использует
неопубликованный `0.0.0-fixture` на исторических managed-файлах. Целевую версию Nx
получает из tarball через локальный npm-compatible registry. Тест проверяет чистый переход,
конфликт правок в wrapper и агентском снимке, продолжение, повтор, сохранность app/lib/ZModel/SQL
и данные PostgreSQL вместе с журналом SQL-миграций. LT-101 включает сценарий в CI.

## 9. CI-проверка упакованного стартера

[Starter package gate](/.github/workflows/starter-ci.yml) запускается для затрагивающих стартер PR,
тегов `create-letar-v*.*.*` и `nx-starter-v*.*.*`, а также вручную. Релизный workflow может вызвать
его через `workflow_call` и дождаться завершения перед публикацией. Job получает `contents: read`,
публичный checkout без submodule и проверяет подмножество `bun.lock` после установки.
Обе ОС используют Node `24.22.1` и локальный Nx `24.0.6`. Linux проверяет закреплённый Bun
`1.4.4`, Windows проверяет совместимый Bun `1.4.5`. Проекты записывают закреплённую версию
в `packageManager`, а проверенные версии перечисляют в `engines.bun`.

| Проверка                                                                                                                  | Linux CI | Windows CI                                          |
| ------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------- |
| Формат, lint, tsgo и тесты двух пакетов                                                                                   | Да       | Да                                                  |
| Pack, установка двух tarball, frozen lock, генерация, lint, типы, тесты, сборка и HTTP `start`/`dev` во внешнем workspace | Да       | Да                                                  |
| PostgreSQL 17 в Compose, SQL-миграции, повторный seed, API входа, серверные проверки и Chromium                           | Да       | Локально с Docker Desktop в режиме Linux containers |
| Upgrade через registry из `0.0.0-fixture`, конфликт, возобновление, повтор, исходники и живые строки                      | Да       | В том же локальном полном прогоне                   |

Браузер проверяет регистрацию с клавиатуры, справочники, ошибки формы и сервера, две версии,
dirtyGuard, приватную библиотеку и смену аккаунта, отказ удаления используемой игры и успешное
удаление после очистки ссылки, фильтры, состояния списка, повтор после сбоя, reload и Back/Forward.
Серверная фикстура проверяет
nullable-значения, вложенные записи, сочетание условий на одной версии, AND/OR, totals, пагинацию
и ограничения чужой записи через серверный слой и ZenStack ORM.

Для локального полного прогона установите Chromium (`bun run playwright install --only-shell chromium`),
запустите Docker с Compose, задайте `LETAR_STARTER_TEST_DATABASE=1`,
`LETAR_STARTER_TEST_BROWSER=1` и `LETAR_STARTER_TEST_UPGRADE=1`, затем выполните:

```bash
bun run nx run create-letar:test:package --output-style=stream
```

Без переменных выполняется smoke установки и HTTP, как в Windows CI. Чтобы получить отчёт,
задайте `LETAR_STARTER_TEST_REPORT_DIR` с путём в отдельный каталог. CI сохраняет `progress.log`
с названиями этапов и при сбое в браузерном CRUD снимок с закрытыми полями ввода. Страницу входа
не снимает. Trace, auth-state, `.env.local`, сетевые ответы и сырой вывод процессов в артефакт
не включаются. Результаты доступны семь дней в артефакте `starter-report-<os>`.

### Два проекта и репетиция передачи

Ручной вход `full_handoff: true` включает отдельный Linux job. Он поднимает одноразовый
Ubuntu-контейнер с systemd и OpenSSH, подключается ключом, созданным для прогона, и с разрешения
мастера устанавливает Docker внутри контейнера. Используются два независимых репозитория из тех
же npm-архивов. Сначала проверяются отказ от подготовки и два закрытых превью. Выпуск первого
проверяется по Git SHA, второй продолжает работать по прежнему адресу. Для HTTPS используются
домены `.test` и локальный CA Caddy.

Отдельный проект экспортируется с библиотекой workspace, разворачивается из чистого клона и
проверяется со своей восстановленной PostgreSQL и медиа. Приёмка проверяет существующую тестовую
учётку, защищённый файл, подписанный callback и повторную обработку события. Проверяются повтор
выпуска, отказ по HTTP health и откат совместимого образа с сохранением данных. Артефакт
`handoff.jsonl` содержит этапы, отпечатки архивов, Git SHA, время и число ответов в мастере.

Локально запусти на Linux x86_64 с Docker, OpenSSH и `script` из util-linux. Укажи пути к обоим
архивам из preflight в `LETAR_STARTER_NX_ARCHIVE` и `LETAR_STARTER_CLI_ARCHIVE`, отдельный каталог
отчёта в `LETAR_STARTER_TEST_REPORT_DIR` и выполни:

```bash
bun run nx run create-letar:test:handoff --output-style=stream
```

Это замер локального аналога VPS с синтетическими данными. Для публичного DNS, доверенного
сертификата и внешних провайдеров нужны отдельные проверки. На время первого прогона влияют
загрузка Docker-образов и npm-зависимостей, сборка, размер базы и медиа.

## 10. Источники и ограничения аудита

Проверено 2026-11-23: README и исходники new-app/new-lib, utils/lib-paths и templates; реестр
npm-публикаций; README forms и docs/form-level.md (Group.List, dirtyGuard), server-errors,
README zenstack-form-plugin (npm provider). npm registry проверен напрямую для новых имён,
внутренних libs и выбранных версий. Локальный отчёт — `.claude/artifacts/lt092-registry.json`
(не часть публичного контракта и не необходимый файл для следующего исполнителя).

Документация: [Nx preset](https://nx.dev/docs/kb/create-preset),
[create package](https://nx.dev/docs/kb/create-install-package),
[migration generators](https://nx.dev/docs/kb/migration-generators),
[публикация плагина](https://nx.dev/docs/kb/publish-plugin).
Nx MCP предоставляет только nx_docs: nx_workspace/nx_project_details в доступном наборе нет.
Использован `nx show project generators --json`, проект называется `@letar/generators`.
Context7 /nrwl/nx/23.2.1 использован только для начальной справки; итоговый контракт сверялся
по актуальным официальным Nx docs, поскольку установлен Nx 24.0.6.
LT-103 проверяет tooling tarball в отдельном временном Windows workspace: exports, приватные
subpaths, ESLint, TypeScript, Vitest и dprint через локальный Nx. Это не проверка генераторов,
полного внешнего app, БД, Linux, обновлений или права публикации новых npm-имён:
они остаются явной приёмкой следующих задач.

## 11. Самостоятельные проекты и VPS

План от 2026-12-04 для [LT-091](/tasks/done/2026-12/LT-091-game-library-starter.md). Генерация проекта
и локальная работа с агентами доступны в сборке стартера. Для существующего приложения
доступны [план и локальный экспорт исходников](/scripts/starter-handoff/README.md).
Оба пути используют `@letar/nx:deploy` для получения production-образа и изолированного Compose-проекта.
Выпуск на VPS и передача данных описаны ниже как следующие этапы. Production Letar использует свою инфраструктуру
и процесс выпуска. Основные переиспользуемые части уже есть в
[генераторах @letar/nx](/libs/nx-starter/README.md) и
[интерфейсе deploy-engine](/libs/deploy-engine/README.md).

### Два входа в один процесс выпуска

1. Новый проект. `create-letar` устанавливает совместимые зависимости и вызывает
   `@letar/nx:preset`. По умолчанию человек получает нейтральное приложение Next.js с Chakra,
   локальными targets Nx и правилами для агента. Первый запуск `bun run dev` не требует Docker,
   БД и настройки инфраструктуры. `--example games` выбирает готовый учебный сценарий с
   PostgreSQL, ZenStack, формами и авторизацией. Стандартные конфиги и правила общие.
2. Существующее приложение. Внутренний инструмент экспорта строит отчёт о зависимости от
   исходного монорепозитория по Nx graph и package manifests. После разрешения найденных
   зависимостей он собирает клиентский репозиторий с разрешённым кодом, проверенным lock-файлом,
   миграциями и документацией. Закрытые исходники включаются только с разрешения владельца прав.
   Инвентаризация env перечисляет имена. БД, медиа и доступы передаются отдельно.

Пользовательские `apps/**`, `libs/**`, схема, миграции, тексты и настройки принадлежат владельцу
репозитория. Управляемые настройки обновляются по прежнему контракту [раздела 8](#8-обновляемые-файлы-и-manifest).
Первый сценарий переноса покрывает одно Next.js-приложение с workspace-библиотеками, PostgreSQL и
файлами. В отчёте о переносимости явно видны зависимости, для которых пока нужна ручная замена:
внутренние пакеты, SSO, фоновые задания и внешние провайдеры.

### Работа с ИИ и отдельные превью

Корневой `AGENTS.md` ведёт к снимку общих правил, настройкам проекта и шаблонам в
`docs/working-with-agents.md`. Порядок тестирования опубликован в разделе «Обязательные тесты»
управляемого снимка `.letar/AGENTS.base.md`. Vitest включается генераторами и запускается через
`bun run check`. Playwright подключается при первом критическом пользовательском сценарии и
запускается отдельной целью Nx локально и в CI.

Для каждой задачи агент работает в соответствующем
репозитории или ветке, запускает `bun run check` и возвращает diff, ревизию,
результат проверок и ссылку на превью. Владелец принимает или
корректирует каждое изменение отдельно. Локальное превью может ссылаться на отдельную
сборочную ревизию, а production требует выбранный Git SHA и подтверждение для того же SHA.

### Первый выпуск на VPS

Базовый сценарий рассчитан на Ubuntu 24.04 amd64, штатный OpenSSH и Docker Compose. Рабочая
машина запускает CLI на Windows или Linux. Для деплоя она собирает образ целевой архитектуры
и передаёт его по SSH. Это позволяет воспроизвести существующее разделение сборки и запуска
Letar без обязательного registry, MCP, Dashboard, приватных сетей и серверов студии.

Первый `bun run deploy` спрашивает хост и пользователя SSH. Настройки по умолчанию используют порт 22,
SSH-агент и закрытое превью без базы. В дополнительных параметрах можно задать ID проекта, способ
подключения и режим базы. Мастер отдельно просит сохранить профиль, подготовить VPS при необходимости
и подтвердить ревизию. Production выбирается явным профилем. `deploy:init` редактирует профиль и
показывает изменения. `deploy:plan` выводит локальный
план в читаемом формате или JSON. `deploy:plan --remote` проверяет хост по SSH, а `deploy:bootstrap`
по подтверждению подготавливает рабочую область и недостающий Docker/Compose. `deploy:apply` передаёт
образ и запускает проверку релиза. Для запуска без терминала нужно явно передать профиль и ID плана.
`deploy:status` показывает состояние приложения и PostgreSQL.
`deploy:rollback` проверяет совместимость предыдущего образа с текущей схемой.

Для preview мастер открывает локальный SSH-туннель к проверенному loopback-порту приложения.
`deploy:open` повторно открывает туннель к уже выпущенной ревизии. Production получает постоянный
loopback-порт и отдельное действие `deploy:route`. Для Caddy проверяются A/AAAA и занятость 80/443,
а конфликт домена блокирует применение. Один Caddy читает файлы маршрутов и проверяет общую
конфигурацию перед reload. Для существующего прокси план показывает готовый upstream.

| Решение владельца | Стартовый маршрут                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Подключение       | SSH-агент, локальный ключ или SSH config. Если нужен пароль, его спрашивает OpenSSH в терминале. |
| Чистый сервер     | Проверка окружения и отдельное согласованное действие для недостающего Docker/Compose.           |
| Превью            | Loopback и SSH tunnel. Отдельные имена Compose, окружение, тома и данные.                        |
| Постоянный адрес  | Проверенный DNS/HTTPS, существующий прокси или один управляемый файловый reverse proxy.          |
| Данные            | Приложение без БД, Postgres в проекте или внешняя БД с отдельным доступом.                       |

Профиль деплоя хранит несекретные параметры. Секреты поступают через SSH и закрытое окружение
под конкретный проект. План сверяет принимаемый SSH host key, права, конфликты портов и выбранное
окружение. Релиз отмечается активным после smoke. Если не прошёл healthcheck, используется
последняя совместимая рабочая версия.

Профили PostgreSQL 17 задают изолированный том Compose или ожидаемое имя внешней базы.
Внешний DSN хранится в `.env.database` на VPS. Перед изменением схемы на VPS создаётся архив
`pg_dump`, проверяется его чтение через `pg_restore` и записывается SHA-256. Миграция выполняется
одноразовым контейнером проверенного образа. Следующий релиз блокируется при незавершённой миграции.
Для обновления владелец подтверждает совместимость с активным образом через `--schema-compatible`.
Восстановление данных начинается с проверенной копии в отдельной БД.

### Приёмка передачи

Закрытый пакет PostgreSQL отделён от репозитория приложения. Команды снимка и восстановления
проверяют SHA-256, ограничения целевого кластера, счётчики и историю миграций. Для каждого прогона
создаётся новая БД клиента. Роли, разрешения и секреты передаются отдельно.
[Порядок репетиции PostgreSQL](/scripts/starter-handoff/README.md#репетиция-восстановления-postgresql).

Медиа из каталога или тома копируются в отдельный закрытый пакет с SHA-256 каждого файла.
Восстановление в новый каталог сверяет состав, размер и контрольные суммы. Для объектного хранилища,
интеграций, окна переключения и передачи владения используется [чек-лист клиента](/scripts/starter-handoff/CUTOVER.md).

Сначала проверяются сборка независимого репозитория и восстановление БД и файлов на стороне
клиента. Затем проверяются внешний вход, нужные роли, медиа, фоновые задачи и обратные вызовы.
Перед переключением согласуются окно остановки записей или финальная синхронизация, критерии
возврата и действия с записями, уже сделанными на новом экземпляре. Клиент получает владение
репозиторием, VPS, доменом, интеграциями, бэкапами и инструкциями эксплуатации. Доступ Letar
закрывается по результатам приёмки и согласованного окна отката.

Первый публичный preview CLI может выйти до готовности деплоя и переноса. Публичные руководства
по этим возможностям следуют проверкам на синтетических данных. Сквозная проверка должна
показать два параллельных проекта и один перенос, замерить фактическое время и ручные действия.
Достаточен одноразовый стенд вне инфраструктуры Letar.

Справка для реализации: [Next.js standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output),
[изоляция проектов Docker Compose](https://docs.docker.com/compose/how-tos/project-name/),
[резервная копия PostgreSQL](https://www.postgresql.org/docs/current/app-pgdump.html).

## 12. Общий приватный репозиторий

Когда один разработчик ведёт приложение внутри Letar, а второй работает в стартере, проектный
код и его история живут в одном приватном Git-репозитории. Оба разработчика получают доступ к нему
со своих учётных записей. У каждого свой чекаут, локальная БД и секреты для разработки.

```text
Letar/apps/<project> ────┐
                         ├── один приватный origin приложения
Starter/apps/<project> ──┘
```

### Git и совместимость окружений

1. В Letar приложение подключается обычным приватным submodule. В отдельном workspace стартера
   тот же origin подключается в `apps/<project>` командой `bun run letar-attach-app <project> <git-url>`.
   Для существующего submodule той же командой без URL можно добавить корневые навыки.
   Команда сохраняет текущий checkout и создаёт недостающие точки входа для Codex и Claude Code.
   Корневой навык читает `AGENTS.md` workspace и по ссылкам из него общие дополнения команды,
   затем открывает правила приватного проекта. Оболочка стартера хранит свои
   корневые настройки и lockfile. В этой оболочке настрой `dev` и `build` на подключённое приложение
   и проверь, что `check` включает его targets. Для уже автономного приложения на стартере можно открыть
   приватный репозиторий напрямую. Это покрывает вариант, где Letar нужен для работы агента и
   учёта времени, а сборка и деплой идут из автономного workspace.
2. Разработчик стартера открывает ветку внутри submodule, коммитит туда и открывает PR в приватный
   репозиторий приложения. В PR указывает SHA, проверки и превью. Владелец проверяет ту же ревизию
   в Letar, а после слияния обновляет указатель submodule в Letar, когда изменения готовы к выпуску.
   Планы и правила, общие для обоих разработчиков, хранятся в приватной репе приложения.
3. Перед использованием проверь реальный `package.json` приложения, локальные `workspace:*`,
   алиасы и корневые конфиги, targets Nx, генерацию, БД и интеграции. В стартере зависимости должны
   разрешаться через поддерживаемые версии публичных пакетов или через отдельно разрешённые
   приватные зависимости. Несовместимые конфиги и интеграции нужно адаптировать и проверить в
   обоих окружениях. Файлы, специфичные для Letar или стартера, по возможности держи в их оболочках.

Штатный `create-letar` создаёт самостоятельное приложение и пока не монтирует существующий
submodule. [Экспорт для передачи](/scripts/starter-handoff/README.md) полезен для инвентаризации
зависимостей. Режим экспорта копирует приложение в новый workspace, поэтому для совместной
разработки нужен монтаж общего origin или уже автономный репозиторий.

### Таймер Studio и завершение сессии

Таймер владельца резолвит проект в Studio по `Project.repoSlug`. В локальной конфигурации владельца
сопоставь приложение с этим slug и подключи его инструменты учёта времени. В Codex передавай
`CODEX_THREAD_ID` как `sessionRef`. Место чекаута или Git-ветка на привязку записи не влияют.
Если время нужно учитывать обоим разработчикам, для второго потребуется собственная учётка и
проверенный доступ с атрибуцией исполнителя. Текущий таймер владельца записывает время от его имени.

С 0.4.0 пресет создаёт `AGENTS.md`, `.letar/AGENTS.base.md`, `docs/working-with-agents.md`
и навыки workspace, включая `end-session`. `new-app` и `new-lib` добавляют в каталог проекта
его инструкции и навык. С 0.5.2 текст хранится в проектной `.agents/skills/`, Claude Code
читает его по относительной ссылке из `.claude/skills/`. Для проверки запусти
`bun run nx g @letar/nx:skills --project=<имя> --check`. Для перехода с одинаковых копий
замени `--check` на `--link`. Различающиеся правила команды сначала объедини вручную. Для существующего проекта есть
`bun run nx g @letar/nx:skills --project=<имя>`. Генератор заполняет отсутствующие файлы.
В общем приложении навыки хранятся в приватной репе рядом с кодом. Из корня оболочки начни с
`repo` и прочитай `AGENTS.md` приложения. `end-session` возвращает SHA и результаты проверок
и останавливает таймер текущей сессии, если интеграция настроена.

По состоянию на 2026-12-10 npm содержит `@letar/forms`, `@letar/forms-core`, `@letar/forms-react`,
`@letar/forms-query`, `@letar/zenstack-form-plugin` и `@letar/form-mcp`. Профиль `games` напрямую
подключает публичные ZenStack и Better Auth. Для публикации внутреннего пакета вроде `@letar/auth`
или `@letar/zenstack-fragments` сначала определи общий контракт реальных проектов и проверь его
зависимости. У `@letar/auth` есть `workspace:*` на `@letar/pin-auth`, поэтому ему нужен отдельный
аудит переносимости перед выпуском.

При приёмке схемы для конкретного проекта разверни новый чекаут стартера с нужным SHA, установи
зависимости, запусти `bun run check` и открой превью. Проверь ту же ревизию в Letar, пробный PR
в общем репозитории и привязку записи времени владельца к нужному проекту Studio.
