#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$script_dir"

if [[ ! -f .env ]]; then
  echo "Missing deploy/production/.env" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

umask 077
backup_dir="${BACKUP_DIR:-$script_dir/backups}"
retention_days="${BACKUP_RETENTION_DAYS:-14}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_file="$backup_dir/postgres-$timestamp.dump"

mkdir -p "$backup_dir"
docker compose -f compose.yml exec -T postgres \
  pg_dump --format=custom --no-owner --no-privileges \
  --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" > "$backup_file"

find "$backup_dir" -type f -name 'postgres-*.dump' -mtime "+$retention_days" -delete
echo "Backup created: $backup_file"

