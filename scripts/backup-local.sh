#!/bin/sh
# Export the live PostgreSQL workspace privately. No schema or application writes occur.
# COMPOSE_PROJECT_NAME selects a nondefault project; backup paths stay outside git.
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
backup_path="$(mktemp backups/workspace-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX)"
trap 'rm -f "$backup_path"' EXIT
docker compose exec -T db pg_dump -U toadmap -d toadmap_demo --format=custom > "$backup_path"
mv "$backup_path" "$backup_path.dump"
trap - EXIT
printf 'Private database backup: %s.dump\n' "$backup_path"
