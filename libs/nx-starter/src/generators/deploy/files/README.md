# Docker и Compose

Для сборки нужны Docker с BuildKit и Compose 2.24 или новее. Выполни команды из корня workspace.

```sh
docker build -f deploy/Dockerfile -t <APP_PROJECT>:local .
docker compose --env-file deploy/.env.example -f deploy/compose.yaml config --quiet
docker compose --env-file deploy/.env.example -f deploy/compose.yaml up -d --wait
docker compose --env-file deploy/.env.example -f deploy/compose.yaml port app 3000
```

Открой показанный адрес с путём `<HEALTH_PATH>`. Ответ `{"status":"ok"}` подтверждает, что сервер приложения отвечает.
Для остановки вызови Compose с теми же параметрами и командой `down`.

Для постоянного окружения скопируй `deploy/.env.example` в отдельный файл настроек и передавай его через `--env-file`.
Укажи уникальный `COMPOSE_PROJECT_NAME`, тег готового образа в `LETAR_IMAGE` и порт в `LETAR_PORT`.
Значение `0` выделяет свободный loopback-порт автоматически. Для VPS нужны образ и файлы Compose. Исходники нужны на машине сборки.

Секреты приложения передавай в `deploy/.env.runtime` на машине запуска. Сохраняй этот файл вне Git.
`NEXT_PUBLIC_*` встраиваются в браузерный JavaScript при сборке. Если проекту нужен такой параметр, добавь явный
`ARG` для конкретного публичного значения в этап `build` и передай его через `docker build --build-arg`.
Добавь собственные каталоги данных, выгрузок и другие локальные артефакты приложения в `.dockerignore` перед сборкой.

Проверка здоровья относится к HTTP-серверу. Настройку базы данных, DNS и HTTPS выполняют отдельно.

## Профиль VPS

Запусти `bun run deploy:init` и введи SSH host, пользователя и параметры проекта. По умолчанию выбран
профиль `preview`, порт SSH 22, SSH-агент, доступ через туннель и запуск без базы.
Для другого окружения передай `--profile production`. Мастер покажет параметры перед сохранением.

```sh
bun run deploy:plan
bun run deploy:plan --profile production --json
```

Для автоматизации передай `--from /путь/к/profile.json` в `deploy:plan` или
`--from /путь/к/profile.json --yes` в `deploy:init`. Обе команды работают без подключения к VPS.
Режим `file` сохраняет путь к существующему ключу. Сами ключи и пароли остаются в OpenSSH.
Параметры подключения к БД и секреты приложения входят в runtime env на целевой стороне.

## Проверка и подготовка VPS

На Ubuntu 24.04 amd64 сначала запусти проверку по SSH.

```sh
bun run deploy:plan --remote
bun run deploy:bootstrap
bun run deploy:plan --remote --json
```

При первом подключении сверь отпечаток ключа хоста из панели провайдера с тем, который показывает OpenSSH.
Для автоматизации сперва настрой доверие к хосту и ключ SSH. Удалённый план вернёт JSON и код 2,
если сервер ещё требует подготовки. `--listen-port` проверяет конкретный loopback-порт, значение
`0` по умолчанию позволяет Docker выбрать свободный порт.

Подготовка использует текущего SSH-пользователя, создаёт его отдельную рабочую область и запрашивает
подтверждение перед изменениями. Если отсутствуют Docker и Compose, она устанавливает их через официальный
apt-репозиторий. Для установки нужны root или работающий `sudo -n`; на подготовленном сервере достаточно
доступа к Docker. Bootstrap сохраняет SSH, прокси и правила firewall пользователя. Docker Engine
управляет своими сетевыми правилами. При нестандартной установке попроси администратора подготовить
Docker вручную и повтори проверку.

[Установка Docker Engine на Ubuntu](https://docs.docker.com/engine/install/ubuntu/) ·
[Проверка ключей хоста в OpenSSH](https://man.openbsd.org/ssh_config#StrictHostKeyChecking)

## Выпуск и откат

Для приложения без базы данных запусти `bun run deploy` из терминала. Он предложит профиль, если его
ещё нет, проверит VPS и при необходимости отдельно спросит о подготовке сервера. После локальной сборки
сверь ревизию, образ и план, затем подтверди передачу.

```sh
bun run deploy
bun run deploy:status --json
bun run deploy:rollback
```

Для production укажи `--profile production` и используй чистый коммит Git. Интерактивный режим просит
подтверждение ревизии. Для автоматизации получи ID плана через `deploy:apply --dry-run` и передай его
следующему вызову как `--confirm`. Для планов и релизов этого окружения передавай один и тот же профиль
и при необходимости одинаковый `--listen-port`.

Образ собирается локально. VPS получает архив по SSH и сверяет его SHA-256, состав слоёв и конфигурацию образа.
Откат возвращает предыдущую проверенную версию. При переключении возможен короткий перезапуск.
Адрес из `deploy:status` доступен на VPS через loopback. Публичный домен и HTTPS подготавливаются отдельно.
Для runtime env используй файл `.env.runtime` в рабочей области VPS, которую показывает `deploy:plan --remote`.

[Next.js standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) ·
[Имена проектов Compose](https://docs.docker.com/compose/how-tos/project-name/)
