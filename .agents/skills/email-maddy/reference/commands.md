## Быстрые команды

### Проверка статуса

```bash
# Статус контейнера
ssh root@mail.letar.best "docker ps | grep maddy"

# Логи
ssh root@mail.letar.best "docker logs maddy --tail 50"

# Список пользователей
ssh root@mail.letar.best "docker exec maddy maddy creds list"
```

### Управление паролями

```bash
# Изменить пароль пользователя
ssh root@mail.letar.best "docker exec -it maddy maddy creds password noreply@letar.best"

# Создать нового пользователя
ssh root@mail.letar.best "docker exec -it maddy maddy creds create user@letar.best"
```

⚠️ **`creds create` сам по себе не даёт адресу принимать почту** — это только SMTP/IMAP-логин.
Отдельная команда `maddy imap-acct create user@letar.best` заводит хранилище, без которого
доставка на этот адрес падает `501 5.1.1 User does not exist` при формально существующем
`creds list`. Разбор и рецепт проверки round-trip —
[maddy-creds-create-missing-imap-acct.md](/.claude/docs/maddy-creds-create-missing-imap-acct.md).

### Доставка изменённых SMTP-настроек

⛔ `./scripts/sync-env-docker.sh` устарел. Правь зашифрованный файл и коммить — на сервер он
попадёт расшифровкой при деплое:

```bash
sops apps/<app>/.env.docker.enc
git add apps/<app>/.env.docker.enc && git commit -m "chore(<app>): обновить SMTP"
```
