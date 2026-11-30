# Toadmap

A local product-roadmap and stakeholder-intake application built with React, React Flow, TypeScript, Fastify and PostgreSQL. Its calendar canvas connects Cases and Needs to Capability revisions, Product Increment plans and delivery milestones.

The bundled Kestrel workspace is synthetic. This repository contains source and demo fixtures, **not the live database or workstation backups**. It is a single-user local pilot, not an authenticated production service.

## Fresh product workspace on a work laptop

Use the [work-laptop setup guide](docs/WORK_LAPTOP_SETUP.md) for a real product with a new isolated database and configurable branding:

```sh
git clone https://github.com/Caliperti1/Toadmap.git
cd Toadmap
npm ci
npm run workspace -- init --id my-product --name "Actual product name" --port 4178
npm run workspace -- start --id my-product
```

This creates only the roadmap categories, without Kestrel demo records. Product identity persists in PostgreSQL; the generated private database configuration stays under ignored `.workspaces/`. Use the workspace wrapper for restart, stop, backup and restore. The [AWS hosting plan](docs/AWS_HOSTING_PLAN.md) describes a later deployment and migration; no AWS infrastructure or production authentication is provisioned.

## Run the synthetic demo on a new computer

Install Docker with Compose v2, then:

```sh
git clone https://github.com/Caliperti1/Toadmap.git
cd Toadmap
docker compose up --build -d --wait
```

Open **http://localhost:4178**. An empty database seeds the demo once; subsequent runs preserve it. `docker compose down` stops the application without removing its data volume.

For source development, use Node 22 (22.12 or later) and npm:

```sh
npm ci
npx playwright install chromium
npm run check
```

There is also an independent browser-storage demo:

```sh
npm run build
npm run demo
```

Open **http://localhost:4179**. The build also generates `Toadmap-Demo.html`. These generated files are intentionally excluded from git. Browser-demo data does not synchronize with PostgreSQL.

To carry over the original computer's actual workspace, transfer a **private database backup** separately and follow [the restore instructions](docs/OPERATIONS.md). A git clone alone starts from synthetic fixtures.

## Available now

- Open calendar canvas: pan, zoom, collapsible category lanes, movable Product Increment guides, revision rescheduling and a small **+** to extend the calendar by one month.
- Need map: Case containers, one Case per Need, optional same-Case milestone, Case prioritization, downstream traces and full-map collapse.
- Undated Capability queue at the right and untracked Case queue at the bottom. Product reviews queued work before promoting it.
- Stakeholder Intake directly below Roadmap: a candidate Case with up to ten Needs, or more Needs for an existing queued Case; atomic submission and shared Case metadata.
- Linked-record focus, schedule-conflict alerts, type-scoped search, light/dark mode and grouped record details.
- Product Increment summaries with scope notes, hours, planning gaps and manual Jira briefing exports; Horizon 0 change confirmation and immutable released history.
- Shared browser/server validation, PostgreSQL constraints, audit history and migrations through schema version 3.

Future work includes a general bulk-upload receiver, source ingestion such as Notion, production identity/access control and live Jira/SysML integrations. Manual Intake is implemented; those integrations are not.

## Continue development

Start with [AGENTS.md](AGENTS.md), then [the handoff](docs/HANDOFF.md). The [documentation index](docs/README.md) covers:

| Guide | Purpose |
|---|---|
| [Work laptop](docs/WORK_LAPTOP_SETUP.md) | Fresh product database, branding and lifecycle commands |
| [AWS plan](docs/AWS_HOSTING_PLAN.md) | Proposed hosting, hardening, migration and rollback |
| [Development](docs/DEVELOPMENT.md) | Setup, builds, tests, troubleshooting and CI |
| [Architecture](docs/ARCHITECTURE.md) | Module map and read/write flows |
| [Data model](docs/DATA_MODEL.md) | ERD, invariants and migration rules |
| [API](docs/API.md) | Current endpoints and payloads |
| [Operations](docs/OPERATIONS.md) | Backup, private transfer and restore |
| [User guide](docs/USER_GUIDE.md) | Detailed planning interactions and demo rehearsal |
| [Decisions](docs/DECISIONS.md) | Product choices that supersede early designs |
| [Parser handoff](docs/Toadmap_Parser_Agent_Handoff.md) | Self-contained specification for the future parser and import package |

The [master specification](Toadmap_Master_Design_and_Implementation_Spec_v0.3.md) contains historical designs plus later amendments. Read the current decisions and handoff before implementing older spec text. The [November 24 review](CONFORMANCE_REVIEW_2026-11-24.md) is historical, not a statement of today's gaps.

No open-source license has been selected. Public hosting for transfer does not declare a license; dependency licenses remain their own.
