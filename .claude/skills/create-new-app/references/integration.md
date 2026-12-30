## Дальнейшие шаги (не автоматизированы генератором)

Сгенерированный каркас — это только Шаг 1 из полного пути приложения до продакшена. Дальше — ручные шаги,
намеренно не входящие в генератор (слишком специфичны/рискованны для автоматизации):

### Персональные данные (если приложение собирает ПД)

Если приложение собирает любые персональные данные пользователей (имя, email, телефон, адрес и т.д.) — **обязательно** изучи и выполни чеклист:

→ **[Персональные данные, Cookie-согласия и РКН](/.claude/docs/personal-data.md)**

Ключевые блокеры до публичного запуска:

- Сервер **в России** (ст. 18 ч. 5 ФЗ-152)
- Страница `/privacy` с политикой ПДн
- Cookie-баннер с opt-in + кнопка «Настройки cookie» в футере
- Чекбоксы согласия **не предотмечены** во всех формах сбора ПД
- Подача уведомления в РКН через pd.rkn.gov.ru (нужен аккаунт Госуслуг с ИП/ЮЛ)

### Регистрация в инфраструктуре Dashboard

При добавлении приложения на production, обязательно зарегистрируй его во всех местах (см. [deployment.md](/.claude/docs/deployment.md)):

1. Сверь активную конфигурацию s2 в `libs/infra-config/src/index.ts` и регистрацию в Dashboard.
2. `apps/<name>/.env.docker` → создать с `DOMAIN=<domain>`
3. `apps/<name>/.env.docker.enc` → зашифровать и **закоммитить**:
   `sops --encrypt --output apps/<name>/.env.docker.enc apps/<name>/.env.docker`

⛔ В `scripts/sync-env-docker.sh` / `pull-env-docker.sh` приложение добавлять **не нужно** —
скрипты устарели с переходом на SOPS. Секреты доставляет деплой, расшифровывая `.enc`
(см. [secret-manager.md](/.claude/docs/secret-manager.md)).

Для доступа к PostgreSQL используй навык `mcp-postgres-setup` и сервер `letar-db`.

### Настройка бэкапов (если есть БД или uploads)

⚠️ **Без этого шага данные НЕ бэкапятся!** Чек-лист — [deployment.md § Бэкапы](/.claude/docs/deployment.md#бэкапы).

**Если приложение с PostgreSQL:**

1. `apps/dashboard-agent/src/lib/database.ts` → `APP_CONFIG` — добавить конфиг БД
2. `apps/dashboard-agent/src/lib/server-config.ts` → `SERVER_APPS` — маппинг на сервер
3. `apps/dashboard-agent/docker-compose.*.yml` — маунт `.env.docker` как секрет
4. `.claude/docs/backup-architecture.md` — добавить в таблицу
5. Передать запрос на выпуск dashboard-agent через deploy-agent-dev

**Если приложение с uploads:**

- Обязательно bind mount `./uploads:/app/apps/<name>/uploads` в docker-compose (не anonymous volume!)

### Учёт времени для клиентских проектов (если приложение делается для клиента студии)

Если приложение — коммерческий заказ клиента студии (не внутренний/личный проект), заведи его в
studio, чтобы почасовая работа могла попасть в тайм-трекер:

1. Создай `Project` в studio (`/owner/projects`, или через клиента в `/owner/clients`) с
   `billingMode: HOURLY`, если оплата почасовая.
2. Проставь `Project.repoSlug = "<name>"` — по этому полю MCP-тул `time_start`/`time_switch`
   резолвит проект, без него `time_*` (сервер `letar`, `libs/studio-time-mcp`) не сможет писать время по этому приложению.
3. В корне Letar добавь раздел «Учёт времени» в `.agents/skills/<name>/SKILL.md`.
   Для приватного проекта укажи в разделе путь к локальным правилам учёта времени.
