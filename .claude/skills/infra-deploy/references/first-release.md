# Проверки первого выпуска

Читай перед первым запуском приложения в production, при диагностике образа Next.js standalone и при проверке содержимого публичных страниц после выпуска.

## Перед запуском

Подтверди домен и сервер. Сверь production Compose и регистрацию приложения по имени сервиса, порту и маршруту HTTPS. Для stateless-сайта `starter-docs` использованы маршрутизатор Traefik и сеть `kami-network` на s2.

На проверенной ревизии штатный `deploy-affected.sh` требует `apps/<app>/.env.docker`. Для приложения без секретов подготовь на сервере отсутствующий файл из шаблона опубликованной ревизии. У `starter-docs` шаблон `.env.docker.example` содержит только `NODE_ENV=production`. Существующий файл сохрани. Для конфигурации с секретами используй штатное управление секретами.

## Production-образ

После `nx build <app>` собери образ из `apps/<app>/Dockerfile.production`. Запусти его в изоляции с production entrypoint и опубликованным только на loopback портом. Выполни healthcheck из Compose и проверь связанные ресурсы.

Проверенные команды для `starter-docs` из корня монорепо. Базовый образ `letar-node-runtime:24` должен быть доступен локально.

```powershell
$env:NODE_ENV = 'production'
nx build starter-docs
docker build -f apps/starter-docs/Dockerfile.production -t starter-docs:local-first-release .
docker run --rm -d --name starter-docs-first-release-check -p '127.0.0.1::3130' starter-docs:local-first-release
docker port starter-docs-first-release-check 3130/tcp
```

После готовности контейнера выполни `docker exec starter-docs-first-release-check wget -q --spider http://127.0.0.1:3130/docs/quickstart`. По выданному порту проверь обе страницы и CSS. После проверки останови этот локальный контейнер командой `docker stop starter-docs-first-release-check`.

## Первый запуск сервиса

До запуска сверь маркер выпуска и состояние контейнеров. Для `starter-docs` применена обычная ветка штатного скрипта с последующим ожиданием healthcheck. Для приложения с `letar.rollout` отдельно проверь путь первого запуска на его ревизии. Случай «Меры» описан ниже.

## Приёмка по HTTPS

После успешного завершения деплоя сверь SHA, образ и состояние контейнера. Проверяй страницы по публичному HTTPS со стандартной проверкой сертификата. Для `starter-docs` нужны два ответа HTTP 200 и две точные команды:

| Маршрут              | Команда в HTML                                   |
| -------------------- | ------------------------------------------------ |
| `/docs/quickstart`   | `npx create-letar@next my-app`                   |
| `/docs/game-example` | `npx create-letar@next my-games --example games` |

### Типичные ошибки и подводные камни

- **`MODULE_NOT_FOUND` после успешной сборки.** Проверь отсутствующий файл в `.next/standalone` и в образе. Для `@swc/helpers/esm/_interop_require_default.js` в «Мере» помог узкий `outputFileTracingIncludes`, приведённый ниже. Для другого пакета сначала установи точный недостающий путь. После исправления собери новый образ и повтори запуск. [Диагностика standalone-трассировки](/.claude/docs/nextjs-standalone-tracing.md).
- **Build успешен, команды на странице прежние.** Проверь production entrypoint и точные команды в HTML. HTTP 200 и статус healthy подтверждают доступность, а новые команды подтверждаются отдельно.
- **Локальный prerender падает на `/_global-error` с ошибкой `useContext`.** Если Next.js одновременно предупреждает о нестандартном `NODE_ENV`, повтори локальную сборку с `NODE_ENV=production`. Это исправило сборку `starter-docs` в проверенной среде.
- **Rollout пустого сервиса.** Обычный rollout ожидает ровно один существующий контейнер приложения. Уточни у координатора состояние маркера выпуска и результат `docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps --all --quiet app`. Пустота означает отсутствие контейнеров только при коде выхода 0. Если маркера и контейнеров нет, согласуй с координатором штатный путь первичного запуска. При одном работающем контейнере используется обычный rollout. Если команда проверки упала, есть противоречие с маркером или найдено несколько контейнеров, сначала выясни состояние.

Фрагмент из конфигурации «Меры» для пропущенного модуля SWC:

```js
outputFileTracingIncludes: {
  '/**/*': ['../../node_modules/.bun/@swc+helpers*/node_modules/@swc/helpers/**/*'],
},
```

При первом выпуске «Меры» условие отсутствия маркера и контейнеров проверялось в `deploy-affected.sh`. Затем штатный скрипт выполнял команду ниже. Маркер обновлялся только после успешного запуска. Конкретная ветка привязана к `mera`. Для других приложений проверь обработку первого запуска в согласованной ревизии. Общий механизм ведётся в LT-138.

```bash
DEPLOY_TAG="$GIT_SHORT_SHA_ROLLOUT" docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" \
  up -d --wait --wait-timeout 180 app
```

Проверенный пример — `git show 3cd55e44d -- deploy-affected.sh`. Этот выпуск прошёл напрямую на s2 по разрешению владельца. Staging и E2E на s1 не выполнялись.
