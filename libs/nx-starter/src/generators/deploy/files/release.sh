#!/bin/bash
set -euo pipefail
export LC_ALL=C
unset DOCKER_HOST DOCKER_CONTEXT COMPOSE_FILE COMPOSE_ENV_FILES COMPOSE_PROFILES COMPOSE_PROJECT_NAME LETAR_IMAGE LETAR_PORT
umask 077

action=${1:?}
project=${2:?}
[[ "$project" =~ ^[a-z][a-z0-9-]{1,60}$ ]]
database=${9:-none}
database_name=${10:--}
schema_compatible=${11:--}
environment=${12:-preview}
[[ "$database" =~ ^(none|postgres-compose|postgres-external)$ ]]
[[ "$database" = none || "$database_name" =~ ^[a-z][a-z0-9_]{0,62}$ ]]
[[ "$environment" =~ ^(preview|production)$ ]]
base="${HOME:?}/.local/share/letar/$project"
lock="$base/.release-lock"
state="$base/.release-state"
pending="$base/.release-pending"
releases="$base/releases"
temp=''
transition=''
active='-'
previous='-'
updated_at='-'
port='0'

fail() { printf '%s\n' "$*" >&2; exit 1; }
# DATABASE_FUNCTIONS
# INGRESS_FUNCTIONS
valid_id() { [[ "$1" =~ ^[0-9a-f]{64}$ ]]; }
valid_port() { [[ "$1" =~ ^[0-9]{1,5}$ && "$1" -le 65535 ]]; }
guard_workspace() {
  for directory in "$HOME/.local" "$HOME/.local/share" "$HOME/.local/share/letar" "$base"; do
    [[ -d "$directory" && ! -L "$directory" ]] || fail 'Рабочая область отсутствует или содержит символическую ссылку.'
  done
  local marker="$base/.letar-project"
  [[ -f "$marker" && ! -L "$marker" && "$(cat "$marker")" == "$project" ]] || fail 'Сначала выполни deploy:bootstrap.'
  for item in "$lock" "$state" "$state.new" "$pending" "$releases"; do
    [[ ! -L "$item" ]] || fail 'Служебное состояние релиза содержит символическую ссылку.'
  done
}

docker_local() {
  if [ "$docker_access" = sudo ]; then
    sudo -n docker --context default "$@"
  else
    docker --context default "$@"
  fi
}

read_state() {
  if [ -f "$state" ]; then
    IFS=$'\t' read -r active previous updated_at <"$state"
    valid_id "$active" && { [ "$previous" = '-' ] || valid_id "$previous"; } || fail 'Повреждено состояние релиза.'
  fi
}

read_release() {
  local path="$releases/$1"
  [[ -d "$path" && ! -L "$path" && -f "$path/release" && ! -L "$path/release" ]] || return 1
  IFS=$'\t' read -r source_revision image_id port image_signature <"$path/release" || return 1
  [[ "$source_revision" =~ ^([0-9a-f]{40}|[0-9a-f]{64}|local-[0-9a-f]{64})$ && "$image_id" =~ ^sha256:[0-9a-f]{64}$ ]] &&
    valid_port "$port" && valid_id "$image_signature"
}

image_tag() { printf 'letar-%s:%s\n' "$project" "${1#sha256:}"; }

# Хранилища Docker могут показывать ID индекса или конфигурации для одного образа.
image_signature() {
  local details result
  details=$(docker_local image inspect --format '{{.Os}}/{{.Architecture}} {{json .RootFS.Layers}} {{json .Config}}' "$1") || return 1
  [[ "$details" == linux/amd64\ * ]] || return 1
  result=$(printf '%s' "$details" | sha256sum)
  printf '%s\n' "${result%% *}"
}

compose() {
  local release=$1
  shift
  local source_revision image_id port image_signature
  read_release "$release" || return 1
  local files=(-f "$releases/$release/compose.yaml")
  if [ "$database" != none ] && [ -f "$database_compose" ]; then files+=(-f "$database_compose"); fi
  docker_local compose --project-name "$project" --project-directory "$base" \
    --env-file "$releases/$release/compose.env" "${files[@]}" "$@"
}

check_release() {
  local release=$1 source_revision image_id port image_signature
  read_release "$release" || return 1
  [ "$(image_signature "$(image_tag "$image_id")")" = "$image_signature" ] || return 1
  [ "$(compose "$release" config --images app)" = "$(image_tag "$image_id")" ]
}

activate() {
  local release=$1 source_revision image_id port image_signature container running_image address
  read_release "$release" || return 1
  check_release "$release" || return 1
  compose "$release" up -d --no-build --pull never --wait --wait-timeout 60 app >&2 || return 1
  container=$(compose "$release" ps -q app) || return 1
  [ -n "$container" ] || return 1
  running_image=$(docker_local inspect --format '{{.Image}}' "$container") || return 1
  [ "$(image_signature "$running_image")" = "$image_signature" ] || return 1
  [ "$(docker_local inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$container")" = healthy ] || return 1
  address=$(compose "$release" port app 3000) || return 1
  [[ "$address" =~ ^127\.0\.0\.1:[1-9][0-9]*$ ]]
}

restore_active() {
  local attempted=$1
  if [ "$active" != '-' ]; then
    database_supports "$active" || return 1
    activate "$active" || return 1
  elif [ "$database" != none ]; then
    compose "$attempted" rm --stop --force app >&2 || return 1
  else
    compose "$attempted" down >&2 || return 1
  fi
  rm -f -- "$pending"
}

clean_exit() {
  local code=$?
  if [ -n "$transition" ]; then
    read_state
    if [ "$active" = "$transition" ]; then
      rm -f -- "$pending"
    elif ! restore_active "$transition"; then
      echo 'Не удалось автоматически восстановить релиз. Повтори команду после проверки Docker.' >&2
      code=1
    fi
  fi
  if [ -n "$temp" ]; then
    rm -f -- "$temp/bundle.tar" "$temp/compose.yaml" "$temp/compose.env" "$temp/release"
    rmdir -- "$temp"
  fi
  exit "$code"
}
trap clean_exit EXIT
trap 'exit 1' HUP TERM INT

recover_pending() {
  [ -f "$pending" ] || return 0
  local interrupted
  read -r interrupted <"$pending"
  valid_id "$interrupted" || fail 'Повреждён журнал предыдущего выпуска.'
  if [ "$active" = "$interrupted" ]; then
    rm -f -- "$pending"
  else
    restore_active "$interrupted" || fail 'Не удалось восстановить предыдущий релиз после обрыва.'
  fi
}

switch_release() {
  local next=$1 stamp next_previous=$active
  if [ "$next" = "$active" ]; then
    activate "$next" || fail 'Активный релиз не прошёл проверку.'
    return
  fi
  check_release "$next" || fail 'Конфигурация Compose или образ релиза не прошли проверку.'
  printf '%s\n' "$next" >"$pending"
  transition=$next
  activate "$next" || fail 'Новый релиз не прошёл проверку. Восстанавливается прежнее состояние.'
  stamp=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
  printf '%s\t%s\t%s\n' "$next" "$next_previous" "$stamp" >"$state.new"
  mv -fT -- "$state.new" "$state"
  active=$next
  previous=$next_previous
  updated_at=$stamp
  transition=''
  rm -f -- "$pending"
}

stage_release() {
  local release=$1 uploaded_source=$2 uploaded_image=$3 uploaded_port=$4 expected_sha=$5 uploaded_signature=$6
  local source_revision image_id port image_signature tag receipt
  valid_id "$release" && valid_id "$expected_sha" && valid_port "$uploaded_port" && valid_id "$uploaded_signature" ||
    fail 'Некорректные данные выпуска.'
  [[ "$uploaded_source" =~ ^([0-9a-f]{40}|[0-9a-f]{64}|local-[0-9a-f]{64})$ && "$uploaded_image" =~ ^sha256:[0-9a-f]{64}$ ]] ||
    fail 'Некорректная ревизия или метаданные образа.'
  temp=$(mktemp -d "$base/.upload-XXXXXXXX")
  cat >"$temp/bundle.tar"
  receipt=$(sha256sum "$temp/bundle.tar")
  [ "${receipt%% *}" = "$expected_sha" ] || fail 'Не совпал SHA-256 доставленного архива.'
  if [ -d "$releases/$release" ]; then
    read_release "$release" && [ "$image_id" = "$uploaded_image" ] && [ "$image_signature" = "$uploaded_signature" ] &&
      [ "$source_revision" = "$uploaded_source" ] && [ "$port" = "$uploaded_port" ] || fail 'Конфликт метаданных сохранённого релиза.'
    [ "$(image_signature "$(image_tag "$image_id")" 2>/dev/null || true)" = "$image_signature" ] && return
  fi
  tar -xOf "$temp/bundle.tar" compose.yaml >"$temp/compose.yaml"
  tar -xOf "$temp/bundle.tar" image.tar | docker_local image load --quiet >&2
  tag=$(image_tag "$uploaded_image")
  [ "$(image_signature "$tag")" = "$uploaded_signature" ] ||
    fail 'Содержимое или платформа загруженного образа не совпали с локальной сборкой.'
  if [ ! -d "$releases/$release" ]; then
    printf '%s\t%s\t%s\t%s\n' "$uploaded_source" "$uploaded_image" "$uploaded_port" "$uploaded_signature" >"$temp/release"
    printf 'COMPOSE_PROJECT_NAME=%s\nLETAR_IMAGE=%s\nLETAR_PORT=%s\n' "$project" "$tag" "$uploaded_port" >"$temp/compose.env"
    rm -- "$temp/bundle.tar"
    mv -T -- "$temp" "$releases/$release"
    temp=''
  fi
}

report() {
  local active_sha='-' active_image='-' previous_sha='-' previous_image='-' health=absent address='-' id running_image
  local source_revision image_id port image_signature
  if [ "$previous" != '-' ]; then
    read_release "$previous" || fail 'Архив прошлого релиза недоступен.'
    previous_sha=$source_revision
    previous_image=$image_id
  fi
  if [ "$active" != '-' ]; then
    read_release "$active" || fail 'Архив активного релиза недоступен.'
    active_sha=$source_revision
    active_image=$image_id
    id=$(compose "$active" ps -q app 2>/dev/null || true)
    if [ -n "$id" ]; then
      running_image=$(docker_local inspect --format '{{.Image}}' "$id")
      if [ "$(image_signature "$running_image")" = "$image_signature" ]; then
        health=$(docker_local inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id")
      else
        health=drift
      fi
      address=$(compose "$active" port app 3000 2>/dev/null || printf -- '-')
    fi
  fi
  if [ -f "$pending" ]; then health=recovery-required; fi
  printf 'LETAR_RELEASE_V1\n'
  printf '%s\t%s\n' active "$active" activeSha "$active_sha" activeImage "$active_image" \
    previous "$previous" previousSha "$previous_sha" previousImage "$previous_image" \
    updatedAt "$updated_at" health "$health" address "$address"
  if [ "$database" != none ]; then
    read_database_state
    printf '%s\t%s\n' dbPhase "$db_phase" dbRelease "$db_release" dbBackup "$db_digest"
  fi
  printf 'LETAR_RELEASE_END\n'
}

guard_workspace
docker_access=user
if ! docker --context default info >/dev/null 2>&1; then
  sudo -n docker --context default info >/dev/null 2>&1 || fail 'Нет доступа к локальному Docker.'
  docker_access=sudo
fi

if [ "$action" = status ] || [ "$action" = route-plan ]; then
  if [ -f "$lock" ]; then
    exec 9<"$lock"
    flock -s -w 120 9 || fail 'Выпуск в процессе. Повтори deploy:status.'
  fi
  read_state
  guard_database
  if [ "$action" = status ]; then report; else ingress; fi
  exit
fi

exec 9>>"$lock"
flock -w 120 9 || fail 'Другой выпуск занял окружение.'
mkdir -p -- "$releases"
read_state
guard_database
recover_pending
case "$action" in
  route-apply)
    ingress
    exit
    ;;
  apply)
    stage_release "${3:?}" "${4:?}" "${5:?}" "${6:?}" "${7:?}" "${8:?}"
    if [ "$database" != none ]; then
      check_release "$3" || fail 'Конфигурация Compose или образ релиза не прошли проверку.'
      migrate_database "$3" "$schema_compatible"
    fi
    switch_release "$3"
    ;;
  rollback)
    [ "$previous" != '-' ] || fail 'Предыдущий проверенный релиз отсутствует.'
    [ "$active" = "${3:?}" ] && [ "$previous" = "${4:?}" ] || fail 'Состояние изменилось. Проверь новый план отката.'
    database_supports "$previous" || fail 'Совместимость предыдущего образа с текущей схемой не подтверждена.'
    if [ "$database" != none ]; then
      target=$(database_target "$active") || exit 1
      [ "$target" = "$db_target" ] || fail 'Изменилась целевая база. Проверь окружение перед откатом.'
    fi
    switch_release "$previous"
    ;;
  *) fail 'Неизвестная операция выпуска.' ;;
esac
report
