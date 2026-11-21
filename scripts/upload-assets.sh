#!/usr/bin/env bash
# Копирует assets-out/ на сервер в /data/oracul/assets/.
# --delete удаляет на сервере файлы, которых нет локально. Без флага только добавляет и обновляет.
set -euo pipefail

DELETE=()
if [[ "${1:-}" == "--delete" ]]; then
  DELETE=(--delete)
elif [[ $# -gt 0 ]]; then
  echo "Использование: scripts/upload-assets.sh [--delete]" >&2
  exit 1
fi

if ! command -v rsync >/dev/null 2>&1; then
  echo "Не найден rsync. В Git Bash его часто нет: поставьте через MSYS2 (pacman -S rsync) или запускайте скрипт из WSL." >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${ROOT}/assets-out/"
HOST="root@216.238.102.161"
DEST="/data/oracul/assets/"

if [[ ! -d "${ROOT}/assets-out" ]]; then
  echo "Нет каталога assets-out/. Сначала соберите ассеты локально." >&2
  exit 1
fi

ssh -o BatchMode=yes "${HOST}" "mkdir -p /data/oracul/assets"
rsync -avz "${DELETE[@]}" "${SRC}" "${HOST}:${DEST}"
echo "Готово: ${HOST}:${DEST}"
