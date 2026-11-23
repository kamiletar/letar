# @letar/nx

Переносимая основа стартера, Nx-проект `letar-nx`, версия `0.1.0`.
Пакет пока не опубликован. На этапе LT-103 готовы конфиги и сборка npm-артефакта.
Коллекции генераторов и миграций пусты: new-lib — LT-104, new-app — LT-105,
preset/CLI — LT-094, обновления — LT-100. Команда создания workspace пока недоступна.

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
`@letar/nx/compatibility.json` фиксирует exact baseline tooling; поле `tooling-only`
не обещает проверку приложения, БД или миграций.

ESLint 10, TypeScript 6, Vitest 5, Nx 24 и Node 24 — поддерживаемые линии.
Vitest — optional peer: runtime остальных конфигов его не импортирует.
Каждому инструменту нужны собственные зависимости в пользовательском package.json.
Конфиги не запускают БД и не требуют инфраструктуры Letar.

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
Внешняя проверка устанавливает tarball в `os.tmpdir()`, запускает все четыре инструмента
через локальный Nx и сохраняет временный workspace для диагностики. Источники Letar ему не нужны.
Публикация и Linux smoke относятся к следующим этапам; данный target ничего не публикует.

Архитектурный контракт: `.claude/docs/starter-architecture.md` в исходном репозитории Letar.
