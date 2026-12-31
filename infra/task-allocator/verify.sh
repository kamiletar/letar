#!/usr/bin/env bash
# Только на доверенном runner, из защищённого checkout, с объектами кандидата без checkout.
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ $# == 3 && "$1" == /* && "$2" =~ ^[0-9a-f]{40}$ && "$3" =~ ^[0-9a-f]{40}$ ]] || exit 2
[[ ${LETAR_TASK_URL:-} == https://* && -n ${LETAR_TASK_VERIFY_TOKEN:-} ]] || exit 2
unset LETAR_TASK_TOKEN
git -C "$1" merge-base --is-ancestor "$2" "$3"
export LETAR_TASK_TOKEN="$LETAR_TASK_VERIFY_TOKEN"
exec bun --no-env-file scripts/tasks.mjs verify-ids "$2" "$3" --root "$1"
