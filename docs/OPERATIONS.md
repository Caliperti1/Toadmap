# Local operation and workstation transfer

For a **new product database**, use [WORK_LAPTOP_SETUP.md](WORK_LAPTOP_SETUP.md) and its `npm run workspace` commands. The legacy Compose/backup commands below manage the **synthetic demo**. For later cloud hosting use [AWS_HOSTING_PLAN.md](AWS_HOSTING_PLAN.md).

## Repository versus workspace

Git contains source, synthetic fixtures, tests and documentation. The original computer's PostgreSQL data, audit archive, migration snapshots, browser storage and screenshots are not in git. Generated `.workspaces/` files contain real local database passwords and are excluded from both git and image builds. Repository visibility does not change this separation. Keep private work data out of future commits too.

The Compose database uses a named volume. `docker compose down` preserves it; `docker compose down -v` destroys it. The application seed is used only for an empty database. A normal application rebuild does not reset records.

## Export the current PostgreSQL workspace

With the working database running:

```sh
npm run backup
```

This invokes `scripts/backup-local.sh`, reads PostgreSQL with `pg_dump --format=custom`, and writes a restrictive-permission file under ignored `backups/`. It includes tables, schema, records, audit and migration archives. Note the printed filename and transfer it separately through an approved private channel. `COMPOSE_PROJECT_NAME` can select a nondefault Compose project; otherwise the repository's `toadmap` project is used.

A JSON copy from `GET /api/state` is useful for inspection but is **not** a complete database backup: it contains only the most recent 200 audit summaries, and there is no general JSON restore endpoint.

## Restore on the work computer into a fresh project

Clone the repository and copy the private `.dump` file to `backups/` on that machine (create the directory if necessary). Do this **before** starting the application in the new Compose project, so PostgreSQL has no seeded application tables.

The following uses a new project named `toadmap-work`, leaving any default project/volume untouched. Replace the example dump filename with your actual file. Stop another app using port 4178 first, or set `TOADMAP_PORT=4180` for the final startup.

```sh
docker compose -p toadmap-work up -d --wait db
docker compose -p toadmap-work exec -T db pg_restore --no-owner --no-privileges --single-transaction -U toadmap -d toadmap_demo < backups/workspace-example.dump
docker compose -p toadmap-work up --build -d --wait
```

If that project already contains application tables, stop and choose a **new** project name. Do not add `--clean`, delete volumes or overwrite the destination merely to bypass a restore error. `--single-transaction` keeps a failed restore from leaving a partial application schema. This backup/restore path is PostgreSQL 16 to PostgreSQL 16 as configured in Compose.

Then open localhost:4178 and verify familiar Cases, milestones and Product Increment allocations. Check Activity. For ongoing commands on this installation, keep using `-p toadmap-work` or set `COMPOSE_PROJECT_NAME=toadmap-work`; otherwise Compose targets a different volume. Future backups can use:

```sh
COMPOSE_PROJECT_NAME=toadmap-work npm run backup
```

The server may apply later migrations on startup. Keep the original dump until the restored state and new version are verified. Never run the disposable `seed-legacy-check.ts` fixture script against this restored working database.

## Independent browser demo

Standalone data lives under localStorage key `toadmap.synthetic.v1` with migration backup suffixes. It is tied to browser and origin/file path, and is not part of the PostgreSQL dump. Theme, focus mode and timeline end are separate localStorage preferences (`toadmap.theme`, `toadmap.autoFocus`, `toadmap.timelineEnd`). Do not clear browser storage as routine debugging when it may contain edits.

## Ports and configuration

| Setting | Default / purpose |
|---|---|
| `TOADMAP_PORT` | 4178 host port published by Compose |
| `TOADMAP_DEMO_PORT` | 4179 browser-demo server |
| `DATABASE_URL` | Required when running Fastify directly; Compose supplies local development connection |
| `HOST`, `PORT` | Fastify defaults 127.0.0.1 / 4178 outside Compose |
| `COMPOSE_PROJECT_NAME` | Selects the Compose project/volume when no `-p` is given |

Compose uses a deliberately public, synthetic local-only database password (`local_demo_only`). It is not an external credential. PostgreSQL has no host port published; the app is published only on loopback. This app has no production auth. A future network deployment must define identity, authorization, secrets and backup policy before changing these boundaries.

## GitHub transfer and visibility

The owner requested a public personal repository for cloning, with a later private switch. Public source can be copied while public; making it private does not recall copies or existing clones. Keep work data private from the outset.

After cloning, the owner can change visibility in GitHub repository Settings, or use:

```sh
gh repo edit Caliperti1/Toadmap --visibility private --accept-visibility-change-consequences
```

This is a manual owner action, **not** part of startup or CI. A private repository then requires an authorized GitHub account/SSH key/token for fetch and push. No open-source license has been chosen for the application; dependency license obligations remain separate.

The PI title upgrade archives the pre-upgrade state as `product-increment-titles-v1` in PostgreSQL and `.before-product-increments` in browser localStorage. Retain ordinary private backups when upgrading; captured manifests and audit history are not rewritten.
