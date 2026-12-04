# Функции подключаются к release.sh и выполняются под той же блокировкой релиза.
postgres_image='postgres:17-alpine@sha256:ff4ccc02b97e0ebb6b328ef9ff92522f95586f83be6801896b615088defc8ad2'
database_state="$base/.database-state"
database_env="$base/.env.database"
database_mode="$base/.database-mode"
database_compose="$base/postgres.compose.yaml"
database_backups="$base/backups"
postgres_env="$base/.env.postgres"
postgres_init="$base/init-postgres.sh"

guard_database() {
  for item in "$database_state" "$database_state.new" "$database_mode" "$database_env" "$database_env.new" \
    "$database_compose" "$database_compose.new" "$database_backups" \
    "$postgres_env" "$postgres_env.new" "$postgres_init" "$postgres_init.new"; do
    [[ ! -L "$item" ]] || fail 'Служебное состояние PostgreSQL содержит символическую ссылку.'
  done
  if [ -f "$database_mode" ]; then
    [ "$(cat "$database_mode")" = "$database" ] ||
      fail 'Расположение PostgreSQL изменилось. Нужен отдельный перенос данных.'
  elif [ "$database" != none ] && [ "$active" != '-' ]; then
    fail 'У проекта уже есть выпуск без управляемых миграций. Настрой отдельное окружение.'
  fi
}

prepare_database() {
  if [ "$database" = postgres-compose ]; then
    if [ ! -f "$database_env" ]; then
      if docker_local volume inspect "${project}_pgdata" >/dev/null 2>&1; then
        fail 'Найден volume PostgreSQL без настроек доступа. Восстанови файл .env.database.'
      fi
      local password admin_password
      password=$(od -An -v -N32 -tx1 /dev/urandom | tr -d ' \n')
      admin_password=$(od -An -v -N32 -tx1 /dev/urandom | tr -d ' \n')
      printf 'POSTGRES_PASSWORD=%s\nLETAR_POSTGRES_PASSWORD=%s\n' "$admin_password" "$password" >"$postgres_env.new"
      mv -fT -- "$postgres_env.new" "$postgres_env"
      printf 'DATABASE_URL=postgresql://letar:%s@postgres:5432/letar\n' "$password" >"$database_env.new"
      mv -fT -- "$database_env.new" "$database_env"
    fi
    [[ -f "$postgres_env" && "$(stat -c '%u:%a' "$postgres_env")" = "$(id -u):600" ]] ||
      fail 'Подготовь приватный файл .env.postgres с правами 0600.'
    if [ ! -f "$postgres_init" ]; then
      cat >"$postgres_init.new" <<'INIT'
psql -X --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 <<'SQL'
\getenv letar_password LETAR_POSTGRES_PASSWORD
CREATE ROLE letar LOGIN PASSWORD :'letar_password';
CREATE DATABASE letar OWNER letar;
SQL
INIT
      # Init выполняется от пользователя postgres внутри контейнера через подключённый файл.
      mv -fT -- "$postgres_init.new" "$postgres_init"
      chmod 0444 "$postgres_init"
    fi
  fi
  [[ -f "$database_env" && "$(stat -c '%u:%a' "$database_env")" = "$(id -u):600" ]] ||
    fail 'Подготовь приватный файл .env.database с правами 0600 в рабочей области VPS.'
  if [ "$database" = postgres-external ]; then
    [ "$(wc -l <"$database_env")" = 1 ] && grep -q '^DATABASE_URL=postgresql://' "$database_env" ||
      fail 'Для внешней БД .env.database должен содержать одну строку DATABASE_URL=postgresql://…'
  fi
  if [ ! -f "$database_mode" ]; then
    printf '%s\n' "$database" >"$database_mode"
  fi
  local env_path
  # Удвоенный знак доллара экранирует подстановку Compose, одинарные кавычки — путь YAML.
  env_path=${database_env//\$/\$\$}
  env_path=${env_path//\'/\'\'}
  {
    printf "services:\n  app:\n    env_file:\n      - path: '%s'\n        format: raw\n" "$env_path"
    if [ "$database" = postgres-compose ]; then
      local init_path postgres_path
      postgres_path=${env_path%.env.database}.env.postgres
      init_path=${env_path%.env.database}init-postgres.sh
      cat <<YAML
  postgres:
    image: $postgres_image
    restart: unless-stopped
    env_file:
      - path: '$postgres_path'
        format: raw
    volumes:
      - pgdata:/var/lib/postgresql/data
      - type: bind
        source: '$init_path'
        target: /docker-entrypoint-initdb.d/10-letar.sh
        read_only: true
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "letar", "-d", "letar"]
      interval: 2s
      timeout: 3s
      retries: 20
volumes:
  pgdata:
YAML
    fi
  } >"$database_compose.new"
  mv -fT -- "$database_compose.new" "$database_compose"
  if [ "$database" = postgres-compose ]; then
    # Пароль администратора PostgreSQL получает только сервис БД.
    compose "$1" up -d --wait --wait-timeout 60 postgres >&2 ||
      fail 'PostgreSQL в Compose не запустился.'
  else
    docker_local image inspect "$postgres_image" >/dev/null 2>&1 ||
      docker_local pull "$postgres_image" >&2
  fi
}

postgres_client() {
  docker_local run --rm -i --network "${project}_default" --env-file "$database_env" --entrypoint sh "$postgres_image" -ec '
    export PGCONNECT_TIMEOUT=8
    tool=$1
    shift
    if [ "$tool" = pg_restore ]; then exec pg_restore "$@"; fi
    exec "$tool" --dbname="$DATABASE_URL" "$@"
  ' -- "$@"
}

read_database_state() {
  db_phase=unconfigured db_release=- db_previous=- db_target=- db_digest=-
  if [ -f "$database_state" ]; then
    IFS=$'\t' read -r db_phase db_release db_previous db_target db_digest <"$database_state" ||
      fail 'Повреждено состояние PostgreSQL.'
  fi
}

write_database_state() {
  printf '%s\t%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" "$5" >"$database_state.new"
  mv -fT -- "$database_state.new" "$database_state"
}

database_supports() {
  [ "$database" = none ] && return 0
  read_database_state
  [ "$db_phase" = migrated ] && { [ "$db_release" = "$1" ] || [ "$db_previous" = "$1" ]; }
}

database_target() {
  local release=$1 probe database_oid version actual_name endpoint
  endpoint=$(compose "$release" run --rm --no-deps -T --entrypoint node app -e '
    const url = new URL(process.env.DATABASE_URL)
    const parameters = [...url.searchParams.keys()]
    if (url.protocol !== "postgresql:" || !url.hostname || !url.username || url.hash ||
      new Set(parameters).size !== parameters.length ||
      parameters.some(key => !["sslmode", "sslrootcert", "channel_binding"].includes(key))) process.exit(1)
    if (process.argv[1] === "postgres-external" && process.argv[2] === "production" &&
      url.searchParams.get("sslmode") !== "verify-full") process.exit(1)
    const {createHash} = require("node:crypto")
    console.log(createHash("sha256").update(url.hostname + ":" + (url.port || "5432")).digest("hex"))
  ' "$database" "$environment" 2>/dev/null) ||
    fail 'Проверь формат DSN PostgreSQL. Для внешней production БД требуется sslmode=verify-full.'
  valid_id "$endpoint" || fail 'Не удалось определить целевой сервер PostgreSQL.'
  probe=$(postgres_client psql -XAt -w -F $'\t' -v ON_ERROR_STOP=1 -c \
    "SELECT current_setting('server_version_num'), current_database(), oid FROM pg_database WHERE datname=current_database()" 2>/dev/null) ||
    fail 'Проверка соединения PostgreSQL не прошла. Проверь DSN и доступ с VPS.'
  IFS=$'\t' read -r version actual_name database_oid <<<"$probe"
  [[ "$version" =~ ^17[0-9]{4}$ && "$actual_name" = "$database_name" && "$database_oid" =~ ^[0-9]+$ ]] ||
    fail 'Релиз ожидает PostgreSQL 17 и имя БД из профиля.'
  printf '%s:%s:%s:%s\n' "$database" "$database_name" "$database_oid" "$endpoint"
}

migrate_database() {
  local next=$1 allowed_previous=$2 target filename staged receipt
  read_database_state
  [ "$db_phase" != migrating ] ||
    fail 'Предыдущая миграция прервана. Проверь схему и резервную копию перед повторным выпуском.'
  [ "$active" = '-' ] || [ "$active" = "$allowed_previous" ] || [ "$active" = "$next" ] ||
    fail 'Укажи ID активного релиза в --schema-compatible после проверки совместимости миграции.'
  prepare_database "$next"
  target=$(database_target "$next") || exit 1
  [ "$db_target" = '-' ] || [ "$db_target" = "$target" ] ||
    fail 'Изменилась целевая база. Выполни перенос отдельно.'
  if database_supports "$next"; then return; fi
  [ "$active" != "$next" ] || fail 'Текущая схема не привязана к активному релизу.'
  mkdir -p -- "$database_backups"
  filename="$database_backups/$next-$(date -u +%Y%m%dT%H%M%SZ).dump"
  staged=$(mktemp "$database_backups/.dump-XXXXXXXX")
  if ! postgres_client pg_dump -w --format=custom >"$staged" 2>/dev/null ||
    ! postgres_client pg_restore --file=/dev/null <"$staged" >/dev/null 2>&1; then
    rm -f -- "$staged"
    fail 'Резервная копия PostgreSQL не прошла проверку. Миграция не запускалась.'
  fi
  receipt=$(sha256sum "$staged")
  receipt=${receipt%% *}
  mv -nT -- "$staged" "$filename"
  [ ! -e "$staged" ] || fail 'Бэкап с таким именем уже сохранён. Повтори выпуск.'
  (set -o noclobber; printf '%s  %s\n' "$receipt" "${filename##*/}" >"$filename.sha256") ||
    fail 'Не удалось сохранить контрольную сумму. Миграция не запускалась.'
  write_database_state migrating "$next" "$active" "$target" "$receipt"
  compose "$next" run --rm --no-deps -T --entrypoint node app /app/deploy/migrate.mjs >/dev/null 2>&1 ||
    fail 'Миграция PostgreSQL завершилась ошибкой. Сохранилась проверенная копия до миграции.'
  write_database_state migrated "$next" "$active" "$target" "$receipt"
}
