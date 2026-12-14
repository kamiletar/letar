# Приёмка стартера Letar

Открывай этот справочник при изменении мастера VPS, при проверке архивов `@letar/nx` и
`create-letar` или при репетиции передачи приложения. Проверенные сценарии и исходные ограничения
зафиксированы в [LT-137](/tasks/done/2026-12/LT-137-starter-one-command-preview.md),
[LT-102](/tasks/done/2026-12/LT-102-starter-first-release.md) и [архитектуре стартера](/.claude/docs/starter-architecture.md).

## Обязательные шаги

- Собери оба архива одной версии через `node scripts/npm-release-preflight.mjs --project nx-starter --skip-registry`
  и `node scripts/npm-release-preflight.mjs --project create-letar --skip-registry`. Подай именно
  эти файлы в проверки. Сверь SHA-256 с отчётом и запиши точные версии. Для проверки публичной
  установки нужны опубликованные пакеты. Порядок первого выпуска описан в
  [руководстве по npm](/.claude/docs/npm-publish-from-monorepo.md#первый-выпуск-стартера).
- Для SSH используй одноразовый стенд Ubuntu 24.04 amd64 с синтетическими данными. После добавления
  комплекта `bun run nx g @letar/nx:deploy --project=web` первый `bun run deploy` принимает хост и
  пользователя, по умолчанию использует порт 22 и SSH-агент и открывает закрытое превью без БД.
  Дополнительные параметры позволяют изменить ID проекта, способ входа и режим БД.
- Проверь отмену в трёх точках. Отказ сохранить профиль оставляет его отсутствующим. Отказ
  готовить VPS сохраняет удалённый хост без изменений. Отказ выпустить ревизию сохраняет ранее
  активный релиз. Повторный запуск использует сохранённый профиль. Для production явно выбери
  профиль. Выпуск без терминала требует явного профиля и ID плана `--confirm`. Готовый профиль
  редактируется через `bun run deploy:init`.
- Прогони два проекта из этих архивов. Проверь HTTP 200 по обоим SSH-туннелям. Выпуск первого
  сохраняет SHA, маршрут и данные второго. Для передачи проверь чистый клон, восстановление
  PostgreSQL и медиа, вход существующей учёткой, повторный выпуск, откат и возврат рабочей версии
  после неудачного healthcheck.

## Запуск проверок

На Linux x86_64 с Docker, OpenSSH и `script` из util-linux передай абсолютные пути в
`LETAR_STARTER_NX_ARCHIVE` и `LETAR_STARTER_CLI_ARCHIVE`, отдельный каталог отчёта в
`LETAR_STARTER_TEST_REPORT_DIR` и выполни:

```bash
bun run nx run create-letar:test:handoff --output-style=stream
```

Для того же сценария в CI используй `full_handoff: true` в
[starter-ci.yml](/.github/workflows/starter-ci.yml). В `handoff.jsonl` проверь отпечатки архивов,
количество команд и непустых ответов до HTTP 200. HTTPS на стенде использует домены `.test`
и локальный CA. Публичный DNS и сертификат проверяются на соответствующем окружении.

### Полная пакетная проверка на Windows

Запусти Docker Desktop в режиме Linux containers и установи Chromium
(`bun run playwright install --only-shell chromium`). Из корня Letar передай абсолютные пути к
двум проверяемым архивам, свежий каталог отчёта и три флага в PowerShell:

```powershell
$env:LETAR_STARTER_NX_ARCHIVE = (Resolve-Path '<архив @letar/nx>').Path
$env:LETAR_STARTER_CLI_ARCHIVE = (Resolve-Path '<архив create-letar>').Path
$reportPath = Join-Path '.claude/artifacts' "starter-win-full-$(New-Guid)"
$env:LETAR_STARTER_TEST_REPORT_DIR = (New-Item -ItemType Directory -Path $reportPath).FullName
$env:LETAR_STARTER_TEST_DATABASE = '1'
$env:LETAR_STARTER_TEST_UPGRADE = '1'
$env:LETAR_STARTER_TEST_BROWSER = '1'
bun run nx run create-letar:test:package --output-style=stream
```

Если построение графа исходного Letar задерживает запуск пакетного скрипта, проверь, что
`libs/nx-starter/dist/package.json` существует и соответствует версии архивов. При необходимости
собери пакет через `node libs/nx-starter/scripts/build.mjs`. С теми же переменными запусти
`node libs/create-letar/scripts/test-package.mjs`. Скрипт использует `dist` для подготовки
фикстуры обновления. Этот путь проверен в [LT-174](/tasks/done/2026-12/LT-174-starter-windows-full-package.md).

Проверь код выхода 0 и последнюю строку `Все включённые проверки пройдены` в `progress.log`.
Сверь отдельный HTTP 200 нейтрального проекта, сохранность строк PostgreSQL и журнала миграций
при обновлении, регистрацию, редактирование игр и изоляцию учётных записей в Chromium, HTTP 200
игрового проекта для `start` и `dev`. В текущей матрице CI на Windows запускается smoke архивов
и HTTP. Для утверждения о полном прогоне Windows нужны результаты всех трёх флагов.

## Типичные ошибки и подводные камни

- Временный npm-реестр миграций раздаёт архив только `@letar/nx`. Загрузка `nx@latest` через него
  остановила проверку provenance. В [test-upgrade.mjs](/libs/create-letar/scripts/test-upgrade.mjs)
  `NX_MIGRATE_USE_LOCAL=true` передаётся дочерним процессам теста, чтобы использовать Nx из
  lockfile. Проверки происхождения публичных пакетов остаются частью релизного процесса.
- На Windows создание учебного проекта упало с `EPERM` на временном каталоге. В
  [cli.ts](/libs/create-letar/src/cli.ts) ограничены повторы переноса и удаления временных
  файлов. Повтори проверку свежего архива в пустом каталоге и сверяй исходную ошибку.
- В Nx 24.0.6 сообщение `was not connected to within 30 seconds` означает сбой подключения
  родительского процесса к именованному каналу воркера во время построения графа. При разборе
  сбоя финализации запусти в сохранённом workspace `bun run nx g @letar/nx:upgrade-finalize --dry-run`
  с `NX_DAEMON=false`, `NX_VERBOSE_LOGGING=true` и `NX_ISOLATE_PLUGINS=true`. Повтори с
  `NX_ISOLATE_PLUGINS=false`. В [LT-174](/tasks/done/2026-12/LT-174-starter-windows-full-package.md)
  первый запуск показал тайм-ауты `package-json` и `project-json`, второй дошёл до ожидаемого
  требования `--checks-passed`. Если оба запуска дошли до этого требования, зафиксируй, что
  тайм-аут в повторной проверке не проявился. [Пакетный скрипт](/libs/create-letar/scripts/test-package.mjs)
  сам задаёт `NX_ISOLATE_PLUGINS=false` дочерним командам на Windows. При сбое HTTP после запуска
  Next.js проверь последнюю сетевую ошибку и код процесса в логе пакетного скрипта.
- В прогоне 0.3.1 дополнительный локальный Linux `bun run dev` в Docker Desktop завершился
  до HTTP 200. Сквозной VPS-прогон подтвердил HTTP для собранных образов. Проверку Linux `dev`
  повтори на чистом Linux при приёмке публичной установки.
