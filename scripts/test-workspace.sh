#!/bin/sh
# Disposable non-demo database, persistence, branding, backup and restore integration.
set -eu
cd "$(dirname "$0")/.."
export TOADMAP_SETUP_TEST_ID="setup-check-$(date +%s)-$$"
export TOADMAP_RESTORE_TEST_ID="${TOADMAP_SETUP_TEST_ID}-restore"
cleanup(){
  docker compose -p "toadmap-work-$TOADMAP_SETUP_TEST_ID" -f compose.workspace.yaml down -v >/dev/null 2>&1 || true
  docker compose -p "toadmap-work-$TOADMAP_RESTORE_TEST_ID" -f compose.workspace.yaml down -v >/dev/null 2>&1 || true
}
# Cleanup variables satisfy Compose interpolation only; generated passwords are never printed.
export TOADMAP_DB_PASSWORD=cleanup-placeholder
export TOADMAP_WORKSPACE_NAME=cleanup-placeholder
export COMPOSE_PROJECT_NAME=cleanup-placeholder
trap cleanup EXIT
node scripts/workspace.mjs init --id "$TOADMAP_SETUP_TEST_ID" --name 'Setup verification' --description 'Fresh product workspace' --port 4191
node scripts/workspace.mjs start --id "$TOADMAP_SETUP_TEST_ID"
node scripts/check-workspace.mjs create
node scripts/workspace.mjs stop --id "$TOADMAP_SETUP_TEST_ID"
node scripts/workspace.mjs start --id "$TOADMAP_SETUP_TEST_ID"
node scripts/check-workspace.mjs restart
node scripts/workspace.mjs backup --id "$TOADMAP_SETUP_TEST_ID"
node scripts/workspace.mjs init --id "$TOADMAP_RESTORE_TEST_ID" --name 'Setup verification' --description 'Restored workspace' --port 4192
node scripts/check-workspace.mjs restore
node scripts/workspace.mjs start --id "$TOADMAP_RESTORE_TEST_ID"
node scripts/check-workspace.mjs verify-restore
