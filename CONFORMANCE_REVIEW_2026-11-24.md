# Toadmap conformance review — 24 November 2026

> Terminology updated: Product Increment (PI), for example PI4. This document retains historical designs/findings; current behavior is defined by the handoff and decisions. Stored `release` fields and `Released` enum values remain compatibility names.

Reference: `Toadmap_Master_Design_and_Implementation_Spec_v0.3.md` (21 November 2026).

**Latest scope change:** CALENDAR-FOCUS-2026-11-24 supersedes the earlier dual-view/Build UI baseline. The active UI is now calendar-only, with scroll zoom, revision-specific Case filtering, color/r-number markers and grouped capability details. Builds are archived with data/links retained. References below to Product Increment-view switching or active Build authoring describe the original review, not the latest UI requirements; use the README for the current test walkthrough.

**Follow-up, 24 November:** The user's canvas amendment now explicitly approves movable Product Increment-guide spacing, within-section Case reprioritization, the five renamed Need map sections and separate Roadmap/Need map canvas regions. The original discrepancies about those choices below are resolved by that amendment, not outstanding defects. The review's approval, merge, provenance and operational findings remain applicable. See CANVAS-2026-11-24 in the master spec.

## Assessment

The codebase is a working synthetic planning prototype with a substantial meeting workflow. It is not yet complete against the local-pilot Definition of Done. The strongest areas are the canvas, shared demand records, revision movement, date/capacity calculations, contextual record editing, and basic persistence. The most consequential gaps concern technical readiness, Need merge semantics, plan identity, provenance, and approved exports.

This was a review and runtime verification, not a feature implementation. Application source was not edited. Missing declared npm dependencies were installed without creating a lockfile; build outputs were regenerated. This directory has no Git repository metadata, so a historical diff or commit-based assessment was unavailable. No AGENTS.md was found in the workspace or its ancestor paths.

## Localhost availability

Both editions were started during the review and returned HTTP 200:

| URL | Edition | Persistence and purpose |
| --- | --- | --- |
| http://localhost:4178 | React UI + Fastify + PostgreSQL 16 | Recommended for testing database-backed planning. Docker app and DB health checks passed. Data persists in the `toadmap_demo_data` volume. |
| http://localhost:4179 | Standalone browser demo served by Node | Same planning UI, with localStorage scoped to that browser/origin. Independent of PostgreSQL. Existing browser data was preserved. |

The database edition was freshly seeded with 120 records: five Cases, nine Needs, fifteen CaseNeeds, ten milestones, twenty-one milestone assignments, three categories, six capabilities, twelve sub-capabilities, ten revisions, ten revision scope items, ten coverage mappings, three Product Increments, three Builds, one deployment, one evidence record and one defect.

Start/restart from this directory:

```sh
docker compose up --build -d --wait
npm run demo
```

The second command serves port 4179 and requires its process to remain running. Stop Docker with `docker compose down`; its normal shutdown retains the database volume. Browser-demo data does not transfer to the database edition. The existing HTML file can also be opened directly, but that has its own browser/file storage context.

## Functionality available to exercise

| Area | Available now | Limits |
| --- | --- | --- |
| Roadmap | Product Increment and Calendar views, pan/zoom/minimap, category collapse, sub-capability expansion, revision markers and carry-forward lanes; movable guide spacing approved by the 24 November amendment | Selected relationship edges are absent. |
| Trace/navigation | Search, detail drawers, related-record navigation, shared Need/downstream highlights, Show on roadmap and viewport Back | No dedicated Intake, Source Review, or Published Plan screens. |
| Planning | Drag or select a new Product Increment; dependency and delivered-history checks; move Undo; milestone risk updates | Allocation lives directly on the revision, without a PlanVersion/ReleaseAllocation model. |
| Demand | Shared Needs, independent CaseNeed priorities, milestone overrides, Cut scope retained | Merge, complete disposition lifecycle, contextual coverage assessment and adapter-exception review are incomplete. |
| Capacity/dates | Gross minus reserve, fractional estimates, missing-input reporting, overload warning, separate earliest committed/contractual dates | One aggregate capacity per Product Increment; no team/period identity or estimate/forecast provenance. |
| Authoring | Generic create/edit forms for 17 record types, canvas palette, contextual Need placement, Add revision | Forms provide fields, but do not implement all lifecycle approval workflows. |
| Delivery references | Builds with delivered base and preview revisions, deployment, evidence and defect records, basic ship gate | Evidence is not tied to exact test outcome/build/configuration/model baseline; patch-only Product Increment is blocked. |
| Persistence | Browser-local storage or PostgreSQL, global optimistic version check, database transaction, activity list | No backup/restore workflow, real-workspace switch or role layer. |
| Export | Basic Markdown Epic brief, immutable JSON snapshot, JSON Product Increment manifest, browser Print draft with watermark | No complete approved visual export; snapshot download omits its own approval metadata. |

## Prioritized findings

### 1. High: readiness states can claim more than their evidence supports

**Spec:** D09, D15, D19; sections 5.7, 6.2–6.3 and 10.4; AT16, AT32–AT35.

**Code:** `src/model.ts:319–335`, `src/model.ts:380–397`, `src/Board.tsx:328–365`.

Isolated calls to the same `apply()` command used by both persistence modes demonstrated all of the following:

- `tern1` can be changed to `Tested` while its scope remains `Modeled`, with an empty Epic key. The UI renders the stored parent maturity rather than an evidence-capped rollup.
- `ch-tern1` can be changed to `Released` with an evidence reference while PI5 remains `Planned`. Only revision-level Delivered state is checked against the Product Increment; the scope-item path lacks the equivalent guard.
- After marking PI5 scope tested using the existing generic evidence record, PI5 can ship with empty Epic keys on both `map2` and `tern1`.
- The generated Product Increment manifest contains only revision and scope-item records. It does not capture exact approved Builds/configurations, full evidence facts, technical signoff, or a manifest digest.

The existing Product Increment gate does reject untested scope and open blocking defects, and it locks a shipped Product Increment. Those useful checks do not establish the stronger readiness claims required by the spec. Evidence records themselves remain editable after a Product Increment references them.

**Next work:** enforce maturity transitions and rollup; require Epic/model approval at the appropriate lifecycle boundary; bind scope evidence to verdict/build/configuration/model; seal the complete approved manifest and preserve the referenced evidence facts. Add negative regression tests for each bypass above.

### 2. High: “Merged” is a status change, not a canonical Need merge

**Spec:** D04–D05; sections 5.3, 9.2, 10.6; AT07 and AT45.

**Code:** `src/model.ts:318`, `src/model.ts:369–408`.

Changing `battery` to Merged into accepted Need `pins` succeeds, but both CaseNeeds still point to `battery`; the survivor still has only its original CaseNeed. No alias records, mapping rewrites, collision review, original-request preservation, or idempotent merge operation exist. The merge editor therefore suggests a workflow the domain service does not perform.

**Next work:** implement a transactional merge command with collision handling, alias/provenance retention and retry tests.

### 3. High: downloaded snapshots lose their approval identity

**Spec:** sections 7.8, 9.5, 10.5; AT41–AT42.

**Code:** `src/model.ts:358–368`, `src/main.tsx:69`, `src/main.tsx:75`, `src/style.css:882–896`.

An approved snapshot requires Product and Engineering names in the app, and its record is immutable. However, its downloaded `manifest` has only `version` and `items`; snapshot records are deliberately excluded. The file has no snapshot ID/title/status, approvers, publication timestamp, source-as-of summary or applied filters. A recipient cannot establish approval from that file alone.

Print draft adds a Draft / Not Approved label, but is not a published approved-plan renderer. The Epic brief lacks several required handoff fields, including structured acceptance intent, dependencies, pinned model commit and estimate assumptions.

**Next work:** export a self-contained snapshot envelope and a read-only visual plan with approval/provenance information. Test downloaded contents and rendering.

### 4. High: draft allocation architecture contradicts an explicit spec invariant

**Spec:** section 10.1 explicitly prohibits storing plan state solely in `capability_revision.release_id`; sections 10.4 and 10.6 require plan-version allocations.

**Code:** `src/model.ts:83`, `src/main.tsx:168–188`, `db/001_initial.sql`.

The implementation has one mutable `revision.data.release`. JSON snapshots preserve old copies, but there is no plan ID, allocation entity, approved-plan view, or draft fork from approval. Multiple simultaneous what-if branches are legitimately deferred; the single-draft plus approved-plan identity model is still in scope.

### 5. Medium: manual provenance and audit are insufficient for the specified review workflow

**Spec:** sections 4.3, 6.1, 8.2, 9.1–9.4 and 10.5; AT05, AT09, AT38 and AT43.

**Code:** `src/model.ts:72–104`, `src/model.ts:401–406`, `server/main.ts:34–40`, `server/main.ts:96–99`, `src/main.tsx:268`.

External references are mostly free-text fields. Evidence has an observed date, but Jira/model/build/capacity observations do not have consistent source version, observed-at, entered-by and confidence metadata. There is no SourceRef or review-item model, freshness/broken-reference workflow, Review Requested/Withdrawn Need state, or distinct original candidate versus accepted statement.

The PostgreSQL audit table retains before/after record JSON. Its API and Activity screen expose only action/title/time, with no actor or decision rationale. Browser-mode history does not retain before/after values. Milestone Cut requires a reason, while CaseNeed-level Cut does not.

### 6. Medium: coverage is mostly a revision list, not a reviewed satisfaction model

**Spec:** sections 5.4–5.5 and 12.4; AT11, AT12 and AT23.

**Code:** `src/model.ts:75–79`, `src/model.ts:181–185`, `src/model.ts:225–259`, `src/model.ts:307–310`.

Coverage mappings and required-revision arrays exist, including optional case-specific mappings. Missing required revisions correctly produce Unknown for committed Must demand. However, the app lacks assessment states/configuration/evidence per coverage target, a Behavior-plus-Adapter warning and explicit exception, and per-preview scope satisfaction. A Build preview entry grants coverage for the whole listed revision; the qualification is free text and does not constrain the calculation. Baseline Build coverage compares Product Increment sequence and does not check later scope retirement.

### 7. Medium: operational hardening remains incomplete

**Spec:** sections 10.7, 11.9 and 13.4; AT39, AT40, AT46.

**Code:** `compose.yaml`, `server/main.ts`, `db/001_initial.sql`, `package.json`.

- Compose provisions one synthetic database. There is no configured company database, explicit workspace switch or isolation acceptance test. A configurable DATABASE_URL is a useful deployment seam, but startup always seeds the synthetic fixture into an empty database.
- No admin/editor/viewer authorization seam exists. Interactive login remains an open decision in the spec; the missing role architecture is a separate gap.
- No backup/restore command or restore validation exists. Restart persistence passed, which is not equivalent to backup restoration.
- There is one idempotent initial SQL script, without migration version tracking or an upgrade/rollback workflow.
- There is no lint script, CI configuration, or npm lockfile. Direct package versions are pinned, but transitive dependency resolution is not reproducible.
- The synthetic database password is hard-coded in Compose. The database is not published to the host and the app is published only on 127.0.0.1; this is a demo configuration rather than the specified real-data credential setup.

### 8. Medium: several specified UI and delivery behaviors are absent

**Code:** `src/main.tsx:10`, `src/main.tsx:265`, `src/Board.tsx:681`, `src/model.ts:382`.

Only category and sub-capability display controls are available on the roadmap; the record library adds a milestone risk filter. Behavior/Adapter, owner, stage, maturity, review-state and date-window filters are missing. Selection highlights work, but React Flow receives an empty edge list, so selected relationship/dependency lines are not drawn. Defects are accessible as records, but no roadmap defect badge is implemented. Collapse/expansion preferences are component state rather than saved view preferences. Manual record entry exists; CSV/JSON import, validation/deduplication and snapshot re-import are not implemented.

Shipping a corrective Product Increment without new revisions fails because the Product Increment gate requires at least one revision. That contradicts the patch-Product Increment behavior in section 6.4 / AT37.

## Discrepancies to resolve as product decisions

The README describes later decisions, but no corresponding ADR/change log is included. These differences should be reconciled explicitly rather than silently treating either document as superseded:

| Spec | Current implementation |
| --- | --- |
| Equal-width ordinal columns (original D14 / section 7.2) | Resolved: persistent, draggable guide spacing explicitly approved on 24 November. |
| No overall Case priority in V0 (original section 5.8) | Resolved: Case rank and within-section drag reprioritization explicitly approved on 24 November. |
| Explicit Case kind plus conditional Customer stage | One `group` enum combining customer stages and internal types. Stable IDs survive edits, but type/stage transitions are not modeled separately. |
| Deployment and IRAD terminology | Resolved for canvas labels: Active deployments and Strategic initiatives explicitly approved on 24 November; stored legacy values retained. |
| Six-stage Product Increment lifecycle | Draft, Planned and Delivered only. |
| Persistent typed entities with equivalent relational constraints | Generic JSONB records and indexed reference links, with most semantic checks in shared application validation. This is not inherently invalid, but omits several required entities and transition constraints. |

React Flow, the compact directory structure, and different synthetic names are reasonable implementation choices; they are not independently conformance defects. Live Jira/SysML/Notion integrations, cloud hosting, corporate SSO, sprint optimization and parallel draft branches are explicitly deferred and should not be counted as unfinished V0 integrations.

## Verification performed

- `npm test`: 17/17 domain and canvas tests passed.
- `npm run typecheck`: initially failed because declared Fastify/Drizzle/pg dependencies were missing from node_modules; passed after installing declared dependencies.
- `npm run test:ui`: passed after rebuilding; exercises the built React UI under jsdom.
- `npm run test:browser`: 1/1 real-browser rehearsal passed. Installing the declared package versions required a matching Chromium binary; after `npx playwright install chromium`, the final rerun passed on the declared Playwright version.
- `sh scripts/test-postgres.sh`: passed in its own disposable Compose project. Verified fresh seed, valid write, concurrent 200/409 responses, invalid-command rejection with unchanged version, and record/audit persistence after restarting both services. Its temporary database and containers were cleaned up.
- Started the persistent synthetic Compose project; both containers healthy and `/api/health` returned `{ "ok": true }`.
- Opened and visually inspected the localhost browser demo. The real browser already had saved demo state; it was not reset.
- Executed isolated domain reproductions for Need merge, parent maturity, scope Delivered bypass, missing Epic shipping, incomplete snapshot metadata and patch-only Product Increment rejection. None changed the running workspaces.

The existing browser test opens the built HTML file, not the PostgreSQL URL. The API integration test and browser test therefore validate separate layers; a database-backed end-to-end browser test remains a useful addition. Passing these suites does not imply all 46 normative acceptance scenarios pass. Merge, complete approvals, export provenance, workspace isolation and backup restoration are not covered by the existing successful checks.

## Suggested local test session

Use the fresh database edition at http://localhost:4178 for predictable starting values.

1. Select Tern adapter rev 1 under PI5. Move it to PI6 using drag or Move to Product Increment. Expect Birch's Tern acceptance to become newly At risk; Alder remains unaffected. Cove is already at risk initially.
2. Switch to Calendar and inspect Tern acceptance. Its March 15, 2027 deadline remains unchanged. Undo the move.
3. Open PI5. The starting allocation is 10 team-weeks against 11 available (14 gross minus 3 reserve). Edit reserve to 5: expect one team-week over capacity while the March 12 delivery forecast stays unchanged. Restore reserve afterward.
4. Search Map preview. Inspect B-051, its PI4 baseline and qualified PI5 preview. Confirm the preview does not mark PI5 Delivered.
5. Create a Case, Candidate Need and CaseNeed; assign revisions/priority, then a milestone and MilestoneNeed. Reload and inspect Records and Activity.
6. Create a draft/approved snapshot and download its JSON; export an Epic brief from a revision. These exercise the current exports, with the metadata limitations described above.
7. Inspect PI4 and try moving a delivered revision: the historical Product Increment is locked.

Recommended implementation order: close readiness bypasses and complete manifests; implement real Need merge; add plan-version allocations and complete snapshot exports; then provenance/coverage, operational hardening and acceptance coverage.
