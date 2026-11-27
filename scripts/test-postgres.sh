#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export TOADMAP_CHECK_ID="$(date +%s)-$$"
export TOADMAP_PORT=4189
project="toadmap-check-$TOADMAP_CHECK_ID"
compose(){ docker compose -p "$project" "$@"; }
trap 'compose down -v' EXIT
compose build app
compose up --wait -d db
compose run --rm --no-deps app npx tsx scripts/seed-legacy-check.ts "$@"
compose up --wait -d
compose exec -T -e TOADMAP_CHECK_ID="$TOADMAP_CHECK_ID" -e TOADMAP_TEST_URL=http://127.0.0.1:4178 app node scripts/check-api.mjs create
compose restart db app
compose up --wait -d
compose exec -T -e TOADMAP_CHECK_ID="$TOADMAP_CHECK_ID" -e TOADMAP_TEST_URL=http://127.0.0.1:4178 app node scripts/check-api.mjs verify
