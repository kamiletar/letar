#!/usr/bin/env bash
set -euo pipefail
umask 077

archive_dir=/var/backups/letar/s3
settings=/etc/letar/s3
checkout=/home/deploy/letar
install -d -m 0700 "$archive_dir"
work=$(mktemp -d "$archive_dir/.work.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT

stamp=$(date -u +%Y%m%dT%H%M%SZ)
archive="letar-s3-$stamp.tar.age"
recipient=$(<"$settings/backup-age-recipient")

# Дамп проверяется тем же pg_restore, который будет читать его при восстановлении.
docker exec glitchtip-postgres sh -ec \
    'exec pg_dump -Fc --no-owner --no-acl -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$work/glitchtip.dump"
docker exec -i glitchtip-postgres pg_restore --list < "$work/glitchtip.dump" > /dev/null

uploads=$(docker volume inspect --format '{{.Mountpoint}}' glitchtip_glitchtip_uploads)
test -d "$uploads"

tar -cf - -C "$work" glitchtip.dump \
    -C "${uploads%/*}" "${uploads##*/}" \
    -C /home/deploy/lego acme-dns-accounts.json \
    -C "$checkout/infra/traefik" acme/acme.json auth \
    -C "$checkout/infra/media-server" .env.docker \
    -C "$settings" glitchtip.env glitchtip.compose.yml media.compose.yml \
    traefik.compose.yml traefik-dynamic \
    | age -a -r "$recipient" -o "$work/$archive"
mv -- "$work/$archive" "$archive_dir/$archive"

# При временной недоступности s2 последующий запуск отправит пропущенные архивы.
ssh_options="ssh -F /dev/null -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15"
ssh_options+=" -o UserKnownHostsFile=$settings/backup-s2-known_hosts -i $settings/backup-to-s2"
rsync --times --chmod=F640 --ignore-existing --timeout=300 -e "$ssh_options" \
    -- "$archive_dir"/letar-s3-????????T??????Z.tar.age letar-s3-ingest@185.28.85.195:./

# Сохраняем локальные архивы при сбое доставки и удаляем только свои просроченные файлы.
find "$archive_dir" -maxdepth 1 -type f -name 'letar-s3-????????T??????Z.tar.age' -mtime +13 -delete
printf 'Backup created and copied to s2: %s\n' "$archive"
