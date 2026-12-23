## Workflow: Добавить новый домен

1. **Обновить конфиг Maddy** — реальный файл в `data/`, не `config/` (тот устарел, см.
   `reference/maddy-config.md`):

   ```bash
   ssh root@mail.letar.best "nano /opt/maddy/data/maddy.conf"
   ```

   Добавить домен в `$(local_domains)` — отдельный DKIM-ключ заводить не нужно, единая директива
   `modify { dkim $(primary_domain) $(local_domains) default }` подпишет письма автоматически.
   Если приложению нужны алиасы/ролевые адреса — сразу добавить записи в `/data/aliases` и
   `/data/sender_map.txt` (паттерн описан в `reference/maddy-config.md`).

2. **Перезапустить Maddy**

   ```bash
   ssh root@mail.letar.best "docker restart maddy"
   ```

3. **Добавить DNS записи**
   - SPF: `v=spf1 a:mail.letar.best ~all`
   - DKIM: `default._domainkey` → публичный ключ
   - DMARC: `v=DMARC1; p=quarantine; rua=mailto:admin@letar.best`

4. **Получить DKIM ключ** (генерируется лениво при первой отправке с нового домена):

   ```bash
   ssh root@mail.letar.best "docker exec maddy cat /data/dkim_keys/<domain>_default.dns"
   ```

5. **Проверить через mail-tester.com**

## Workflow: Изменить SMTP пароль

1. **Обновить на Maddy**

   ```bash
   ssh root@mail.letar.best "docker exec -it maddy maddy creds password noreply@letar.best"
   ```

2. **Обновить локальные .env.docker**
   - `apps/mandala/.env.docker`
   - `apps/dashboard/.env.docker`
   - `apps/kami/.env.docker`
   - и другие...

3. **Доставить на production** — перешифровать каждый затронутый файл и закоммитить:

   ```bash
   sops apps/<app>/.env.docker.enc
   git add apps/*/.env.docker.enc && git commit -m "chore: обновить SMTP-пароль"
   ```

4. **Запросить деплой затронутых приложений** — deploy-request к `deploy-agent-dev`
   (см. [deploy-coordination](/.claude/rules/deploy-coordination.md)).

   ⛔ Не деплой сам по SSH: `deploy-affected.sh` руками запрещён, а расшифровка `.enc`
   и перезапуск контейнеров происходят внутри штатного прогона.
