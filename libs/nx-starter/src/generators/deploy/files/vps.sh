#!/bin/bash
set -eu
export LC_ALL=C
unset DOCKER_HOST DOCKER_CONTEXT

action=${1:?}
project=${2:?}
port=${3:?}
expected_engine=${4:-skip}
expected_compose=${5:-skip}
[[ "$project" =~ ^[a-z][a-z0-9-]{1,60}$ && "$port" =~ ^[0-9]{1,5}$ && "$port" -le 65535 ]]
workspace="${HOME:?}/.local/share/letar/$project"
marker="$workspace/.letar-project"

# Автоматическая установка применяется только к стандартной локальной службе Docker.
docker_local() {
  if [ "$docker_access" = sudo ]; then
    sudo -n docker --context default "$@"
  else
    docker --context default "$@"
  fi
}

inspect_host() {
  ID=unknown
  VERSION_ID=unknown
  if [ -r /etc/os-release ]; then . /etc/os-release; fi
  architecture=$(uname -m)
  auth=none
  if [ "$(id -u)" -eq 0 ]; then
    auth=root
  elif command -v sudo >/dev/null && sudo -n true 2>/dev/null; then
    auth=sudo
  fi

  systemd=no
  if [ -d /run/systemd/system ]; then systemd=yes; fi
  workspace_status=available
  for directory in "$HOME/.local" "$HOME/.local/share" "$HOME/.local/share/letar" "$workspace"; do
    if [ -L "$directory" ] || { [ -e "$directory" ] && [ ! -d "$directory" ]; }; then
      workspace_status=conflict
      break
    fi
  done
  if [ "$workspace_status" = available ] && [ -d "$workspace" ]; then
    if [ -f "$marker" ] && [ ! -L "$marker" ] && [ "$(cat "$marker")" = "$project" ] && [ -w "$workspace" ]; then
      workspace_status=owned
    else
      workspace_status=conflict
    fi
  fi
  parent="$workspace"
  while [ ! -d "$parent" ]; do parent=$(dirname "$parent"); done
  if [ "$workspace_status" = available ] && [ ! -w "$parent" ]; then workspace_status=denied; fi
  free_kib=$(df -Pk -- "$parent" | awk 'END { print $4 }')

  docker_status=missing
  docker_access=none
  compose=missing
  conflict=unknown
  docker_free_kib=$free_kib
  if command -v docker >/dev/null; then
    docker_status=unavailable
    if docker --context default info >/dev/null 2>&1; then
      docker_status=ready
      docker_access=user
    elif [ "$auth" = sudo ] && sudo -n docker --context default info >/dev/null 2>&1; then
      docker_status=ready
      docker_access=sudo
    fi
    compose=$(docker_local compose version --short 2>/dev/null || true)
    if [ -z "$compose" ]; then compose=missing; fi
    if [ "$docker_status" = ready ]; then
      conflict=free
      label="label=com.docker.compose.project=$project"
      resources=$(docker_local ps -aq --filter "$label" && docker_local network ls -q --filter "$label" && docker_local volume ls -q --filter "$label") || conflict=unknown
      if [ "$conflict" = free ] && [ -n "$resources" ]; then
        if [ "$workspace_status" = owned ]; then conflict=owned; else conflict=occupied; fi
      fi
      docker_root=$(docker_local info --format '{{.DockerRootDir}}')
      if [ -d "$docker_root" ]; then
        docker_free_kib=$(df -Pk -- "$docker_root" | awk 'END { print $4 }')
      elif [ "$auth" = sudo ]; then
        docker_free_kib=$(sudo -n df -Pk -- "$docker_root" | awk 'END { print $4 }')
      fi
    fi
  fi

  port_status=auto
  if [ "$port" -ne 0 ]; then
    port_status=unknown
    if command -v ss >/dev/null && listeners=$(ss -H -ltn "sport = :$port"); then
      port_status=free
      if [ -n "$listeners" ]; then
        port_status=occupied
        if [ "$conflict" = owned ]; then
          app=$(docker_local ps -q --filter "$label" --filter label=com.docker.compose.service=app)
          if [ -n "$app" ] && docker_local port "$app" 3000/tcp | grep -Fxq "127.0.0.1:$port"; then
            port_status=owned
          fi
        fi
      fi
    fi
  fi
}

report() {
  printf 'LETAR_VPS_V1\n'
  printf '%s\t%s\n' os "$ID" osVersion "$VERSION_ID" architecture "$architecture" systemd "$systemd" \
    sudo "$auth" workspace "$workspace" workspaceStatus "$workspace_status" freeKiB "$free_kib" \
    dockerFreeKiB "$docker_free_kib" docker "$docker_status" dockerAccess "$docker_access" compose "$compose" \
    composeProject "$conflict" port "$port_status"
  printf 'LETAR_VPS_END\n'
}

as_root() {
  if [ "$auth" = root ]; then "$@"; else sudo -n "$@"; fi
}

compose_supported() {
  local version=${compose#v}
  [[ "$version" =~ ^([0-9]+)\.([0-9]+)(\.|$) ]] || return 1
  (( BASH_REMATCH[1] > 2 || (BASH_REMATCH[1] == 2 && BASH_REMATCH[2] >= 24) ))
}

install_docker() (
  [ "$systemd" = yes ] || { echo 'Для автоматической установки Docker нужна стандартная Ubuntu с systemd.' >&2; return 1; }
  for package in docker.io docker-compose docker-compose-v2 docker-doc podman-docker containerd runc; do
    if dpkg-query -W -f='${db:Status-Status}\n' "$package" 2>/dev/null | grep -Fxq installed; then
      echo "Установлен пакет $package. Проверь совместимость вручную перед настройкой Docker." >&2
      return 1
    fi
  done
  local sources=/etc/apt/sources.list.d/docker.sources key=/etc/apt/keyrings/docker.asc setup
  setup=$(mktemp -d)
  trap 'rm -f -- "$setup/docker.sources" "$setup/docker.asc"; rmdir -- "$setup"' EXIT
  printf '%s\n' 'Types: deb' 'URIs: https://download.docker.com/linux/ubuntu' 'Suites: noble' 'Components: stable' \
    'Architectures: amd64' 'Signed-By: /etc/apt/keyrings/docker.asc' >"$setup/docker.sources"
  if [ -e "$sources" ] && ! cmp -s "$sources" "$setup/docker.sources"; then
    echo 'Уже настроен другой Docker apt source. Проверь его вручную.' >&2
    return 1
  fi
  if [ -e /etc/apt/sources.list.d/docker.list ]; then
    echo 'Уже существует docker.list. Проверь действующую конфигурацию пакетов.' >&2
    return 1
  fi
  if [ ! -e "$key" ]; then
    as_root apt-get update >&2
    as_root env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ca-certificates curl >&2
    curl --fail --silent --show-error --location https://download.docker.com/linux/ubuntu/gpg -o "$setup/docker.asc"
    as_root install -d -m 0755 /etc/apt/keyrings
    as_root install -m 0644 "$setup/docker.asc" "$key"
  fi
  if [ ! -e "$sources" ]; then as_root install -m 0644 "$setup/docker.sources" "$sources"; fi
  as_root apt-get update >&2
  as_root env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin >&2
  if ! as_root systemctl is-active --quiet docker; then as_root systemctl start docker >&2; fi
)

install_compose() {
  as_root apt-get update >&2
  local version
  version=$(apt-cache madison docker-compose-plugin | awk -F'|' '$3 ~ /https:\/\/download\.docker\.com\/linux\/ubuntu/ {
    gsub(/^[ ]+|[ ]+$/, "", $2); print $2; exit
  }')
  if [ -z "$version" ]; then
    echo 'Автоустановка Compose требует уже настроенный официальный Docker apt source.' >&2
    return 1
  fi
  as_root env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "docker-compose-plugin=$version" >&2
}

inspect_host
if [ "$action" = bootstrap ]; then
  if [ "$ID:$VERSION_ID:$architecture" != ubuntu:24.04:x86_64 ] ||
    [[ "$workspace_status" != available && "$workspace_status" != owned ]] ||
    [[ "$port_status" != auto && "$port_status" != free && "$port_status" != owned ]] ||
    [ "$free_kib" -lt 2097152 ] || [ "$docker_free_kib" -lt 2097152 ]; then
    echo 'Проверка хоста изменилась. Выполни deploy:plan --remote повторно.' >&2
    exit 1
  fi
  if [ "$docker_status" = missing ] && [ "$expected_engine" = install ] && [ "$auth" != none ]; then
    install_docker
  elif [ "$docker_status" = ready ] && [ "$conflict" != occupied ] && [ "$conflict" != unknown ]; then
    if ! compose_supported; then
      [ "$compose" = missing ] && [ "$expected_compose" = install ] && [ "$auth" != none ] || exit 1
      install_compose
    fi
  else
    echo 'Docker недоступен или имя Compose занято. Выполни deploy:plan --remote.' >&2
    exit 1
  fi
  inspect_host
  [ "$docker_status" = ready ] && compose_supported &&
    [[ "$conflict" = free || "$conflict" = owned ]] || exit 1
  if [ "$workspace_status" = available ]; then
    umask 077
    mkdir -p -- "$(dirname "$workspace")"
    mkdir -- "$workspace"
    printf '%s\n' "$project" >"$marker"
  fi
  inspect_host
fi
report
