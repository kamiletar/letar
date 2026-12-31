---
name: create-new-app
description: Генерация каркаса нового Next.js приложения генератором и чеклист шагов до продакшена
allowed-tools: Bash, Read, Grep, Glob
disable-model-invocation: true
---

> Параметры берутся из запроса пользователя. В Claude Code маркеры `$ARGUMENTS` и `$1`…`$9` подставляются при вызове навыка.

# Создание нового Next.js приложения

Создай новое Next.js приложение со всеми необходимыми настройками.

⚠️ **Electron-приложение (десктопное, не веб)?** Вся эта инструкция — про Next.js веб-приложения.
Для Electron есть отдельный скилл — **`/create-new-electron-app`**: генератор, выбор `app://` против
`file://`, ассоциации файлов, single instance lock, грабли платформы и способы проверки без GUI.
Раздел «Приватные приложения» ниже (submodule) всё равно применим — сначала сгенерируй приложение,
потом заведи submodule.

## Шаг 0 — Выбрать приватность репозитория

Если Ками указал приватность в запросе, используй его выбор. Иначе спроси до запуска генератора:

> Где хранить код нового приложения — в публичном монорепозитории Letar или в отдельном приватном репозитории, подключённом как git submodule?

Дождись ответа. Для публичного приложения создай обычный каталог в `apps/`. Для приватного используй
`--private` при генерации Next.js и затем выполни раздел «Приватные приложения». Этот шаг также применяется
к Electron-приложениям перед запуском их генератора.

## Параметры

- **Имя приложения:** $ARGUMENTS (например: `my-app`)
- **Порт:** по умолчанию — следующий за максимальным занятым 3xxx (генератор сканирует `apps/*/.env`,
  `apps/*/.env.local` и `-p <порт>` в `apps/*/project.json`; 3000 не выдаётся — это дефолт Next.js)

## Шаг 1 — Генерация каркаса

```bash
nx g @letar/generators:new-app <name>
# с явным портом/именем/описанием/приватностью:
nx g @letar/generators:new-app <name> --port=3033 --displayName="Моё приложение" --private
# с ZenStack/Prisma-каркасом (нужна БД с первого дня):
nx g @letar/generators:new-app <name> --withDb
```

Генератор раскладывает весь чистый каркас (Next.js App Router + Chakra UI v3 + MDX): `.env` (PORT),
`README.md`, `tasks/` (очередь задач: `tasks.json`, компас с командой первой задачи), `PLAN_TESTING.md`, `CHANGELOG.md`, `package.json`,
`project.json` (typecheck/typecheck:tsgo/oxlint/lint/format/test), `vitest.config.mts` + `vitest.setup.tsx`,
`next.config.mjs` (MDX + Nx, без `output: 'standalone'` — это добавляется на этапе первого деплоя, см.
ниже), `tsconfig.json`, `eslint.config.mjs`, `src/app/layout.tsx` (Providers + UmamiScript, **без**
импорта `global.css`), `src/app/page.tsx`, `src/app/_components/providers.tsx`,
`src/mdx-components.tsx`, `src/theme/{index.ts,tokens/**,semanticTokens/**}` (placeholder-палитра —
замени под фирменный стиль). Никакого boilerplate, который обычно приходится вычищать руками после
`nx g @nx/next:application` (`global.css`, `.swcrc`, `next.config.js`, `api/hello`) — этого просто нет.

Зарегистрируй префикс по [порядку выдачи номеров](/.claude/docs/tasks-per-file.md#единая-выдача-номеров). Затем выполни команду первой задачи из созданного `tasks/README.md` приложения.

**Не перезаписывает существующие приложения** — если `apps/<name>` уже есть, падает с понятной ошибкой.
Подробности и что генератор делает под капотом: [libs/generators/README.md](/libs/generators/README.md#new-app).

Каркас **осознанно минимален** — без БД, форм, аутентификации, PWA, cookie-баннера. Это отправная точка,
а не копия эталонов ниже.

**`--withDb`** добавляет только ZenStack/Prisma-инфраструктуру (`prisma.config.ts`, `schema.zmodel`-заготовку
без моделей, `zenstack:generate`/`db:*` таргеты) — см.
[libs/generators/README.md § --withDb](/libs/generators/README.md#new-app). Формы и аутентификацию это
не подключает — они отдельные шаги (`.claude/docs/forms.md`, `.claude/docs/auth.md`).

## Эталонные приложения (для более сложных фич)

- **`apps/grandslamcup`** — публичный, Chakra v3 + Prisma/ZenStack + Docker + PWA (Serwist). Смотри
  сюда, когда каркасу от генератора понадобится БД/PWA.
- **`apps/driving-school`** — приватный submodule, расширенный эталон (Better Auth + Organizations,
  мультитенантность, ZenStack access policies, формы, темизация). Смотри сюда для более сложной фичи.

⛔ **`apps/pravda` больше НЕ эталон** — там специфическая логика (документы/законы, MDX-компоненты
Article/Penalty/Quote). Не копируй из неё, если только не делаешь похожий контент-сайт.

## Шаг 2 — Проверить каркас

```bash
nx dev <name>              # проверь, что страница открывается
nx typecheck:tsgo <name>
nx lint <name>
nx test <name>
```

## Приватные приложения

Флаг `--private` добавляет локальный `.gitignore` и подсказки. Репозиторий подключи отдельно.
Сверь [правила Git](/.claude/rules/git.md) и [границы репозиториев](/.claude/docs/repo-structure.md).

1. Проверь приватность `kamiletar/letar-private-<name>`, локальный `.gitignore` и отсутствие
   файлов каркаса в индексе родителя. Инициализируй Git внутри каркаса, проверь origin.
2. Добавь только проверенные файлы поимённо. Проверь staged diff на секреты и артефакты.
   После разрешённого push убедись, что SHA доступен в приватном origin.
3. Из корня подключи уже существующий репозиторий через
   `git submodule add git@github.com:kamiletar/letar-private-<name>.git apps/<name>`.
   Сохрани рабочий каталог. Проверь `.gitmodules` и режим `160000` в индексе.
   Не скрывай submodule через корневой `.gitignore`.

## Подключение приложения

- До запуска проверь [персональные данные, Dashboard, БД, бэкапы и учёт времени](references/integration.md).
- В корне Letar создай `.agents/skills/<name>/SKILL.md` для каждого приложения, включая приватные
  подмодули. Укажи имя, область применения и ссылку на [старт сессии](/.claude/docs/project-session.md).
  Приватные инструкции храни внутри `apps/<name>/`. В корневом навыке укажи путь к ним и когда их читать.
- [Синхронизируй зеркало](/.claude/docs/agent-skills-mirror.md). Из корня Letar проверь наличие
  `.agents/skills/<name>/SKILL.md` и `.claude/skills/<name>/SKILL.md` и совпадение поля `name`
  с именем приложения в обоих файлах. Одного навыка внутри приложения недостаточно для вызова из корня.
- Перед выпуском проверь standalone, Dockerfile, compose, начальную миграцию при наличии БД,
  секреты и [E2E](/.claude/docs/e2e-testing.md). Для OIDC сверь redirect URI с фактическим стендом.
  Если стенд недоступен, отметь непроверенный гейт. К прежнему s1 не подключайся.
- Сверь [действующий маршрут](/.claude/docs/deployment.md) и используй
  [чеклист первого деплоя](/.agents/skills/infra-deploy/SKILL.md).
