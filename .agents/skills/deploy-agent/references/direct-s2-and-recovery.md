# Прямой s2 и восстановление прерванного выпуска

Читай при явном разрешении владельца на прямой выпуск без s1, сетевом сбое или незавершённом
rollout. Основание: выпуски MugCup, Studio и сайтов форм 22–23 ноября 2026; коммиты
`f44cbee63`, `963724fd7`, итог `4886d68e1` и задача LT-107. Это проверенный резервный путь,
а не разрешение обходить staging по умолчанию.

## Подключение по IP

В этой сессии s2 отвечал по `185.28.85.195`, DNS через VPN возвращал fake IP `198.18.*`.
Перед использованием сверь актуальный IP с SSH/инфраструктурным конфигом. Сохрани проверку
ключа хоста через известный alias, не отключай StrictHostKeyChecking.

Проверенная команда из Windows PowerShell:

```powershell
& C:/Windows/System32/OpenSSH/ssh.exe -i C:/Users/Kami/.ssh/id_rsa -o BatchMode=yes -o ConnectTimeout=20 -o HostKeyAlias=s2.letar.best deploy@185.28.85.195 'cd /home/deploy/letar && git rev-parse HEAD && git status --short'
```

Windows OpenSSH обязателен по `.claude/rules/deployment.md`. При сетевом сбое сначала повтори
read-only проверку связи. Перед повтором изменяющей команды проверь, не выполнилась ли она.
После двух подряд неудачных проверок связи сообщи конкретную ошибку; не запускай бесконечные
повторы. Следующая команда пользователя на повтор позволяет проверить связь снова.

## Точный checkout и фоновый процесс

До запуска: `git fetch origin main`, проверь состав входящих коммитов, затем
`git merge --ff-only <согласованный-root-SHA>` и нужные gitlinks. Не подставляй latest main,
если заявка содержит более узкий release. Не сбрасывай посторонние untracked/WIP на сервере.
В сессии общий recursive submodule update упирался в доступ к flora-e2e/mugcup-e2e; не скрывай
такой отказ. Для сайтов форм удалось использовать уже проверенный checkout и `--skip-git`:
эти E2E-модули не были зависимостями их сборок. Проверяй это для каждого нового случая.

Проверенный запуск MugCup0.38.1 после сверки HEAD (замени app, версию и уникальный путь лога
для согласованного выпуска; команда не включает seed):

```powershell
& C:/Windows/System32/OpenSSH/ssh.exe -i C:/Users/Kami/.ssh/id_rsa -o BatchMode=yes -o ConnectTimeout=20 -o HostKeyAlias=s2.letar.best deploy@185.28.85.195 'cd /home/deploy/letar && nohup bash -c "SOPS_AGE_KEY_FILE=/home/deploy/.age/letar-key.txt ./deploy-affected.sh --app mugcup --skip-git --use-cache; result=\$?; echo DEPLOY_EXIT=\$result" > /tmp/deploy-mugcup-0381-s2.log 2>&1 < /dev/null & '
```

`\$?` и `\$result` сохраняют вычисление результата внутри фонового bash, а не внешним SSH-shell.
`nohup` с отдельным логом отделяет работу от SSH-соединения. После обрыва сначала читай этот лог,
проверяй удалённые процессы и контейнеры; отсутствие ответа SSH не является финальным exit code.
Не используй прежний лог другой попытки как доказательство текущего результата.

## Nx и отдельный typecheck

При ошибке Node native TypeScript stripping в чужом `playwright.config.ts` проверено:

```bash
NX_PREFER_NODE_STRIP_TYPES=false NX_DAEMON=false nx show project form-docs --json
```

На s2 этот режим устранил ошибку графа; с этими env прошли штатные сборки form-docs и
form-example. Экспортируй их в фоновой оболочке перед скриптом только при соответствующем сбое.

Сверь скрипт в согласованной ревизии. После LT-107 (`419032b01`) блок проверки типов выполняется
и при прямом SSH, и на staging. По завершении проверь `Typecheck passed` для приложения. При
ошибке штатный скрипт останавливает его выпуск. Отдельная команда нужна для старой ревизии с
пропуском проверки или для диагностики сбоя. Результат проверки типов относится к запущенной
сборке, а прохождение staging/E2E подтверждается отдельно.

Для form-example на старой ревизии отдельная проверка остановилась на генерации Prisma без
`DATABASE_URL`. После сверки графа на s2 прошла команда:

```bash
DATABASE_URL=postgresql://localhost:5443/forms_example NX_PREFER_NODE_STRIP_TYPES=false NX_DAEMON=false nx typecheck:tsgo form-example
```

Этот технический URL достаточен для генерации/tsgo, не для миграций, seed или обращения к данным.
Сначала проверь taskgraph: у другой app цели typecheck могут иметь другие побочные эффекты.
Не печатай production env ради диагностики отсутствующей переменной.

## Прокси и незавершённый rollout

Проверь состав контейнеров и compose. На s2 одновременно работали NPM и Traefik;
`detectProxyKind()` выбирал NPM по приоритету. У приложений на Traefik помог опубликованный label:

```yaml
labels:
  letar.rollout: 'true'
  letar.proxy-kind: 'traefik'
```

Штатный скрипт передаёт `--proxy-kind traefik`. Детали:
`.claude/docs/deploy-engine-rollout-proxy-kind-autodetect.md`.

В MugCup0.38.0 обрыв оставил два healthy-контейнера и старый marker. Повтор полной сборки не
устранил два контейнера: engine ожидал один существующий app. Восстановление было ручным:
сначала подтверждены версия и прямой HTTP нового, затем остановлен и удалён именно старый
stateless app; далее выполнен штатный engine с явным прокси:

```bash
bun run libs/deploy-engine/src/cli.ts rollout --app mugcup --deploy-tag 0fcee5430 --proxy-kind traefik
```

Это исторический recovery, а не готовая команда для следующего инцидента. Сначала установи,
какой контейнер старый, какой обслуживает трафик, есть ли активный процесс и какая версия образа.
Не трогай DB, uploads и чужие контейнеры. Если роль контейнеров не установлена, остановись на
диагностике и сообщи блокировку; не удаляй их по номеру или одному признаку healthy.
Marker вручную восстанавливался только после успешного engine и проверки версии/HTTPS;
предпочитай штатную запись скриптом.

## Финальные read-only проверки

- Version: `docker exec <фактический-app-контейнер> node -p 'require("./apps/<app>/package.json").version'`.
- Rollout: exit0, новый healthy, HTTP smoke, старый app удалён, marker равен root SHA.
- HTTPS: `curl --resolve <домен-app>:443:<IP-s2> ... https://<домен-app>/` проверяет
  нужный s2 с правильными Host/SNI и TLS. Не используй `-k`.

В сессии подтверждены HTTP200 публичных страниц и ожидаемые307 закрытых без входа. Это не
проверка физической клавиатуры телефона, настоящего bfcache или авторизованного полного flow.
