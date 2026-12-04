# Функции подключаются к release.sh и используют ту же блокировку проекта.
caddy_image='caddy:2.10.2-alpine@sha256:4c6e91c6ed0e2fa03efd5b44747b625fec79bc9cd06ac5235a779726618e530d'
caddy_name=letar-starter-caddy
proxy_root="$HOME/.local/share/letar/.ingress"
proxy_routes="$proxy_root/routes"
proxy_lock="$proxy_root/.ingress-lock"
proxy_config="$proxy_root/Caddyfile"
domain=${13:-}
proxy=${14:-}
tls=${15:-}
approval=${16:-}

valid_domain() { [[ "$1" =~ ^[a-z0-9][a-z0-9.-]*\.[a-z0-9][a-z0-9-]*$ && ${#1} -le 253 ]]; }

route_report() {
  local verification=- ca
  if [ "$1" = configured ] && [ "$tls" = internal ]; then
    verification=unverified
    ca=$(mktemp "$proxy_root/.tls-XXXXXXXX")
    if docker_local exec "$caddy_name" cat /data/caddy/pki/authorities/local/root.crt >"$ca" 2>/dev/null &&
      curl --noproxy '*' -fsS --max-time 5 --resolve "$domain:443:127.0.0.1" \
        --cacert "$ca" "https://$domain/api/letar-health" >/dev/null 2>&1; then
      verification=verified
    fi
    rm -f -- "$ca"
  fi
  printf 'LETAR_ROUTE_V1\n'
  printf '%s\t%s\n' state "$1" id "${route_id:--}" port "${upstream:--}" revision "$active" tls "$verification"
  printf 'LETAR_ROUTE_END\n'
}

guard_proxy() {
  for item in "$proxy_root" "$proxy_routes" "$proxy_lock" "$proxy_config" "$proxy_config.new" "$proxy_config.old" \
    "$proxy_routes/$project" "$proxy_routes/$project.new"; do
    [[ ! -L "$item" ]] || fail 'В каталоге прокси найдена символическая ссылка.'
  done
}

route_owner() {
  local details
  details=$(printf '%s\n%s\n' "$(id -u)" "$proxy_root" | sha256sum)
  printf '%s' "${details%% *}"
}

caddy_running() {
  docker_local inspect --format '{{.State.Running}}' "$caddy_name" 2>/dev/null | grep -qx true
}

route_conflict() {
  local path saved_domain saved_port saved_tls
  for path in "$proxy_routes"/*; do
    [[ -e "$path" ]] || continue
    [[ -f "$path" && ! -L "$path" ]] || fail 'Обнаружен неожиданный файл маршрутов.'
    [ "$path" = "$proxy_routes/$project" ] && continue
    [[ "${path##*/}" =~ ^[a-z][a-z0-9-]{1,60}$ ]] || fail 'Некорректное имя файла маршрута.'
    IFS=$'\t' read -r saved_domain saved_port saved_tls <"$path" || fail 'Файл маршрута недоступен.'
    [ "$saved_domain" = "$domain" ] && return 0
  done
  return 1
}

write_site() {
  local host=$1 port=$2 method=$3
  valid_domain "$host" && valid_port "$port" && [ "$port" != 0 ] || fail 'Некорректный маршрут Caddy.'
  printf '%s {\n' "$host"
  if [ "$method" = internal ]; then
    [[ "$host" == *.test ]] || fail 'Для внутреннего TLS нужен домен .test.'
    printf '\ttls internal\n'
  else
    [ "$method" = public ] || fail 'Некорректный режим TLS.'
  fi
  printf '\treverse_proxy 127.0.0.1:%s\n}\n' "$port"
}

render_caddy() {
  local path saved_domain saved_port saved_tls
  printf '{\n\tadmin unix//config/admin.sock\n\tservers {\n\t\tprotocols h1 h2\n\t}\n}\n\n'
  for path in "$proxy_routes"/*; do
    [[ -e "$path" ]] || continue
    [ "$path" = "$proxy_routes/$project" ] && continue
    IFS=$'\t' read -r saved_domain saved_port saved_tls <"$path" || fail 'Файл маршрута недоступен.'
    write_site "$saved_domain" "$saved_port" "$saved_tls"
  done
  write_site "$domain" "$upstream" "$tls"
}

route_check() {
  local source_revision image_id port image_signature address details owner saved
  route_state=missing-release
  [ "$active" != '-' ] && read_release "$active" || return 0
  address=$(compose "$active" port app 3000 2>/dev/null || true)
  route_state=unstable-upstream
  [[ "$address" == "127.0.0.1:$port" && "$port" != 0 ]] || return 0
  upstream=$port
  route_state=unhealthy-upstream
  curl --noproxy '*' -fsS --max-time 5 "http://127.0.0.1:$upstream/api/letar-health" >/dev/null 2>&1 ||
    return 0
  details=$(printf '%s\n' "$project" "$active" "$domain" "$proxy" "$tls" "$upstream" | sha256sum)
  route_id=${details%% *}
  route_state=external
  [ "$proxy" = managed ] || return 0
  route_state=port-conflict
  owner=$(docker_local inspect --format '{{index .Config.Labels "letar.ingress.owner"}}' "$caddy_name" 2>/dev/null || true)
  if [ -n "$owner" ]; then
    [ "$owner" = "$(route_owner)" ] || return 0
  elif docker_local inspect "$caddy_name" >/dev/null 2>&1; then
    return 0
  fi
  if ! caddy_running && ss -H -ltn '( sport = :80 or sport = :443 )' | grep -q .; then return 0; fi
  route_state=domain-conflict
  if route_conflict; then return 0; fi
  route_state=ready
  saved=$(printf '%s\t%s\t%s' "$domain" "$upstream" "$tls")
  if [[ -f "$proxy_routes/$project" && "$(cat "$proxy_routes/$project")" = "$saved" ]] && caddy_running; then
    route_state=configured
  fi
}

change_route() {
  local owner=$1 started='' id
  docker_local image inspect "$caddy_image" >/dev/null 2>&1 || docker_local pull "$caddy_image" >&2
  render_caddy >"$proxy_config.new"
  docker_local run --rm --network none --mount "type=bind,source=$proxy_root,target=/config" \
    --entrypoint caddy "$caddy_image" validate --config /config/Caddyfile.new --adapter caddyfile >&2 ||
    fail 'Caddy отклонил конфигурацию. Активный маршрут сохранён.'
  if caddy_running; then
    docker_local exec "$caddy_name" caddy reload --address unix//config/admin.sock \
      --config /config/Caddyfile.new --adapter caddyfile >&2 ||
      fail 'Caddy не применил новый маршрут. Активный маршрут сохранён.'
    mv -fT -- "$proxy_config.new" "$proxy_config"
  else
    if [ -f "$proxy_config" ]; then cp -- "$proxy_config" "$proxy_config.old"; fi
    mv -fT -- "$proxy_config.new" "$proxy_config"
    if docker_local inspect "$caddy_name" >/dev/null 2>&1; then
      docker_local start "$caddy_name" >&2 && started=yes
    else
      id=$(docker_local run -d --name "$caddy_name" --label "letar.ingress.owner=$owner" \
        --network host --restart unless-stopped --mount "type=bind,source=$proxy_root,target=/config" \
        --mount type=volume,source=letar-starter-caddy-data,target=/data \
        "$caddy_image" caddy run --config /config/Caddyfile --adapter caddyfile) && started=yes
    fi
    local attempt
    for attempt in 1 2 3 4 5; do
      [ -S "$proxy_root/admin.sock" ] && caddy_running && break
      sleep 1
    done
    if [[ -z "$started" || ! -S "$proxy_root/admin.sock" ]] || ! caddy_running; then
      if [ -n "${id:-}" ]; then docker_local rm -f "$id" >&2 || true; fi
      if [ -f "$proxy_config.old" ]; then
        mv -fT -- "$proxy_config.old" "$proxy_config"
      else
        rm -f -- "$proxy_config"
      fi
      fail 'Caddy не запустился. Сохранилась прежняя конфигурация.'
    fi
    rm -f -- "$proxy_config.old"
  fi
  printf '%s\t%s\t%s\n' "$domain" "$upstream" "$tls" >"$proxy_routes/$project.new"
  mv -fT -- "$proxy_routes/$project.new" "$proxy_routes/$project"
}

ingress() {
  [ "$environment" = production ] || fail 'Публичный маршрут относится к production-профилю.'
  valid_domain "$domain" && [[ "$proxy" =~ ^(external|managed)$ && "$tls" =~ ^(public|internal)$ ]] ||
    fail 'Некорректные параметры маршрута.'
  guard_proxy
  if [ "$action" = route-plan ]; then
    if [ -f "$proxy_lock" ]; then
      exec 8<"$proxy_lock"
      flock -s -w 30 8 || fail 'Маршруты уже обновляются.'
    fi
    route_check
    route_report "$route_state"
    return
  fi
  [ "$proxy" = managed ] || fail 'Для существующего прокси настрой upstream вручную.'
  mkdir -p -- "$proxy_routes"
  exec 8>>"$proxy_lock"
  flock -w 30 8 || fail 'Маршруты уже обновляются.'
  route_check
  [[ "$route_state" =~ ^(ready|configured)$ && "$route_id" = "$approval" ]] ||
    fail 'Маршрут изменился или найден конфликт. Получи новый план.'
  if [ "$route_state" = ready ]; then change_route "$(route_owner)"; fi
  route_report configured
}
