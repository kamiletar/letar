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

[Next.js standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) ·
[Имена проектов Compose](https://docs.docker.com/compose/how-tos/project-name/)
