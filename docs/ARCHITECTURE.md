# Architecture

Product terminology: **Product Increment** is the current name for the former release concept. The API/storage kind and reference key remain `release`, and the stored `Released` status/maturity displays as **Delivered**. Existing IDs, custom titles/notes, audit history and manifests are preserved. Conventional titles such as `R4` are upgraded to `PI4`; capability revisions retain r1/r2 labels. Technical catalogs below retain the wire names for compatibility.

## Runtime and boundaries

```mermaid
flowchart TD
  UI[React UI / React Flow] --> Store[src/store.ts]
  Store -->|server HTML| API[Fastify API]
  Store -->|standalone HTML| Local[localStorage]
  API --> Domain[Shared domain validation / commands]
  Local --> Domain
  API --> DB[(PostgreSQL)]
  Domain --> Graph[Needs, scope, prerequisites, risk]
  Graph --> Canvas[Canvas / Product Increment summaries / alerts]
```

The application is deliberately one workspace and one mutable plan. There is no frontend router, account system, repository synchronization or background integration worker. Sidebar pages are React state in `main.tsx`. Fastify serves one prebuilt HTML document and JSON APIs. React never directly writes SQL.

## Module responsibilities

| Module | Owns |
|---|---|
| `src/model.ts` | Kinds/fields, item/command schemas, graph invariants, `apply`, schedule/risk, Product Increment gates, ownership, related records and supported scope |
| `src/workspace.ts` | Persisted workspace identity, bootstrap validation and empty category-only state |
| `scripts/workspace.mjs` | Isolated local product config, Compose lifecycle, private backup and guarded restore |
| `src/intake.ts` | Constrained questionnaire payload and atomic creation of queued Case/Needs |
| `src/planning.ts` | Horizon bands, upcoming Product Increments and summary/planning gaps |
| `src/alerts.ts` | One conflict per late revision/milestone pair with affected Needs |
| `src/canvas.ts` | Calendar/ordinal coordinate helpers, Case spans, focus graph and alert focus |
| `src/Board.tsx` | React Flow nodes, gesture previews/drop handlers, queue placement, expansion, viewport restoration and month-extension control |
| `src/main.tsx` | Pages, search, selected record/details, editor lifecycle, save/H0 confirmation, Undo and export actions |
| `src/Editor.tsx` | Metadata-driven record form, Case/milestone relationship editing and inherited Case context |
| `src/IntakePage.tsx` | Stakeholder questionnaire, variable Need list, submission errors and success navigation |
| `src/ReleaseSummary.tsx` | Scrum-planning UI and Markdown brief export |
| `src/ScheduleAlerts.tsx` | Compact alert counter/list and inspection callback |
| `src/store.ts` | Switch between browser persistence and API, bootstrap migrations and atomic browser writes |
| `src/seed.ts`, `src/demo-*.ts` | Synthetic fixture, additive examples and narrowly targeted historical demo corrections |
| `src/migrate-*.ts`, `src/categories.ts` | Pure state upgrades with stable identities and idempotency |
| `server/main.ts` | Migration/bootstrap transaction, API routes, workspace locking, persistence, audit and link-index rebuilding |
| `server/schema.ts` | Drizzle representations; physical generated columns/triggers also live in SQL |
| `db/*.sql` | PostgreSQL tables, indexes, FKs and ownership constraints |
| `scripts/` | Build/demo tooling, backup and isolated verification |

## Read and write paths

`GET /api/state` reads records, version and latest 200 audit summaries in a repeatable-read transaction. The complete audit table stays in PostgreSQL. Record order returned by a save is not a contract; a later load sorts records.

For ordinary writes, the frontend submits the complete record with the last observed workspace version. Fastify locks workspace row 1, loads the state, and calls `apply`. Domain errors abort without persistence. A successful next state is persisted with audit before/after images and rebuilt reference links, then committed. If another save won first, the stale request gets 409. Version increases reflect changed records, not simply HTTP request count: relationship commands can update several Needs.

Intake builds a new Case plus Needs (or Needs under an existing queued Case) using intermediate pure states. All validate before the server persists anything in one database transaction. Browser mode runs the same rules and writes localStorage once; Web Locks coordinate tabs when available. There is no arbitrary batch endpoint.

## Rendering versus business state

`timeline()` maps dates to positions; the calendar uses five canvas units per day. `caseLayout()` derives Case spans from milestones, with a fallback introduction date/minimum width. Queued Cases use a separate fixed layout. Dragging previews positions first; valid drop callbacks invoke persisted commands. Rendering/focus never saves records.

Relationship focus derives a subset of Cases, Needs, Capabilities, revisions, sub-capabilities, scope items and Product Increments. `Board.tsx` holds a separate inspection expansion state and remembers the original viewport for restoration. Explicit alert inspection can frame affected records even when automatic focus is off. Preserve this distinction when editing focus behavior.

The normal timeline extends through current data and at least eighteen months after the H0 delivery boundary (today if no schedule), keeping H3 visible; a saved browser end date can extend it. The Capability queue follows its right boundary. Product Increment guide height is capped at the Case queue boundary, not the full canvas height. Queued dates must not stretch the planned timeline.

Theme, automatic-focus preference and timeline end are browser localStorage preferences. Canvas selection/expansion and Intake drafts are not durable business records. Database backups do not include browser preferences.

## Bootstrap

The server takes an advisory migration lock, ensures base tables, and either seeds an empty database or upgrades the existing state. New workspaces select synthetic demo or categories-only empty initialization. Product metadata is stored on `workspace.info` and travels in State; bootstrap settings never overwrite an existing identity. Explicit name/mode mismatches abort startup. The pipeline converts legacy Need relationships, requires Case ownership, updates category labels and applies the narrowly detected PI3/PI4 fixture correction only for demo-mode workspaces. The PI title upgrade follows these migrations in both demo and named products. Conversion archives are written before persistence. Deferred checks are settled before SQL constraint refresh. See [DATA_MODEL.md](DATA_MODEL.md).

Both browser and server use the domain migrations, but their backup mechanisms differ (localStorage suffixes versus `workspace_migration`). Never treat a demo fixture correction as permission to reopen arbitrary delivered records.
