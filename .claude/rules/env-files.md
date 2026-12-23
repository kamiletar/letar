# Переменные окружения

В отслеживаемом `.env` допускается только PORT. Локальные секреты — в `.env.local`.
Для production источник истины — `.env.docker.enc` (SOPS). Не коммить открытые значения.
`ALLOW_DEV_SESSION` и `DEV_SESSION_TOKEN` разрешены только для staging, никогда в production.
Проверяй целевое окружение явно, `NODE_ENV` не отличает staging от production.

До изменения прочитай [порядок SOPS и передачи переменных в Compose](/.claude/docs/secret-manager.md).
Для точечной правки используй `scripts/sops-env-set.sh`. Проверь окружение сервиса,
а для `NEXT_PUBLIC_*` также наличие значения до сборки. Не используй `/sync-env`.
