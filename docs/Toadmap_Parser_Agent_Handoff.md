# Toadmap parser and intake-agent handoff

Product terminology: **Product Increment** is the current name for the former release concept. The API/storage kind and reference key remain `release`, and the stored `Released` status/maturity displays as **Delivered**. Existing IDs, custom titles/notes, audit history and manifests are preserved. Conventional titles such as `R4` are upgraded to `PI4`; capability revisions retain r1/r2 labels. Technical catalogs below retain the wire names for compatibility.

Date: 2026-11-25. Domain schema version: **3**. Queue-enabled schema profile: **toadmap-required-case-2026-11-25**. Proposed interchange format version: **1**.

This single file is intended to be handed to an agent working in the eventual deployment workspace. It contains the task, current implemented schema, proposed parser contract, embedded JSON Schema, complete example package, CSV representation, validation rules and acceptance tests. The exact target sources and host platform are not yet specified; discover them in that workspace before choosing adapters. Do not assume a particular SaaS account, source schema, authentication system or deployment environment.

## 1. Task for the receiving agent

Build a tool that reads authorized existing sources, extracts Cases, stakeholder Needs and proposed Capabilities, and emits a standard, validated intake package for Toadmap. Preserve source evidence and uncertainty. Product reviews queued items and decides Need-to-Capability/revision/scope mappings. Do not automatically publish imported work onto the roadmap.

First implement source adapters, normalization, stable ID mapping, validation, a human-readable report, and JSON package export. CSV input/output is a useful adapter, not the canonical relationship representation. Discover the actual input formats before writing source-specific extraction rules. Preserve extraction errors and unsupported facts rather than dropping them or inventing missing facts.

The local Toadmap bulk-upload UI/API is a separate integration deliverable and **does not exist yet**. The package below is its proposed contract. If your task includes implementing the receiver, use the transactional design in section 8. Do not treat a loop of existing single-record API writes as an atomic bulk upload.

Deliver: runnable parser, source adapters, reusable validation, the embedded package format, representative fixtures, tests, operator instructions and a sample package/report. Make output deterministic and safe to re-import. Confirm platform-specific paths, credentials and permissions from the actual workspace rather than copying local demo settings.

## 2. What is implemented in Toadmap

- React/TypeScript UI using React Flow; Fastify API with Drizzle and PostgreSQL 16.
- Fresh named products use categories-only initialization; the original Kestrel demo remains separate. `workspace.info` holds product identity in PostgreSQL, added by `004_workspace_identity.sql`; business-record schema is still v3.
- One workspace, one mutable plan; single-user local pilot. No production identity/RBAC or live Jira/SysML integration.
- Local database UI: `http://localhost:4178`. Separate browser-storage demo: port 4179 or standalone HTML. These stores are independent.
- Generic business records: `id`, `kind`, `title`, `notes`, `data`; optional server-generated `manifest` on stored snapshots/Product Increments.
- Cases and Capabilities now support `data.placement = "Queue" | "Roadmap"`. Omitted/empty placement means Roadmap for backward compatibility.
- Collapsible Case queue is the final Need map section; collapsible Capability queue is an undated column to the right of the roadmap. Navigation shortcuts open either queue.
- Queued Cases retain their Needs and milestones. Their demand is excluded from active schedule alerts and hard-demand calculations until promoted. Queue tiles do not represent Product Increment/date positioning.
- Queued Capabilities can be incomplete and have unscheduled revisions. No revision under a queued Capability may have a Product Increment assignment. Moving a scheduled Capability into Queue fails; it does not silently erase Product Increment assignments. Delivered history remains locked.
- Every Need must belong to one Case, with at most one milestone in that Case. Case owner, point of contact (`poc`), source and group are shown as inherited context; do not duplicate them on Needs. Need-specific reviewer/model provenance remains on the Need. Removing a Need through Case management moves it to a queued intake Case and clears its milestone.
- The Intake tab provides a stakeholder questionnaire for a new queued Case with up to ten Needs, or Needs for an existing queued Case. `POST /api/intake` saves this constrained questionnaire atomically; it is not the generic package-upload receiver proposed below. It accepts no capability mappings, Product Increments or other imported kinds.
- Search can be scoped by record type, and the entire Need map can be collapsed.
- Need-to-Capability links, whole-revision requirements, individual revision-scope requirements, parent Need traces, revision prerequisites, milestone risk, Product Increment planning, and conflict alerts are implemented.
- Scope links inherit the parent revision's Product Increment and prerequisites. Scope-level focus shows directly mapped Needs and parent context.
- Automatic focus and light/dark mode are browser preferences, not imported business records.

No existing workspace records should be replaced simply to match a new source. No mass-upload UI, batch-import endpoint, provenance registry, import-job table, suggestion-review engine or conflict-resolution UI is implemented yet.

## 3. Logical ERDs

These are logical types stored in the generic table, not separate physical tables. `||` is exactly one, `o|` is zero or one, and `o{` is zero or many.

```mermaid
erDiagram
    CASE ||--o{ NEED : case
    CASE ||--o{ MILESTONE : case
    MILESTONE o|--o{ NEED : milestone
    CATEGORY ||--o{ CAPABILITY : category
    CAPABILITY ||--o{ SUB_CAPABILITY : capability
    CAPABILITY ||--o{ CAPABILITY_REVISION : capability
    PRODUCT_INCREMENT o|--o{ CAPABILITY_REVISION : schedules
    PRODUCT_INCREMENT o|--o{ MILESTONE : explicit_product_increment
    CAPABILITY_REVISION ||--o{ REVISION_SCOPE_ITEM : revision
    SUB_CAPABILITY ||--o{ REVISION_SCOPE_ITEM : subcap
    EVIDENCE o|--o{ REVISION_SCOPE_ITEM : evidence
    NEED }o--o{ CAPABILITY : capabilities
    NEED }o--o{ CAPABILITY_REVISION : revisions
    NEED }o--o{ REVISION_SCOPE_ITEM : revisionScopes
    NEED }o--o{ NEED : parents
    CAPABILITY_REVISION }o--o{ CAPABILITY_REVISION : requires
    NEED ||--o{ COVERAGE_MAPPING : need
    CAPABILITY ||--o{ COVERAGE_MAPPING : capability
    SUB_CAPABILITY o|--o{ COVERAGE_MAPPING : subcap
```

```mermaid
erDiagram
    PRODUCT_INCREMENT ||--o{ BUILD : delivered_baseline
    BUILD }o--o{ CAPABILITY_REVISION : qualified_preview
    BUILD o|--o{ MILESTONE : deliverable
    CASE ||--o{ DEPLOYMENT : case
    BUILD ||--o{ DEPLOYMENT : build
    CAPABILITY_REVISION ||--o{ DEFECT : revision
    BUILD o|--o{ DEFECT : build
```

A Need is independently identified and belongs to exactly one Case and at most one milestone of that Case. Similar Needs are separate objects; do not merge them by wording or shared Capability. Each revision scope item connects one revision and one persistent sub-capability belonging to the same Capability. There can be many scope items in one revision, but only one per revision/sub-capability pair.

**Important names:** Revision scope item is `kind: "change"`; `kind: "scope"` is a retired milestone/Need relationship type. Both `caseNeed` and `scope` are rejected in new records. Reviewed `mapping` records remain valid and are distinct from scope requirements.

## 4. Exact current record representation

```typescript
type Item = {
  id: string;
  kind: string; // exact kinds listed below
  title: string;
  notes: string;
  data: Record<string, string | string[]>;
  manifest?: string; // server-generated, not accepted in ordinary write commands
};
```

- IDs are globally unique across kinds: regex `^[A-Za-z0-9_-]{1,90}$`. Refer by ID, never title.
- Record kind is immutable. Title is trimmed, nonempty, at most 180 characters. Notes is a required string, possibly empty, at most 8,000 characters.
- Data scalar values are strings, including numbers. Arrays contain reference-ID strings, at most 500 elements; each element at most 90 characters. Scalar data strings are at most 2,000 characters.
- Dates are real ISO calendar dates `YYYY-MM-DD`. Missing optional scalars are omitted or `""`; missing arrays are omitted or `[]`. Do not emit null, booleans, objects or numeric JSON values inside `data`.
- Numeric fields must be nonnegative; revision and Product Increment sequences are positive integers. Normalize numeric strings into plain decimal form.
- Only declared keys are accepted in `data`. Keep extraction metadata and arbitrary source fields in the package envelope/provenance, not in record data.
- `estimate`, `capacity`, `reserve`: team-weeks. `plannedHours`: separate hours; never infer hours from team-weeks. Missing is different from zero.
- `manifest`, audit, workspace version, link indexes and migration archives are application-owned, not ingestion inputs.

The field catalog below is generated from the implementation. `required` describes the ordinary roadmap record. Exceptions: queued Cases may omit `group` and `owner`; queued Capabilities may omit `category` and `type`. Promotion requires these fields. References still must be valid when supplied, even in Queue.

| kind | Display name | Data fields (`*` ordinary required, `[]` ID array) |
|---|---|---|
| `case` | Case | `placement`, `group*`, `owner*`, `poc`, `stakeholderTeam`, `value` (numeric string), `source`, `introduced` (date), `rank` (numeric string) |
| `need` | Need | `status*`, `model`, `commit`, `reviewer`, `case*` → case, `milestone` → milestone, `priority*`, `disposition*`, `capabilities[]` → capability, `revisions[]` → revision, `revisionScopes[]` → change, `positionOn` (date), `reason`, `parents[]` → need |
| `milestone` | Milestone | `case*` → case, `due*` (date), `dateKind*`, `build` → build, `release` → `release` |
| `category` | Capability category | None; use the record title. |
| `capability` | Capability | `placement`, `category*` → category, `type*` |
| `subcap` | Sub-capability | `capability*` → capability |
| `revision` | Capability revision | `capability*` → capability, `sequence*` (numeric string), `release` → `release`, `epic`, `maturity*`, `requires[]` → revision, `estimate` (numeric string), `plannedHours` (numeric string), `model` |
| `change` | Revision scope item | `revision*` → revision, `subcap*` → subcap, `action*`, `maturity*`, `evidence` → evidence |
| `release` | Product Increment | `sequence*` (numeric string), `guideX` (numeric string), `status*`, `developmentStart` (date), `feasible` (date), `forecast` (date), `capacity` (numeric string), `reserve` (numeric string), `product`, `engineering` |
| `deployment` | Deployment | `case*` → case, `build*` → build, `installed*` (date) |
| `evidence` | Evidence | `source*`, `reviewer*`, `observed*` (date) |
| `defect` | Defect | `revision*` → revision, `build` → build, `severity*`, `status*`, `waiver` |
| `snapshot` | Plan snapshot | `status*`, `product`, `engineering` |
| `mapping` | Need coverage mapping | `need*` → need, `capability*` → capability, `subcap` → subcap, `reviewer*` |
| `build` | Build (archived UI) | `base*` → `release`, `built*` (date), `preview[]` → revision, `qualification*`, `source*` |

### Enumerations (exact spelling)

| Kind.field | Values |
|---|---|
| case.placement | `Roadmap`, `Queue` |
| case.group | `Active Licenses`, `Program`, `Opportunity`, `Strategic initiative`, `Tech Debt`, `IRAD` |
| need.status | `Candidate`, `Accepted`, `Rejected` |
| need.priority | `Must`, `Should`, `Stretch` |
| need.disposition | `Committed`, `Proposed`, `Deferred`, `Cut` |
| milestone.dateKind | `Target`, `Contractual`, `Forecast` |
| capability.placement | `Roadmap`, `Queue` |
| capability.type | `Behavior`, `Adapter` |
| revision.maturity | `Proposed`, `Modeled`, `Built`, `Tested`, `Released` |
| change.action | `Add`, `Improve`, `Retire` |
| change.maturity | `Proposed`, `Modeled`, `Built`, `Tested`, `Released` |
| release.status | `Draft`, `Planned`, `Under development`, `In development`, `Released` |
| defect.severity | `Blocking`, `Advisory` |
| defect.status | `Open`, `Closed`, `Waived` |
| snapshot.status | `Draft`, `Approved` |

### Categories and source normalization

| Current ID | Category title |
|---|---|
| `cat-core` | Core |
| `cat1` | Platform control |
| `cat-comms` | Comms |
| `cat-sensors` | Sensors and effectors |
| `cat0` | GUI/COP |
| `cat2` | Integration/adapters |
| `cat-infra` | Deployment/infra |
| `cat-sustainment` | Test and sustainment |

Fetch the destination's category records rather than assuming these demo IDs apply to every deployment. Queue is a placement value, **not** a category ID and **not** a Case group. Preserve a known group/category while queued; leave it empty when unknown. UI label Active deployments is stored as `Active Licenses`; Programs/contracts is `Program`. Prefer `Strategic initiative` over legacy `IRAD`, and `Under development` over legacy `In development` for newly authored data.

Case `stakeholderTeam` is optional for general authoring/imports and required by the manual intake questionnaire. Values: `BD / Growth`, `Programs`, `Engineering`, `Mission engineering`, `Customer success`, `Other`. It is inherited context for Needs, like owner/contact.

### Domain and write invariants

1. Case ownership is required and singular for every Need, including queued intake. A Need's optional milestone must belong to the same Case. Case and milestone editors update these relationships atomically.
2. All reference targets must exist with the correct kind in the final graph. Identical titles never imply identical IDs.
3. Scope sub-capability and revision must belong to the same Capability. Unique pair: `(revision, subcap)`.
4. Product Increment sequence is globally unique; revision sequence is unique within its Capability. Jira Epic keys are unique across revisions after trim/case normalization.
5. Need parent and revision prerequisite graphs cannot contain cycles. Scheduled prerequisites must be in the same or an earlier Product Increment sequence. A scope requirement implicitly includes its parent revision and that revision's prerequisite closure.
6. Accepted Needs require model reference, commit and reviewer. Tested/Delivered scope items require evidence. Waived defects require waiver rationale. Approved snapshots require both approvers.
7. Shipping a Product Increment requires named Product/Engineering approvals, tested revisions and scope items with evidence, and no open blocking defects. The command promotes maturity and captures a manifest. Do not import a `Released` status as an ordinary field update to bypass this process.
8. Delivered Product Increments/revisions/scope and existing snapshots are locked. Some delivered identity fields are also protected. Queuing does not bypass these rules.
9. H0 work changes require explicit confirmation in the current command API. A bulk receiver must not set `confirmHorizon0: true` indiscriminately. New queued intake should not alter active work.
10. Delivery date is `max(feasible, forecast)` for nonempty ISO dates. A missing date remains unknown. Estimates, dates, maturity and reviews must not be inferred from missing values.
11. Active milestone hard-demand status uses Committed Must Needs. The small late-Product Increment alert counter is broader: it counts dated conflicts for active Needs across priorities, excluding Cut/Deferred/Rejected Needs and queued Cases. Timely qualified archived Build coverage can suppress a Product Increment conflict. These outputs are derived, not import fields.
12. Queued Cases can omit owner/group; queued Capabilities can omit category/type. Promotion requires these fields. Revisions under queued Capabilities cannot have a Product Increment. Source Product Increment plans belong in proposals until Product accepts them.

## 5. Physical storage and current API

```mermaid
erDiagram
    planning_record ||--o{ record_link : source
    planning_record ||--o{ record_link : target
    planning_record {
        text id PK
        text kind
        text title
        text notes
        jsonb data
        text manifest
        text owner_case_id FK "generated, required for Need and milestone"
        text assigned_milestone_id FK "generated, required for Need and milestone"
    }
    record_link {
        text source PK,FK
        text target PK,FK
    }
    workspace {
        integer id PK "single row id=1"
        integer version
        integer schema_version "2"
    }
    audit_event {
        bigint seq PK
        timestamptz at
        text action
        text item "not an FK"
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

`owner_case_id` is generated from `data.case` on Need/milestone; `assigned_milestone_id` from `data.milestone` on Need. Their deferred foreign keys and a constraint trigger enforce same-Case ownership. `record_link` is rebuilt from declared reference fields, with source/target foreign keys and a composite primary key. It does not encode relationship field names; `data` does. Do not import this index directly. Queue is stored in JSON data, not a separate queue table. Schema version 3 adds mandatory Need ownership: `db/003_required_need_case.sql` enforces a nonnull Case on every Need. The ownership migration preserves legacy standalone Needs in a queued intake Case and archives the complete prior state.

Current endpoints:

- `GET /api/health`: database health.
- `POST /api/intake`: constrained, atomic stakeholder questionnaire; see `src/intake.ts` for its request type. Does not accept this document’s package envelope and does not implement provenance/re-import support.
- `GET /api/state`: `{schemaVersion, version, workspace, items, events}`. `workspace` is persisted `{name, description, mode}` bootstrap metadata and is not imported through the record package. The API returns the latest 200 audit summaries, not the full audit archive.
- `POST /api/command`: `{version, item, beforeCase?, needs?, confirmHorizon0?}`. A transaction checks workspace version, validates the complete next state, saves records/links/audit and advances version. Success returns the updated state. Stale version: 409; validation error: 422; mismatched request origin: 403.

`item` is a **full record replacement**, not a partial patch. `needs` is a special Case/milestone ownership command, not an import batch. Supplying it defines that Case/milestone's selected Need set and moves omitted Case members into the queued intake Case (and clears their milestones); omitting milestone members only clears their milestone assignment. Do not use it as a generic list of newly imported Needs.

Current server body limit: 150,000 bytes per request. There is **no batch/import endpoint or CSV upload**. There is no production authentication boundary in the local demo. The receiver must be integrated with the eventual workspace's real auth/deployment conventions before external hosting.

Repository integration map (relative to the Toadmap repository):

- `src/model.ts`: kinds, fields, record/command validation, queue rules, scheduling, ownership and write commands.
- `src/canvas.ts`, `src/Board.tsx`: placement/focus/layout, queue views.
- `src/Editor.tsx`, `src/main.tsx`: manual editing and promotion.
- `src/alerts.ts`, `src/planning.ts`: derived schedule alerts/Product Increment briefs.
- `server/main.ts`, `server/schema.ts`: API, transactions, persistence.
- `db/001_initial.sql`, `db/002_independent_needs.sql`, `db/003_required_need_case.sql`: physical tables and ownership constraints.
- `tests/queue.test.ts`, `tests/scope-needs.test.ts`, `tests/meeting.spec.ts`, `scripts/test-postgres.sh`: regression/integration examples.

Local verification commands: `npm run typecheck`, `npm test`, `npm run test:ui`, `npm run test:browser`; `sh scripts/test-postgres.sh --current` uses a disposable PostgreSQL project and verifies restart persistence. These are local repo commands, not assumptions about the receiving workspace.

## 6. Queue-first intake contract (proposed parser output)

Use JSON as the canonical format. Preserve the exact domain field names above. Optional CSV adapters must produce the same representation after parsing.

The following policy is deliberately stricter than ordinary Toadmap authoring:

- Every newly imported Case and Capability is `placement: "Queue"`.
- A new imported Need is `Candidate` and `Proposed`, with no automatic Capability/revision/scope mapping. Put suggested links in `proposals`; Product establishes the live links.
- Retain source-backed priority. If missing, the recommended intake default is `Should`, documented as a default in the report; never infer Must/Committed.
- Every intake Need belongs to a queued Case. If no real Case can be established, create a clearly labeled **Unassigned intake — source/batch** queued container. This is an intake placeholder, not an inferred business Case. Product may reassign the Need later. Keep stable IDs for those containers across repeated imports.
- Revisions and scope items are `Proposed`; revisions have no Product Increment assignment. Preserve source maturity/estimates/planned Product Increment facts as proposals when unreviewed. Known estimates may be recorded only with source provenance, not computed guesses.
- Imported sub-capabilities and revisions must resolve to a queued Capability. A proposed modification to an existing active Capability belongs in suggestions/review staging, not a duplicate hidden mutation of its active roadmap data.
- Milestones remain inside a queued Case. A real due date and date kind are required to materialize a milestone. Do not invent a deadline or substitute today's date. Missing-date source facts remain unresolved/proposed until reviewed.
- Preserve source Case/Need ownership when explicit. Similar descriptions are not proof of shared identity or ownership. Never duplicate a Need across Cases; create independent Needs for genuinely distinct source requirements and retain traceable provenance.
- Build/deployment history, Product Increments, snapshots, defects and reviewed mappings remain outside the initial automated intake profile. Preserve those source facts in the source report/staging and use a separately reviewed extension when needed. Do not silently drop them. The current domain catalog still documents them for that future extension.
- Reference categories already in the destination, or leave classification empty. Do not create duplicate categories from spelling variations.

Package properties:

| Property | Meaning |
|---|---|
| `importFormatVersion` | `1`; proposed parser package format, independent of database version |
| `targetSchemaVersion` | `3` |
| `schemaProfile` | `toadmap-required-case-2026-11-25`; receiver must support queue fields/rules |
| `batchId` | Stable package/job ID; same ID with different content must be rejected or explicitly versioned |
| `records` | Valid domain records ready for queued intake only |
| `provenance` | Source identity/location/revision and evidence for output records; separate from `data` |
| `proposals` | Suggested links/field values for Product review; **never live relationships automatically** |
| `unresolved` | Missing/ambiguous source values with reasons; optional missing queue classification can be nonblocking |

The package may reference existing records only after checking the destination inventory and queue policy. JSON Schema cannot validate referential integrity, same-parent rules, graph cycles, required placement of referenced roots or duplicate IDs across records; implement a graph-validation pass too.

### Identity, provenance and conflicts

Use `(sourceSystem, sourceObjectType, sourceId)` in a persistent parser ID registry. Generate a stable, kind-prefixed ID or deterministic namespaced digest fitting the 90-character ID constraint. Do not use titles, source row numbers that change between exports, import timestamps or content hashes as record identity. Content hashes are useful for change detection, separately from identity.

Keep source IDs/URIs, revision/timestamp and extraction evidence in `provenance`. One record can have multiple provenance entries. Evidence excerpts or source coordinates should support extracted facts and suggested links. Do not represent model-generated guesses as source evidence. Confidence scores help review ordering only and must not approve links automatically.

For repeated imports, match by stable IDs; compare source changes to the last imported version and the current destination. Preserve Product edits and confirmed mappings. A reimport must not requeue an already-promoted Case/Capability, clear its relationships, or overwrite revised dates/notes. Produce an update proposal/conflict when the existing target is active or has intervening Product edits. No implicit deletion when a source omits a record.

Unsupported/invalid source records should be retained in a diagnostic/staging report with a provisional stable ID. Exclude them from `records` until valid. Missing required dates or reference targets block materialization; missing queued owner/category/type does not. Do not truncate notes or IDs silently to fit limits.

### Embedded package JSON Schema

Extract this JSON block to a schema file in the receiving tool. It is the **proposed queue-first interchange schema**, not an already-supported HTTP request. Enable date/date-time format validation. The current domain rules above remain authoritative for graph/write validation.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Proposed Toadmap queue-first import package v1",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "importFormatVersion",
    "targetSchemaVersion",
    "schemaProfile",
    "batchId",
    "records",
    "provenance",
    "proposals",
    "unresolved"
  ],
  "properties": {
    "importFormatVersion": {
      "const": 1
    },
    "targetSchemaVersion": {
      "const": 3
    },
    "schemaProfile": {
      "const": "toadmap-required-case-2026-11-25"
    },
    "batchId": {
      "type": "string",
      "pattern": "^[A-Za-z0-9_-]{1,90}$"
    },
    "records": {
      "type": "array",
      "items": {
        "oneOf": [
          {
            "$ref": "#/$defs/case"
          },
          {
            "$ref": "#/$defs/need"
          },
          {
            "$ref": "#/$defs/capability"
          },
          {
            "$ref": "#/$defs/subcap"
          },
          {
            "$ref": "#/$defs/revision"
          },
          {
            "$ref": "#/$defs/change"
          },
          {
            "$ref": "#/$defs/milestone"
          },
          {
            "$ref": "#/$defs/evidence"
          }
        ]
      }
    },
    "provenance": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "id",
          "recordId",
          "sourceSystem",
          "sourceId",
          "sourceLocation"
        ],
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]{1,90}$"
          },
          "recordId": {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]{1,90}$"
          },
          "sourceSystem": {
            "type": "string"
          },
          "sourceId": {
            "type": "string"
          },
          "sourceLocation": {
            "type": "string"
          },
          "sourceRevision": {
            "type": "string"
          },
          "sourceUpdatedAt": {
            "type": "string",
            "format": "date-time"
          },
          "extractedAt": {
            "type": "string",
            "format": "date-time"
          },
          "evidence": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        }
      }
    },
    "proposals": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "subjectId",
          "field",
          "value",
          "reason",
          "evidenceRefs"
        ],
        "properties": {
          "subjectId": {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]{1,90}$"
          },
          "field": {
            "type": "string"
          },
          "value": {
            "oneOf": [
              {
                "type": "string"
              },
              {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            ]
          },
          "reason": {
            "type": "string"
          },
          "evidenceRefs": {
            "type": "array",
            "items": {
              "type": "string",
              "pattern": "^[A-Za-z0-9_-]{1,90}$"
            }
          },
          "confidence": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          }
        }
      }
    },
    "unresolved": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "recordId",
          "field",
          "originalValue",
          "reason"
        ],
        "properties": {
          "recordId": {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]{1,90}$"
          },
          "field": {
            "type": "string"
          },
          "originalValue": {
            "type": "string"
          },
          "reason": {
            "type": "string"
          }
        }
      }
    }
  },
  "$defs": {
    "case": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "case"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "placement"
          ],
          "properties": {
            "placement": {
              "const": "Queue"
            },
            "group": {
              "type": "string",
              "maxLength": 2000,
              "enum": [
                "",
                "Active Licenses",
                "Program",
                "Opportunity",
                "Strategic initiative",
                "Tech Debt",
                "IRAD"
              ]
            },
            "stakeholderTeam": {
              "type": "string",
              "enum": ["", "BD / Growth", "Programs", "Engineering", "Mission engineering", "Customer success", "Other"]
            },
            "poc": {
              "type": "string",
              "maxLength": 2000
            },
            "owner": {
              "type": "string",
              "maxLength": 2000
            },
            "value": {
              "type": "string",
              "maxLength": 2000,
              "pattern": "^(?:|[0-9]+(?:\\.[0-9]+)?)$"
            },
            "source": {
              "type": "string",
              "maxLength": 2000
            },
            "introduced": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "format": "date"
                }
              ]
            },
            "rank": {
              "type": "string",
              "maxLength": 2000,
              "pattern": "^(?:|[0-9]+(?:\\.[0-9]+)?)$"
            }
          }
        }
      }
    },
    "need": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "need"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "status",
            "priority",
            "disposition",
            "case"
          ],
          "properties": {
            "status": {
              "const": "Candidate"
            },
            "model": {
              "type": "string",
              "maxLength": 2000
            },
            "commit": {
              "type": "string",
              "maxLength": 2000
            },
            "reviewer": {
              "type": "string",
              "maxLength": 2000
            },
            "case": {
              "type": "string",
              "pattern": "^[A-Za-z0-9_-]{1,90}$"
            },
            "milestone": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ]
            },
            "priority": {
              "type": "string",
              "maxLength": 2000,
              "enum": [
                "Must",
                "Should",
                "Stretch"
              ],
              "minLength": 1
            },
            "disposition": {
              "const": "Proposed"
            },
            "capabilities": {
              "type": "array",
              "maxItems": 0
            },
            "revisions": {
              "type": "array",
              "maxItems": 0
            },
            "revisionScopes": {
              "type": "array",
              "maxItems": 0
            },
            "positionOn": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "format": "date"
                }
              ]
            },
            "reason": {
              "type": "string",
              "maxLength": 2000
            },
            "parents": {
              "type": "array",
              "items": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]{1,90}$"
              },
              "maxItems": 500,
              "uniqueItems": true
            }
          }
        }
      }
    },
    "capability": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "capability"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "placement"
          ],
          "properties": {
            "placement": {
              "const": "Queue"
            },
            "category": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ]
            },
            "type": {
              "type": "string",
              "maxLength": 2000,
              "enum": [
                "",
                "Behavior",
                "Adapter"
              ]
            }
          }
        }
      }
    },
    "subcap": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "subcap"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "capability"
          ],
          "properties": {
            "capability": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ],
              "minLength": 1
            }
          }
        }
      }
    },
    "revision": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "revision"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "capability",
            "sequence",
            "maturity"
          ],
          "properties": {
            "capability": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ],
              "minLength": 1
            },
            "sequence": {
              "type": "string",
              "maxLength": 2000,
              "pattern": "^[1-9][0-9]*$",
              "minLength": 1
            },
            "release": {
              "const": ""
            },
            "epic": {
              "type": "string",
              "maxLength": 2000
            },
            "maturity": {
              "const": "Proposed"
            },
            "requires": {
              "type": "array",
              "items": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]{1,90}$"
              },
              "maxItems": 500,
              "uniqueItems": true
            },
            "estimate": {
              "type": "string",
              "maxLength": 2000,
              "pattern": "^(?:|[0-9]+(?:\\.[0-9]+)?)$"
            },
            "plannedHours": {
              "type": "string",
              "maxLength": 2000,
              "pattern": "^(?:|[0-9]+(?:\\.[0-9]+)?)$"
            },
            "model": {
              "type": "string",
              "maxLength": 2000
            }
          }
        }
      }
    },
    "change": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "change"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "revision",
            "subcap",
            "action",
            "maturity"
          ],
          "properties": {
            "revision": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ],
              "minLength": 1
            },
            "subcap": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ],
              "minLength": 1
            },
            "action": {
              "type": "string",
              "maxLength": 2000,
              "enum": [
                "Add",
                "Improve",
                "Retire"
              ],
              "minLength": 1
            },
            "maturity": {
              "const": "Proposed"
            },
            "evidence": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ]
            }
          }
        }
      }
    },
    "milestone": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "milestone"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "case",
            "due",
            "dateKind"
          ],
          "properties": {
            "case": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9_-]{1,90}$"
                }
              ],
              "minLength": 1
            },
            "due": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "format": "date"
                }
              ],
              "minLength": 1
            },
            "dateKind": {
              "type": "string",
              "maxLength": 2000,
              "enum": [
                "Target",
                "Contractual",
                "Forecast"
              ],
              "minLength": 1
            },
            "build": {
              "const": ""
            },
            "release": {
              "const": ""
            }
          }
        }
      }
    },
    "evidence": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "kind",
        "title",
        "notes",
        "data"
      ],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]{1,90}$"
        },
        "kind": {
          "const": "evidence"
        },
        "title": {
          "type": "string",
          "minLength": 1,
          "maxLength": 180
        },
        "notes": {
          "type": "string",
          "maxLength": 8000
        },
        "data": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "source",
            "reviewer",
            "observed"
          ],
          "properties": {
            "source": {
              "type": "string",
              "maxLength": 2000,
              "minLength": 1
            },
            "reviewer": {
              "type": "string",
              "maxLength": 2000,
              "minLength": 1
            },
            "observed": {
              "type": "string",
              "maxLength": 2000,
              "anyOf": [
                {
                  "const": ""
                },
                {
                  "type": "string",
                  "format": "date"
                }
              ],
              "minLength": 1
            }
          }
        }
      }
    }
  }
}
```

## 7. Complete synthetic example

This package has no external record dependencies and was validated against the current domain validator. The Need is owned by its queued Case and milestone; the proposed scope mapping is kept outside the live Need fields. Product would approve that proposal by setting `Need.data.revisionScopes` later.

```json
{
  "importFormatVersion": 1,
  "targetSchemaVersion": 3,
  "schemaProfile": "toadmap-required-case-2026-11-25",
  "batchId": "demo-birch-import-001",
  "records": [
    {
      "id": "intake-case-birch",
      "kind": "case",
      "title": "Birch program intake",
      "notes": "Source describes a program; Product has not assigned its roadmap category or owner.",
      "data": {
        "placement": "Queue"
      }
    },
    {
      "id": "intake-need-battery",
      "kind": "need",
      "title": "Read battery status",
      "notes": "Show the latest battery sample and identify stale telemetry.",
      "data": {
        "case": "intake-case-birch",
        "milestone": "intake-milestone-review",
        "status": "Candidate",
        "priority": "Should",
        "disposition": "Proposed",
        "capabilities": [],
        "revisions": [],
        "revisionScopes": [],
        "parents": []
      }
    },
    {
      "id": "intake-cap-tern",
      "kind": "capability",
      "title": "Tern telemetry adapter",
      "notes": "Proposed reusable Capability; Product must review before scheduling.",
      "data": {
        "placement": "Queue",
        "type": "Adapter"
      }
    },
    {
      "id": "intake-subcap-battery",
      "kind": "subcap",
      "title": "Battery feed",
      "notes": "Normalize battery samples and source timestamps.",
      "data": {
        "capability": "intake-cap-tern"
      }
    },
    {
      "id": "intake-rev-tern-r1",
      "kind": "revision",
      "title": "Tern adapter r1",
      "notes": "Proposed first revision; source estimate needs review.",
      "data": {
        "capability": "intake-cap-tern",
        "sequence": "1",
        "maturity": "Proposed",
        "release": "",
        "requires": []
      }
    },
    {
      "id": "intake-change-battery",
      "kind": "change",
      "title": "Add battery feed",
      "notes": "Accept when missing or delayed samples are visibly marked stale.",
      "data": {
        "revision": "intake-rev-tern-r1",
        "subcap": "intake-subcap-battery",
        "action": "Add",
        "maturity": "Proposed"
      }
    },
    {
      "id": "intake-milestone-review",
      "kind": "milestone",
      "title": "Birch evaluation review",
      "notes": "Source states a target, not an approved delivery commitment.",
      "data": {
        "case": "intake-case-birch",
        "due": "2027-03-15",
        "dateKind": "Target"
      }
    }
  ],
  "provenance": [
    {
      "id": "prov-intake-case-birch",
      "recordId": "intake-case-birch",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-1",
      "sourceLocation": "demo-input.csv#row=2",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-need-battery",
      "recordId": "intake-need-battery",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-2",
      "sourceLocation": "demo-input.csv#row=3",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-cap-tern",
      "recordId": "intake-cap-tern",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-3",
      "sourceLocation": "demo-input.csv#row=4",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-subcap-battery",
      "recordId": "intake-subcap-battery",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-4",
      "sourceLocation": "demo-input.csv#row=5",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-rev-tern-r1",
      "recordId": "intake-rev-tern-r1",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-5",
      "sourceLocation": "demo-input.csv#row=6",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-change-battery",
      "recordId": "intake-change-battery",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-6",
      "sourceLocation": "demo-input.csv#row=7",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    },
    {
      "id": "prov-intake-milestone-review",
      "recordId": "intake-milestone-review",
      "sourceSystem": "synthetic-example",
      "sourceId": "source-row-7",
      "sourceLocation": "demo-input.csv#row=8",
      "evidence": [
        "Synthetic example only. No real source was accessed."
      ]
    }
  ],
  "proposals": [
    {
      "subjectId": "intake-need-battery",
      "field": "revisionScopes",
      "value": [
        "intake-change-battery"
      ],
      "reason": "Battery-feed scope appears to address the stakeholder Need; Product review required.",
      "evidenceRefs": [
        "prov-intake-need-battery",
        "prov-intake-change-battery"
      ],
      "confidence": 0.85
    }
  ],
  "unresolved": [
    {
      "recordId": "intake-case-birch",
      "field": "owner",
      "originalValue": "",
      "reason": "No owner identified in source; leave empty while queued."
    }
  ]
}
```

### CSV adapter convention

Use a UTF-8 ZIP bundle of one CSV per kind plus a package manifest and provenance/proposal files, or accept equivalent input tables in the parser. This is a suggested adapter convention; the canonical output remains the JSON package. Individual CSVs use `id,title,notes` and flattened `data` keys, with kind supplied by the file name. Apply normal CSV quoting and encode collections as JSON arrays inside a cell, not a guessed comma/semicolon split.

Example `need.csv` row matching the synthetic package:

```csv
id,title,notes,status,priority,disposition,case,milestone,capabilities,revisions,revisionScopes,parents
intake-need-battery,Read battery status,Show the latest sample and flag stale telemetry.,Candidate,Should,Proposed,intake-case-birch,intake-milestone-review,[],[],[],[]
```

A proposed multi-target relationship in `proposal.csv` might be represented as:

```csv
subjectId,field,value,reason,evidenceRefs
intake-need-battery,revisionScopes,"[""intake-change-battery""]",Product review required,"[""prov-intake-need-battery"",""prov-intake-change-battery""]"
```

Use CSV libraries for quoting, embedded newlines and Unicode; never concatenate or split raw CSV strings. Keep IDs as text. An omitted CSV field does not authorize clearing an existing field. Distinguish empty, absent and explicit clear in the receiver's update contract; initial intake should create new queued objects, with updates proposed for review.

## 8. Future local bulk-upload receiver (not implemented)

Recommended UX: choose a package → parse/validate → preview queued creates, proposed updates and conflicts → commit approved intake → show counts and links to both queues.

Recommended API: separate preview and commit endpoints, for example `/api/import/preview` and `/api/import/commit`. These paths are proposals, not current APIs.

1. Validate package version/profile and declared record limits. Do not rely only on current `schemaVersion: 3` to identify queue support. Provide a discovery/capabilities endpoint or explicit deployment contract.
2. Parse into a staging representation; validate IDs, kinds, sizes, enums, true dates, units, source provenance and root queue placement. Resolve all references against batch + destination and check graph invariants before writing. Report errors with source record/file/row/field coordinates.
3. Preview creates, unchanged records, proposed field updates, conflicts and unresolved facts. Keep relationship suggestions separate from live Need mappings.
4. Commit under the existing workspace lock and optimistic version check. Validate the complete final graph, not one row at a time against a partially loaded batch. Write business records, reference indexes, audit entries, provenance/import-job state and workspace version in one transaction. Define/import the additional provenance/job storage explicitly; it does not exist today.
5. Do not try to solve reference ordering by applying full imports blindly through `POST /api/command`. Required references can arrive later in a file. A receiver can stage roots first or materialize the complete candidate state; commit only after full validation. Respect domain Product Increment gates rather than calling low-level persistence alone.
6. Record an idempotency key plus content digest. Replaying an identical committed package is a no-op; reuse of the same key for different content is a conflict. Provide a backup/export and import audit before mutation. Roll back all writes if any validation/database step fails.
7. Do not silently delete missing records, clear existing links, change record kinds, reopen delivered history, bypass H0 confirmation or promote queued records. Raise a review conflict instead.
8. Handle large files deliberately: bounded file/record/field sizes, staging and progress reporting; a new batch request must not blindly reuse the current 150 KB command limit. Preserve atomicity even if upload transport is chunked.
9. Use the destination workspace's real authentication and authorization. CORS/origin checking is not authentication. Do not expose the unauthenticated local demo API as an external import service.
10. After successful intake, route new Cases and Capabilities into their respective queues. Need mappings and roadmap promotion remain Product actions. Return IDs and source-linked counts for created, unchanged, staged/conflicted and rejected records.

Product review sequence: open queued Case → verify independent Needs and milestones → inspect proposed Capability matches → accept/create appropriate whole-revision or scope links → classify and promote Capability → allocate its revisions → classify/promote Case. Promoting a Case does not automatically promote its linked Capabilities or guarantee its requirements are scheduled.

## 9. Acceptance tests for the receiving agent

- Parse a complete fixture into the embedded contract and validate it without accessing a real external account.
- Read quoted CSV commas/newlines/Unicode and JSON-encoded ID arrays; preserve zero vs missing estimates.
- Same source input twice yields the same record IDs and semantically identical output; stable IDs survive source title/content changes.
- Separate source Needs remain independently identified, even when their wording or Capability suggestion matches.
- Cases/Capabilities enter Queue; unclassified queue roots validate, but promotion without mandatory fields fails.
- Unowned source Needs use an explicitly named intake container rather than an invented business Case.
- Known milestone dates retain source meaning; missing/ambiguous dates become unresolved, never fabricated.
- Whole-revision and scope proposals resolve to the correct kinds; approved scope links inherit revision Product Increment/prerequisites.
- Reject wrong-kind/missing references, duplicate IDs, duplicate revision numbers, duplicate scope pairs, cycles and cross-Case milestone assignments.
- Queue Capability revisions are unscheduled. Scheduled/delivered parent records cannot be hidden by queuing them. Queued Cases do not introduce active schedule alerts.
- Suggested mappings remain proposals until Product accepts them; uncertainty is visible with source evidence.
- Reimport preserves Product edits, promoted placement and confirmed links; updates become conflicts/proposals when necessary.
- Missing source records do not cause deletion; partial files do not clear relationships.
- Receiver preview makes no writes; failed commit is atomic; stale workspace version produces a conflict; identical retry is a no-op.
- All stored records and source/proposal metadata survive application/database restart, with audit traceability.
- Existing Product Increment locks, H0 confirmation, same-Case ownership and export/restore paths continue to work.

## 10. First questions to resolve in the destination workspace

Identify actual sources, export formats and stable source identifiers; desired operator interface (CLI, web app or workspace-native tool); authorized access methods; destination environment and identity system; how provenance/proposals will be retained; expected volume; and whether parser-only or parser-plus-receiver is the assigned scope. Source semantics and proposed field mappings should be documented with real examples before enabling automatic production intake. All examples in this file are fictional.
