# Публикация npm-пакета из монорепо (`build:npm`)

Как устроен конвейер сборки библиотеки для npm на примере `@letar/forms`. Все библиотеки с
таргетом `build:npm` собраны по одной схеме — описанное здесь применимо к любой из них и к новым
публикуемым пакетам.

⚠️ **До 2026-09-03 здесь стояло «таргет `build:npm` есть ещё у `@letar/form-mcp` и
`@letar/zenstack-form-plugin`. Все три…».** На момент правки их было четыре — добавился
`@letar/forms-shadcn` (`libs/forms-shadcn/project.json` заведён 2026-08-10). Перечисление в тексте
отстаёт от репозитория по построению; считай список командой:

```bash
grep -l '"build:npm"' libs/*/project.json apps/*/project.json
```

<!-- doc-count: {"cmd": "{ grep -l '\"build:npm\"' libs/*/project.json apps/*/project.json || [ \"$?\" -eq 1 ]; } | wc -l", "expect": 22} -->

Отдельно: наличие `build:npm` ≠ пакет опубликован. Что реально уходит на npm, задаёт реестр
[scripts/data/npm-published-packages.json](/scripts/data/npm-published-packages.json).
Порядок в файле учитывает зависимости при публикации.

| Пакет (тег)            | Зависит от (опубликованного) | Что проверяет smoke                                  |
| ---------------------- | ---------------------------- | ---------------------------------------------------- |
| `forms-core`           | —                            | Next, Vite                                           |
| `forms-react`          | `forms-core`                 | Next, Vite                                           |
| `forms`                | `forms-core`, `forms-react`  | Next, Vite                                           |
| `forms-query`          | `forms-core`                 | Vite                                                 |
| `forms-vue`            | `forms-core`                 | Типы и серверный рендер Vue                          |
| `forms-vue-shadcn`     | `forms-core`, `forms-vue`    | Типы и серверный рендер Reka                         |
| `forms-angular`        | `forms-core`                 | Компиляция строгого шаблона через ngc                |
| `forms-shadcn`         | `forms-core`, `forms-react`  | Типы и серверный рендер React                        |
| `zenstack-form-plugin` | —                            | ZenStack-генерация                                   |
| `form-mcp`             | —                            | MCP по stdio                                         |
| `email-auth`           | —                            | Next.js с Better Auth, Chakra и Forms                |
| `nx-starter`           | —                            | `@letar/nx`, нейтральное приложение и игровой пример |
| `create-letar`         | `@letar/nx` той же версии    | CLI `create-letar`, установка обоих профилей         |

Для четырёх адаптеров нужен `forms-core` от 0.32.0. Сначала проверьте наличие функций
`loadCities` и `searchCities` в JavaScript и типах подпути `address` **в самом архиве**.
Для первого выпуска каждого нового имени владелец сверяет SHA-256 проверенного архива,
входит через `npm login` и публикует этот архив с явными `--access public --tag next --ignore-scripts`.
После появления пакета настройте Trusted Publisher для `kamiletar/letar` и `publish-npm.yml`.
Не выпускайте уже загруженную версию повторно по тегу. Для последующих версий workflow
проверяет через `LETAR_ADAPTER_ARCHIVE` тот же файл, который передаёт в job с OIDC.
Локальный прогон одного адаптера вместе с его зависимостями — например
`node scripts/npm-smoke.mjs --build --only=forms-vue-shadcn`.

Остальные библиотеки с `build:npm` (`number-words` и др.) в волну не входят:
тегов у них нет, публиковать их пока нельзя. Список тегов в [publish-npm.yml](/.github/workflows/publish-npm.yml)
обязан совпадать с реестром — это проверяет gate `npm-package-integrity` (`bun scripts/check-all.mjs --only=npm-package-integrity`).

У `form-mcp` до 2026-09-26 в `package.json` стояло `"private": true` (наследие первого коммита; на публикацию
не влияло — на npm уходит `dist/package.json`, собранный из `package.publish.json`). Владелец решил публиковать:
флаг убран. Первая волна опубликована 2026-10-20 и переведена в `latest` 2026-10-22 (FM-003).
Проверка npm от 2026-11-22 после FM-030: у `@letar/forms` оба канала `latest`/`next` — `3.1.1`,
у `@letar/form-mcp` — `2.7.0`. Оба выпуска опубликованы тегами через CI с provenance;
перед тегами всегда перечитывать реестр, а не считать эти значения текущими.

## Как выпустить версию

После настройки Trusted Publisher версии публикует CI по тегу через OIDC. Тег ставит владелец
(решение D5): агент до push и тега не доходит.

1. **Версия и журнал.** Поднять `version` в `libs/<пакет>/package.json`, добавить запись в `libs/<пакет>/CHANGELOG.md`.
   Версия растёт и в `bun.lock` — `bun scripts/check-lock-workspace-versions.mjs --index`, при расхождении
   `bun install --lockfile-only` отдельным коммитом (иначе `--frozen-lockfile` на сервере роняет деплой всех приложений).
2. **Проверка локально** (не обязательна, но дёшево — CI повторит то же самое):

   ```bash
   node scripts/npm-release-preflight.mjs --project <тег-пакета> --skip-registry
   node scripts/npm-smoke.mjs --only=next,vite     # части: next, email-auth, vite, zenstack, mcp
   ```

3. **Коммит и push** в `main` (только по решению владельца).
4. **Тег `<тег-пакета>-v<версия>`** — ровно версия из `package.json`:

   ```bash
   git tag forms-core-v0.31.0 && git push origin forms-core-v0.31.0
   ```

   Порядок тегов — по таблице выше: зависимость должна быть уже в npm, иначе preflight откажет с текстом
   «сначала опубликуй @letar/forms-core …». Для `forms` порядок такой: `forms-core` → `forms-react` → `forms`.
5. **CI** (`publish-npm.yml`, два job): `build` без прав на публикацию — сборка, `check-npm-package-integrity
   --build --publint`, проверка реестра npm, создание и проверка архива `npm pack`, smoke в чистых проектах.
   Для стартера smoke устанавливает именно проверенные архивы. `publish` сверяет SHA-256 и манифест архива,
   публикует его с provenance и меткой из реестра пакетов, затем создаёт GitHub release.
6. **Проверить** страницу пакета на npmjs.com, включая provenance и опубликованную метку.

**Каналы npm.** Letar Starter публикуется в `latest`. Для остальных пакетов действует `next` (решение D3).
Когда у Starter есть только стабильные выпуски, для `@letar/nx` и `create-letar` достаточно `latest`.
Заводите `next` при выпуске реальной бета-версии, например `0.5.9-beta.1`. Если у обоих пакетов
осталась метка со старой стабильной версией, по поручению владельца удалите только эту метку.

```sh
npm dist-tag rm @letar/nx next
npm dist-tag rm create-letar next
npm dist-tag ls @letar/nx --prefer-online
npm dist-tag ls create-letar --prefer-online
```

Перед удалением запишите обе исходные версии из `latest`. Проверьте, что после удаления они совпадают
с исходными, а `next` отсутствует у обоих пакетов. Для изменения меток требуется вход в npm.
Npm CLI может запросить отдельное подтверждение в браузере для каждого пакета.

Перевод уже опубликованной версии в стабильный канал выполняется вручную:

```bash
npm dist-tag add @letar/forms-core@0.31.0 latest
```

⚠️ Тег передаётся в `npm publish --tag` явно: npm 11.6 **не применяет** `publishConfig.tag` из `package.json`
(в `--dry-run` пишет «with tag latest»). Без явного `--tag` первая публикация ушла бы в `latest`.

**Ручной запуск** (`workflow_dispatch`, поля `project` и `dry_run`). По умолчанию `dry_run: true`: сборка, проверки,
smoke и `npm publish --dry-run --offline`. Проверку реестра можно пропустить, пока зависимости готовятся к первой публикации.
Реальную публикацию делает только тег.

**Проверки на PR** — workflow `npm-packages.yml` (пути пакетов и скриптов выпуска): целостность + smoke,
ничего не публикует и не имеет `id-token`.

**Lockfile в CI: подмножество вместо `--frozen-lockfile`.** CI не выкачивает приватные submodule, поэтому
`bun install` там переписывает `bun.lock` (убирает workspace приватных приложений и их зависимости), а с
`--frozen-lockfile` падает. Без frozen bun мог бы молча поставить другую версию любой зависимости, а из этих
`node_modules` собирается то, что уходит в npm. Поэтому после установки в `ci.yml`, `npm-packages.yml` и
`publish-npm.yml` стоит шаг `node scripts/check-lock-subset.mjs`: новый `bun.lock` обязан быть подмножеством
закоммиченного (записи удалять можно, добавлять и менять нельзя). Он ловит новый пакет, другую версию, другой
`integrity`, изменённый workspace и другой формат lock (то есть не ту версию bun: она закреплена `1.4.3` во всех
трёх workflow, менять вместе). Пакеты сравниваются по `ident` + `integrity`, а не по ключу: bun переподнимает
вложенные копии (`a/dep` → `dep`). Токен на выкачку приватных submodule не берём: это секрет с доступом к
приватному коду в job, который исполняет код зависимостей. Локально: `node scripts/check-lock-subset.mjs`
(`--base <ref>`, `--lock <путь>`), тесты — `bun test scripts/check-lock-subset.test.mjs`.

## Один раз руками (владелец)

Автоматикой это сделать нельзя: нужны аккаунт и двухфакторный вход.

1. **Три новых имени на npm** — `@letar/forms-core`, `@letar/forms-react`, `@letar/forms-query`. Trusted Publisher
   настраивается только у существующего пакета, поэтому первую версию публикуют руками:

   ```bash
   npm login                       # 2FA
   cd libs/forms-core/dist && npm publish --access public --tag next
   ```

   (то же для `forms-react`, `forms-query`; dist собирается `nx run @letar/<pkg>:build:npm`). Публикуй
   по порядку из таблицы. Версии уже совпадают с `package.json`, повторно тегом их публиковать не надо.
2. **Trusted Publisher для всех шести пакетов.** npmjs.com → пакет → Settings → Trusted Publisher → GitHub Actions:
   owner `kamiletar`, repository `letar`, workflow `publish-npm.yml`, environment — пусто.
3. **Удалить секрет `NPM_TOKEN`** в настройках репозитория GitHub: новый workflow им не пользуется.
4. **Первый настоящий выпуск** — тегом по порядку; перед ним — `workflow_dispatch` с `dry_run: true` по каждому пакету.
   ⚠️ Теги пушить **по одному**, дожидаясь конца прогона: у workflow одна группа `concurrency`, GitHub держит один
   прогон в работе и один в очереди, третий вытесняет ожидающий (`cancelled`). Так 2026-10-20 отменился выпуск
   `zenstack-form-plugin`; лечится `gh run rerun <id>` после окончания остальных, тег заново ставить не нужно.
   Сразу после публикации npm пишет «package is being processed» — `dist-tag next` появляется через несколько минут.

### Отказ npm при существующем Trusted Publisher

14 декабря 2026 года npm вернул E404 для `forms-react` и `forms-query`, хотя обе связи отображались в настройках.
Сначала проверьте имя пакета, репозиторий, файл workflow, environment и отсутствие версии в реестре.
Если параметры верны, согласуйте с владельцем пересоздание только затронутых связей.
В обоих случаях после пересоздания с теми же параметрами повторный запуск с исходным тегом прошёл.
Проверьте provenance у конкретной версии и отдельно обе метки через `npm dist-tag ls`.

### Первый выпуск стартера

1. Запусти ручной dry run для `nx-starter` и `create-letar`. Для локальной проверки ниже каждая команда
   печатает путь к архиву и его SHA-256.

   ```bash
   node scripts/npm-release-preflight.mjs --project nx-starter --skip-registry
   node scripts/npm-release-preflight.mjs --project create-letar --skip-registry
   npm publish --dry-run --offline --ignore-scripts --access public --tag latest "<путь к .tgz>"
   ```

2. Для первой публикации нужны двухфакторный вход, право публикации в scope `@letar` и возможность
   зарегистрировать имя `create-letar`. Перед выпуском сверь SHA-256 и опубликуй проверенные архивы с
   `--ignore-scripts --access public --tag latest`. Сначала `@letar/nx`, затем `create-letar` той же версии.
   Дождись, пока `npm view @letar/nx@<версия> version` вернёт точную версию.
   [Создание публичного пакета в scope](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages),
   [параметры npm publish](https://docs.npmjs.com/cli/v11/commands/npm-publish/).
3. Настрой Trusted Publisher для обоих пакетов на `kamiletar/letar`, workflow `publish-npm.yml`,
   поле environment оставь пустым. В Allowed actions включи прямую публикацию `npm publish`,
   которую вызывает наш workflow. npm даёт два дня на первую успешную публикацию через новую
   настройку. Для уже опубликованной первой версии повторный тег выпуска не нужен.
   [Trusted Publishing в npm](https://docs.npmjs.com/trusted-publishers/).
4. Проверь установку из `latest`. Для последующих версий сначала отправь тег `nx-starter-v<V>`
   и проверь версию `@letar/nx` в `latest`. Затем отправь тег `create-letar-v<V>` той же версии.

### Приёмка обновлений стартера

- Сверь SHA и версии `@letar/nx`, `create-letar`, `bun.lock` и `pluginVersion` в
  `libs/nx-starter/src/compatibility/compatibility.json`. Для обоих пакетов используй один SHA.
  Перед тегами нужен успешный dry-run `publish-npm.yml` с совпадающим `headSha`.
- Если прогон упал до job `publish`, сначала сверь удалённый тег и наличие точной версии в npm.
  В 0.4.4 dry-run поймал необъявленную функцию в smoke и изменение порядка генераторов Nx:
  новый шаг добавили в конец списка, чтобы оставить порядок исторических миграций.
  [Прогон smoke](https://github.com/kamiletar/letar/actions/runs/48832866369) ·
  [Прогон миграций](https://github.com/kamiletar/letar/actions/runs/48833477228) ·
  [Успешный dry-run](https://github.com/kamiletar/letar/actions/runs/48834463726).
- Скачай артефакт `npm-release` каждого прогона и сравни Base64 SHA-512 архива с
  `dist.integrity` точной версии в публичном реестре. У обоих пакетов проверь `latest` и
  соответствие репозитория, исходного SHA и архива в provenance. Если после успешного `publish`
  точная версия ещё не видна, повтори чтение метаданных после обновления реестра.
- В разных пустых каталогах проверь установку из публичного `latest` и переход с предыдущей
  опубликованной версии. В обновляемом проекте сохрани контрольные локальное правило и правку
  навыка, затем сверь их и версию приложения после обновления. В обоих проектах должны пройти
  `bun run check` и `bun install --frozen-lockfile`. При повторном обновлении проверь,
  что команда видит уже установленную версию.

Подтверждения выпусков записаны в [LT-153](/tasks/done/2026-12/LT-153-podklyuchat-proektnye-skilly-privatnyh-p.md) и
[LT-156](/tasks/done/2026-12/LT-156-komandy-ocheredi-zadach-i-changelog-v-st.md).

## Что проверяют `check-npm-package-integrity` и smoke

`node scripts/check-npm-package-integrity.mjs [--build] [--only=<тег>] [--publint]` — по собранному `dist`:
каждый импорт объявлен в `dependencies`/`peerDependencies`; манифест (без `workspace:`, с каналом из реестра пакетов, `access: public`,
версия из `package.json`, LICENSE/README); все точки входа существуют; `'use client'` в клиентских файлах (и нет
в нейтральных — список в реестре); в пакете нет имён приватных приложений; **optional peer не достижим из корневого
entry** (см. ниже); `publint` и `@arethetypeswrong/cli` (версии закреплены в скрипте, ставятся через `bunx`, в
`devDependencies` корня их нет).

`node scripts/npm-smoke.mjs [--build] [--only=next,vite,zenstack,mcp] [--keep]` — собирает tarball'ы (`npm pack`),
ставит их в чистые проекты из [scripts/npm-smoke](/scripts/npm-smoke) вне монорепо (временный каталог, свой
`node_modules`), собирает/запускает:

- **Next.js** — `next build` с серверным `page.tsx`, который импортирует `<Form>`: директива `'use client'` дошла до пакета;
  клиентская форма регистрирует RichText и PlainText через `extraFields` из optional подпутей;
- **Vite** — сборка + проверка, что в дереве одна копия `forms-core`/`forms-react` (две копии = два контекста форм);
- **ZenStack** — `zenstack generate` с плагином из tarball (схема с `@meta("form.title", …)`) и `tsc --noEmit` по сгенерированным схемам;
- **MCP** — запуск `form-mcp` по stdio, `initialize` + `tools/list` + `list_fields`.

Плюс `tsc` на потребителе: положительный контроль и **негативный** (`name={42}` обязан дать ошибку, иначе типы стали `any`).

### Находки, ради которых проверки написаны именно так

- **Optional peer ≠ необязательный для сборки.** Turbopack и webpack разрешают **все** импорты собираемых файлов,
  включая лениво подгружаемые чанки (`import('./chunk.js')`) и даже внешний `import('pkg')`; Vite/rolldown падает
  на статическом импорте. Легально держать optional только то, что лежит в **отдельном subpath-entry**, не
  достижимом из корневого. Так устроен `@letar/forms` 3.0: `@tiptap/*`, `@dnd-kit/*`, `@tanstack/react-table`,
  `@tanstack/react-virtual` и `@uiw/react-json-view` — optional peer подпутей `rich-text`, `data-grid`,
  `table-editor`, `sortable`, `debug`; обязательных peer шесть; `@marsidev/react-turnstile` не нужен (Turnstile грузит
  скрипт сам). До 3.0 эти пакеты были обычными peer, потому что ядро ссылалось на них. Правило «ядро не тянет
  optional peer» и регистрация полей — [forms-pluggable-fields-optional-peers](/.claude/docs/forms-pluggable-fields-optional-peers.md).
- **RSC и составные компоненты.** Из серверного компонента нельзя «входить» в клиентский модуль:
  `<Form.Field.String />` в серверном `page.tsx` даёт `undefined` (dot-into client module). Серверный
  `page.tsx` может отрендерить `<Form>`, а поля лежат в клиентском файле — так устроена фикстура Next.
- **`@uiw/react-json-view`** имеет только `2.0.0-alpha.*` — peer `>=2.0.0` не удовлетворялся ни одной версией (ETARGET);
  диапазон `>=2.0.0-alpha.0`. Preflight ловит такие случаи: `npm view <пакет>@<диапазон>` для каждой зависимости.
- **TypeScript 6**: `types` по умолчанию пустой — фикстуры задают `"types": ["node"]`; `skipLibCheck: true`, а строгий
  проход (`skipLibCheck: false`) идёт отдельно и только информационно: шум в `@chakra-ui`/`zag-js` не наш.
- **Windows**: диапазон `>=3.0.0` в аргументе команды через shell становится перенаправлением вывода в файл —
  в скриптах версию в кавычки (так был найден и исправлен `npm-release-preflight`).

## Волна 1 (2026-09-30): 16 библиотек (исторический набор)

Конвейер `build:npm` заведён у 16 библиотек: `forms-core`, `forms-react`, `forms-vue`, `forms-angular`,
`forms-shadcn`, `forms-vue-shadcn`, `forms-query`, `number-words`, `semver-compare`, `pg-url`, `sse`,
`url-query-state`, `fuzzy-search`, `slug-resolver`, `idempotency-key`, `upload-validation`. Теги релизов заведены только для шести пакетов (см. выше); остальные из этого набора не публикуются.

- `publishConfig: { access: 'public', tag: 'beta' }` лежит в `package.publish.json` (так генерирует `npm-publish`); у шести публикуемых пакетов (см. выше) тег — `next`, CI передаёт его в `npm publish --tag` явно.
- Слои forms — **опубликованные peer-зависимости**, не инлайн: `@letar/forms-core` (`>=0.28.0 <1`) у всех,
  `@letar/forms-react` у `forms-shadcn`, `@letar/forms-vue` у `forms-vue-shadcn`. В рабочем `package.json`
  они лежат в `devDependencies` (`workspace:*`). Порядок публикации: `forms-core` → `forms-react`/`forms-vue` →
  скины. Причина отказа от инлайна: два экземпляра React-контекста форм у потребителя.
  `@letar/tailwind-utils` не публикуется и по-прежнему инлайнится (`noExternal`).
- Рабочий `package.json` получил `"type": "module"`: без него tsup называет выход `.mjs`/`.d.mts`, а
  `exports` в `package.publish.json` ждёт `.js`/`.d.ts`.
- ⚠️ Перенос `@letar/*` из `dependencies` в `devDependencies` меняет `bun.lock`: сразу
  `bun install --lockfile-only` и коммит lock, иначе `--frozen-lockfile` роняет деплой всех приложений.
- ⚠️ Сборка нашла необъявленную зависимость: `upload-validation` импортирует `next/server` без `next` в
  peer, и tsup молча **вбандлил куски Next.js** в пакет. Проверка: `grep -c "__commonJS" dist/index.js` и
  сверка импортов `src/` с `peerDependencies`.
- ⚠️ `'use client'` при сборке tsup отбрасывается (предупреждение «Module level directives»), у `forms-shadcn`
  это было и раньше. Потребитель с App Router импортирует поля из клиентских компонентов.
- ⚠️ `forms-angular` собирается tsup как JIT (`experimentalDecorators`, inline-шаблоны): потребителю нужен
  `@angular/compiler` в рантайме; AOT-пакет (ng-packagr) не делался. Пакет помечен proof-of-concept.

## Конвейер целиком

```
package.json (версия — источник истины)
        │
        ▼
tsup.config.ts (сборка JS-бандла + .d.ts)
        │
        ▼
package.publish.json (шаблон метаданных для npm, БЕЗ версии)
        │
        ▼
scripts/write-publish-package-json.mjs — общий, в корне (мёржит версию из package.json в шаблон)
        │
        ▼
dist/package.json + dist/*.js + dist/*.d.ts → npm publish
```

Таргет `build:npm` (`libs/forms/project.json`) выполняет шаги строго последовательно
(`parallel: false`):

```
tsup
node ../../scripts/write-publish-package-json.mjs
cp README.en.md dist/README.md
cp README.md dist/README.ru.md
cp CHANGELOG.md dist/
cp LICENSE dist/
```

**Зачем два `package.json`.** `libs/forms/package.json` — рабочий файл для монорепо:
`main`/`types` указывают на `src/index.ts` (Nx резолвит библиотеку по исходникам через
`customConditions: ["@letar/source"]`, см. [lib-entry-points.md](/.claude/docs/lib-entry-points.md)),
а `exports` несёт условие `@letar/source` рядом со стандартными `types`/`import`.
`package.publish.json` — отдельный шаблон **только** для npm: `exports` там уже указывает
на скомпилированные `./index.js`/`./index.d.ts` в корне `dist/`, никакого
`@letar/source`-условия и никаких путей внутрь `src/`. Смешивать их в один файл нельзя —
у монорепо и у npm-потребителя разное представление о том, где лежит код.

**Зачем отдельный скрипт вместо голого `cp`.** До 2026-08-09 `dist/package.json` собирался
`cp package.publish.json dist/package.json`, а `package.publish.json` нёс собственное поле
`version`, вручную обновляемое кем-то отдельно от `package.json` библиотеки — оно тихо
отставало (см. инцидент ниже). `write-publish-package-json.mjs` читает `version`
исключительно из `package.json` и мёржит его в шаблон при каждой сборке — рассинхрон
структурно невозможен, потому что `package.publish.json` версии не хранит вовсе.

## Чек-лист: заводишь новый публикуемый пакет или добавляешь ему внутреннюю зависимость

**Новый пакет** — одной командой (библиотека уже существует, см. `new-lib`):

```bash
nx g @letar/generators:npm-publish <lib> [--formsCorePeer] [--keywords=a,b] [--description="..."]
```

Генератор кладёт `tsup.config.ts` (один entry `index`), `tsconfig.publish.json`, `package.publish.json`
(без `version`, `publishConfig` beta, внешние `dependencies`/`peerDependencies` из рабочего
`package.json`), `LICENSE`, таргеты `build:npm`/`publish:npm`, ставит `"type": "module"` и переносит
`@letar/*` из `dependencies` в `devDependencies` (после этого — `bun install --lockfile-only` и
коммит lock). `--formsCorePeer` добавляет `@letar/forms-core` peer `>=0.28.0 <1`. Существующую
публикацию (`tsup.config.ts` уже есть) генератор не перезаписывает. **Руками остаётся:** subpath-entry
в `tsup.config.ts` и `exports` (образец — `libs/forms-core`), `external` для peer-зависимостей,
сверка импортов `src/` с `peerDependencies` (см. ловушку про `upload-validation` выше).

Что генератор делает за тебя, если собирать вручную:

1. `package.json` — рабочий, `main`/`types`/`exports` через `@letar/source` (как у любой библиотеки,
   см. [libs.md](/.claude/rules/libs.md)).
2. `package.publish.json` — шаблон для npm: `exports` на плоские `./index.js` + `./index.d.ts`
   (пара на каждый subpath-entry), `files`, `keywords`, `repository`, `peerDependencies`. **Без `version`.**
3. Скрипт `write-publish-package-json.mjs` **общий**: `scripts/write-publish-package-json.mjs` в корне,
   копий в библиотеках нет. Запускается из `cwd` библиотеки: `node ../../scripts/write-publish-package-json.mjs`;
   корень берёт из `process.cwd()`, без `dist/` падает.
4. `tsup.config.ts` — `entry` под все subpath-экспорты, `dts: true` (или `dts: { resolve: [...] }`),
   `format: ['esm']`, `external` на всё, что потребитель ставит сам.
5. `build:npm` — `tsup → write-publish-package-json.mjs → cp README/CHANGELOG/LICENSE`,
   `parallel: false`; в `inputs` скрипт указан как `{workspaceRoot}/scripts/write-publish-package-json.mjs`.

**Новая внутренняя `@letar/*`-зависимость у уже публикуемого пакета** (например
композиционный слой вроде `forms-core`/`forms-react`, который существует только как
workspace-пакет и не публикуется отдельно):

1. **Кладётся в `devDependencies`, не в `dependencies`.** Это единственная строка, которую
   легко перепутать, и единственная, которая не ломает саму сборку — только установку
   готового пакета (см. инцидент §45 ниже). Причина — как `tsup` строит список `external`
   для отдельного dts-прохода: он берёт `dependencies + peerDependencies` из `package.json`
   (`getProductionDeps`) и помечает всё оттуда внешним **до** того, как отрабатывают
   плагины. Пока внутренний пакет лежит в `dependencies`, dts-резолвер для него просто не
   вызывается — неважно, что настроено дальше.
2. Добавляется в `noExternal` в `tsup.config.ts` — это заставляет JS-бандл инлайнить его
   код целиком, а не оставлять `import` на несуществующий в npm пакет.
3. Добавляется в `dts.resolve` (регэкспом на весь скоуп, `[/^@letar\//]`, или точным именем)
   — это позволяет dts-проходу (`rollup-plugin-dts`) инлайнить типы внутреннего пакета в
   генерируемые `.d.ts`, а не оставлять в них `import type ... from '@letar/forms-core'`.

**`noExternal` и `dts.resolve` решают разные половины одной и той же проблемы и не
подменяют друг друга:** `noExternal` действует только на JS-бандл (рантайм), `dts.resolve`
— только на декларации типов (отдельный проход rollup). Оба нужны одновременно. И оба
бессильны, пока пакет остаётся в `dependencies` — шаг 1 выше первичен по отношению к 2 и 3,
не наоборот.

## Как проверить, что публикация реально работает

«`nx run "@letar/<pkg>:build:npm"` зелёный» — не доказательство. Он подтверждает только
что сборка не упала; ни рантайм-резолв внешним потребителем, ни валидность сгенерированных
`.d.ts` он не проверяет (ровно так прошёл мимо инцидент §45 ниже — сборка была зелёной,
пакет был непригоден к установке).

Рабочий рецепт — собрать пакет, запаковать его как npm его увидит, поставить в проект **вне
монорепо** (свой `node_modules`, без `@letar/source`-условия и без workspace-симлинков) и
прогнать `tsc` на минимальном коде-потребителе:

```bash
nx run "@letar/forms:build:npm" --skip-nx-cache
cd libs/forms/dist
npm pack                          # → letar-forms-<version>.tgz

# в отдельном scratch-проекте вне монорепо (своя package.json, свой node_modules)
npm install /путь/к/letar-forms-<version>.tgz react react-dom @chakra-ui/react ...
```

Минимальный `check.ts` в scratch-проекте, компилируемый `tsc --noEmit`:

```typescript
import { Form } from '@letar/forms'
import { Form as PhoneForm } from '@letar/forms/fields/specialized'

// Позитивный контроль: внешняя peer-зависимость (react) осталась настоящим импортом,
// а не оказалась случайно инлайнена внутрь бандла.
// Позитивный контроль: subpath-экспорт резолвится и типизирован, не `any`.
const valid = <Form.Field.String name="title" label="Название" />

// Негативный контроль: заведомо неверный проп ОБЯЗАН дать TS2322.
// Если tsc молчит — типы не настоящие, где-то по пути всё превратилось в `any`.
const invalid = <Form.Field.String name="title" label={42} />
```

```bash
tsc --noEmit check.tsx
```

Ожидаемый результат: `check.tsx` падает ровно на строке с `label={42}` с `TS2322`, и ни на
одном импорте `@letar/*`. Если `tsc` молчит вообще — типы стали `any` где-то в цепочке
(частый симптом: dts-резолв не сработал, но модуль всё равно скомпилировался как `any` из-за
отсутствующего файла деклараций). Если падает на самих `@letar/*`-импортах — они не
инлайнились в `.d.ts`, ищи внутренний пакет в `dependencies` (см. чек-лист выше).

## Инциденты, из-за которых чек-лист написан именно так

- **2026-08-09, `libs/forms/PLAN_COMPLETED.md` «Фикс рассинхрона версии в build:npm»** —
  `package.publish.json` нёс собственное поле `version` (`1.2.0`), не связанное с реальной
  версией библиотеки (`1.4.8`). Прямая публикация ушла бы на npm с устаревшей версией. Фикс
  — версия убрана из шаблона целиком, `dist/package.json` теперь всегда собирает
  `write-publish-package-json.mjs` из `package.json`.
- **2026-08-10, `PLAN-JOURNAL-1.md` §45, `libs/forms/PLAN_COMPLETED.md` «Фикс публикации типов»** —
  сборка (`build:npm`) была зелёной, но сгенерированные `.d.ts` содержали
  `import ... from '@letar/forms-core/...'` — пакета, которого в npm нет. Причина —
  `@letar/forms-core`/`@letar/forms-react` лежали в `dependencies`, из-за чего `tsup`
  помечал их внешними для dts-прохода ещё до того, как `dts.resolve` успевал сработать.
  Обнаружено не сборкой, а ручной проверкой `npm pack` → установка в чистый проект →
  `tsc --noEmit`. Фикс — оба пакета переехали в `devDependencies`.
- **2026-08-10, `PLAN-JOURNAL-1.md` §44** — смежный, но не идентичный инцидент: тот же переход на
  `@letar/forms-react` сломал typecheck **внутри монорепо** (17 приложений-потребителей без
  полного набора `paths`) — про потребителей монорепо см.
  [lib-entry-points.md](/.claude/docs/lib-entry-points.md#как-это-резолвится-на-уровне-сборки) и
  [libs.md](/.claude/rules/libs.md#подключение-к-приложению). §45 (этот документ) — про
  внешнего npm-потребителя, у которого нет ни `paths`, ни `@letar/source`-условия вообще;
  два разных механизма резолва, две разные проверки, легко перепутать один симптом с другим.

## Ссылки

- [libs/forms/tsup.config.ts](/libs/forms/tsup.config.ts) — комментарии прямо в конфиге
  объясняют `noExternal`/`dts.resolve` тем же текстом, что и здесь.
- [scripts/write-publish-package-json.mjs](/scripts/write-publish-package-json.mjs) — общий скрипт сборки `dist/package.json`
- [libs/generators/README.md § npm-publish](/libs/generators/README.md) — генератор конвейера
- [verification-pitfalls.md](/.claude/docs/verification-pitfalls.md) — общий принцип
  «проверять тем путём, которым ходит настоящий потребитель», из которого следует рецепт
  проверки выше.
- [lib-entry-points.md](/.claude/docs/lib-entry-points.md) — резолв `@letar/*` **внутри**
  монорепо (`paths`, `exports`, теги) — смежная, но отдельная механика от резолва npm-пакета
  внешним потребителем, описанного здесь.

## Изоляция выпуска

Сверь актуальную `origin/main` и проверь рабочий каталог. Если локальная `main` отличается от
`origin/main` или в общем чекауте есть незавершённая работа, создай worktree от `origin/main`. Перенеси только
относящиеся к выпуску коммиты. При конфликте сохрани актуальные правки удалённой ветки и проверь очередь
задач на повторяющиеся ID. Порядок работы с общим чекаутом описан в [правилах Git](/.claude/rules/git.md).

Перед push проверь `git log origin/main..HEAD`, `git diff --name-status origin/main HEAD` и
`git diff --raw origin/main HEAD`.

## Восстановление после сбоя до публикации

1. Открой упавший прогон `publish-npm.yml`. Установи, какой шаг упал и запускался ли job `publish`.
   Сверь наличие точной версии в публичном npm и SHA удалённого тега через
   `git ls-remote origin refs/tags/<тег>`. Локальный тег показывает состояние чекаута.
2. Если выпуск остановился до публикации, исправь причину и проверь новый SHA в CI через dry-run.
   Для переноса уже отправленного тега получи явное согласие владельца на конкретный тег. Команда
   обновляет только указанный тег и проверяет ожидаемый старый SHA на сервере.

   ```text
   git push --force-with-lease=refs/tags/<тег>:<старый-SHA> origin <исправленный-SHA>:refs/tags/<тег>
   ```

3. Если перенос отклонён, не обходи ограничение. Зафиксируй причину и сохрани старый SHA.
   После согласованного переноса повторно сверь `git ls-remote` и дождись нового прогона
   `publish-npm.yml` на исправленном SHA.
