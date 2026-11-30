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
- Product Increment summaries with scope notes, hours, planning gaps and manual Jira briefing exports; Horizon 0 change confirmation and immutable delivered history.
- Shared browser/server validation, PostgreSQL constraints, audit history and migrations through schema version 3.

Future work includes a general bulk-upload receiver, source ingestion such as Notion, production identity/access control and live Jira/SysML integrations. Manual Intake is implemented; those integrations are not.

## Data structure (ERD)

Product Increments are numbered **PI3, PI4, PI5**, while capability revisions use **r1, r2**. This logical ERD shows business records and their relationships; they are stored as typed JSONB records, not one SQL table per entity.

```mermaid
erDiagram
  CASE ||--o{ NEED : owns
  CASE ||--o{ MILESTONE : contains
  MILESTONE o|--o{ NEED : delivers
  CATEGORY o|--o{ CAPABILITY : groups
  CAPABILITY ||--o{ SUB_CAPABILITY : contains
  CAPABILITY ||--o{ REVISION : versions
  PRODUCT_INCREMENT o|--o{ REVISION : schedules
  PRODUCT_INCREMENT o|--o{ MILESTONE : explicit_target
  REVISION ||--o{ REVISION_SCOPE : includes
  SUB_CAPABILITY ||--o{ REVISION_SCOPE : changes
  NEED }o--o{ CAPABILITY : maps_to
  NEED }o--o{ REVISION : requires
  NEED }o--o{ REVISION_SCOPE : requires
  NEED }o--o{ NEED : parent_trace
  REVISION }o--o{ REVISION : prerequisites
```

Supporting evidence, reviewed mappings, archived Builds and historical snapshots:

```mermaid
erDiagram
  EVIDENCE o|--o{ REVISION_SCOPE : supports
  NEED ||--o{ COVERAGE_MAPPING : reviewed_link
  CAPABILITY ||--o{ COVERAGE_MAPPING : target
  SUB_CAPABILITY o|--o{ COVERAGE_MAPPING : optional_target
  PRODUCT_INCREMENT ||--o{ BUILD : baseline
  BUILD }o--o{ REVISION : qualified_preview
  BUILD o|--o{ MILESTONE : deliverable
  CASE ||--o{ DEPLOYMENT : customer
  BUILD ||--o{ DEPLOYMENT : installed
  REVISION o|--o{ DEFECT : affected_revision
  BUILD o|--o{ DEFECT : affected_build
  PLAN_SNAPSHOT {
    string id PK
    string title
    string status
    string manifest
  }
```

Each Need has exactly one owning Case and at most one milestone in that same Case. A revision scope item joins one revision and one persistent sub-capability. Queue is a placement value on Cases/Capabilities, not a separate entity. Builds are archived references; their relationships remain valid. A plan snapshot captures records in its immutable manifest rather than maintaining live foreign keys to them.

The physical PostgreSQL structure is:

```mermaid
erDiagram
  planning_record ||--o{ record_link : source
  planning_record ||--o{ record_link : target
  planning_record o|--o{ planning_record : case_or_milestone_reference
  planning_record {
    text id PK
    text kind
    text title
    text notes
    jsonb data
    text manifest
    text owner_case_id FK
    text assigned_milestone_id FK
  }
  record_link {
    text source PK,FK
    text target PK,FK
  }
  workspace {
    integer id PK
    integer version
    integer schema_version
    jsonb info
  }
  audit_event {
    bigserial seq PK
    timestamptz at
    text action
    text item
    text title
    jsonb before
    jsonb after
  }
  workspace_migration {
    text id PK
    timestamptz applied_at
    jsonb before_state
  }
```

`workspace` is a singleton; records have no workspace foreign key in this single-workspace database. The two generated ownership columns apply to Needs/milestones and enforce their Case/milestone relationships. Audit and migration snapshots intentionally preserve historical data without live-record foreign keys.

For compatibility, Product Increment remains kind **`release`**, its allocation field remains **`data.release`**, and Delivered retains stored value **`Released`**. Standard titles migrate from `R4` to `PI4` with an archived original and audit entries; IDs such as `r4`, custom titles and historical manifests stay unchanged. No database schema change is needed; schema version remains **3**. See [the data model](docs/DATA_MODEL.md) and [parser contract](docs/Toadmap_Parser_Agent_Handoff.md) for field definitions and constraints.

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
