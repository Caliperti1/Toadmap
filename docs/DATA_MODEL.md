# Data model and migrations

Product terminology: **Product Increment** is the current name for the former release concept. The API/storage kind and reference key remain `release`, and the stored `Released` status/maturity displays as **Delivered**. Existing IDs, custom titles/notes, audit history and manifests are preserved. Conventional titles such as `R4` are upgraded to `PI4`; capability revisions retain r1/r2 labels. Technical catalogs below retain the wire names for compatibility.

## Core relationships

```mermaid
erDiagram
  CASE ||--o{ NEED : owns
  CASE ||--o{ MILESTONE : contains
  MILESTONE o|--o{ NEED : delivers
  CATEGORY o|--o{ CAPABILITY : groups
  CAPABILITY ||--o{ SUB_CAPABILITY : contains
  CAPABILITY ||--o{ REVISION : versions
  PRODUCT_INCREMENT o|--o{ REVISION : schedules
  REVISION ||--o{ REVISION_SCOPE : includes
  SUB_CAPABILITY ||--o{ REVISION_SCOPE : changes
  NEED }o--o{ CAPABILITY : maps_to
  NEED }o--o{ REVISION : requires
  NEED }o--o{ REVISION_SCOPE : requires
  NEED }o--o{ NEED : parent_trace
  REVISION }o--o{ REVISION : prerequisites
```

`REVISION_SCOPE` is the record kind `change`. The retired kind `scope` was a milestone/Need assignment record and must not be authored. A queued Capability may lack category/type until promotion, hence optional category ownership in the diagram. The [parser handoff](Toadmap_Parser_Agent_Handoff.md) contains the complete field catalog and supporting records.

## Representation

Every business record is an `Item`: globally unique `id`, immutable `kind`, `title`, `notes`, and a `data` object. Server-generated historical records may also have a serialized `manifest`. Only declared field keys are accepted; reference targets must have the declared kind. Scalar data values are **strings**, including numeric estimates; multi-reference fields are arrays of ID strings. Dates are ISO `YYYY-MM-DD`. Missing is distinct from zero. Do not use titles as identity or insert arbitrary provenance blobs into `data`.

IDs match `[A-Za-z0-9_-]{1,90}`; titles are trimmed/nonempty and at most 180 characters; notes at most 8,000. Data scalars allow at most 2,000 characters; arrays at most 500 IDs. `src/model.ts` and its Zod schemas remain the exact authority.

A `State` contains `schemaVersion`, optimistic `version`, `items`, audit-summary `events`, and optional `workspace` identity `{name, description, mode}`. Server responses include that identity; old browser payloads fall back to the demo identity. Schema version is currently **3**. Workspace version is a concurrency counter, not a Product Increment number, migration number or record revision.

## Invariants

- Every Need owns exactly one Case and at most one milestone; that milestone must belong to its Case. Removing milestone allocation is allowed; orphaning a Need is not.
- Case-level owner, POC, stakeholder function, source and group are inherited display context. Need reviewer/model/commit fields are Need-specific provenance and remain separate.
- A scope item joins one revision and one sub-capability of the same Capability; that pair is unique. A revision may contain many distinct scope items.
- Need parent graphs and revision prerequisite graphs are acyclic. Scope links imply their parent revision. Prerequisites must not be scheduled after their dependents.
- Product Increment sequence is globally unique; revision sequence is unique within its Capability. Epic keys are unique after trim/case normalization.
- Queue is `placement: Queue` on Case/Capability. Missing placement means Roadmap. Queued Cases may omit owner/group in general authoring; manual Intake is intentionally stricter. Queued Capability revisions cannot be scheduled. Promotion requires ordinary classification fields.
- Product Increment planning hard demand uses qualifying committed Must Needs outside Queue. Alerts include active priorities but exclude Cut/Deferred/Rejected and queued demand; unknown dates are not proven lateness.
- Delivered history is locked. Shipping checks scope maturity/evidence, blocking defects and named approvals. Snapshots are immutable. H0 confirmations are enforced in the domain API, not just a browser popup.
- `plannedHours` and team-week `estimate` are separate units; there is no automatic conversion.

## Physical PostgreSQL schema

| Table | Purpose |
|---|---|
| `workspace` | Singleton row (id=1), optimistic version, schema version and JSONB `info` identity |
| `planning_record` | Generic item storage; JSONB data; generated Case/milestone IDs |
| `record_link` | Reference index with source/target FKs, rebuilt from declared fields |
| `audit_event` | Append-only command history with before/after images |
| `workspace_migration` | Full pre-conversion state archives and applied timestamps |

`owner_case_id` is generated from `data.case` for Needs/milestones. `assigned_milestone_id` is generated from `data.milestone` for Needs. Deferred FKs plus a constraint trigger enforce target types and same-Case relationships at commit. A check enforces nonnull Case ownership for Needs. Domain validation covers additional rules SQL does not duplicate. Drizzle declarations do not describe every generated column/trigger: read `db/*.sql` too.

`record_link` contains target IDs but not relationship field names; the record's `data` remains authoritative. Do not import/export the link index as business records.

## Migration history and extension rules

1. `001_initial.sql`: base records, workspace, audit, links and migration-archive tables; historical relationship index.
2. `migrate-needs.ts` converts legacy `caseNeed`/`scope` placements to independent Needs, preserving IDs for initial placements and deterministically creating additional identities. `002_independent_needs.sql` removes the legacy index, forbids retired kinds and adds ownership columns/checks.
3. `migrate-need-ownership.ts` moves standalone Needs into a queued intake Case without changing their other fields. `003_required_need_case.sql` enforces required ownership. Current active state is version 3; manifests/snapshots retain their historical serialized contents.

4. `004_workspace_identity.sql` adds JSONB `workspace.info`. Existing legacy installations retain the original Kestrel/demo identity; new empty-mode workspaces persist their configured product name. This additive metadata change does not increment business-record schema version 3. It does not rewrite business records.

Category labels and synthetic PI3/PI4 adjustments have additional idempotent domain transforms; do not blindly replay them against arbitrary real data. Case POC, stakeholder function and revision-scope links are optional additive fields for existing records. The intake questionnaire can require a field without making that field mandatory for all historical Cases.

For a future migration: preserve an original snapshot, deterministically transform stable identities, validate the complete resulting graph, update indexes/audit/version atomically, then enforce new SQL constraints. Add tests for old fixtures, already-migrated fixtures, user-edited records and repeated restart. Never “migrate” by resetting to `seed()`.

## PI title upgrade (no schema change)

`migrate-product-increments.ts` runs after prior structural migrations and the legacy demo correction. It changes only kind `release` titles matching `R<number>` whose numeric suffix agrees with `data.sequence`, to `PI<number>`. It preserves IDs (for example `r4`), custom or mismatched titles, notes, allocations, statuses, dates, workspace identity, manifests and existing audit events. The standard title of a delivered baseline may change in this metadata-only upgrade; ordinary editing remains locked.

PostgreSQL archives the pre-upgrade state under `workspace_migration.id = product-increment-titles-v1` and persists the new titles, per-record audit entries and version increment in the startup transaction. Browser storage uses `.before-product-increments`. Repeated startup/load makes no additional changes. New seed data already uses PI titles; historical fixtures deliberately retain the old spelling to exercise migration.

Business-record schema remains **3**. No SQL column/table rename or reference migration is needed: Product Increment is stored as kind `release`, allocations as `data.release`, and Delivered as enum `Released`. Importers must use these wire values, never display labels as field names.
