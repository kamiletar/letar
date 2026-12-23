---
paths:
  - "libs/**/*"
---

# Правила для библиотек

> Правило грузится при чтении файлов `libs/**/*` — здесь императив и механизм. Разборы
> инцидентов и полные замеры — в связанных доках `.claude/docs/`, ссылки стоят по месту.

⚡ **Не создавай библиотеку руками** — используй `nx g @letar/generators:new-lib <name>`, он
раскладывает всю структуру ниже (включая `tsconfig.spec.json`, обязательный для vitest 4 + vite
8 oxc) и уже сверен с актуальными `libs/format-utils`/`libs/validation-utils`. Ручной процесс
ниже — для справки/понимания, что генератор делает под капотом.

## Структура библиотеки

```
libs/my-lib/
├── src/
│   ├── index.ts          # Главный экспорт
│   └── lib/
│       ├── feature.ts    # Реализация
│       └── feature.spec.ts
├── package.json          # @letar/my-lib
├── project.json          # Nx конфигурация
├── tsconfig.json         # composite: true
├── tsconfig.lib.json
└── README.md             # Документация API
```

## package.json

```json
{
  "name": "@letar/my-lib",
  "version": "0.1.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts"
}
```

## Подключение к приложению

📍 **Это единственное место, где процедура описана полностью.** README библиотек дают
одну фразу «что обязательно» и ссылаются сюда —
не копируй туда подробности.

**Обязательное — одно:** библиотека должна быть в реальных `dependencies` приложения
(`workspace:*`), не только в `nx.implicitDependencies`. Причина — симлинк в
`node_modules/@letar/<lib>` под изолированным линковщиком bun: его создаёт **только**
`bun install` по записи в `dependencies`, `implicitDependencies` для bun невидим. Без симлинка
падает резолв мимо `tsconfig.paths` — `typecheck:tsgo` и vitest через sibling-spec (см.
[vitest-unlinked-workspace-lib-imports](/.claude/docs/vitest-unlinked-workspace-lib-imports.md)).

⚠️ **`nx affected` не является причиной держать `dependencies`/`implicitDependencies` в
актуальном состоянии.** Плагин `@nx/js` строит рёбра графа source-based инференсом (парсит
TS-импорты по всему воркспейсу независимо от package.json) — 10/10 эмпирических проверок
показали, что приложение было затронуто и без единой записи о библиотеке. Полный замер и что он
не покрывает (динамический `import()`, реэкспорт через баррель) —
[nx-affected-source-based-inference](/.claude/docs/nx-affected-source-based-inference.md).

**Резолв самого импорта `@letar/*` от настроек приложения не зависит.** Он держится на
`customConditions: ["@letar/source"]` в корневом `tsconfig.base.json` + `exports` с этим условием
в `libs/<name>/package.json` (генератор `new-lib` их проставляет). Поэтому `dashboard` импортирует
`@letar/forms` и `@letar/chakra-provider`, не имея для них ни одной записи в `paths`.

⚠️ **Оговорка неверна для библиотеки, у которой ни один потребитель никогда не держал её в
настоящих `dependencies`** — `customConditions` резолвит `exports`, но чтобы до них дойти,
резолверу сначала физически нужен симлинк `node_modules/@letar/<lib>`, а его создаёт только
`bun install` по записи в `dependencies`. Прецедент — `@letar/demo-protection` (aboi, domwellbes,
form-example, 2026-08-31…09-01): библиотека была заведена только через `implicitDependencies`,
`typecheck:tsgo` падал `TS2307`. Фикс — добавить пакет в реальные `dependencies` потребителя +
`bun install` из корня.

**`paths` и `references` в `tsconfig.json` приложения — вспомогательные, не обязательные.**
`paths` нужны только там, где симлинка в `node_modules` нет (подключение только через
`implicitDependencies`) — отдельной строкой на каждый подпуть, см. раздел ниже. `references`
**собирает** только `tsc --build`, а его ни одно приложение в `apps/` не запускает — рассинхрон
`paths` ↔ `references` не дефект и выравнивания «ради симметрии» не требует.

⛔ **`nx sync` этого не чинит** — `@nx/js:typescript-sync` отключён в `nx.json`
(`sync.disabledTaskSyncGenerators`), а `nx sync`/`nx sync:check` не вызываются ни в CI, ни в
git-хуках. `references` правятся руками либо не правятся вовсе. Детали и замер 2026-08-04 —
[Окружение](/.claude/docs/environment.md#разработка-shared-библиотек).

### ⚠️ `references` в `tsconfig.json` приложения — источник трёх классов typecheck-багов

«`references` не используются приложениями» верно только для сборки (`tsc --build`). Обычный
`tsc --noEmit`/`tsgo --noEmit` их **читает** — ради редиректа исходника библиотеки на её
скомпилированный `.d.ts` или на solution-конфиг. Отсюда три отдельных, но однокоренных класса
поломок:

- **tsgo редиректит на устаревший/несуществующий `.d.ts`** библиотеки с локальным `dist/`, либо
  `tsc` редиректит на solution-конфиг, который сам ссылается на несобираемый `out-tsc/spec/` —
  оба варианта, симптомы (`TS2305`, `TS6305`, `TS7006` каскадом) и фикс («убрать `references` +
  `rootDir` из `apps/<app>/tsconfig.json`») — [tsgo-tsc-stale-project-reference-redirect](/.claude/docs/tsgo-tsc-stale-project-reference-redirect.md).
- **Тот же фикс на приложении, унаследовавшем `outDir`/`rootDir` из общего пресета** (а не
  задающем их напрямую) даёт три дополнительных побочных эффекта (`TS6059`, `TS6307`, взрыв
  ошибок в `*.spec.tsx` библиотек) — [tsconfig-preset-rootdir-outdir-cascade](/.claude/docs/tsconfig-preset-rootdir-outdir-cascade.md).
- **`vitest.setup.ts` вне графа `references`** валит все тесты библиотеки разом
  (`[TSCONFIG_ERROR] Tsconfig not found`) тем же механизмом резолва по графу, не по glob —
  чек-лист из двух условий и три конкретные причины —
  [vitest-setup-file-tsconfig-graph-gap](/.claude/docs/vitest-setup-file-tsconfig-graph-gap.md).

✅ Библиотеки, заведённые генератором `new-lib`, всем трём классам не подвержены — шаблоны уже
настроены корректно. Ловушка актуальна для библиотек, заведённых руками или до появления этих
шаблонов; образец правильной настройки — `libs/forms` или `libs/admin-ui`.

## Существующие библиотеки

Проверяй актуальный список через `nx show projects`, зависимости и публичные экспорты
по `libs/<имя>/package.json`. Перед созданием пакета проверь уже доступные точки входа.

## Несколько точек входа (`./server`, `./client`)

Библиотека может нести код под разные рантаймы: React-компоненты в `.` и Node-only код в
`./server` (образцы — `@letar/auth`, `@letar/pin-auth`, `@letar/image-upload`).

- Серверный код — только в `src/server/`, клиентский — в `src/client/` или `src/lib/`.
  На этом соглашении держатся правила `no-restricted-imports` в корневом `eslint.config.mjs`:
  они не пускают React/Chakra в `src/server/` и `@letar/*/server` — в клиентский код.
- Тег `type:*` в `project.json` описывает **точку входа по умолчанию** (`.`), а не всю
  библиотеку. `@nx/enforce-module-boundaries` подпути не различает вообще — для него
  `@letar/x` и `@letar/x/server` один узел графа.
- Каждый подпуть прописывается отдельной строкой в `paths` приложения-потребителя.

### ⚠️ Потребителю нужны `paths` и на **транзитивные** `@letar/*`, и на **все** их подпути

Приложение компилирует не `.d.ts` библиотеки, а её **исходники** (через `customConditions`).
Значит любой `@letar/*`-импорт, встречающийся внутри этих исходников, обязан резолвиться у
потребителя — даже если сам потребитель этот пакет не упоминает.

⚠️ **Неполный набор подпутей — мина замедленного действия.** Пока библиотека не импортировала
недостающий подпуть — всё зелёное; первое же использование кладёт всех потребителей разом.
Прецедент — Фаза 7.3 `@letar/forms` (2026-08-09): 17 приложений держали 9 подпутей
`@letar/forms-core` из 15, первое же использование `/uikit`, `/i18n`, `/address` дало каскад
`TS2307`/`TS2322`. Прописывай **полный** набор из `exports` библиотеки, а не только нужный
сегодня.

**Сторож на этот класс ловушки — `scripts/check-lib-subpath-paths.mjs`.** Сравнивает `exports`
каждой `libs/*/package.json` с `compilerOptions.paths` **обоих** типов потребителей —
`apps/*/tsconfig.json` и `libs/*/tsconfig.json`/`tsconfig.lib.json`/`tsconfig.spec.json`
(библиотеки тоже потребляют подпути друг друга): если потребитель прописал хоть один подпуть
библиотеки, скрипт требует у него **все** подпути из её `exports`. Библиотека не считается
потребителем самой себя. Запуск:

```bash
node scripts/check-lib-subpath-paths.mjs
```

Exit 0 — расхождений нет, exit 1 — печатает список неполных потребителей. Чинить —
`scripts/add-lib-tsconfig-path.mjs` или руками по списку из вывода. Зарегистрирован в общем
раннере `bun scripts/check-all.mjs` как `lib-subpath-paths` (group `tsconfig`) — но покрытие
раннера **неполное** на приватных submodule (CI их не выкачивает), для точной проверки гони
скрипт локально.

⛔ `paths` в `tsconfig.base.json` эту работу не сократят: `paths` наследуемого конфига
**перекрываются** целиком, а не мержатся — приложение со своим блоком `paths` базовый просто не
увидит.

Два побочных момента того же перехода:

- **Симлинк в `node_modules` создаёт `bun install`**, и лежит он в `<пакете>/node_modules/@letar/`,
  а не в корневом (корневого `node_modules/@letar` в этом репо нет вовсе). Добавил
  workspace-зависимость в `package.json` библиотеки — запусти `bun install`, иначе потребители
  без своих `paths` (например `dashboard`) не отрезолвят пакет.
- **Приложения на «смешанной модели» `include`** (`../../libs/X/src/**/*.ts` вместо `references`)
  требуют ещё и glob на новую библиотеку — иначе `TS6307 File is not listed within the file
  list`. Таких в репо два: `animatrona`, `label-printer-desktop`.

Подробнее (включая ловушку с `files`-глобами в ESLint 10):
[lib-entry-points.md](/.claude/docs/lib-entry-points.md).

## Правила

- Каждая библиотека должна иметь README.md с API документацией
- Используй `composite: true` в tsconfig.json
- Экспортируй всё через `src/index.ts`
- ⛔ Не полагайся на `nx sync` — в этом репо он отключён и references не обновит (см.
  «Подключение к приложению» выше)
