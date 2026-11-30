# Provision a fresh product workspace on the work laptop

This starts a **new product database**, not a copy of Kestrel. It creates only the eight roadmap categories. Cases, Needs, milestones, Capabilities, revisions, Product Increments and audit history start empty. The existing demo setup remains available separately.

## 1. Install prerequisites and clone

Install Git, Node 22.12+ (the repository uses Node 22), and Docker with Compose v2. Docker must be running. On Windows, use WSL2 with Docker integration for the documented shell/test commands. No AWS account or source-tool credentials are required for local operation.

```sh
git clone https://github.com/Caliperti1/Toadmap.git
cd Toadmap
npm ci
```

If already cloned, use `git pull --ff-only` from a clean working tree. Once the owner makes the repository private, GitHub fetch/push will need an authorized identity.

## 2. Name and provision the workspace

Replace the example product name and slug below with the actual product. The product name is display text; the slug is a lowercase local installation ID. The example is not a default company name.

```sh
npm run workspace -- init --id my-product --name "Actual product name" --description "Product planning" --port 4178
npm run workspace -- start --id my-product
```

Open **http://localhost:4178**. If another application/demo already uses that port, choose `--port 4180` during `init` and open that port instead. `start` builds and health-checks the application and database.

The setup creates:

- `.workspaces/my-product.json`: product name, description, port, installation ID and a randomly generated database password. It is ignored by git/Docker builds and created with restrictive file permissions. **Keep it private and retain it.** Do not regenerate it just to restart; changing the password in this file does not rotate an existing PostgreSQL user's password.
- Docker Compose project `toadmap-work-my-product`, separate from the original `toadmap` demo.
- A PostgreSQL 16 database named `roadmap`, user `roadmap`, in that project's dedicated volume. PostgreSQL is not exposed to the host network. Multiple products use separate containers/volumes even though their internal database names are the same.
- A persisted workspace identity in the database. The UI replaces Kestrel, Controller program and Synthetic workspace with your configured name, description and Product workspace. Toadmap remains the application name.

The name and mode are initialization inputs, not a reset/rename switch. Restarting preserves records and identity. Pointing a configuration at a database with a different product name or initialization mode fails rather than silently relabeling it. Descriptions are also persisted at creation; editing the local config is not an existing-workspace rename API.

## 3. Verify and start planning

```sh
npm run workspace -- status --id my-product
```

Check the sidebar product name. The Roadmap should show empty categories and queues, with no PI3/PI4 or Kestrel examples. Visit **Intake** to submit your first candidate Case and Needs, or use the canvas palette to add Capabilities and Product Increment lines. Assign Needs to Capabilities during Product review. The application does not invent initial Product Increments or a baseline for a fresh product.

This is still a loopback-only, single-workspace local pilot; the laptop setup does not add stakeholder logins or network hosting. See the [AWS plan](AWS_HOSTING_PLAN.md) before exposing it to other users.

## 4. Daily operation and updates

```sh
npm run workspace -- start --id my-product
npm run workspace -- stop --id my-product
```

`stop` removes containers/network but preserves the data volume. There is no reset/delete-volume command in the wrapper.

For an update, save a private backup first, pull reviewed source changes, install dependencies, and rebuild/start:

```sh
npm run workspace -- backup --id my-product
git pull --ff-only
npm ci
npm run workspace -- start --id my-product
```

Do not use `npm run local` to operate this workspace: that command targets the separate synthetic demo. Use the workspace ID consistently. If startup fails after a change, inspect the error; do not delete the volume or its configuration.

## 5. Backup and restore a product workspace

```sh
npm run workspace -- backup --id my-product
```

The wrapper exports a custom-format PostgreSQL dump under ignored `backups/` and prints its path. It includes records, audit, migration archives and the persisted product identity. Retain the private configuration file as well; it is not part of the database dump. Backups are snapshots: stop editing before taking a final transfer backup.

To restore a product backup on a replacement laptop or into a separate test installation, initialize a **new ID** with the same product name stored in the backup. Do not run `start` until after restoring:

```sh
npm run workspace -- init --id my-product-restored --name "Actual product name" --port 4180
npm run workspace -- restore --id my-product-restored --file backups/my-product-example.dump
npm run workspace -- start --id my-product-restored
```

The restore command starts only PostgreSQL, checks that its public schema has no application tables, then runs a single-transaction restore without owners/ACLs. A destination containing tables is refused. It never adds `--clean`, drops tables or removes volumes. An interrupted restore rolls back; an interruption after commit but before confirmation can be checked by starting the workspace rather than repeating the restore.

The new local database password may differ from the old laptop's password because role ownership/credentials are not imported. Product identity and records come from the dump. The configured description does not overwrite the description in a restored database.

This path is for new **product** workspaces. To preserve/restore the original synthetic demo, use [OPERATIONS.md](OPERATIONS.md); a demo backup is intentionally rejected by the empty-workspace startup mode. A fresh product does not require importing any demo backup.

## 6. Continue development with an agent

```sh
npx playwright install chromium
npm run check
npm run test:db
npm run test:db:current
npm run test:workspace
```

Run database suites serially locally. `test:workspace` uses separate disposable projects/ports 4191 and 4192 to verify empty bootstrap, branding, intake, restart, backup/restore and restore-overwrite rejection. It does not modify your workspace. The other two database suites use port 4189.

Give the agent this prompt:

> Read AGENTS.md, docs/HANDOFF.md and docs/WORK_LAPTOP_SETUP.md. My working installation ID is my-product. Use the workspace wrapper for that ID; do not start/reset the synthetic demo or delete any data volume. Verify the configured product identity and baseline checks, then continue with my requested feature. AWS hosting is a documented future migration, not yet provisioned.

## Troubleshooting

- **Config already exists:** reuse it. `init` deliberately refuses to overwrite passwords.
- **Missing config:** recover the original `.workspaces/<id>.json`. A database backup plus a different new ID can recover into a fresh installation; creating a new password for an existing volume is not recovery.
- **Port occupied:** stop the competing app or use a new installation ID/port. Port is a runtime setting and can be edited in the private config while stopped; product identity is not.
- **Wrong name/mode on startup:** confirm the intended database and configuration. Do not bypass the guard to turn a demo into real data. Provision a new product, or restore with the correct product name.
- **No initial Product Increments:** expected. Add the real Product Increment plan instead of copying fictional demo dates.
- **Need to rename an existing product:** a controlled rename command is not implemented. Back up first and have the agent implement an explicit metadata update rather than treating bootstrap settings as mutable database configuration.
