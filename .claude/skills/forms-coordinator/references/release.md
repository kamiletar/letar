# Выпуск и приёмка форм

## Обязательно до изменений

Зафиксируй в FM пакет, версию, исходную серию, базу, приложения и границы согласования. Проверь отдельно разрешения на bun install, bun.lock, push ветки, тег с автоматической публикацией npm, latest, каждый деплой и изменения Trusted Publisher. Одно явное согласование может покрывать несколько пунктов. Учитывай уже данные разрешения в пределах этого выпуска. Для проверки статуса достаточно чтения.

## Изоляция

По умолчанию при смешанной main используй отдельный worktree от свежего origin/main по правилам рабочего пространства. Проверь список коммитов и пути до переноса. При посторонних изменениях выбери только согласованные патчи. Не отправляй общую main и не заменяй каталоги целиком.

Контрольный пример FM-060 из корня Letar. Это исторические SHA, для нового выпуска подставь его границы.

```powershell
git log --oneline "2c591d402^..7ec0a73a3"
git diff --name-status 76a6c3a62 34b78f892
git diff --exit-code 7ec0a73a3 34b78f892 -- libs/forms/src apps/form-docs/src apps/form-example/src apps/form-docs-e2e apps/form-example-e2e
git diff --exit-code 76a6c3a62 34b78f892 -- apps/form-docs/docker-compose.production.yml apps/form-example/docker-compose.production.yml
git diff 76a6c3a62 34b78f892 -- bun.lock
```

Оба exit-code должны дать 0. На 207 путях выпуска сохранили Traefik из базы, в lock изменились три версии. У field-signature.tsx различался исходный импорт React. При конфликте сравни обе стороны и проверь итоговый файл относительно целевой серии.

Проверь версии и CHANGELOG, порядок пакетов в scripts/data/npm-published-packages.json, формат только выбранных Nx-проектов, lint, типы, тесты, сборки и `bun scripts/check-npm-package-integrity.mjs --build --only=forms` для @letar/forms. Отметь непроверенные приватные модули. При изменении origin/main повтори сверку базы. После разрешённого push сверь удалённый SHA и поставь согласованный тег на него по .claude/docs/npm-publish-from-monorepo.md. Тег запускает publish-npm.yml с OIDC и next.

## Проверка до latest

Сверь headSha и успешное завершение publish-npm.yml для нужного тега. Пример для forms-v3.1.3 в новом пустом каталоге вне workspace с отдельными папками actions и npm. Сначала создай их, затем выполняй из родительского каталога.

```powershell
gh run view 49229690942 --repo kamiletar/letar --json headSha,conclusion,workflowName
gh run download 49229690942 --repo kamiletar/letar --name npm-release --dir actions
npm pack --ignore-scripts @letar/forms@3.1.3 --pack-destination npm
$ci = (Get-FileHash actions/letar-forms-3.1.3.tgz -Algorithm SHA512).Hash
$registry = (Get-FileHash npm/letar-forms-3.1.3.tgz -Algorithm SHA512).Hash
if (!$ci -or !$registry -or $ci -ne $registry) { throw 'Архивы не подтверждены' }
npm view @letar/forms@3.1.3 dist.attestations --json
npm dist-tag ls @letar/forms
```

Проверь provenance именно этой версии, репозиторий, workflow и исходный SHA. У FM-060 запись Sigstore 4391250816. В чистом npm-проекте установи точную версию из реестра с peer-зависимостями из README, проверь `npm ls --all`, `npm audit signatures`, импорт FormI18nProvider и Form.Field.DateTimePicker. Общая статистика подписей не доказывает происхождение конкретного пакета. При несовпадении останови продвижение. Только после проверки и согласования выполни `npm dist-tag add @letar/forms@3.1.3 latest` для соответствующей версии, повтори `npm dist-tag ls @letar/forms`.

## Если npm вернул E404

Проверь имя и существование пакета, отсутствие целевой версии, репозиторий kamiletar/letar, файл publish-npm.yml и environment. Если версия уже есть, сначала сверь архив и provenance. Для нового имени следуй процедуре первого выпуска FM-053, проверь latest и next сразу. npm выставил обе метки четырём адаптерам, первые архивы были без provenance.

Для существующих forms-react и forms-query в b42626a4c правильные связи отображались, но публикация отклонялась. После проверки параметров и отдельного разрешения пересоздали только две затронутые связи с прежними параметрами и повторили Actions на исходных тегах. Проверь результат по правилам выше.

## Два сайта

Передай deploy-agent-dev отдельные целевые заявки с приложением, версией, полным SHA, окружением и объёмом разрешения. Сверь фактический SHA и healthy каждого контейнера по ответу исполнителя. Проверь HTTPS, RU/EN и sitemap на https://forms.letar.best и basic, all-fields на https://forms-example.letar.best. Для FM-060 на 34b78f892 работали form-docs 0.6.49 и form-example 0.1.39. Оба таймаута sourcemaps записаны в LT-080. Общий CI отменён, staging E2E не запускался.

Запроси у forms-dev JSON Playwright по трём браузерам. Проверь expected, unexpected, skipped, flaky и ошибки запуска. Укажи изменения тестовой среды.

- Firefox передавал Host localhost публичному серверу. В изолированной копии прокси использовали `page.request.get(origin + url.pathname + url.search, { maxRedirects: 0 })` с проверкой TLS и route.fulfill. Локальный адрес страницы сохранили.
- Для регистрации разбери тело запроса с учётом gzip. Допустим только одиночный session на проверенном адресе GlitchTip без тестовых значений, включая URL-кодированные. Любой иной POST или непонятное тело считай провалом. Не отключай проверку отправок целиком.
- После повторов получили 132 и 96 успешных проверок. Репозиторные тесты не меняли. Для нового выпуска определи ожидаемое количество по его набору тестов.
