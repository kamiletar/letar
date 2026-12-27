#!/usr/bin/env bash
set -euo pipefail
umask 077
source=/home/deploy/letar/backups/acme-dns
destination=/home/deploy/letar/backups/acme-dns-encrypted
install -d -m 0750 -o root -g deploy "$destination"
recipient=$(</etc/letar/s2-backup-age-recipient)
shopt -s nullglob
files=("$source"/acme-dns_auto_*.tar.gz)
(( ${#files[@]} > 0 ))
work=$(mktemp -d "$destination/.age.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
for file in "${files[@]}"; do
    name=${file##*/}.age
    if [[ -s "$destination/$name" && ! "$file" -nt "$destination/$name" ]]; then continue; fi
    gzip -t -- "$file"
    /usr/local/bin/age -a -r "$recipient" -o "$work/$name" "$file"
    chown root:deploy "$work/$name"
    chmod 0640 "$work/$name"
    touch -r "$file" "$work/$name"
    mv -f -- "$work/$name" "$destination/$name"
done
find "$destination" -maxdepth 1 -type f -name "acme-dns_auto_*.tar.gz.age" -mtime +13 -delete
printf "Encrypted ACME archives available: %s\n" "${#files[@]}"
