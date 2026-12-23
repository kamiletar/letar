---
name: create-new-electron-app
description: Генерация каркаса Electron-приложения — протокол, ассоциации файлов, грабли платформы
allowed-tools: Bash, Read, Grep, Glob
disable-model-invocation: true
---

> Параметры берутся из запроса пользователя. В Claude Code маркеры `$ARGUMENTS` и `$1`…`$9` подставляются при вызове навыка.

# New Electron App — создание десктопного приложения

Создай новое Electron-приложение (Electron main + Next.js renderer).

**Имя приложения:** $ARGUMENTS

Для веб-приложений эта инструкция не подходит — там `/create-new-app`. Общие грабли платформы —
[.claude/rules/electron.md](/.claude/rules/electron.md), они обязательны к прочтению до первого
коммита.

## Electron-приложения монорепо (что копировать)

| Приложение                 | Чем полезно как образец                                                                                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `poster-microtext-desktop` | минимальный каркас + бизнес-логика: статический экспорт, `file://`, внешний exe                                                  |
| `label-printer-desktop`    | сложное приложение: Prisma/ZenStack, автообновление, аппаратная периферия                                                        |
| `animatrona`               | максимальная сложность: Next standalone-сервер внутри приложения, свои протоколы, БД через sql.js, deep links, e2e на Playwright |

## Шаг 1 — Генерация каркаса

```bash
nx g @letar/generators:electron-app <name>
```

С явными метаданными (`displayName` идёт в заголовок окна, `productName` и ярлыки инсталлятора):

```bash
nx g @letar/generators:electron-app <name> --displayName="Моё приложение" --description="Что делает" --private
```

Генератор раскладывает: `main/` (`background.ts`, `preload.ts`, `ipc/`), `renderer/` (Next.js
`output: 'export'` + Chakra UI v3), `nextron.config.js`, `main/webpack.config.js`,
`electron-builder.yml`, `project.json` (`dev`, `build:win`, `lint`, `typecheck:tsgo`, `format`),
`scripts/dev.js` + `scripts/generate-icons.mjs`, `resources/icon.svg`, `PLAN.md`,
`PLAN_TESTING.md`, `.gitignore`. Версия `electron`/`electron-builder` берётся из корневого
`package.json` и пиннится до точной (диапазон `^x.y.z` electron-builder не умеет).

Не перезаписывает существующее `apps/<name>` — падает с понятной ошибкой. Детали:
[libs/generators/README.md § electron-app](/libs/generators/README.md).

```bash
nx dev <name>              # каркас должен открыться и показать версию Electron
nx typecheck:tsgo <name>
nx lint <name>
```

## Шаг 2 — Решить главное: `file://` или `app://`

Генератор отдаёт renderer через `loadFile()` (`file://`) — самый дешёвый вариант. **Он не
подойдёт, если приложению нужен Web Worker или WASM:** под `file://` origin равен `null`, и
Chromium блокирует и Worker, и `fetch` к соседним файлам. Ловится только на живом запуске — сборка
и типы зелёные.

Задай себе вопрос **до** написания кода:

- [ ] Нужны Worker / WASM / secure context (`crypto.subtle`, Service Worker)? — например
      SubtitlesOctopus для ASS-субтитров, ffmpeg.wasm, любой парсер на WASM
- [ ] Нужно больше одной страницы (вложенные роуты)?

Хотя бы одно «да» → переходи на `app://`: `protocol.registerSchemesAsPrivileged` **до**
`app.whenReady()` + `protocol.handle` после, вместо `loadFile()` — `loadURL('app://bundle/')`.
Заодно снимается хак `assetPrefix: './'` и ограничение «одна страница на корне».

Готовый код, таблица выбора между `file://` / `app://` / localhost-сервером и способ проверить,
что дело именно в origin — [electron-app-protocol.md](/.claude/docs/electron-app-protocol.md).

Третий вариант (Next standalone-сервер внутри приложения, как в `animatrona`) нужен только когда
renderer'у требуются серверные возможности Next.js: API-роуты, server actions, ORM в рантайме.

## Шаг 3 — Открытие файлов

Если приложение открывает файлы, реализуй [ассоциации и single instance lock](references/file-associations.md)
уже в первой версии и проверь двойной щелчок при запущенном приложении.

## Шаг 4 — Грабли, на которых спотыкались все три приложения

Полный список — [.claude/rules/electron.md](/.claude/rules/electron.md) § «Грабли». Минимум, что
нужно знать до первого билда:

- **Статический экспорт + `file://`** — нужен `assetPrefix: './'`, иначе JS не грузится и
  интерактивность мертва при внешне нормальной странице (или сразу `app://`, см. Шаг 2).
- **Native-модули под Bun + electron-builder** — транзитивные зависимости (`sharp` →
  `detect-libc`/`semver`) не резолвятся после упаковки. Предпочитай портативный exe через
  `child_process` вместо npm-пакета с нативным биндингом. Внешние бинарники — в `extraResources`,
  не в `files`.
- **Electron ≥32: `File.path` у drag&drop больше нет** — только `webUtils.getPathForFile(file)`
  через `contextBridge`.
- **Точная версия electron** в `devDependencies` (`"42.6.1"`, не `"^42.6.1"`) и `publish: null` в
  `electron-builder.yml`, если нет provider'а.
- **Вывод сторонних CLI парси с оглядкой на локаль** — на русской Windows проценты приходят как
  `0,00%`, регулярка на `\d+\.\d+%` молча не совпадает.

## Шаг 5 — Проверка

Перед сдачей выполни [проверки с GUI и без него](references/verification.md) и укажи недоступные сценарии.

## Шаг 6 — Дальнейшие шаги

- [ ] Иконка: заменить `resources/icon.svg` → `node scripts/generate-icons.mjs`
- [ ] `PLAN.md` приложения: занести реальные фазы вместо шаблонных
- [ ] `.agents/skills/<name>/SKILL.md` — общий навык воркфлоу по [правилам вызова и синхронизации](/.claude/docs/agent-skills-mirror.md)
- [ ] Приватное приложение → git submodule `kamiletar/letar-private-<name>` (пошагово — в
      `/create-new-app` § «Приватные приложения»; `.gitignore` положить **до** первого `git add`)
- [ ] Обновить `paths:` в [.claude/rules/electron.md](/.claude/rules/electron.md) — добавить
      `apps/<name>/**`, иначе правила платформы не подхватятся в этой папке
- [ ] Сборка: `nx build:win <name>` (в генераторе только Windows-таргет — mac/linux дописывать
      руками по образцу `apps/animatrona/project.json`)
- [ ] Релизы десктопных приложений собираются из монорепо `letar` — отдельного репозитория не
      заводить

⛔ Деплой десктопных приложений через deploy-agent-dev не идёт — это не серверное приложение. Публикация
релиза (GitHub Releases, автообновление) — отдельная задача, образец — `label-printer-desktop`.
