#!/bin/bash
set -e

# Universal deployment script for Nx monorepo
# Deploys all affected applications or a specific app

# Change to script directory (workspace root) - important for nsenter/nohup context
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Если скрипт запущен от root (SSH под root руками) — переключаемся на deploy.
# Это предотвращает создание файлов с владельцем root в src/generated/, .nx/,
# которые потом ломают следующий деплой под deploy ('EACCES: permission denied').
# Отключить можно через DEPLOY_AS_ROOT=1 (например для отладки).
if [ "$(id -u)" = "0" ] && [ "${DEPLOY_AS_ROOT:-0}" != "1" ] && id deploy >/dev/null 2>&1; then
  echo "⚠️  Запущено от root — переключаюсь на пользователя deploy."
  echo "    (для запуска от root установи DEPLOY_AS_ROOT=1)"
  exec sudo -u deploy -H -- bash "$0" "$@"
fi

# SOPS-ключ для расшифровки .env.docker.enc. Дефолт на стандартный путь
# (server-provision.md). Критично для запуска через nsenter из dashboard-agent:
# там root → `exec sudo -u deploy`, а sudo по умолчанию СБРАСЫВАЕТ окружение, теряя
# SOPS_AGE_KEY_FILE, проброшенный спавном в deploy.ts. Этот дефолт выставляется уже
# в контексте deploy (после re-exec) и работает при любом способе запуска — без
# правки sudoers/--preserve-env. Явно заданное значение (SSH-запуск руками) сохраняется.
export SOPS_AGE_KEY_FILE="${SOPS_AGE_KEY_FILE:-/home/deploy/.age/letar-key.txt}"

# Ensure PATH includes common binary locations
# This is needed when running via nsenter from Docker container (HOME may not be set)
_HOME="${HOME:-/root}"
export PATH="$_HOME/.bun/bin:$_HOME/.local/bin:/root/.bun/bin:/root/.local/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
# Отключаем nx daemon — крашит plugin workers на серверах (isolated-plugin fork bug)
export NX_DAEMON=false

# Load bashrc for full environment (needed when running via nohup from container)
if [ -f "/root/.bashrc" ]; then
  # shellcheck source=/dev/null
  source /root/.bashrc 2>/dev/null || true
fi

# Load nvm if available (required for Node.js)
# Use explicit /root path for nsenter compatibility (HOME may not be set)
export NVM_DIR="${HOME:-/root}/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck source=/dev/null
  source "$NVM_DIR/nvm.sh"
elif [ -s "/root/.nvm/nvm.sh" ]; then
  # Fallback to /root/.nvm if HOME-based path doesn't work
  export NVM_DIR="/root/.nvm"
  # shellcheck source=/dev/null
  source "$NVM_DIR/nvm.sh"
fi

# Ensure PATH includes all necessary locations AFTER loading nvm/bashrc
# This ensures nx, bun, and node are available
export PATH="$SCRIPT_DIR/node_modules/.bin:/root/.bun/bin:/root/.nvm/versions/node/$(ls /root/.nvm/versions/node 2>/dev/null | tail -1)/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

# Unset NODE_ENV if inherited from container - it causes build issues
# Next.js will set NODE_ENV=production during build automatically
unset NODE_ENV

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Машинный маркер прогресса деплоя (PLAN-INFRA.md §38) — отдельная строка, парсится
# dashboard-agent'ом (appendOutput → DeployStatus.phases[]). Формат: ::phase:<name>:<start|ok|fail>
phase_marker() {
  echo "::phase:$1:$2"
}

# Расшифровка SOPS-файла если есть .enc версия
# Использует SOPS_AGE_KEY_FILE или SOPS_AGE_KEY для расшифровки
decrypt_sops_env() {
  local app_dir=$1
  local enc_file="${app_dir}/${ENV_FILE_NAME}.enc"
  local plain_file="${app_dir}/${ENV_FILE_NAME}"

  if [ "${2:-}" = mugcup ] && [ "$SERVER_NAME" = s2 ] && [ "$STAGING" = false ]; then
    decrypt_mugcup_s2_web_env "$enc_file" "$plain_file"
    return $?
  fi

  if [ ! -f "$enc_file" ]; then
    return 0
  fi

  if [ -z "${SOPS_AGE_KEY_FILE:-}" ] && [ -z "${SOPS_AGE_KEY:-}" ]; then
    echo -e "${RED}❌ Найден зашифрованный файл ${enc_file}, но SOPS_AGE_KEY_FILE не задан${NC}"
    echo -e "${YELLOW}   Установи: export SOPS_AGE_KEY_FILE=/home/deploy/.age/letar-key.txt${NC}"
    return 1
  fi

  # Авто-определение формата: JSON-файлы начинаются с '{', остальные — dotenv
  local first_char
  first_char=$(head -c1 "$enc_file")
  local sops_type_flags=""
  if [ "$first_char" != "{" ]; then
    sops_type_flags="--input-type dotenv --output-type dotenv"
  fi

  echo -e "${YELLOW}🔓 Расшифровываю ${enc_file}...${NC}"
  # shellcheck disable=SC2086
  if sops --decrypt $sops_type_flags "$enc_file" > "$plain_file"; then
    chmod 600 "$plain_file"
    echo -e "${GREEN}✅ Расшифровано в ${plain_file}${NC}"
  else
    echo -e "${RED}❌ Не удалось расшифровать ${enc_file}${NC}"
    return 1
  fi
}

# Пилот Стихи.ру получает веб-настройки из отдельного серверного SOPS-файла.
decrypt_mugcup_s2_web_env() (
  local enc_file=$1 plain_file=$2
  local prepare=/home/deploy/mugcup-stihi/prepare-web-env.sh
  local scratch

  if [ ! -x "$prepare" ] || [ ! -r "$enc_file" ]; then
    echo "❌ MugCup на s2: отсутствует помощник наложения web.env.enc или базовый dotenv."
    return 1
  fi

  umask 077
  scratch="$(mktemp -d)" || return 1
  trap 'rm -rf -- "$scratch"' EXIT
  if ! "$prepare" "$enc_file" > "$scratch/merged.enc" ||
     ! sops decrypt --input-type dotenv --output-type dotenv "$scratch/merged.enc" > "$scratch/merged.env"; then
    echo "❌ MugCup на s2: не удалось подготовить веб-окружение Стихи.ру."
    return 1
  fi

  # Сохраняем inode существующего dotenv для читателей bind mount на s2.
  if [ -e "$plain_file" ]; then
    chmod 600 "$plain_file" || return 1
  fi
  cat "$scratch/merged.env" > "$plain_file" || return 1
  echo "✅ MugCup на s2: подгружено веб-окружение Стихи.ру."
)

# Токен для загрузки sourcemaps в GlitchTip (PLAN-INFRA-4.md §70 п.6) — org-wide, не привязан к
# приложению (apps/api_tokens/models.py: доступ по членству в организации, не по проекту), поэтому
# один секрет в infra/glitchtip/.env.docker.enc на все приложения. Кэшируется в переменной, чтобы
# не расшифровывать повторно на каждое приложение в цикле AFFECTED_APPS.
GLITCHTIP_SOURCEMAPS_AUTH_TOKEN=""
decrypt_glitchtip_sourcemaps_token() {
  if [ -n "$GLITCHTIP_SOURCEMAPS_AUTH_TOKEN" ]; then
    return 0
  fi
  local enc_file="$WORKSPACE_ROOT/infra/glitchtip/.env.docker.enc"
  if [ ! -f "$enc_file" ] || [ -z "${SOPS_AGE_KEY_FILE:-}" ]; then
    return 1
  fi
  GLITCHTIP_SOURCEMAPS_AUTH_TOKEN=$(sops --decrypt "$enc_file" 2>/dev/null \
    | grep '^GLITCHTIP_SOURCEMAPS_AUTH_TOKEN=' | cut -d= -f2-)
  [ -n "$GLITCHTIP_SOURCEMAPS_AUTH_TOKEN" ]
}

# Удаляет .js.map из .next/static, если их не удалось (или нельзя) выгрузить в GlitchTip.
# ⚠️ Без этого карты уезжают в образ и отдаются сайтом публично (`/_next/static/**/*.js.map`,
# 200 с исходниками): скрипт glitchtip-upload-sourcemaps.mjs чистит их только после УСПЕШНОЙ
# загрузки. Найдено 2026-09-18 на domwellbes при недоступном GlitchTip.
strip_public_sourcemaps() {
  local removed
  removed=$(find "$APP_DIR/.next/static" -name '*.js.map' -print -delete 2>/dev/null | wc -l)
  echo -e "${YELLOW}🧹 Удалено .js.map из .next/static (не должны попасть в образ): ${removed}${NC}"
}

# Configuration
BASE_BRANCH="main"
WORKSPACE_ROOT=$(pwd)
LAST_DEPLOY_DIR="$WORKSPACE_ROOT/.last-deploy"

# Server-specific app configuration
# s1.letar.best — staging + e2e-раннер + registry (с 2026-09-19; до этого роль называлась `s3`,
# прежний s1 выведен 2026-06-20). Staging-приложения (через --staging, S1_APPS для них не
# действует) + отдельные production-инстансы, у которых порт конфликтует с s2 (напр.
# dashboard-agent, см. PLAN-INFRA.md §66 п.2). Пусто = разрешить любое explicit --app.
S1_APPS=""
# s2.letar.best apps
S2_APPS="dashboard dashboard-agent driving-school auth-hub archetest time form-docs form-example grandslamcup aira-web mandala kami blog pravda umami animatrona-landing animatrona-tracker kami-key-the-landing letar-landing starter-docs dsperevod aboi svoichuzhie aprel8008 studio domwellbes mugcup mera notebook greenway"

# Detect current server. Приоритет — явная переменная DEPLOY_SERVER_NAME (для серверов, где
# hostname -f не совпадает с *.letar.best — у старого s3 это был hostname хостинг-провайдера,
# см. PLAN-INFRA.md §81). hostname -f остаётся фолбэком для остальных. Настоящий s3 (хранилище)
# деплой приложений не обслуживает — case для него нет, сработает ветка «unknown».
if [ -n "$DEPLOY_SERVER_NAME" ]; then
  CURRENT_HOST="$DEPLOY_SERVER_NAME"
else
  CURRENT_HOST=$(hostname -f 2>/dev/null || hostname)
fi
case "$CURRENT_HOST" in
  *s1.letar.best*|s1|server1)
    SERVER_APPS="$S1_APPS"
    SERVER_NAME="s1"
    ;;
  *s2.letar.best*|s2|server2)
    SERVER_APPS="$S2_APPS"
    SERVER_NAME="s2"
    ;;
  *)
    # Unknown server - allow all apps (for local testing)
    SERVER_APPS=""
    SERVER_NAME="unknown"
    ;;
esac

# Сохраняем исходные аргументы до parse-цикла (он их shift-ает) — нужны для self-re-exec.
ORIGINAL_ARGS=("$@")

# Parse arguments
SPECIFIC_APP=""
SKIP_GIT=false
DRY_RUN=false
# Nx-кэш включён по умолчанию. Раньше здесь стояло true с пометкой «избегаем ошибок
# "File exists"» — та ошибка была следствием файлов с владельцем root в .nx/, и её закрыл
# re-exec под пользователя deploy (см. верх скрипта). Цена выключенного кэша измерена
# 2026-08-28: шаг «Rebuilding libs/*/dist declarations» — это typecheck ВСЕХ 67 библиотек
# монорепо, и без кэша он занимает ~15 минут на каждом деплое любого приложения (замер: 5 либ
# = 2м06с на s3). С кэшем неизменные либы дают cache hit за секунды, а изменённая
# пересчитывается вместе с зависимыми. Вернуть прежнее поведение: --skip-cache.
SKIP_NX_CACHE=false
CLEAN_INSTALL=false
STAGING=false  # Деплой на staging окружение (docker-compose.staging.yml + .env.staging)
RUN_SEED=false  # Запустить nx db:seed после деплоя
# Дополнительные аргументы сида (--seed-arg, можно повторять). Белый список — здесь же, независимо
# от dashboard-agent и deploy-mcp: скрипт запускают ещё и руками по SSH. Сид получает их после `--`.
SEED_ARGS=()
# PLAN-INFRA-6.md §157: production-сборка на s1, релиз на s2. Флаг ставит dashboard-agent на s1
# для production-деплоя приложений из BUILD_ON_S1_APPS (libs/infra-config); руками — только при
# отладке. Без флага скрипт ведёт себя ровно как раньше (сборка и запуск на одной машине).
REMOTE_RELEASE=false
TARGET_SHA=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --app)
      SPECIFIC_APP="$2"
      shift 2
      ;;
    --remote-release)
      REMOTE_RELEASE=true
      shift
      ;;
    --target-sha)
      if [[ ! "${2:-}" =~ ^[a-f0-9]{40}$ ]]; then
        echo -e "${RED}❌ --target-sha требует полного SHA коммита${NC}"
        exit 1
      fi
      TARGET_SHA="$2"
      shift 2
      ;;
    --skip-git)
      SKIP_GIT=true
      shift
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --use-cache)
      SKIP_NX_CACHE=false
      shift
      ;;
    --skip-cache|--no-cache)
      SKIP_NX_CACHE=true
      shift
      ;;
    --clean)
      CLEAN_INSTALL=true
      shift
      ;;
    --staging)
      STAGING=true
      shift
      ;;
    --seed)
      RUN_SEED=true
      shift
      ;;
    --seed-arg)
      case "${2:-}" in
        --sync-texts|--dry-run)
          SEED_ARGS+=("$2")
          shift 2
          ;;
        *)
          echo -e "${RED}--seed-arg: допустимы только --sync-texts и --dry-run (получено: '${2:-}')${NC}"
          exit 1
          ;;
      esac
      ;;
    --help)
      echo "Usage: ./deploy-affected.sh [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --app APP_NAME    Deploy only specific app (e.g., driving-school)"
      echo "  --skip-git        Skip git pull"
      echo "  --use-cache       Use Nx cache (disabled by default to avoid cache bugs)"
      echo "  --skip-cache      Skip Nx cache (default, for backwards compatibility)"
      echo "  --clean           Clean reinstall node_modules (fixes stale dependencies)"
      echo "  --staging         Deploy to staging (docker-compose.staging.yml + .env.staging)"
      echo "  --seed            Run nx db:seed after successful deploy"
      echo "  --seed-arg ARG    Extra arg for db:seed (repeatable): --sync-texts | --dry-run (needs --seed)"
      echo "  --remote-release  (s1) Собрать образ здесь, запушить в registry, релиз выполнить на s2 (§157)"
      echo "  --target-sha SHA   Остановиться, если после git pull HEAD отличается от ревизии Deploy MCP"
      echo "  --dry-run         Show what would be deployed without actually deploying"
      echo "  --help            Show this help message"
      echo ""
      echo "Examples:"
      echo "  ./deploy-affected.sh                    # Deploy all affected apps (no cache)"
      echo "  ./deploy-affected.sh --app driving-school   # Deploy specific app"
      echo "  ./deploy-affected.sh --dry-run          # See what would be deployed"
      echo "  ./deploy-affected.sh --app dashboard --use-cache  # Use Nx cache"
      echo "  ./deploy-affected.sh --app dashboard --clean      # Clean reinstall"
      echo "  ./deploy-affected.sh --app grandslamcup --staging  # Deploy to staging"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

if [ ${#SEED_ARGS[@]} -gt 0 ] && [ "$RUN_SEED" != true ]; then
  echo -e "${RED}--seed-arg требует --seed${NC}"
  exit 1
fi

# Staging/Production конфигурация
# BASE_COMPOSE_FILE — общее имя compose-файла по умолчанию. Конкретное приложение может
# переопределить его собственным docker-compose.<SERVER_NAME>.yml (см. резолв ниже, в цикле
# деплоя, PLAN-INFRA.md §66 п.2) — поэтому именно там читай/пиши $COMPOSE_FILE, а не здесь.
if [ "$STAGING" = true ]; then
  BASE_COMPOSE_FILE="docker-compose.staging.yml"
  ENV_FILE_NAME=".env.staging"
  DOCKER_TAG_SUFFIX=":staging"
  DEPLOY_ENV="staging"
  # При staging игнорируем SERVER_APPS — деплоим на любом сервере
  SERVER_APPS=""
  # PLAN-INFRA-6.md §157 задача №1: изолируем кеш Nx по окружению. Без этого сборка
  # staging и сборка production одного коммита дают одинаковый ключ кеша (nx.json не
  # объявляет ни одного {"env": ...}-инпута) — прод-билд может получить cache hit на
  # staging-артефакт с чужими NEXT_PUBLIC_*. Экспорт обязан произойти до первого вызова nx.
  #
  # ⚠️ ОБЕ переменные обязательны, одной NX_CACHE_DIRECTORY недостаточно (проверено эмпирически
  # при постановке задачи, см. .claude/docs/nx-cache-directory-env-not-isolated-by-cachedirectory.md):
  # с Nx 19+ (у нас 23.2) hash→результат резолвится через DB-кеш, чей SQLite живёт в
  # NX_WORKSPACE_DATA_DIRECTORY (дефолт .nx/workspace-data), НЕЗАВИСИМО от cacheDirectory/
  # NX_CACHE_DIRECTORY — та переменная двигает только каталог артефактов, не индекс хешей.
  # Без второй переменной второй билд с другим NEXT_PUBLIC_* всё равно получает cache hit
  # (реально воспроизведено: builder дал "Nx read the output from the cache" при пустом
  # .nx/cache-staging на диске).
  export NX_CACHE_DIRECTORY=".nx/cache-staging"
  export NX_WORKSPACE_DATA_DIRECTORY=".nx/workspace-data-staging"
else
  BASE_COMPOSE_FILE="docker-compose.production.yml"
  ENV_FILE_NAME=".env.docker"
  DOCKER_TAG_SUFFIX=":latest"
  DEPLOY_ENV="production"
  export NX_CACHE_DIRECTORY=".nx/cache-prod"
  export NX_WORKSPACE_DATA_DIRECTORY=".nx/workspace-data-prod"
fi
COMPOSE_FILE="$BASE_COMPOSE_FILE"

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
if [ "$STAGING" = true ]; then
echo -e "${BLUE}║  🧪 Nx Monorepo STAGING Deployment                   ║${NC}"
else
echo -e "${BLUE}║  🚀 Nx Monorepo Deployment with Docker & Cache       ║${NC}"
fi
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Step 1: Create last-deploy directory if needed
mkdir -p "$LAST_DEPLOY_DIR"

# Function to get last deploy commit for an app
get_last_deploy_commit() {
  local app=$1
  local file="$LAST_DEPLOY_DIR/$app"
  if [ -f "$file" ]; then
    cat "$file"
  else
    echo ""
  fi
}

# Function to save deploy commit for an app
save_deploy_commit() {
  local app=$1
  local commit=$2
  echo "$commit" > "$LAST_DEPLOY_DIR/$app"
}

# ───────────────────── Режим --remote-release (PLAN-INFRA-6.md §157) ─────────────────────
# Сборка на s1, релиз на s2. Связь с s2 — один ограниченный SSH-ключ (authorized_keys на s2:
# restrict + permitopen 127.0.0.1:* + forced-command scripts/deploy-release-entry.sh): он умеет
# пробрасывать порты к Postgres на loopback s2 и вызывать `dump|release <app> <sha>`, больше ничего.
REGISTRY_HOST="${REGISTRY_HOST:-registry.s1.letar.best}"
REMOTE_RELEASE_HOST="${REMOTE_RELEASE_HOST:-deploy@s2.letar.best}"
REMOTE_RELEASE_KEY="${REMOTE_RELEASE_KEY:-${HOME:-/home/deploy}/.ssh/s1_release_ed25519}"
REMOTE_TUNNEL_SOCK="/tmp/letar-release-tunnel-$$.sock"
TUNNEL_LOCAL_PORT=""

if [ "$REMOTE_RELEASE" = true ]; then
  if [ "$SERVER_NAME" != "s1" ]; then
    echo -e "${RED}❌ --remote-release допустим только на s1 (сейчас: ${SERVER_NAME})${NC}"
    exit 1
  fi
  if [ "$STAGING" = true ]; then
    echo -e "${RED}❌ --remote-release и --staging несовместимы: staging собирается и запускается на s1${NC}"
    exit 1
  fi
  if [ -z "$SPECIFIC_APP" ]; then
    echo -e "${RED}❌ --remote-release требует --app <name>: релиз на s2 идёт по одному приложению${NC}"
    exit 1
  fi
  if [ ! -r "$REMOTE_RELEASE_KEY" ]; then
    echo -e "${RED}❌ Нет SSH-ключа s1→s2: ${REMOTE_RELEASE_KEY}${NC}"
    echo -e "${YELLOW}   Заводится один раз, см. .claude/docs/deployment.md § «Сборка на s1, релиз на s2»${NC}"
    exit 1
  fi
fi

# ssh на s2 через ограниченный ключ. Аргумент — «команда» для forced-command (dump|release ...).
remote_ssh() {
  ssh -i "$REMOTE_RELEASE_KEY" \
    -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
    -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10 \
    "$REMOTE_RELEASE_HOST" "$@"
}

# Запуск db:seed приложения с DATABASE_URL (первый аргумент) и SEED_ARGS.
# `--sync-texts` без `--dry-run` сначала гоняется как dry-run: если план правок не строится, реальная
# запись не начинается. Отчёт dry-run остаётся в логе деплоя. Сбой сида — предупреждение, не отказ деплоя.
run_app_seed() {
  local db_url="$1" app="$2" a has_sync=false has_dry=false
  # Сид стейджа — отдельный таргет `db:seed:staging` (= прод-сид + демо-данные, см. seed.staging.ts
  # приложения). На staging берём его, если он объявлен в project.json; на проде и у приложений без
  # него — обычный `db:seed`, чтобы демо-данные не попали в прод.
  local seed_target="db:seed"
  if [ "$STAGING" = true ] && grep -q '"db:seed:staging"' "apps/${app}/project.json" 2>/dev/null; then
    seed_target="db:seed:staging"
    echo -e "${YELLOW}🌱 ${app}: staging → ${seed_target}${NC}"
  fi
  for a in ${SEED_ARGS[@]+"${SEED_ARGS[@]}"}; do
    [ "$a" = "--sync-texts" ] && has_sync=true
    [ "$a" = "--dry-run" ] && has_dry=true
  done
  if [ "$has_dry" = true ] && [ "$has_sync" = false ]; then
    echo -e "${RED}⚠️  --seed-arg --dry-run без --sync-texts не имеет смысла — сид не запущен${NC}"
    return 1
  fi
  if [ "$has_sync" = true ] && [ "$has_dry" = false ]; then
    echo -e "${YELLOW}🌱 ${app}: dry-run перед реальной синхронизацией текстов...${NC}"
    if ! DATABASE_URL="$db_url" nx run "${app}:${seed_target}" -- --sync-texts --dry-run; then
      echo -e "${RED}⚠️  dry-run не прошёл — реальная синхронизация не запущена${NC}"
      return 1
    fi
  fi
  DATABASE_URL="$db_url" nx run "${app}:${seed_target}" ${SEED_ARGS[@]+-- "${SEED_ARGS[@]}"}
}

# Туннель к Postgres приложения на s2: s1:localhost:<порт+20000> → s2:127.0.0.1:<порт>.
# Смещение нужно затем, что на s1 свои staging-БД слушают порты, пересекающиеся с прод-портами
# s2 (5455, 5456 есть в обоих наборах) — прямой проброс на тот же номер ткнулся бы в чужую БД.
# Порт БД на s2 снаружи не открывается и не меняется: правил firewall нет.
open_db_tunnel() {
  local remote_port=$1
  TUNNEL_LOCAL_PORT=$((remote_port + 20000))
  echo -e "${YELLOW}🚇 Туннель к БД на s2: localhost:${TUNNEL_LOCAL_PORT} → s2:${remote_port}${NC}"
  if ! ssh -i "$REMOTE_RELEASE_KEY" \
    -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
    -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes \
    -M -S "$REMOTE_TUNNEL_SOCK" -N -f \
    -L "127.0.0.1:${TUNNEL_LOCAL_PORT}:127.0.0.1:${remote_port}" \
    "$REMOTE_RELEASE_HOST"; then
    return 1
  fi
  return 0
}

close_db_tunnel() {
  if [ -S "$REMOTE_TUNNEL_SOCK" ]; then
    ssh -S "$REMOTE_TUNNEL_SOCK" -O exit "$REMOTE_RELEASE_HOST" >/dev/null 2>&1 || true
  fi
}
trap close_db_tunnel EXIT

# docker login в registry на s1. Учётные данные — те же REGISTRY_USER/REGISTRY_PASS из SOPS-секретов
# dashboard-agent, что использует ночной ретеншн тегов; пароль идёт только через stdin.
registry_login() {
  local enc_file="$WORKSPACE_ROOT/apps/dashboard-agent/.env.docker.enc"
  if [ ! -f "$enc_file" ]; then
    echo -e "${RED}❌ Нет $enc_file — не откуда взять учётные данные registry${NC}"
    return 1
  fi
  # Формат .enc бывает и dotenv-построчным, и JSON-блобом (у dashboard-agent — блоб): определяем по
  # первому символу, как в decrypt_sops_env. Жёсткий `--input-type dotenv` на блобе падал на s1
  # в пилоте 1 §157 (2026-09-21), а `2>/dev/null` прятал причину.
  local env_text reg_user reg_pass sops_type_flags=""
  if [ "$(head -c1 "$enc_file")" != "{" ]; then
    sops_type_flags="--input-type dotenv --output-type dotenv"
  fi
  # shellcheck disable=SC2086
  if ! env_text=$(sops --decrypt $sops_type_flags "$enc_file" 2>/dev/null); then
    echo -e "${RED}❌ Не удалось расшифровать секреты dashboard-agent для docker login${NC}"
    return 1
  fi
  reg_user=$(printf '%s\n' "$env_text" | grep '^REGISTRY_USER=' | head -1 | cut -d= -f2-)
  reg_pass=$(printf '%s\n' "$env_text" | grep '^REGISTRY_PASS=' | head -1 | cut -d= -f2-)
  if [ -z "$reg_user" ] || [ -z "$reg_pass" ]; then
    echo -e "${RED}❌ В секретах dashboard-agent нет REGISTRY_USER/REGISTRY_PASS${NC}"
    return 1
  fi
  printf '%s' "$reg_pass" | docker login "$REGISTRY_HOST" -u "$reg_user" --password-stdin >/dev/null
}

# Determine base commit for comparison
if [ -n "$SPECIFIC_APP" ]; then
  # For specific app, use its last deploy commit
  LAST_COMMIT=$(get_last_deploy_commit "$SPECIFIC_APP")
  if [ -n "$LAST_COMMIT" ]; then
    echo -e "${BLUE}📌 Last deployment of ${SPECIFIC_APP} was at commit: ${LAST_COMMIT:0:8}${NC}"
  else
    echo -e "${YELLOW}📌 No previous deployment found for ${SPECIFIC_APP}, using origin/$BASE_BRANCH as base${NC}"
    LAST_COMMIT="origin/$BASE_BRANCH"
  fi
else
  # For affected detection, check each app individually against its own marker
  # First get all apps that have any changes since origin/main (broad check)
  echo -e "${BLUE}📌 Checking each app against its own deployment marker${NC}"
  LAST_COMMIT="origin/$BASE_BRANCH"
fi
echo ""

# Абсолютный путь к самому скрипту (для self-re-exec ниже).
# BASH_SOURCE[0] мог быть относительным (./deploy-affected.sh), а мы уже сделали cd в SCRIPT_DIR.
SCRIPT_PATH="$SCRIPT_DIR/$(basename "${BASH_SOURCE[0]}")"

# Хеш содержимого скрипта: sha256sum → md5sum → cksum (что найдётся на сервере).
script_hash() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$SCRIPT_PATH" | awk '{print $1}'
  elif command -v md5sum >/dev/null 2>&1; then
    md5sum "$SCRIPT_PATH" | awk '{print $1}'
  else
    cksum "$SCRIPT_PATH" | awk '{print $1}'
  fi
}

# Диагностика самой частой причины падения `git submodule update`: gitlink указывает на
# коммит, который так и не запушили в репозиторий submodule. Git сообщает об этом строкой
# `fatal: remote error: upload-pack: not our ref <sha>` — она не называет ни приложение, ни
# что делать, а встаёт при этом ВСЯ очередь деплоев, включая приложения, к которым виновный
# submodule отношения не имеет (за 2026-08-27…28 — минимум пять раз).
# Барьер на стороне разработчика — scripts/hooks/pre-push-submodule-check.sh.
diagnose_unpushed_submodules() {
  echo -e "${YELLOW}🔎 Проверяю, все ли коммиты submodule доступны на их origin...${NC}"
  local found=0
  local sha sm_path
  while IFS=$'\t' read -r sha sm_path; do
    [ -z "$sha" ] && continue
    # Неинициализированные submodule `git submodule update` без --init не трогает — они не
    # могут быть причиной падения, и на серверах их часть отсутствует штатно.
    git -C "$sm_path" rev-parse --git-dir >/dev/null 2>&1 || continue
    git -C "$sm_path" cat-file -e "$sha^{commit}" 2>/dev/null && continue
    git -C "$sm_path" fetch --quiet --no-tags origin 2>/dev/null || true
    git -C "$sm_path" cat-file -e "$sha^{commit}" 2>/dev/null && continue
    found=$((found + 1))
    echo -e "${RED}  • $sm_path → $sha — коммита нет на origin этого submodule${NC}"
  done < <(git ls-tree -r HEAD | awk '$1 == "160000" { print $3 "\t" substr($0, index($0, "\t") + 1) }')

  if [ "$found" -eq 0 ]; then
    echo -e "${YELLOW}   Неотправленных коммитов submodule не найдено — причина падения другая${NC}"
    echo -e "${YELLOW}   (конфликт, права, сеть). Смотри вывод git выше.${NC}"
    return 0
  fi

  echo ""
  echo -e "${RED}❗ Деплой НЕ ПОЙДЁТ, пока эти коммиты не запушены — и не только для${NC}"
  echo -e "${RED}   перечисленных приложений, а вообще для всех: submodule обновляются до${NC}"
  echo -e "${RED}   выбора приложения.${NC}"
  echo -e "${YELLOW}   Чинится на рабочей машине: git -C <путь> push origin main${NC}"
  echo -e "${YELLOW}   Пересоздавать коммит в letar не нужно — записанный SHA верный.${NC}"
}

# Step 2: Git pull (unless skipped)
if [ "$SKIP_GIT" = false ]; then
  echo -e "${YELLOW}📥 Pulling latest changes from git...${NC}"

  # Хеш скрипта ДО pull — чтобы поймать self-modification (git pull может обновить
  # deploy-affected.sh прямо во время его выполнения; тогда bash дорабатывает по старому
  # телу в памяти — новые гейты/теги молча не применяются). См. ниже self-re-exec.
  SCRIPT_HASH_BEFORE=$(script_hash)

  # Fetch changes
  if ! git fetch origin; then
    echo -e "${RED}❌ Failed to fetch from git remote${NC}"
    exit 1
  fi

  # Get current branch
  CURRENT_BRANCH=$(git branch --show-current)

  # §50: не уничтожаем улику вслепую. bun.lock мог разойтись с закоммиченной версией на
  # предыдущем деплое (фолбэк bun install без --frozen-lockfile, ниже) — если так, эта
  # разница единственный шанс её увидеть, до checkout она пропадёт безвозвратно.
  if ! git diff --quiet -- bun.lock 2>/dev/null; then
    echo -e "${YELLOW}⚠️  bun.lock расходится с закоммиченной версией (см. PLAN-INFRA.md §50). Разница перед сбросом:${NC}"
    git diff --stat -- bun.lock 2>/dev/null || true
  fi
  # Сбрасываем bun.lock перед pull — bun install без --frozen-lockfile обновляет
  # его на сервере (убирает записи для неинициализированных submodule), и git pull
  # упал бы с "local changes would be overwritten". Реальные версии пакетов не меняются
  # в безобидном случае — но безобидность теперь видна по логу выше, а не предполагается.
  git checkout -- bun.lock 2>/dev/null || true

  # Pull changes
  if ! git pull origin $CURRENT_BRANCH; then
    echo -e "${RED}❌ Failed to pull changes from git${NC}"
    echo -e "${YELLOW}This may be due to:${NC}"
    echo -e "${YELLOW}  • Merge conflicts - resolve them and try again${NC}"
    echo -e "${YELLOW}  • Uncommitted local changes - commit or stash them first${NC}"
    echo -e "${YELLOW}  • Network issues - check your connection${NC}"
    exit 1
  fi

  echo -e "${GREEN}✅ Successfully pulled latest changes${NC}"

  # Self-re-exec: если git pull изменил сам deploy-affected.sh — перезапускаем себя,
  # чтобы гарантированно исполнялся актуальный код (иначе остаток скрипта — миграции,
  # сборка, docker — доработает по старому телу, прочитанному в память до pull).
  # DEPLOY_SCRIPT_REEXECED защищает от бесконечного цикла (при повторном заходе pull
  # даст "Already up to date" → хеш не изменится, но sentinel — вторая линия обороны).
  if [ "${DEPLOY_SCRIPT_REEXECED:-0}" != "1" ]; then
    SCRIPT_HASH_AFTER=$(script_hash)
    if [ "$SCRIPT_HASH_BEFORE" != "$SCRIPT_HASH_AFTER" ]; then
      echo -e "${YELLOW}🔄 deploy-affected.sh обновился при git pull — перезапускаю себя с актуальным кодом...${NC}"
      export DEPLOY_SCRIPT_REEXECED=1
      exec bash "$SCRIPT_PATH" "${ORIGINAL_ARGS[@]}"
    fi
  fi

  # Обновляем инициализированные submodules до коммитов из родительского репо
  if ! git submodule update --recursive; then
    echo -e "${RED}❌ git submodule update failed${NC}"
    diagnose_unpushed_submodules
    exit 1
  fi
  echo -e "${GREEN}✅ Submodules updated${NC}"
  echo ""

  # Сбрасываем ТОЛЬКО project graph (.nx/workspace-data) — после git pull + submodule update
  # он может быть устаревшим. Кэш вычислений (.nx/cache) здесь больше не трогаем: он хранит
  # результаты typecheck 67 библиотек, ради которых и включён SKIP_NX_CACHE=false, а его
  # удаление сводило бы кэширование на нет. Пересборка графа стоит ~17с холодно (замер s3,
  # 2026-08-28) — заметно дешевле, чем повторный typecheck всех либ.
  # Полный сброс — флагом --clean.
  echo -e "${YELLOW}🔄 Resetting Nx project graph...${NC}"
  npx nx daemon --stop 2>/dev/null || true
  rm -rf "${NX_WORKSPACE_DATA_DIRECTORY:-.nx/workspace-data}" 2>/dev/null || true
  echo -e "${GREEN}✅ Nx project graph cleared${NC}"
  echo ""
fi

# Deploy MCP выбирает маршрут и проверяет staging-гейт для этой же ревизии.
if [ -n "$TARGET_SHA" ]; then
  DEPLOY_HEAD_SHA=$(git rev-parse HEAD)
  if [ "$DEPLOY_HEAD_SHA" != "$TARGET_SHA" ]; then
    echo -e "${RED}❌ Ревизия сменилась: ожидали ${TARGET_SHA}, в чекауте ${DEPLOY_HEAD_SHA}. Повтори запрос через Deploy MCP.${NC}"
    exit 1
  fi
fi

# Step 3: Install dependencies
if [ "$CLEAN_INSTALL" = true ]; then
  echo -e "${YELLOW}🧹 Cleaning node_modules and caches...${NC}"
  # NX_CACHE_DIRECTORY — только свой каталог (staging/production), не оба сразу:
  # --clean на проде не должен сносить чужой (staging) кеш и наоборот (PLAN-INFRA-6.md §157 задача №1).
  rm -rf node_modules "${NX_CACHE_DIRECTORY:-.nx/cache}"
  echo -e "${YELLOW}📦 Fresh installing dependencies...${NC}"
else
  echo -e "${YELLOW}📦 Installing dependencies...${NC}"
fi
if [ -f "bun.lock" ]; then
    # Хелпер: запуск bun install с обработкой платформо-специфичных пакетов
    # Некоторые пакеты (Electron, React Native) есть только для Windows — на Linux их нет,
    # bun возвращает exit code != 0, но это не критично для серверных приложений
    run_bun_install() {
      local BUN_ARGS="$*"
      local BUN_OUTPUT
      local BUN_CODE
      BUN_OUTPUT=$(bun install $BUN_ARGS 2>&1)
      BUN_CODE=$?
      echo "$BUN_OUTPUT"
      if [ $BUN_CODE -ne 0 ]; then
        # Проверяем: если единственная проблема — "Failed to install N packages" без реальных ошибок
        if echo "$BUN_OUTPUT" | grep -qE "^Failed to install [0-9]+ packages?$" && \
           ! echo "$BUN_OUTPUT" | grep -qiE "error:|panic:|ENOENT|EACCES|network|timeout"; then
          echo -e "${YELLOW}⚠️  Платформо-специфичные пакеты пропущены (Windows-only, не нужны на Linux)${NC}"
          return 0
        fi
        return $BUN_CODE
      fi
    }
    # При clean install не используем --frozen-lockfile (обновляем lockfile)
    if [ "$CLEAN_INSTALL" = true ]; then
      if ! run_bun_install; then
        echo -e "${RED}❌ Failed to install dependencies with bun${NC}"
        exit 1
      fi
    else
      if ! run_bun_install --frozen-lockfile; then
        # Fallback: --frozen-lockfile может падать если некоторые workspace-пути
        # (uninitialized submodules) отсутствуют на этом сервере — возможная, но НЕ
        # подтверждённая причина (PLAN-INFRA.md §50: на s3, где инициализирован весь
        # набор submodule, фолбэк тоже срабатывает на каждом прогоне). Повторяем без флага.
        echo -e "${YELLOW}⚠️  --frozen-lockfile failed (возможно uninitialized submodules). Повторяю без флага...${NC}"
        if ! run_bun_install; then
          echo -e "${RED}❌ Failed to install dependencies with bun${NC}"
          exit 1
        fi
        # §50: фолбэк диагностируемый — сравниваем bun.lock с закоммиченной версией и
        # печатаем РЕАЛЬНОЕ отличие, а не общую жёлтую строку. Решение владельца
        # (2026-08-12): непустой diff ОСТАНАВЛИВАЕТ деплой — молчаливая установка не тех
        # версий хуже, чем незадеплоенное приложение. lockfile правится локально
        # (bun install без --frozen-lockfile), коммитится и приезжает готовым — деплой
        # не место для решения, что именно ставить.
        if ! git diff --quiet -- bun.lock 2>/dev/null; then
          echo -e "${RED}❌ bun.lock изменился после фолбэка — версии пакетов разошлись с закоммиченными (см. PLAN-INFRA.md §50):${NC}"
          git diff --stat -- bun.lock
          echo -e "${RED}❌ Деплой остановлен: обнови bun.lock локально (bun install), закоммить и запушь.${NC}"
          exit 1
        else
          echo -e "${GREEN}✅ Фолбэк не изменил bun.lock — на этот раз расхождение было безобидным (submodule-пути)${NC}"
        fi
      fi
    fi
else
    if ! npm install; then
      echo -e "${RED}❌ Failed to install dependencies with npm${NC}"
      exit 1
    fi
fi
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""

# Step 2.4: Build zenstack-form-plugin — gitignored dist/, не входит в bun install.
# На свежем сервере (первый деплой ZenStack-приложения) zenstack:generate падает с
# "Cannot find plugin module ../../libs/zenstack-form-plugin/dist/index.js" (обнаружено §18
# Сессия D — s3, первый живой staging-деплой). nx build кэшируется, поэтому повторный вызов
# на уже собранном дереве — почти мгновенный no-op, безопасно вызывать при каждом деплое.
echo -e "${YELLOW}🔧 Ensuring @letar/zenstack-form-plugin is built...${NC}"
if ! nx run @letar/zenstack-form-plugin:build; then
  echo -e "${RED}❌ Failed to build @letar/zenstack-form-plugin (нужен для zenstack:generate)${NC}"
  exit 1
fi
echo -e "${GREEN}✅ zenstack-form-plugin ready${NC}"
echo ""

# Step 2.45: Пересобрать dist/*.d.ts всех libs/* (PLAN-INFRA.md §43).
# У 45 из 46 libs нет отдельного таргета "build" — dist/*.d.ts производит их "typecheck"
# (tsc --build ... --emitDeclarationOnly, см. libs.md). Приложение резолвит @letar/* через TS
# project references на эти dist/ (lib-entry-points.md), и nx build/typecheck:tsgo приложения
# пересобирает их только для либ, у которых есть рёбро в графе (package.json dependencies или
# nx.implicitDependencies). Найдено 2026-08-06: правка в @letar/auth/client задела 8 либ разом,
# деплой dashboard упал TS6305 ("Output file has not been built from source file") на устаревшем
# dist/*.d.ts. Явный прогон typecheck по ВСЕМ libs перед сборкой приложений закрывает пробел
# независимо от того, объявлена ли зависимость в графе.
echo -e "${YELLOW}🔧 Rebuilding libs/*/dist declarations (typecheck)...${NC}"
LIB_PROJECTS=$(nx show projects --type=lib 2>/dev/null | tr -d '[]"')
if [ -n "$LIB_PROJECTS" ]; then
  LIB_TYPECHECK_CACHE_FLAG=""
  if [ "$SKIP_NX_CACHE" = true ]; then
    LIB_TYPECHECK_CACHE_FLAG="--skip-nx-cache"
  fi
  # Не хардгейтим деплой этим шагом: даже полностью зелёный typecheck по всем libs/* — это
  # подстраховка, не гарантия (замер 2026-08-06 нашёл и починил 4 отдельных бага в 4 либах,
  # два из них — рассинхрон версий SDK/zod между копиями, невидимый до полного пересоздания
  # tsbuildinfo, см. PLAN-INFRA.md §43 и .claude/docs/mcp-server-pattern.md). Жёсткий exit 1
  # здесь заблокировал бы ВСЕ деплои поломкой не связанных с деплоем tool-либ. Если сломался
  # реально нужный lib — это всплывёт явной ошибкой ниже, на сборке самого приложения.
  if ! nx run-many -t typecheck --projects="$LIB_PROJECTS" $LIB_TYPECHECK_CACHE_FLAG; then
    echo -e "${YELLOW}⚠️  Часть libs/* не прошла typecheck (см. PLAN-INFRA.md §43). Продолжаю — сборка приложения ниже покажет, было ли это критично.${NC}"
  else
    echo -e "${GREEN}✅ libs/*/dist up to date${NC}"
  fi
else
  echo -e "${YELLOW}⚠️  nx show projects --type=lib вернул пусто — пропускаю${NC}"
fi
echo ""

# Step 2.5: Create cron-jobs.json if not exists (for Dashboard)
if [ ! -f "cron-jobs.json" ] && [ -f "cron-jobs.example.json" ]; then
  cp cron-jobs.example.json cron-jobs.json
  echo -e "${YELLOW}📋 Created cron-jobs.json from template${NC}"
fi

# Step 4: Get affected applications
# --remote-release: приложение обязано числиться в BUILD_ON_S1_APPS (libs/infra-config). Читаем список
# ПОСЛЕ git pull, иначе приложение, добавленное в него последним коммитом, было бы отвергнуто по
# устаревшему чекауту. Не в списке — отказ, а не тихий откат на старый путь: переход по приложениям
# осознанный, и «деплой прошёл» без сборки на s1 ввёл бы в заблуждение.
if [ "$REMOTE_RELEASE" = true ]; then
  IS_BUILT_ON_S1=$(bun -e "import('./libs/infra-config/src/index.ts').then(m => console.log(m.isBuiltOnS1('$SPECIFIC_APP')))" 2>/dev/null || echo "")
  if [ "$IS_BUILT_ON_S1" != "true" ]; then
    echo -e "${RED}❌ ${SPECIFIC_APP} не входит в BUILD_ON_S1_APPS (libs/infra-config/src/index.ts) — сборка на s1 для него не включена${NC}"
    exit 1
  fi
  echo -e "${BLUE}ℹ️  Режим --remote-release: сборка на s1, релиз на s2 (§157)${NC}"
fi

echo -e "${YELLOW}🔍 Detecting affected applications...${NC}"

# Function to check if app belongs to current server
app_belongs_to_server() {
  local app=$1
  # If SERVER_APPS is empty (unknown server), allow all
  if [ -z "$SERVER_APPS" ]; then
    return 0
  fi
  # Check if app is in the allowed list for this server
  echo "$SERVER_APPS" | grep -qw "$app"
}

if [ -n "$SPECIFIC_APP" ]; then
  # Deploy specific app - verify it belongs to this server
  if ! app_belongs_to_server "$SPECIFIC_APP"; then
    echo -e "${RED}❌ App '${SPECIFIC_APP}' does not belong to server ${SERVER_NAME}${NC}"
    echo -e "${YELLOW}Apps for this server: ${SERVER_APPS}${NC}"
    exit 1
  fi
  AFFECTED_APPS="$SPECIFIC_APP"
  echo -e "${BLUE}Deploying specific app: ${SPECIFIC_APP}${NC}"
else
  # Get all deployable apps (those with $COMPOSE_FILE AND belong to this server)
  DEPLOYABLE_APPS=""
  SKIPPED_APPS=""
  for app_dir in apps/*/; do
    if [ -f "${app_dir}$COMPOSE_FILE" ]; then
      app_name=$(basename "$app_dir")
      if app_belongs_to_server "$app_name"; then
        DEPLOYABLE_APPS="$DEPLOYABLE_APPS $app_name"
      else
        SKIPPED_APPS="$SKIPPED_APPS $app_name"
      fi
    fi
  done

  # Show server info
  if [ -n "$SERVER_APPS" ]; then
    echo -e "${BLUE}Server: ${SERVER_NAME} (${CURRENT_HOST})${NC}"
    echo -e "${BLUE}Allowed apps: ${SERVER_APPS}${NC}"
    if [ -n "$SKIPPED_APPS" ]; then
      echo -e "${YELLOW}Skipped (wrong server):${SKIPPED_APPS}${NC}"
    fi
    echo ""
  fi

  if [ -z "$DEPLOYABLE_APPS" ]; then
    echo -e "${YELLOW}⚠️  No deployable applications found (no $COMPOSE_FILE)${NC}"
    exit 0
  fi

  # Check each deployable app against its own deployment marker
  AFFECTED_APPS=""
  CURRENT_HEAD=$(git rev-parse HEAD)

  echo -e "${BLUE}Checking each app against its deployment marker:${NC}"
  for APP_FOLDER in $DEPLOYABLE_APPS; do
    APP_LAST_DEPLOY=$(get_last_deploy_commit "$APP_FOLDER")

    if [ -z "$APP_LAST_DEPLOY" ]; then
      # Never deployed - include it
      echo -e "  • ${APP_FOLDER} ${YELLOW}(never deployed)${NC}"
      AFFECTED_APPS="$AFFECTED_APPS $APP_FOLDER"
    elif [ "$APP_LAST_DEPLOY" = "$CURRENT_HEAD" ]; then
      # Already deployed at current HEAD - skip
      echo -e "  • ${APP_FOLDER} ${GREEN}(already at HEAD, skipping)${NC}"
    else
      # Check if app has changes since its own last deployment using Nx affected.
      # Текущий Nx (22.6) при непривязанном к TTY stdout печатает JSON-массив одной строкой
      # (`["app1","app2"]`), НЕ по одному имени на строку — построчный grep с якорями "^$"
      # никогда не совпадал со строкой массива, APP_AFFECTED был всегда пуст (найдено
      # 2026-08-09, PLAN-INFRA.md §51 «Смежная находка»). Разбираем вывод через node —
      # тот же приём, что isAffectedSince() в libs/deploy-mcp/src/config.ts. Фоллбэк на
      # построчный список сохранён на случай другой версии/конфигурации nx на сервере.
      APP_AFFECTED_RAW=$(nx show projects --affected --base=$APP_LAST_DEPLOY --head=HEAD --type=app 2>/dev/null)
      APP_AFFECTED=$(node -e '
        const raw = process.argv[1] || ""
        const app = process.argv[2]
        let list
        try {
          list = JSON.parse(raw)
        } catch {
          list = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
        }
        const hit = Array.isArray(list) && list.some((p) => p === app || p.endsWith("/" + app))
        process.stdout.write(hit ? app : "")
      ' "$APP_AFFECTED_RAW" "$APP_FOLDER" 2>/dev/null || echo "")
      if [ -n "$APP_AFFECTED" ]; then
        echo -e "  • ${APP_FOLDER} ${YELLOW}(changed since ${APP_LAST_DEPLOY:0:8})${NC}"
        AFFECTED_APPS="$AFFECTED_APPS $APP_FOLDER"
      else
        echo -e "  • ${APP_FOLDER} ${GREEN}(no changes since ${APP_LAST_DEPLOY:0:8}, skipping)${NC}"
      fi
    fi
  done

  if [ -z "$AFFECTED_APPS" ]; then
    echo -e "${GREEN}✅ All applications are already deployed at their latest versions. Nothing to deploy!${NC}"
    exit 0
  fi

  echo ""
  echo -e "${BLUE}Applications to deploy:${NC}"
  for app in $AFFECTED_APPS; do
    echo -e "  • ${app}"
  done
fi
echo ""

# Dry run - just show what would be deployed
if [ "$DRY_RUN" = true ]; then
  echo -e "${YELLOW}🔍 DRY RUN MODE - No actual deployment will happen${NC}"
  echo ""
  for app in $AFFECTED_APPS; do
    echo -e "${BLUE}Would deploy: ${app}${NC}"

    APP_DIR="apps/${app}"
    if [ -d "$APP_DIR" ]; then
      if [ -f "$APP_DIR/$COMPOSE_FILE" ]; then
        echo -e "  ✓ Has $COMPOSE_FILE"
      else
        echo -e "  ✗ Missing $COMPOSE_FILE"
      fi

      if [ -f "$APP_DIR/Dockerfile.production" ]; then
        echo -e "  ✓ Has Dockerfile.production (build app)"
      else
        echo -e "  ℹ No Dockerfile.production (infrastructure app)"
      fi

      if [ -f "$APP_DIR/$ENV_FILE_NAME" ]; then
        echo -e "  ✓ Has $ENV_FILE_NAME configuration"
      elif [ -f "$APP_DIR/${ENV_FILE_NAME}.example" ]; then
        echo -e "  ⚠ Missing $ENV_FILE_NAME (create from ${ENV_FILE_NAME}.example)"
      else
        echo -e "  ℹ No $ENV_FILE_NAME needed"
      fi
    else
      echo -e "  ${RED}✗ App directory not found: $APP_DIR${NC}"
    fi
    echo ""
  done

  echo -e "${YELLOW}Run without --dry-run to actually deploy${NC}"
  exit 0
fi

# Step 3.5: Build shared base runner image (PLAN-INFRA-4.md §129) once per run,
# только если хотя бы у одного из затронутых приложений Dockerfile.production
# на неё ссылается (`FROM letar-node-runtime`). Дешёвая пересборка — Docker-кэш
# делает повторный build за секунды, если infra/docker/letar-node-runtime/Dockerfile
# не менялся; собирается локально на демоне сервера, в registry не публикуется.
if grep -ql '^FROM letar-node-runtime' $(for app in $AFFECTED_APPS; do echo "apps/${app}/Dockerfile.production"; done 2>/dev/null) 2>/dev/null; then
  echo -e "${YELLOW}🐳 Building shared base image letar-node-runtime:24...${NC}"
  if docker build -f infra/docker/letar-node-runtime/Dockerfile -t letar-node-runtime:24 .; then
    echo -e "${GREEN}✅ Base image letar-node-runtime:24 built${NC}"
  else
    echo -e "${RED}❌ Base image build failed — apps depending on it will fail below${NC}"
  fi
fi

# Step 4: Deploy each affected application
DEPLOYED_APPS=()
FAILED_APPS=()

for app in $AFFECTED_APPS; do
  echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
  echo -e "${BLUE}║  Deploying: ${app}${NC}"
  echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
  echo ""

  APP_DIR="apps/${app}"

  # Серверный override compose-файла (PLAN-INFRA.md §66 п.2). Раньше скрипт различал только
  # --staging → docker-compose.staging.yml, иначе всегда docker-compose.production.yml — на s1
  # это привело к тому, что --app dashboard-agent молча взял продовый compose с портом,
  # занятым media-api ("port is already allocated" — симптом не подсказывал первопричину).
  # Если для приложения на этом сервере лежит собственный docker-compose.<SERVER_NAME>.yml
  # (сейчас — только apps/dashboard-agent/docker-compose.s1.yml) — используем его вместо
  # общего $BASE_COMPOSE_FILE. Staging всегда идёт через docker-compose.staging.yml независимо
  # от сервера — override здесь не применяется.
  COMPOSE_FILE="$BASE_COMPOSE_FILE"
  if [ "$STAGING" != true ] && [ -f "${APP_DIR}/docker-compose.${SERVER_NAME}.yml" ]; then
    COMPOSE_FILE="docker-compose.${SERVER_NAME}.yml"
    echo -e "${BLUE}ℹ️  ${app}: серверный override ${COMPOSE_FILE} (сервер ${SERVER_NAME})${NC}"
  fi

  # Расшифровка .env.docker.enc → .env.docker (если используется SOPS)
  if ! decrypt_sops_env "$APP_DIR" "$app"; then
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # Check if app directory exists
  if [ ! -d "$APP_DIR" ]; then
    echo -e "${RED}❌ App directory not found: $APP_DIR${NC}"
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # §75: у приложения есть src/jobs/ (@letar/jobs, pg-boss) — без JOBS_ENABLED=true в
  # расшифрованном $ENV_FILE_NAME планировщик поднимется, но не будет тикать по расписанию
  # (autoSchedule=false, дефолт для безопасности dev). На проде это молчаливая деградация —
  # именно так и произошло с studio 2026-08-13 (сутки без единого прогона, никто не заметил).
  # Блокируем отсутствие флага; явное отключение допускается только с указанной причиной.
  # Только для прода: .env.staging.enc пока не заведён под этот флаг ни у одного приложения
  # (studio — единственный staging-пример с src/jobs/, и там JOBS_ENABLED в staging нет) —
  # включать гейт и для staging было бы расширением сверх того, что реально настроено.
  if [ "$STAGING" != true ] && [ -d "$APP_DIR/src/jobs" ]; then
    source "$SCRIPT_DIR/scripts/lib/check-jobs-env.sh"
    if ! check_jobs_env "$APP_DIR/$ENV_FILE_NAME"; then
      echo -e "${RED}❌ Деплой apps/${app} остановлен: проверь JOBS_ENABLED в $ENV_FILE_NAME${NC}"
      cd "$WORKSPACE_ROOT"
      FAILED_APPS+=("$app")
      echo ""
      continue
    fi
  fi

  # Check for required Docker files
  if [ ! -f "$APP_DIR/$COMPOSE_FILE" ]; then
    echo -e "${YELLOW}⚠️  No $COMPOSE_FILE found for $app, skipping...${NC}"
    echo ""
    continue
  fi

  # --remote-release собирает образ на s1 и катит его на s2: у инфраструктурных приложений
  # (без Dockerfile.production, внешние образы) собирать нечего
  if [ "$REMOTE_RELEASE" = true ] && [ ! -f "$APP_DIR/Dockerfile.production" ]; then
    echo -e "${RED}❌ У ${app} нет Dockerfile.production — --remote-release применим только к собираемым приложениям${NC}"
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # Check if this is an infrastructure app (no Dockerfile, uses external images)
  if [ ! -f "$APP_DIR/Dockerfile.production" ]; then
    echo -e "${BLUE}ℹ️  Infrastructure app detected (no Dockerfile.production)${NC}"
    echo -e "${YELLOW}🐳 Deploying ${app} with external Docker images...${NC}"

    cd "$APP_DIR"

    # Find env file
    ENV_FILE=""
    if [ -f "$ENV_FILE_NAME" ]; then
      ENV_FILE="--env-file $ENV_FILE_NAME"
    elif [ -f "${ENV_FILE_NAME}.example" ] && [ ! -f "$ENV_FILE_NAME" ]; then
      echo -e "${RED}❌ Missing $ENV_FILE_NAME for ${app}${NC}"
      echo -e "${YELLOW}   Create it from ${ENV_FILE_NAME}.example:${NC}"
      echo -e "${YELLOW}   cp apps/${app}/${ENV_FILE_NAME}.example apps/${app}/$ENV_FILE_NAME${NC}"
      cd "$WORKSPACE_ROOT"
      FAILED_APPS+=("$app")
      echo ""
      continue
    fi

    # Pull latest images and deploy
    if docker compose -f $COMPOSE_FILE $ENV_FILE pull; then
      echo -e "${GREEN}✅ Images pulled${NC}"
    else
      echo -e "${YELLOW}⚠️  Some images may not have been updated${NC}"
    fi

    if docker compose -f $COMPOSE_FILE $ENV_FILE up -d --force-recreate; then
      echo -e "${GREEN}✅ Infrastructure deployment completed for ${app}!${NC}"
      DEPLOYED_APPS+=("$app")
      save_deploy_commit "$app" "$(git -C "$WORKSPACE_ROOT" rev-parse HEAD)"
      echo -e "${BLUE}💾 Saved deployment marker for ${app}${NC}"
    else
      echo -e "${RED}❌ Infrastructure deployment failed for ${app}${NC}"
      FAILED_APPS+=("$app")
    fi

    cd "$WORKSPACE_ROOT"
    echo ""
    continue
  fi

  # Ensure database is running and DATABASE_URL is set before generate/build
  # Skip for apps without database (e.g., dashboard)
  cd "$APP_DIR"

  # Find env file
  BUILD_ENV_FILE=""
  if [ -f "$ENV_FILE_NAME" ]; then
    BUILD_ENV_FILE="$ENV_FILE_NAME"
  fi

  # Check if app has a database service defined
  HAS_DB_SERVICE=$(grep -c "^\s*db:" $COMPOSE_FILE 2>/dev/null | tr -d '\r\n' || echo "0")
  # Ensure it's a valid number
  [[ "$HAS_DB_SERVICE" =~ ^[0-9]+$ ]] || HAS_DB_SERVICE=0

  if [ -n "$BUILD_ENV_FILE" ] && [ "$HAS_DB_SERVICE" -gt 0 ]; then
    if [ "$REMOTE_RELEASE" = true ]; then
      # БД приложения живёт на s2, здесь её нет и поднимать нельзя: доступ идёт через туннель ниже
      echo -e "${BLUE}ℹ️  --remote-release: БД на s2, локальный старт пропущен${NC}"
    else
      echo -e "${YELLOW}🔧 Ensuring database is running for build...${NC}"

      # Start only database if not running
      if ! docker compose -f $COMPOSE_FILE ps db | grep -q "Up"; then
        echo "Starting database container..."
        docker compose -f $COMPOSE_FILE --env-file "$BUILD_ENV_FILE" up -d db
        echo "Waiting for database to be ready..."
        sleep 5
      else
        echo "Database already running"
      fi
    fi

    # Export environment variables for build
    echo "Loading environment from: ${BUILD_ENV_FILE}"
    # Source the env file properly to handle special characters
    set -a
    # shellcheck source=/dev/null
    source "${BUILD_ENV_FILE}"
    set +a

    # URL-encode the password for use in DATABASE_URL
    # This handles special characters like =, /, + in the password
    ENCODED_PASSWORD=$(printf '%s' "$DB_PASSWORD" | sed 's/=/%3D/g; s/\//%2F/g; s/+/%2B/g')

    # Extract DB user, name and port from docker-compose.yml
    # ⚠️ Аудит 2026-08-28: grep не заякорен на блок services.db (в отличие от DB_CONTAINER
    # ниже, найденного в §128 хрупким на аналогичный класс ошибки) — но проверка по всем
    # apps/*/docker-compose*.yml на 2026-08-28 показала, что POSTGRES_USER/POSTGRES_DB
    # встречаются РОВНО по одному разу в каждом файле (объявляются только в environment
    # сервиса db). Дублей нет ни в одном приложении, `head -1` ничего не выбирает — риск
    # неверного матча сейчас отсутствует. Если появится второй Postgres-сервис в одном
    # compose-файле — переанализировать и заякорить так же, как DB_CONTAINER (awk-фильтр по
    # top-level ключу `^  db:$`).
    DB_USER=$(grep "POSTGRES_USER:" $COMPOSE_FILE | awk '{print $2}' | head -1)
    DB_NAME=$(grep "POSTGRES_DB:" $COMPOSE_FILE | awk '{print $2}' | head -1)
    DB_PORT=$(grep -A 1 "ports:" $COMPOSE_FILE | grep -o "[0-9]\+:5432" | cut -d: -f1 | head -1)

    # Порт БД для сборки/миграций/seed. Обычно порт Docker-БД на этом же хосте; в --remote-release
    # это конец SSH-туннеля к БД на s2 (см. open_db_tunnel), порт локальный и со смещением.
    BUILD_DB_PORT="${DB_PORT:-5432}"
    if [ "$REMOTE_RELEASE" = true ]; then
      if ! open_db_tunnel "$BUILD_DB_PORT"; then
        echo -e "${RED}❌ Не удалось открыть SSH-туннель к БД ${app} на s2 — сборка прервана${NC}"
        FAILED_APPS+=("$app")
        cd "$WORKSPACE_ROOT"
        echo ""
        continue
      fi
      BUILD_DB_PORT="$TUNNEL_LOCAL_PORT"
    fi

    # DATABASE_URL for build - connect to Docker DB via localhost with dynamic port
    export DATABASE_URL="postgresql://${DB_USER:-lena_user}:${ENCODED_PASSWORD}@localhost:${BUILD_DB_PORT}/${DB_NAME}?schema=public"
    echo "DATABASE_URL configured for ${DB_USER:-lena_user}@localhost:${BUILD_DB_PORT}/${DB_NAME}"
  elif [ "$HAS_DB_SERVICE" -gt 0 ]; then
    # ${app} явно объявляет db-сервис в ${COMPOSE_FILE}, но ${ENV_FILE_NAME} не найден в
    # apps/${app}/ на момент проверки — блок выше молча пропускался целиком, включая
    # DATABASE_URL и последующий шаг применения миграций (711 ниже, тот же гейт), без единой
    # строки в логе деплоя. На практике это выглядит как здоровый деплой, который на самом
    # деле оставляет БД непримигрированной — обнаружено на первом staging-деплое domwellbes
    # (BlackCove создал .env.staging позже, чем скрипт успел его проверить).
    echo -e "${RED}⚠️  ${ENV_FILE_NAME} not found for ${app} in $(pwd) — skipping DB startup, DATABASE_URL export and migrations for this deploy.${NC}"
    echo -e "${RED}   If ${app} needs a database, create ${ENV_FILE_NAME} BEFORE running this deploy and re-run.${NC}"
  fi

  cd "$WORKSPACE_ROOT"

  # Generate Prisma Client and ZenStack if needed (DATABASE_URL must be set before this)
  if [ -f "$APP_DIR/schema.zmodel" ]; then
    echo -e "${YELLOW}🔧 Generating Prisma Client and ZenStack for ${app}...${NC}"

    # Force regeneration without cache to ensure fresh Prisma client
    # IMPORTANT: zenstack:generate already runs prisma generate internally
    # DO NOT run db:generate after this - it would overwrite src/generated/prisma/ 
    # and delete the index.ts file created by zenstack:generate
    echo "Running zenstack:generate without cache..."
    if ! nx zenstack:generate $app --skip-nx-cache; then
      echo -e "${RED}❌ ZenStack generation failed${NC}"
      exit 1
    fi

    echo -e "${GREEN}✅ Prisma Client and ZenStack generated successfully${NC}"
  fi

  cd "$APP_DIR"

  if [ -n "$BUILD_ENV_FILE" ] && [ "$HAS_DB_SERVICE" -gt 0 ]; then

    # Apply migrations before build (so Next.js can pre-render with actual schema)
    echo "Applying database migrations..."
    cd "$WORKSPACE_ROOT"
    cd "$APP_DIR"
    # ⚠️ Prisma 7 + prisma.config.ts (все приложения кроме label-printer-desktop, который не
    # деплоится этим скриптом): CLI сам резолвит и schema, и migrations.path из конфига при
    # запуске БЕЗ --schema (тот же вызов, что и в рабочих nx-таргетах db:migrate/db:migrate:deploy —
    # `cwd: apps/<app>`, никакого --schema). Раньше здесь был хардкод `--schema
    # src/generated/schema.prisma` — для driving-school (shared-lib паттерн, schema.prisma
    # генерируется в libs/driving-school-db/, а migrations лежат в apps/driving-school/prisma/
    # migrations/) путь не совпадал, скрипт молча писал "Schema not found" и пропускал ВЕСЬ шаг
    # миграций без ошибки (в т.ч. на production — найдено при staging e2e §18.6 Сессия J).
    # Передавать --schema на резолвленный из schema.zmodel путь тоже было бы неверно: Prisma
    # тогда искал бы migrations рядом со schema.prisma (в libs/), а не в apps/.../prisma/migrations,
    # где они реально лежат — конфиг в prisma.config.ts специально держит эти два пути вместе.
    USE_PRISMA_CONFIG=0
    SCHEMA_PATH="src/generated/schema.prisma"
    if [ -f "prisma.config.ts" ]; then
      USE_PRISMA_CONFIG=1
    fi
    if [ "$USE_PRISMA_CONFIG" = "1" ] || [ -f "$SCHEMA_PATH" ]; then
      PRISMA_SCHEMA_FLAG=()
      if [ "$USE_PRISMA_CONFIG" != "1" ]; then
        PRISMA_SCHEMA_FLAG=(--schema "$SCHEMA_PATH")
      fi
      # Различаем «нет миграций к применению» (status: exit 0) и реальную работу/ошибку.
      # Раньше падение migrate deploy давало warning и деплой продолжался поверх
      # недомигрированной БД — теперь ошибка миграции прерывает деплой приложения.
      if DATABASE_URL="$DATABASE_URL" npx prisma migrate status "${PRISMA_SCHEMA_FLAG[@]}" > /dev/null 2>&1; then
        echo -e "${BLUE}ℹ️  No pending migrations for ${app}${NC}"
      else
        # Перед миграцией — дамп прод-БД (защита данных; окно потери между ночными
        # бэкапами — до 24ч). Обход только явный: SKIP_PREMIGRATE_DUMP=1
        DUMP_DIR="${PRE_MIGRATE_DUMP_DIR:-/home/deploy/pre-migrate-dumps}"
        if [ "${SKIP_PREMIGRATE_DUMP:-0}" != "1" ] && [ "$REMOTE_RELEASE" = true ]; then
          # pg_dump живёт рядом с БД, то есть на s2: просим s2 снять дамп (forced-command
          # deploy-release-entry.sh → deploy-release.sh dump). Хранится там же, в pre-migrate-dumps.
          echo -e "${YELLOW}💾 Pre-migrate dump на s2 (${app})...${NC}"
          if ! remote_ssh "dump ${app} $(git -C "$WORKSPACE_ROOT" rev-parse --short HEAD)"; then
            echo -e "${RED}❌ Pre-migrate dump на s2 не удался для ${app} — деплой прерван (миграция без бэкапа запрещена; явный обход: SKIP_PREMIGRATE_DUMP=1)${NC}"
            FAILED_APPS+=("$app")
            cd "$WORKSPACE_ROOT"
            echo ""
            continue
          fi
        elif [ "${SKIP_PREMIGRATE_DUMP:-0}" != "1" ]; then
          mkdir -p "$DUMP_DIR"
          DUMP_FILE="${DUMP_DIR}/${app}-$(git -C "$WORKSPACE_ROOT" rev-parse --short HEAD)-$(date +%Y%m%d-%H%M%S).sql.gz"
          # Имя контейнера БД — из compose (container_name под сервисом db:), fallback на конвенцию <app>-db.
          # Якорь на ровно 2 пробела отступа (top-level ключ сервиса под `services:`) — иначе
          # матчится и вложенный `depends_on: \n  db: \n    condition: ...`, который в файле может
          # стоять раньше настоящего services.db: (см. .claude/docs/deploy-affected-premigrate-dump-wrong-container.md)
          DB_CONTAINER=$(awk '/^  [A-Za-z0-9_-]+:[[:space:]]*$/{f=($0 ~ /^  db:[[:space:]]*$/)?1:0} f && /container_name:/{print $2; exit}' "$COMPOSE_FILE")
          DB_CONTAINER="${DB_CONTAINER:-${app}-db}"
          echo -e "${YELLOW}💾 Pre-migrate dump (${DB_CONTAINER}): ${DUMP_FILE}${NC}"
          docker exec "$DB_CONTAINER" pg_dump -U "${DB_USER:-lena_user}" "${DB_NAME}" | gzip > "$DUMP_FILE"
          DUMP_RC=${PIPESTATUS[0]}
          if [ "$DUMP_RC" = "0" ] && [ -s "$DUMP_FILE" ]; then
            # Ротация: храним последние 3 дампа этого приложения
            ls -1t "${DUMP_DIR}/${app}-"*.sql.gz 2>/dev/null | tail -n +4 | xargs -r rm -f
            echo -e "${GREEN}✅ Pre-migrate dump created${NC}"
          else
            rm -f "$DUMP_FILE"
            echo -e "${RED}❌ Pre-migrate dump failed for ${app} — деплой прерван (миграция без бэкапа запрещена; явный обход: SKIP_PREMIGRATE_DUMP=1)${NC}"
            FAILED_APPS+=("$app")
            cd "$WORKSPACE_ROOT"
            echo ""
            continue
          fi
        else
          echo -e "${YELLOW}⚠️  SKIP_PREMIGRATE_DUMP=1 — миграция без предварительного дампа${NC}"
        fi

        if DATABASE_URL="$DATABASE_URL" npx prisma migrate deploy "${PRISMA_SCHEMA_FLAG[@]}"; then
          echo -e "${GREEN}✅ Migrations applied${NC}"
        else
          echo -e "${RED}❌ Migration failed for ${app} — деплой прерван, старый контейнер не тронут. Дамп до миграции: ${DUMP_DIR}${NC}"
          FAILED_APPS+=("$app")
          cd "$WORKSPACE_ROOT"
          echo ""
          continue
        fi
      fi
    else
      echo -e "${YELLOW}⚠️  Schema not found at $SCHEMA_PATH (нет prisma.config.ts)${NC}"
    fi
  elif [ -n "$BUILD_ENV_FILE" ]; then
    echo -e "${BLUE}ℹ️  No database service defined, skipping DB setup${NC}"
    # Still load env file for other variables
    set -a
    source "${BUILD_ENV_FILE}"
    set +a
  fi

  cd "$WORKSPACE_ROOT"

  # Verify critical env variables are loaded (for debugging build failures)
  if [ -n "$BUILD_ENV_FILE" ]; then
    echo -e "${BLUE}ℹ️  Checking env variables...${NC}"
    [ -n "$BETTER_AUTH_SECRET" ] && echo "  ✓ BETTER_AUTH_SECRET set" || echo "  ✗ BETTER_AUTH_SECRET missing"
    [ -n "$AUTH_GOOGLE_ID" ] && echo "  ✓ AUTH_GOOGLE_ID set" || echo "  ✗ AUTH_GOOGLE_ID missing"
    [ -n "$AUTH_GOOGLE_SECRET" ] && echo "  ✓ AUTH_GOOGLE_SECRET set" || echo "  ✗ AUTH_GOOGLE_SECRET missing"

    # Re-export critical variables explicitly (in case source didn't work due to CRLF)
    if [ -z "$BETTER_AUTH_SECRET" ] || [ -z "$AUTH_GOOGLE_ID" ]; then
      echo -e "${YELLOW}⚠️  Re-reading env file with CRLF fix...${NC}"
      while IFS='=' read -r key value; do
        # Skip comments and empty lines
        [[ "$key" =~ ^#.*$ ]] && continue
        [[ -z "$key" ]] && continue
        # Remove carriage return if present
        key=$(echo "$key" | tr -d '\r')
        value=$(echo "$value" | tr -d '\r')
        export "$key=$value"
      done < "${WORKSPACE_ROOT}/${APP_DIR}/${BUILD_ENV_FILE}"
    fi
  fi

  # Чистим ВЫХОДНЫЕ артефакты предыдущей сборки, но не весь .next.
  # В .next/turbopack лежит persistent filesystem cache Turbopack — в Next 16
  # (experimental.turbopackFileSystemCacheForBuild) он включён по умолчанию. Прежний
  # `rm -rf "$APP_DIR/.next"` сносил его вместе со всем остальным, из-за чего КАЖДАЯ сборка
  # была холодной: dsperevod показывал "Compiled successfully in 14.4min" на приложении из
  # 109 tsx и 63 роутов. Полная чистка по-прежнему доступна флагом --clean.
  echo -e "${YELLOW}🧹 Clearing build caches for ${app}...${NC}"
  if [ "$CLEAN_INSTALL" = true ]; then
    rm -rf "$APP_DIR/.next" 2>/dev/null || true
  else
    rm -rf "$APP_DIR/.next/standalone" "$APP_DIR/.next/static" "$APP_DIR/.next/server" 2>/dev/null || true
    rm -rf "$APP_DIR/.next/build" "$APP_DIR/.next/types" 2>/dev/null || true
  fi
  rm -rf "$APP_DIR/out" 2>/dev/null || true
  rm -rf "node_modules/.cache" 2>/dev/null || true

  phase_marker build start

  # Determine app type: Next.js (static/standalone) or Node.js (esbuild/bun)
  IS_STATIC_EXPORT=false
  IS_NEXTJS_APP=false
  IS_NODE_APP=false

  if [ -f "$APP_DIR/next.config.mjs" ] || [ -f "$APP_DIR/next.config.js" ] || [ -f "$APP_DIR/next.config.ts" ]; then
    IS_NEXTJS_APP=true
    if grep -q "output.*['\"]export['\"]" "$APP_DIR/next.config.mjs" 2>/dev/null || \
       grep -q "output.*['\"]export['\"]" "$APP_DIR/next.config.js" 2>/dev/null || \
       grep -q "output.*['\"]export['\"]" "$APP_DIR/next.config.ts" 2>/dev/null; then
      IS_STATIC_EXPORT=true
      echo -e "${BLUE}ℹ️  Next.js static export detected for ${app}${NC}"
    else
      echo -e "${BLUE}ℹ️  Next.js standalone detected for ${app}${NC}"
    fi
  else
    IS_NODE_APP=true
    echo -e "${BLUE}ℹ️  Node.js app detected for ${app} (builds inside Docker)${NC}"
  fi

  # Skip local build for Node.js apps (they build inside Docker)
  if [ "$IS_NODE_APP" = true ]; then
    echo -e "${BLUE}ℹ️  Skipping local build (Node.js app builds inside Docker)${NC}"
  else
    # Determine build command (some apps need special build targets)
    BUILD_TARGET="build"
    if [ "$IS_STATIC_EXPORT" = true ]; then
      # Check if build:production target exists (handles RSC path fixes for Next.js 16)
      if nx show project $app --json 2>/dev/null | grep -q '"build:production"'; then
        BUILD_TARGET="build:production"
        echo -e "${BLUE}ℹ️  Using build:production target (includes RSC path fixes)${NC}"
      fi
    else
      # Check if build:webpack target exists (for low-RAM servers, uses webpack instead of Turbopack)
      if nx show project $app --json 2>/dev/null | grep -q '"build:webpack"'; then
        BUILD_TARGET="build:webpack"
        echo -e "${BLUE}ℹ️  Using build:webpack target (webpack instead of Turbopack for low-RAM servers)${NC}"
      fi
    fi

    # git short SHA как release GlitchTip (PLAN-INFRA-4.md §70 п.6) — экспортируется ДО nx build,
    # т.к. NEXT_PUBLIC_GLITCHTIP_RELEASE инлайнится в клиентский бандл на этой стадии, а не позже
    # (nextjs-public-env-build-time-inlining.md). Безвреден для приложений без GlitchTip — просто
    # неиспользуемая переменная окружения. Остаётся exported до `docker compose up` ниже — там же
    # интерполируется в GLITCHTIP_RELEASE/NEXT_PUBLIC_GLITCHTIP_RELEASE compose-файла (если у
    # приложения эти ключи объявлены).
    export GLITCHTIP_RELEASE="$(git rev-parse --short HEAD)"
    export NEXT_PUBLIC_GLITCHTIP_RELEASE="$GLITCHTIP_RELEASE"

    # Build the application
    NX_CACHE_FLAG=""
    if [ "$SKIP_NX_CACHE" = true ]; then
      NX_CACHE_FLAG="--skip-nx-cache"
      # Также очищаем локальный Nx кэш для этого приложения. NX_CACHE_DIRECTORY — только
      # свой каталог по окружению (PLAN-INFRA-6.md §157 задача №1), не оба сразу.
      echo -e "${YELLOW}🧹 Clearing Nx cache...${NC}"
      rm -rf "${NX_CACHE_DIRECTORY:-.nx/cache}" 2>/dev/null || true
      echo -e "${YELLOW}🔨 Building ${app} with ${BUILD_TARGET} (cache disabled)...${NC}"
    else
      echo -e "${YELLOW}🔨 Building ${app} with ${BUILD_TARGET} (Nx cache enabled)...${NC}"
    fi
    # Увеличиваем лимит памяти Node.js для билда (export нужен для worker-процессов Next.js)
    # --parallel=1 ограничивает параллелизм Nx (предотвращает OOM на серверах с малым количеством RAM)
    export NODE_OPTIONS="--max-old-space-size=8192"
    if nx $BUILD_TARGET $app --verbose --parallel=1 $NX_CACHE_FLAG; then
      echo -e "${GREEN}✅ Build completed for ${app}${NC}"
    else
      echo -e "${RED}❌ Build failed for ${app}${NC}"
      phase_marker build fail
      FAILED_APPS+=("$app")
      echo ""
      continue
    fi
  fi

  # PLAN-INFRA-1.md §19.1 Трек 1 — блокирующий гейт типов. `nx typecheck:tsgo` — единственная
  # реальная проверка типов в проекте, до этого нигде не вызывалась автоматически (ни в CI, ни в
  # git-хуках, ни здесь) — держалась только на ручной дисциплине «прогнал перед коммитом».
  # Без условия по $DEPLOY_ENV — одинаково для прода (s2) и стейджа (s1), для всех приложений.

  # Результат e2e-гейта проверяется в Deploy MCP, но не передаётся сюда для ревизии сборки.
  # Членство в E2E_GATED_APPS не подтверждает прогон на staging, в том числе при резервном SSH.
  TYPECHECK_TARGET="typecheck:tsgo"
  if ! nx show project "$app" --json 2>/dev/null | grep -q '"typecheck:tsgo"'; then
    # dashboard-agent предоставляет typecheck без отдельного typecheck:tsgo.
    TYPECHECK_TARGET="typecheck"
  fi
  echo -e "${YELLOW}🔎 Typecheck (${TYPECHECK_TARGET}) for ${app}...${NC}"
  if nx "$TYPECHECK_TARGET" "$app"; then
    echo -e "${GREEN}✅ Typecheck passed for ${app}${NC}"
  else
    echo -e "${RED}❌ Typecheck failed for ${app} — деплой прерван${NC}"
    phase_marker build fail
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # Check for build output (skip for Node.js apps - they build inside Docker)
  if [ "$IS_NODE_APP" = true ]; then
    echo -e "${BLUE}ℹ️  Skipping build output check (Node.js app builds inside Docker)${NC}"
  elif [ "$IS_STATIC_EXPORT" = true ]; then
    # Static export: check for out/ directory
    if [ ! -d "$APP_DIR/out" ]; then
      echo -e "${RED}❌ Build output not found for ${app} (out/)${NC}"
      phase_marker build fail
      FAILED_APPS+=("$app")
      echo ""
      continue
    fi
    echo -e "${GREEN}✅ Static export output found: out/${NC}"
  else
    # Standalone: check for .next/standalone
    if [ ! -d "$APP_DIR/.next/standalone" ]; then
      echo -e "${RED}❌ Build output not found for ${app} (.next/standalone)${NC}"
      phase_marker build fail
      FAILED_APPS+=("$app")
      echo ""
      continue
    fi
  fi

  # Sourcemaps → GlitchTip (PLAN-INFRA-4.md §70 п.6) — только для Next.js-приложений, реально
  # подключивших @letar/glitchtip на клиенте, и только если productionBrowserSourceMaps дал
  # .js.map в сборке. Некритично для деплоя — при неудаче предупреждаем и продолжаем, не роняем
  # FAILED_APPS: отсутствие sourcemaps ухудшает диагностику ошибок, но не сам деплой.
  if [ "$IS_NEXTJS_APP" = true ] && [ -d "$APP_DIR/.next/static" ] \
    && grep -q "@letar/glitchtip" "$APP_DIR/src/instrumentation-client.ts" 2>/dev/null \
    && find "$APP_DIR/.next/static" -name '*.js.map' -print -quit | grep -q .; then
    if decrypt_glitchtip_sourcemaps_token; then
      echo -e "${YELLOW}🗺️  Загрузка sourcemaps в GlitchTip для ${app} (release=${GLITCHTIP_RELEASE})...${NC}"
      if GLITCHTIP_SOURCEMAPS_AUTH_TOKEN="$GLITCHTIP_SOURCEMAPS_AUTH_TOKEN" \
        node "$WORKSPACE_ROOT/scripts/glitchtip-upload-sourcemaps.mjs" "$app" "$GLITCHTIP_RELEASE"; then
        echo -e "${GREEN}✅ Sourcemaps загружены${NC}"
      else
        echo -e "${YELLOW}⚠️  Загрузка sourcemaps не удалась — деплой продолжается без них${NC}"
        strip_public_sourcemaps
      fi
    else
      echo -e "${YELLOW}⚠️  GLITCHTIP_SOURCEMAPS_AUTH_TOKEN недоступен — пропускаю загрузку sourcemaps${NC}"
      strip_public_sourcemaps
    fi
  fi

  # Build Docker image
  echo -e "${YELLOW}🐳 Building Docker image for ${app}...${NC}"

  DOCKER_IMAGE="${app}${DOCKER_TAG_SUFFIX}"
  # Build from workspace root as context, with app-specific Dockerfile
  cd "$WORKSPACE_ROOT"
  # Дублирующий тег по git SHA — откат без пересборки: docker compose up с <app>:<sha>
  GIT_SHORT_SHA=$(git rev-parse --short HEAD)
  SHA_IMAGE="${app}:${GIT_SHORT_SHA}"
  # --remote-release: третий тег — адрес в registry, откуда образ заберёт s2
  REGISTRY_IMAGE="${REGISTRY_HOST}/${app}:${GIT_SHORT_SHA}"
  REGISTRY_TAG_ARGS=()
  if [ "$REMOTE_RELEASE" = true ]; then
    REGISTRY_TAG_ARGS=(-t "$REGISTRY_IMAGE")
  fi
  if docker build -f "$APP_DIR/Dockerfile.production" -t "$DOCKER_IMAGE" -t "$SHA_IMAGE" "${REGISTRY_TAG_ARGS[@]}" .; then
    echo -e "${GREEN}✅ Docker image built: ${DOCKER_IMAGE} (+ rollback tag ${SHA_IMAGE})${NC}"
    # Ретеншн sha-тегов: храним последние 3 (docker images сортирует по дате создания);
    # rmi по тегу лишь снимает тег — образ под :latest/:staging не удаляется
    docker images "${app}" --format '{{.Tag}}' | grep -E '^[0-9a-f]{7,12}$' | tail -n +4 \
      | xargs -r -I{} docker rmi "${app}:{}" 2> /dev/null || true
    # Публикация образа входит в build-фазу: «сборка прошла» без push бессмысленна, s2 нечего катить
    if [ "$REMOTE_RELEASE" = true ]; then
      echo -e "${YELLOW}📤 docker push ${REGISTRY_IMAGE}...${NC}"
      if ! registry_login || ! docker push "$REGISTRY_IMAGE"; then
        echo -e "${RED}❌ Не удалось отправить образ ${app} в registry — деплой прерван (s2 не тронут)${NC}"
        phase_marker build fail
        FAILED_APPS+=("$app")
        echo ""
        continue
      fi
      echo -e "${GREEN}✅ Образ отправлен в registry: ${REGISTRY_IMAGE}${NC}"
      # Локальный registry-тег на s1 не нужен — образ остаётся под <app>:latest и <app>:<sha>
      docker rmi "$REGISTRY_IMAGE" >/dev/null 2>&1 || true
    fi
    phase_marker build ok
  else
    echo -e "${RED}❌ Docker build failed for ${app}${NC}"
    phase_marker build fail
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # --remote-release: запуск — на s2. Один вызов forced-command; вывод release-фазы (в том числе
  # ::phase:-маркеры rollout/wait-healthy) идёт обратно по SSH в общий лог этого деплоя, поэтому
  # deploy_status на s1 видит обе фазы. Любой ненулевой код = деплой не удался.
  if [ "$REMOTE_RELEASE" = true ]; then
    echo -e "${YELLOW}🚀 Релиз ${app} на s2 (образ ${GIT_SHORT_SHA})...${NC}"
    if remote_ssh "release ${app} ${GIT_SHORT_SHA}"; then
      DEPLOYED_APPS+=("$app")
      echo -e "${GREEN}✅ ${app} выкачен на s2${NC}"
      if [ "$RUN_SEED" = true ]; then
        # nx и prisma есть только здесь (на s2 после переезда их не будет), БД — через тот же туннель
        echo -e "${YELLOW}🌱 Running db:seed for ${app} (через туннель к s2)...${NC}"
        SEED_DATABASE_URL="postgresql://${DB_USER:-lena_user}:${ENCODED_PASSWORD}@localhost:${BUILD_DB_PORT}/${DB_NAME}?schema=public"
        if run_app_seed "$SEED_DATABASE_URL" "$app"; then
          echo -e "${GREEN}✅ Seed completed for ${app}${NC}"
        else
          echo -e "${RED}⚠️  Seed failed for ${app} (deploy succeeded)${NC}"
        fi
      fi
    else
      echo -e "${RED}❌ Релиз ${app} на s2 не удался (образ ${GIT_SHORT_SHA} уже в registry). Причина — в выводе release-фазы выше${NC}"
      FAILED_APPS+=("$app")
    fi
    cd "$WORKSPACE_ROOT"
    echo ""
    continue
  fi

  # Deploy with Docker Compose
  echo -e "${YELLOW}🔄 Deploying ${app} containers...${NC}"
  cd "$APP_DIR"

  # Find env file
  ENV_FILE=""
  if [ -f "$ENV_FILE_NAME" ]; then
    ENV_FILE="$ENV_FILE_NAME"
  else
    echo -e "${RED}❌ No $ENV_FILE_NAME found for ${app}${NC}"
    cd "$WORKSPACE_ROOT"
    FAILED_APPS+=("$app")
    echo ""
    continue
  fi

  # Prepare DATABASE_URL with encoded password for the container
  # Source the env file to get DB_PASSWORD
  set -a
  # shellcheck source=/dev/null
  source "${ENV_FILE}"
  set +a

  # Generate DATABASE_URL with proper postgres container name
  if [ -n "$DB_PASSWORD" ]; then
    # Extract DB user and name from docker-compose
    # ⚠️ См. разбор того же паттерна выше (~строка 841) — аудит 2026-08-28 подтвердил, что
    # POSTGRES_USER/POSTGRES_DB не дублируются ни в одном apps/*/docker-compose*.yml, риска нет.
    DB_USER=$(grep "POSTGRES_USER:" $COMPOSE_FILE | awk '{print $2}' | head -1)
    DB_NAME=$(grep "POSTGRES_DB:" $COMPOSE_FILE | awk '{print $2}' | head -1)
    # Get postgres container_name — по соглашению монорепо это всегда "${app}-db"
    POSTGRES_CONTAINER="${app}-db"

    export DATABASE_URL="postgresql://${DB_USER:-lena_user}:${DB_PASSWORD}@${POSTGRES_CONTAINER}:5432/${DB_NAME}?schema=public"
    echo "DATABASE_URL: ${DB_USER:-lena_user}@${POSTGRES_CONTAINER}:5432/${DB_NAME}"
  fi

  # Run docker-compose from app directory
  # Self-deploy: приложения, которые сами хостят канал, через который идёт этот же деплой
  # (dashboard — process supervisor UI на 3002; dashboard-agent — deploy-mcp туннель на 3100,
  # через nsenter-спавн деплоя проходит именно через его контейнер). force-recreate убивает
  # старый контейнер, а с ним — cgroup, в которой живёт сам процесс деплоя.
  #
  # ⚠️ nohup+setsid НЕ РАБОТАЕТ здесь (проверено живым деплоем 2026-07-29, коммит fd1f8c6a):
  # setsid отвязывает процесс от сессии/терминала, но НЕ от cgroup — при docker stop/rm
  # процессы внутри cgroup контейнера убиваются независимо от того, что они уже в новой
  # сессии. Detached-скрипт обрывался ровно на "Recreate", не доходя до собственного запуска
  # (диагностировал BlackCove, message #870). Нужен реальный выход из cgroup контейнера —
  # даёт systemd-run, создающий transient-unit в system.slice (или user.slice), полностью
  # отдельной от cgroup докера.
  phase_marker rollout start

  # Bind-mount каталоги сервиса app (uploads/, private-uploads/…) — владельцем рантайм-пользователь
  # образа (nextjs, uid 1001), а не deploy (1000) или root (если каталог создал сам compose).
  # Иначе любая запись из контейнера падает EACCES — так на domwellbes молча ломались выпуск КП
  # (staging, s1) и загрузка картинок в админке (прод, s2). Разбор:
  # .claude/docs/docker-bind-mount-uid-gid-mismatch.md. Провал — стоп деплоя приложения: старый
  # контейнер пишет в тот же каталог и сломан так же, а предупреждение в логе никто не читает.
  if ! bash "$WORKSPACE_ROOT/scripts/ensure-writable-mounts.sh" "$WORKSPACE_ROOT/$APP_DIR" "$COMPOSE_FILE" "$DOCKER_IMAGE"; then
    echo -e "${RED}❌ ${app}: bind-mount каталоги не пишутся рантайм-пользователем образа — деплой остановлен${NC}"
    phase_marker rollout fail
    FAILED_APPS+=("$app")
    cd "$WORKSPACE_ROOT"
    echo ""
    continue
  fi

  DEPLOY_SUCCEEDED=false
  if [ "$app" = "dashboard" ] || [ "$app" = "dashboard-agent" ]; then
    echo -e "${YELLOW}⚠️  ${app} self-deploy: detached restart через systemd-run (переживает уничтожение cgroup собственного контейнера)${NC}"

    if [ "$app" = "dashboard" ]; then
      OLD_CONTAINER="dashboard-app"
      POST_START_CMD="curl -s http://localhost:3002/api/monitoring/auto-start > /dev/null 2>&1 || true"
    else
      # container_name у dashboard-agent — "dashboard-agent" (без суффикса -app, в отличие
      # от остальных приложений монорепо), задан в docker-compose.production.yml.
      OLD_CONTAINER="dashboard-agent"
      POST_START_CMD="true"
    fi

    # Скрипт сам себе задаёт лог (exec > ... 2>&1) — не зависит от того, как его запустили
    # (systemd-run пишет stdout юнита в journal, не в перенаправление вызывающей команды).
    # GLITCHTIP_RELEASE пробрасывается через переменную $GIT_SHORT_SHA, вычисленную выше по
    # скрипту (строка ~1192): heredoc без кавычек у RESTART_EOF раскрывает её уже при записи
    # файла — `sudo -n systemd-run` в отдельном процессе не наследует export родительского
    # bash, поэтому обычный `export` перед этим блоком (как для остальных приложений,
    # строка ~1113) сюда не долетает.
    RESTART_SCRIPT="/tmp/${app}-restart-$$.sh"
    RESTART_LOG="/tmp/${app}-restart-$$.log"
    cat > "$RESTART_SCRIPT" << RESTART_EOF
#!/bin/bash
exec > "${RESTART_LOG}" 2>&1
sleep 3
# Stop and remove old container if exists
docker stop ${OLD_CONTAINER} 2>/dev/null || true
docker rm ${OLD_CONTAINER} 2>/dev/null || true
cd "${WORKSPACE_ROOT}/${APP_DIR}"
export GLITCHTIP_RELEASE="${GIT_SHORT_SHA}"
export NEXT_PUBLIC_GLITCHTIP_RELEASE="${GIT_SHORT_SHA}"
docker compose -f $COMPOSE_FILE --env-file $ENV_FILE_NAME up -d app
sleep 5
${POST_START_CMD}
docker logs --tail 10 ${OLD_CONTAINER}
RESTART_EOF
    chmod +x "$RESTART_SCRIPT"

    RESTART_UNIT="${app}-restart-$$"
    # ⚠️ Вызов systemd-run должен стоять именно в условии if (не в then-блоке) — при `set -e`
    # (действует всю жизнь скрипта, см. строку 2) ненулевой exit-код внутри then-блока убивает
    # ВЕСЬ deploy-affected.sh, а не только эту ветку. Так и произошло с первой версией фикса
    # (0.9.9, попытка 1): голый `systemd-run --unit=...` без sudo падал с "Interactive
    # authentication required" (polkit не даёт непривилегированному deploy стартовать unit в
    # system.slice без интерактивной авторизации) — команда была в then-блоке, скрипт падал
    # сразу после warning-строки, ни разу не добравшись до fallback (диагностировал BlackCove,
    # message #875, проверил вручную на s2: `sudo -n systemd-run` работает, голый — нет).
    # --collect: юнит и его результат удаляются автоматически после завершения (не копится
    # в `systemctl list-units --failed`). Без --scope — транзиентный service, а не scope:
    # запускается в фоне, systemd-run возвращает управление сразу, не блокируя деплой.
    if command -v systemd-run >/dev/null 2>&1 \
      && sudo -n systemd-run --unit="$RESTART_UNIT" --collect -- bash "$RESTART_SCRIPT" >/dev/null 2>&1; then
      echo -e "${GREEN}✅ ${app} restart scheduled via sudo systemd-run (unit: ${RESTART_UNIT})${NC}"
    else
      echo -e "${RED}❌ sudo systemd-run недоступен на этом хосте (нет passwordless sudo или systemd-run) — fallback на nohup+setsid, который НЕ переживает уничтожение cgroup контейнера (известно не работает для self-deploy, см. комментарий выше)${NC}"
      nohup setsid bash "$RESTART_SCRIPT" > /dev/null 2>&1 &
    fi

    echo -e "${BLUE}ℹ️  ${app} will restart in ~5 seconds (log: ${RESTART_LOG})${NC}"
    DEPLOY_SUCCEEDED=true
  elif grep -vE '^[[:space:]]*#' "$COMPOSE_FILE" 2> /dev/null | grep -qE "letar\.rollout:[[:space:]]*['\"]?true['\"]?"; then
    # Strangler-переход на zero-downtime rollout (§18.6 Сессия G): opt-in через label
    # letar.rollout: 'true' в docker-compose.production.yml сервиса app (пилот на `time`
    # пройден чисто 2026-07-12, тираж на остальные приложения — в процессе). Детект
    # закомментированных строк исключён (`grep -v '^\s*#'` перед проверкой label) — иначе
    # `# labels:\n#   letar.rollout: 'true'` (temp-выключенный на приложениях в процессе
    # миграции, напр. form-docs) ложно матчился и заворачивал на rollout-путь, который сразу
    # падал в doctor (корректно, но зря) — найдено при тираже на form-docs 2026-07-12.
    # Откат = убрать/закомментировать label, старый force-recreate путь работает без изменений.
    echo -e "${YELLOW}🔀 ${app}: label letar.rollout=true — zero-downtime rollout (libs/deploy-engine)${NC}"
    GIT_SHORT_SHA_ROLLOUT=$(git -C "$WORKSPACE_ROOT" rev-parse --short HEAD)
    # §48 M3: opt-in на Traefik как прокси-провайдер через второй label, тем же паттерном что
    # letar.rollout выше — без label PROXY_KIND_ARGS пустой, cli.ts берёт дефолт 'npm', поведение
    # остальных rollout-приложений не меняется.
    PROXY_KIND_ARGS=()
    if grep -vE '^[[:space:]]*#' "$COMPOSE_FILE" 2> /dev/null | grep -qE "letar\.proxy-kind:[[:space:]]*['\"]?traefik['\"]?"; then
      PROXY_KIND_ARGS=(--proxy-kind traefik)
    fi
    # При первом выпуске «Меры» rollout ещё не может найти контейнер для замены.
    if [ "$app" = "mera" ] && [ -z "$(get_last_deploy_commit "$app")" ] \
      && EXISTING_APP_IDS=$(docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps --all --quiet app) \
      && [ -z "$EXISTING_APP_IDS" ]; then
      echo -e "${YELLOW}🔀 ${app}: first deployment — starting a single container${NC}"
      if DEPLOY_TAG="$GIT_SHORT_SHA_ROLLOUT" docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --wait --wait-timeout 180 app; then
        echo -e "${GREEN}✅ First deployment completed for ${app}!${NC}"
        DEPLOY_SUCCEEDED=true
      fi
    elif (cd "$WORKSPACE_ROOT" && bun run libs/deploy-engine/src/cli.ts rollout --app "$app" --deploy-tag "$GIT_SHORT_SHA_ROLLOUT" "${PROXY_KIND_ARGS[@]}"); then
      echo -e "${GREEN}✅ Rollout completed for ${app}!${NC}"
      DEPLOY_SUCCEEDED=true
    else
      echo -e "${RED}❌ Rollout failed for ${app}${NC}"
    fi
  elif docker compose -f $COMPOSE_FILE --env-file $ENV_FILE up -d --force-recreate app; then
    echo -e "${GREEN}✅ Deployment completed for ${app}!${NC}"
    DEPLOY_SUCCEEDED=true
  fi

  if [ "$DEPLOY_SUCCEEDED" = true ]; then
    phase_marker rollout ok
    DEPLOYED_APPS+=("$app")
    save_deploy_commit "$app" "$(git -C "$WORKSPACE_ROOT" rev-parse HEAD)"
    echo -e "${BLUE}💾 Saved deployment marker for ${app}${NC}"
    if [ "$RUN_SEED" = true ]; then
      echo -e "${YELLOW}🌱 Running db:seed for ${app}...${NC}"
      # db:seed выполняется на хосте через `nx run` (НЕ docker exec — prod-образ standalone,
      # без bun/prisma/seed.ts), поэтому нужен DATABASE_URL с localhost + маппинг порта, как на
      # шаге build/migrate (строка ~680) — а не docker-internal hostname (${app}-db) из
      # $DATABASE_URL выше: тот резолвится только изнутри docker-сети и с хоста даёт
      # `getaddrinfo ESERVFAIL` (найдено 2026-07-16, деплой auth-hub --seed для aprel8008-prod).
      SEED_DATABASE_URL="postgresql://${DB_USER:-lena_user}:${ENCODED_PASSWORD}@localhost:${DB_PORT:-5432}/${DB_NAME}?schema=public"
      if run_app_seed "$SEED_DATABASE_URL" "$app"; then
        echo -e "${GREEN}✅ Seed completed for ${app}${NC}"
      else
        echo -e "${RED}⚠️  Seed failed for ${app} (deploy succeeded)${NC}"
      fi
    fi
  else
    echo -e "${RED}❌ Deployment failed for ${app}${NC}"
    phase_marker rollout fail
    FAILED_APPS+=("$app")
  fi

  cd "$WORKSPACE_ROOT"
  echo ""
done

# Ожидание готовности контейнеров перед reload nginx
# Без этого NPM показывает default page пока контейнер стартует (5-10 мин даунтайм)
# --remote-release: ожидание healthcheck выполнено внутри release-фазы на s2, а контейнеров здесь нет
if [ ${#DEPLOYED_APPS[@]} -gt 0 ] && [ "$REMOTE_RELEASE" != true ]; then
  phase_marker wait-healthy start
  echo -e "${YELLOW}⏳ Waiting for containers to become healthy before reloading Nginx...${NC}"
  for app in "${DEPLOYED_APPS[@]}"; do
    if [ "$STAGING" = true ]; then
      APP_CONTAINER="${app}-staging-app"
    elif [ "$app" = "dashboard-agent" ]; then
      # container_name без суффикса -app (docker-compose.production.yml), в отличие от
      # остальных приложений монорепо — иначе docker inspect ниже не находит контейнер
      # и healthcheck-ожидание молча пропускается.
      APP_CONTAINER="dashboard-agent"
    else
      APP_CONTAINER="${app}-app"
    fi
    # Проверяем наличие healthcheck у контейнера
    HAS_HEALTHCHECK=$(docker inspect "$APP_CONTAINER" --format '{{.Config.Healthcheck}}' 2>/dev/null || echo "")
    if [ -n "$HAS_HEALTHCHECK" ] && [ "$HAS_HEALTHCHECK" != "<nil>" ]; then
      echo -e "${BLUE}  Waiting for ${APP_CONTAINER} healthcheck...${NC}"
      MAX_WAIT=120
      WAITED=0
      while [ $WAITED -lt $MAX_WAIT ]; do
        STATUS=$(docker inspect "$APP_CONTAINER" --format '{{.State.Health.Status}}' 2>/dev/null || echo "unknown")
        if [ "$STATUS" = "healthy" ]; then
          echo -e "${GREEN}  ✅ ${APP_CONTAINER} is healthy (${WAITED}s)${NC}"
          break
        fi
        sleep 3
        WAITED=$((WAITED + 3))
      done
      if [ $WAITED -ge $MAX_WAIT ]; then
        echo -e "${YELLOW}  ⚠️  ${APP_CONTAINER} not healthy after ${MAX_WAIT}s, proceeding anyway${NC}"
      fi
    else
      # Нет healthcheck — ждём фиксированное время
      echo -e "${BLUE}  No healthcheck for ${APP_CONTAINER}, waiting 10s...${NC}"
      sleep 10
    fi
  done
  phase_marker wait-healthy ok

  phase_marker nginx-reload start
  echo -e "${YELLOW}🔄 Reloading Nginx Proxy Manager to pick up new container IPs...${NC}"
  # Имя контейнера NPM различается по серверам: "nginx-proxy-manager" на s2 (прод),
  # "npm" на s1 (staging, поднят отдельно от canonical infra/nginx-proxy-manager/docker-compose.yml).
  NPM_CONTAINER=""
  for candidate in nginx-proxy-manager npm; do
    if docker exec "$candidate" nginx -s reload 2>/dev/null; then
      NPM_CONTAINER="$candidate"
      break
    fi
  done
  if [ -n "$NPM_CONTAINER" ]; then
    echo -e "${GREEN}✅ Nginx reloaded successfully (container: ${NPM_CONTAINER})${NC}"
    phase_marker nginx-reload ok
  elif docker ps --format '{{.Names}}' 2> /dev/null | grep -qx traefik; then
    # Сервер уже за Traefik (PLAN-INFRA.md §48). Reload'а не существует как понятия: Traefik
    # слушает docker-сокет и подхватывает новый контейнер сам. Отмечать это как fail нельзя —
    # провалившаяся фаза на каждом деплое приучает не смотреть на провалившиеся фазы.
    echo -e "${GREEN}✅ Traefik подхватит контейнер сам (nginx reload не требуется)${NC}"
    phase_marker nginx-reload ok
  else
    echo -e "${YELLOW}⚠️  Could not reload Nginx (container may not exist on this server)${NC}"
    phase_marker nginx-reload fail
  fi
  echo ""
fi

# Summary
echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  📊 Deployment Summary                                ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ ${#DEPLOYED_APPS[@]} -gt 0 ]; then
  echo -e "${GREEN}✅ Successfully deployed (${#DEPLOYED_APPS[@]}):${NC}"
  for app in "${DEPLOYED_APPS[@]}"; do
    echo -e "  • ${app}"
  done
  echo ""
fi

if [ ${#FAILED_APPS[@]} -gt 0 ]; then
  echo -e "${RED}❌ Failed deployments (${#FAILED_APPS[@]}):${NC}"
  for app in "${FAILED_APPS[@]}"; do
    echo -e "  • ${app}"
  done
  echo ""
  exit 1
fi

echo -e "${GREEN}🎉 All deployments completed successfully!${NC}"
echo ""

# Show logs for deployed apps (при --remote-release контейнер на s2, здесь логов нет)
if [ ${#DEPLOYED_APPS[@]} -eq 1 ] && [ "$REMOTE_RELEASE" != true ]; then
  app="${DEPLOYED_APPS[0]}"
  echo -e "${YELLOW}📋 Showing logs for ${app}:${NC}"
  cd "apps/${app}"
  docker compose -f $COMPOSE_FILE logs --tail=50 app
fi
