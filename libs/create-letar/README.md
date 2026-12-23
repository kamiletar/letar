# create-letar

CLI для самостоятельного workspace Nx и Bun. Версия 0.5.6. Требуются Node.js 24 от 24.22.1,
Bun 1.5.0 (также поддерживаются 1.4.4 и 1.4.5) и доступ к npm registry и plugins.dprint.dev. Глобальный Nx не требуется.

Вопросы по установке и работе со стартером можно задать в [чате Letar Family в Telegram](https://t.me/letar_family).

## Создание workspace из npm

```sh
npx create-letar@latest my-app
```

Установщик сразу ставит зависимости. Затем открой созданный каталог, выполни
`bun run dev` и перейди на [localhost:3000](http://localhost:3000).

Для игрового примера выполни `npx create-letar@latest my-games --example games`. Запусти Docker с Compose,
выполни `bun run setup:games` в созданном проекте, затем `bun run dev`. Подробности
запуска и входа есть в README созданного проекта. При подключении к npm CLI
выбирает точную версию плагина, совпадающую с собственной.

Нейтральное приложение получает автономный вход по ссылке или коду из одного письма.
Для проекта Ками укажи `--auth hub`, чтобы подключить Ключницу. Для приложения без аккаунтов
передай `--auth none`. Настройка SQL, SMTP и OIDC — в [README генератора](/libs/nx-starter/README.md#вход-и-аккаунты).

## Диагностика установки

```sh
npx create-letar@latest my-app --doctor
npx create-letar@latest my-games --doctor --example games --json
```

Перед установкой укажи новый путь, после сбоя или для проверки укажи корень проекта.
Диагностика читает файлы и версии инструментов. Она проверяет Node, Bun, Git, а для
игрового профиля ещё Docker Compose и доступность Docker Engine. Для существующего
проекта профиль определяется по `package.json`. Проверяются `bun.lock`, `AGENTS.md`,
`.letar/AGENTS.base.md`, установленный Nx и совпадение версии `@letar/nx` с манифестом.
При проверке локального архива перед установкой передай тот же `--plugin-tarball`.

JSON содержит `schemaVersion: 1`, `cliVersion`, `destination`, `state`, `profile`,
`starterVersion`, `ok`, `checks` и `nextStep`. `state` описывает каталог: `absent`,
`ready`, `incomplete`, `foreign` или `inaccessible`. `ok` учитывает и проверки среды.
Код `0` означает, что блокирующих проблем нет, `2` — в отчёте есть блокирующая проблема,
`1` — ошибка вызова CLI. Отсутствие Git показывается как предупреждение.

## Создание workspace из локальных пакетов

Для проверки локальной сборки собери пакеты из корня Letar и упакуй оба артефакта:

```powershell
nx run-many -t build:npm --projects=create-letar,letar-nx
New-Item -ItemType Directory -Force .claude/artifacts/starter | Out-Null
npm pack ./libs/create-letar/dist --pack-destination .claude/artifacts/starter
npm pack ./libs/nx-starter/dist --pack-destination .claude/artifacts/starter
$artifacts = (Resolve-Path .claude/artifacts/starter).Path
Set-Location $env:TEMP
bunx --package "$artifacts/create-letar-0.5.6.tgz" create-letar my-app --plugin-tarball "$artifacts/letar-nx-0.5.6.tgz"
Set-Location my-app
bun run dev
```

Путь проекта может быть абсолютным или относительным. Родительский каталог должен существовать,
конечный — ещё отсутствовать. Имя каталога задаёт npm scope по умолчанию. Опция `--scope`
принимает другое имя в kebab-case без `@`. Для локального режима tarball пресета сохраняется
в `.letar/packages` и остаётся доступным для повторных установок.

Для пакетной проверки из Letar выполни `nx run create-letar:test:package`.
Для проверки диагностики на внешних workspace выполни `nx run create-letar:test:package --doctor-only`.
Для перехода с неопубликованного baseline задай `$env:LETAR_STARTER_TEST_UPGRADE = '1'`.
Порядок обновления проекта описан в README пакета `@letar/nx`.
Чтобы включить миграцию, seed, авторизацию и проверки доступа на отдельном PostgreSQL,
задай `$env:LETAR_STARTER_TEST_DATABASE = '1'` перед запуском в PowerShell.
Для проверки форм в Chromium установи браузер командой `bun run playwright install chromium`
из Letar и в том же PowerShell дополнительно задай `$env:LETAR_STARTER_TEST_BROWSER = '1'`.
