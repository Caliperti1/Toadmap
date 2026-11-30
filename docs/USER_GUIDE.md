# User guide
A local, single-user product roadmap with a fictional Kestrel multi-aircraft controller workspace. All names, records, model references, artifacts and Epic keys in the fixture are synthetic.

## Run the interactive demo on localhost

From this folder, run `npm ci`, `npm run build`, then `npm run demo` and open **http://localhost:4179**. This serves the generated interactive app using Node alone. The first visit starts with the Kestrel scenario. Edits persist in the same browser at the same address. Keep the terminal running while using the app, and press Ctrl+C to stop it. To use a different port, run `TOADMAP_DEMO_PORT=4180 npm run demo`.

## Run the PostgreSQL edition
From this directory with Docker Desktop running:

```sh
docker compose up --build -d --wait
```

Open **http://localhost:4178**. The first build downloads the container images and JavaScript packages. Later launches reuse the images and database. The app and Fastify API run in the same container. PostgreSQL 16 runs in its own container with a named volume. Only the app port is published, on loopback. Choose another host port with `TOADMAP_PORT=4180 docker compose up --build -d --wait`.

Use `docker compose down` to stop. The named database volume persists. Restart with `docker compose up -d --wait`. For startup diagnostics use `docker compose logs app db`.

## Try the browser demo immediately
After `npm ci` and `npm run build`, open the generated **Toadmap-Demo.html** in a desktop browser. It bundles the same React UI, React Flow canvas, domain rules and seed in one file. Edits here use browser-local storage. Use the same browser and file path to revisit them. The header of the navigation rail identifies the storage mode. The browser demo and PostgreSQL workspace are independent. Use the database edition for a durable planning workspace.

## Canvas authoring

The latest 24 November canvas amendment is the current UX baseline: one calendar canvas, scroll-to-zoom, revision-focused Case filtering and archived Builds. Vertical Case order represents priority within each section.

The Roadmap and Need map occupy two regions of the same canvas. Drag the background to pan; scroll up to zoom in and down to zoom out. Pinch, zoom controls and the minimap are also available. The two buttons at the top left jump between regions. Click a category heading to collapse it. The moon/sun button beside the zoom controls switches light/dark mode. The focus button beside it toggles automatic collapse: when off, selecting or moving records highlights relationships without hiding rows or reframing the canvas. Both preferences are saved in this browser.

Roadmap categories, in order: **Core**, **Platform control**, **Comms**, **Sensors and effectors**, **GUI/COP**, **Integration/adapters**, **Deployment/infra**, **Test and sustainment**. Existing Controller behaviors, Vehicle behaviors and Adapters records are renamed to GUI/COP, Platform control and Integration/adapters while preserving their IDs and capability links. Saved workspaces receive the additional categories on startup; subsequent startups leave them unchanged.

Click a palette item or drag it onto the canvas to open its editor. Dropping a Need or Milestone inside a Case preselects that Case. Every Need requires a Case; standalone legacy Needs are preserved in a queued intake Case. The palette contains Case, Need, Capability, Product Increment and Milestone. Every record inspector groups related records by item type, with counts and no empty groups. Select a Capability and use **Add revision** at the bottom of its inspector. Revision markers display r1, r2, etc.; color indicates maturity, with text available in the tooltip, accessible label and details.

A **Need** is one independent object with a stable ID. It belongs to exactly one Case, and optionally one milestone in that same Case. Owner, point of contact, source and group are inherited from the Case; update these on the Case rather than copying them onto Needs. Similar Needs share capability links, never identity, priority, wording or milestone allocation. The Need editor owns Case, Milestone, Capabilities, Required revisions, Required revision scope items, priority and disposition. Link either a whole revision or one or more specific scope items; a scope link automatically inherits its parent revision’s Product Increment and prerequisites for milestone risk and Product Increment demand. Selecting a scope item focuses its explicitly linked Needs, parent revision and Capability, with its scope row expanded. Selecting a Need with scope links expands its mapped scope rows; selecting the parent revision includes scope-linked demand. Clear focus restores the previous view. Scope selection does not imply that every Need linked to the whole revision is linked to that particular scope.

Manage relationships from any of three places:
- **Need → Edit / Assign Case / milestone:** choose its Case and optional milestone. Changing Case clears the milestone choice.
- **Case → Manage Needs:** select Needs from queued Cases or existing members, and choose one milestone per selected Need. Unchecking moves the Need to a queued intake Case and clears its milestone. A Need owned by another Case must be reassigned from its own editor.
- **Milestone → Manage delivery scope:** select Needs already belonging to its Case. The expandable section can move a Need from another milestone; it cannot share the same Need across milestones. Unchecking removes only the milestone assignment.

Use **Add Need** on a Case or milestone to create a new, contextual Need. Each save is atomic; invalid or cross-Case assignments reject the whole change. Case Need and Milestone Need are retired record types, absent from creation, record browsing and related-record sections.

| Gesture | Effect |
|---|---|
| Drag a revision horizontally | Moves that revision to another Product Increment, subject to dependency and delivered-history checks. |
| Drag a draft Product Increment line | Changes its delivery forecast. Its engineering feasible date is the earliest possible drop date. |
| Drag a Need tile horizontally | Positions that Case's tile within its span. Each Need retains its own position. |
| Drag a milestone horizontally | Changes its due date and recalculates affected date warnings. |
| Drag a Case by its title or background | Changes its priority order within the same Need map section. |

Case containers span their earliest through latest milestone, with padding for readable tiles. They grow and shrink live as milestones move. Cases without milestones use their introduction date and a minimum readable width. Selecting a Need, Capability or Milestone temporarily hides unrelated canvas items and highlights its linked records. Milestone focus includes only Needs assigned to that milestone and their linked Capabilities, retaining the milestone and its Case even when its delivery scope is empty. Need focus also follows explicit downstream Need traces. Clear focus by clicking the background, closing details, pressing Escape, clicking the selected item again, or using **Clear focus**. The previous category filters, expanded rows, colors and canvas position return. Switching between connected Needs, Capabilities and Milestones keeps the original view for restoration. Edit **Parent Needs** on the child Need to define a trace. The Strategic initiatives section includes existing IRAD Cases. Selecting a revision also hides other roadmap capabilities and revisions, automatically opens its own scope items, and hides Cases without a Need requiring that revision (including revision dependencies), and highlights matching Needs inside the remaining Cases. Use **Clear focus**, click the background, or close the inspector to clear the focus. Clear revision focus before reprioritizing Cases so the full section order is visible.

## First meeting rehearsal
1. Select **Tern adapter → r1** (orange) under PI5 on the calendar canvas. The detail drawer shows the Epic and the Birch demand. Click **Show on roadmap** from a linked record and use **Back** to return. Scroll or pinch to zoom; drag the background to pan.
2. Drag that marker horizontally to **PI6**, or choose PI6 in **Move to Product Increment**. Birch's **Tern acceptance** becomes newly at risk for March 15. **Alder fleet** uses Wren and retains its previous status. Cove's **Controller showcase** was already at risk in the starting plan.
3. Search **Tern acceptance** and select it. Check the March 15 contractual deadline, delivery scope and dependent revisions. Choose **Undo** to restore the PI5 allocation.
4. Click **Need map** while a revision is selected to inspect only its related Cases. Click **Clear focus** to restore all sections, including Queue. Builds are archived: existing references remain read-only in linked details but have no canvas tiles or creation controls.
5. Add a Need, choose its required Case and optionally one milestone, and link it to Capabilities. Manage assignments from the Need, Case or milestone inspector. Priority, disposition and required revisions are fields of the Need itself. Save, reload and inspect Activity.
6. Open a palette creation form and choose **Record type → Plan snapshot** to capture the current plan. An approved snapshot requires named Product and Engineering approvers. Open the snapshot record to download its captured contents. A revision drawer also exports its Epic brief.

To rehearse a capacity decision, open **PI5**. Its 10 allocated team-weeks fit within the 11 available. Cove's March 10 showcase drives the earliest demand. Birch's March 15 acceptance drives contractual demand. Change the reserve from 3 to 5 to see the Product Increment exceed capacity by one team-week. The delivery forecast stays March 12. Clear a revision estimate to see the known subtotal and the name of the revision still awaiting an estimate. Open **Records → Milestone** and set **Schedule → At risk** to inspect the filtered list.

## Scope of the first build
The fixture has five business Cases plus a queued intake Case, twenty-three independent Needs, ten milestones, eight capability categories, six capabilities, sixteen persistent sub-capabilities, ten revisions, four Product Increments and three archived Builds. The three customer stages are Opportunity, Program and Active Licenses. IRAD and Tech Debt use internal deliverables. Milestones supply demand dates. A Need tile also has an optional Case-specific visual position.

The record editor supports Cases, Needs, reviewed Need-to-capability mappings, milestones, capability categories, capabilities, sub-capabilities, revisions, revision scope items, Product Increments, deployments, evidence, defects and immutable plan snapshots. All editable records have a detail drawer and a validated save path. The Product Increment drawer shows projected scope, engineering capacity and separate earliest committed and contractual demand dates.

The pilot uses one mutable plan. A Product Increment move changes an allocation and recalculates milestone risk. Acceptance gates and locked Product Increments preserve baseline history. External references are manual. The first build has local single-user editing and named attestations. Identity enforcement, live Jira/SysML connectors, multiple draft branches, automated resource leveling, and production publishing are outside this milestone.

## Source and operation
- `src/model.ts` owns record definitions, validation, coverage, date risk, Product Increment gates and change commands.
- `src/Board.tsx` projects the same records onto the calendar canvas.
- `server/main.ts` serves the built application and REST API using Fastify, Drizzle and PostgreSQL. A transaction locks the workspace version before validating edits, updating records and references, and appending audit history.
- `db/001_initial.sql` creates the first storage schema. Indexed relations enforce referential integrity. Typed record data is stored as JSONB with shared domain validation. The fixture runs once per empty database.
- `src/seed.ts` defines the fictional scenario. No credentials or active external systems are needed.

## Test
With Node 22.12 or newer, run `npm ci`, then `npm test` for domain regression tests and `npm run test:ui` for built-interface tests in a simulated DOM. For real browser checks, run `npm run build`, `npx playwright install chromium`, and `npm run test:browser`.

With Docker running, execute `./scripts/test-postgres.sh` to verify migrations, seed, concurrency, rollback and persistence after restarting both services. It creates a separate test project and temporary volume, uses port 4189, and cleans up its own test data. The Docker and real-browser checks require a host that permits container and browser execution.

## Implementation decisions
The November 21 v0.3 spec, with the latest November 24 user amendments, is the reference for this working copy. The existing pilot uses the later “Active Licenses” label for the customer deployment stage. Product Increment and milestone date checks use the later of engineering feasibility and delivery forecast. A forecast beyond a deadline proves a date risk even if feasibility is missing. A favorable forecast with no feasible date leaves the assessment unknown. Capacity is evaluated separately. Missing effort, gross capacity, and reserve are reported explicitly. An archived Build's recorded baseline and qualified previews can satisfy demonstration demand before general Product Increment.

The project workspace was empty at kickoff. The approved V0 design is the baseline. This build adds the agreed React Flow viewport, the Active Licenses stage and milestone-only demand dates. Calendar changes reuse the same persistent record IDs. The 14 active record types (plus archived Build records) include revision scope and reviewed capability mappings. Priority and delivery scope belong to independent Needs. Direct dependency versions are pinned. The repository includes package-lock.json; use npm ci for reproducible installation.

## Product Increment planning and horizons

Open **Product Increment summary** in the sidebar for the next dated Product Increment whose work has not started. Select another unreleased Product Increment to inspect its capability revisions, revision descriptions, scope items, planned hours and Jira Epic keys. Edit the revision to supply **Notes** (its description) and **Planned hours**. Hours are independent of team-week capacity estimates; missing hours remain unknown. Export the current planning brief as Markdown for manual Jira planning. No Jira records are created automatically.

The summary recalculates from current roadmap allocations and flags missing descriptions/hours/Epic keys, unresolved prerequisite scheduling, missing capacity estimates, capacity overload and late delivery. The near-horizon section includes unreleased Product Increments due in the next three months, overdue/undated Product Increments and unallocated revision counts.

Horizon 0 starts **today** and ends at the delivery date of the Product Increment explicitly marked **Under development**. If several Product Increments are active, the latest active delivery defines its extent. Without an active Product Increment, it falls back to the next future unreleased delivery. Changes to active revisions, their scope items and their Product Increment require confirmation, including moves into/out of the Product Increment and Undo. The legacy **In development** status remains compatible. Cancel leaves stored data unchanged; delivered history remains locked.

The demo now uses **PI3, delivered November 10, 2026**, as an empty placeholder baseline and **PI4, Under development, January 1, 2027**, as the H0 anchor. Existing PI4 revisions remain allocated to PI4 as Built development work. A one-time, synthetic-fixture-only correction archives the prior database state under `demo-r3-r4-2026-11-24` (browser backup suffix `.before-r3-r4`). Archived demo Builds use PI3 as their baseline and retain their former PI4 scope as previews. Other Product Increment dates and Need assignments are preserved.

Roadmap-only shading: **H0 red**, today through the active Product Increment delivery; **H1 orange**, the following 0–3 calendar months; **H2 yellow**, months 3–12 after that same delivery; **H3 blue**, 12+ months after it. Moving that delivery shifts all future bands and the summary's near-horizon window. With no active increment, the next future scheduled delivery anchors H0; without any schedule, today is the provisional anchor. An undated/overdue active increment remains protected and shows a minimum one-day red band. The Need map is unshaded. The canvas extends at least eighteen months after the anchor to keep H3 visible; pan or zoom out to reach it.

A persistent **Sub-capability** describes a part of a Capability. A **Revision scope item** links it to a particular revision and records **Add**, **Improve** or **Retire**, with maturity/evidence. One revision can contain multiple scope items, including multiple new sub-capabilities. Revision Notes describe the overall change. The Map r2, Tern r1 and Workspace r2 examples each have three scope items. Six upcoming revisions include descriptions, acceptance checks, planning questions and sample planned hours. Scope notes appear in both the Product Increment summary and its exported planning brief. `npx tsx scripts/enrich-demo-scope.ts` adds these examples to the localhost database, backing it up first and preserving existing notes, entered hours and allocations; rerunning it is safe. Fresh browser demos include them in their seed.

## Independent-Need database upgrade

The automatic v2 migration removes live `caseNeed` and `scope` records. Each old Case/milestone placement becomes an independently identified Need, applying its former priority/disposition/revision overrides and keeping rationale. The original Need ID is retained for the first placement; additional placements receive new stable IDs. Standalone Needs retain their IDs. Capability mappings and explicit parent traces are remapped. Similar descriptions never imply shared identity.

PostgreSQL stores the owning Case and milestone on the Need's data and exposes generated `owner_case_id` / `assigned_milestone_id` columns with deferred foreign keys, indexes, scalar checks and a same-Case constraint trigger. A constraint prohibits legacy relationship records. `workspace.schema_version=2` records completion. All conversion writes, reference-index updates and archival writes commit in one transaction.

The complete pre-migration workspace is retained in `workspace_migration` under `independent-needs-v2`; changes and removed legacy records have before/after audit entries. Delivered manifests and historical snapshots remain unchanged. Browser workspaces save their original payload under `toadmap.synthetic.v1.before-independent-needs` before replacing active state. Migration is idempotent. The local deployment also has a pre-upgrade export in `backups/` (excluded from builds and source control).

`sh scripts/test-postgres.sh` creates a disposable legacy database, upgrades it, checks authoring from all relationship directions, rejects invalid API and direct SQL ownership changes, and verifies persistence after restart. Use `sh scripts/test-postgres.sh --current` to exercise the demo Product Increment correction on an existing v2 schema with deferred ownership triggers. Both paths verify the Product Increment backup and persistence after restart. These checks do not mutate the working workspace.

Scope links are stored on the Need as the optional `revisionScopes` array and indexed in `record_link` with foreign keys; API validation restricts targets to revision scope items. Existing Needs remain valid without this field. The Birch battery and named-overlay demo Needs show scope-level links while retaining their other requirements.

## Schedule alerts

The compact warning icon and counter at the top lists revisions whose Product Increment delivery date is later than a milestone requiring them. Count one alert per milestone/revision pair; list all affected Needs together, including scope-level requirements and prerequisite revisions. All active priorities count; Cut, Deferred and Rejected Needs do not. Unknown dates are not counted as proven lateness. A timely archived Build already covering the revision suppresses that Product Increment conflict.

Click an alert to inspect the exact milestone, affected Needs and late revision with its Capability and scope. With automatic focus off, all rows remain visible while the alert expands and frames the conflicting records. Clear focus restores the previous view. The count updates with roadmap/Need/milestone changes. These are schedule conflicts, independent of missing estimates, capacity or other planning gaps shown in Product Increment summary.

## Queue, search and ownership update (2026-11-25)

Use the search type selector to restrict results to Needs, Cases, Capabilities or another record type. Click the chevron on the Need map heading to collapse the entire section; the Need map or Case queue navigation button opens it again.

The final Need map section is a collapsible Case **Queue**. An undated, collapsible Capability **Queue** sits at the far right of the roadmap. Use the queue navigation buttons to reach them and add queued records. Case and Capability inspectors provide **Move to queue** / **Move to roadmap**. Promotion opens the editor to collect required classification. A Capability with Product Increment-assigned revisions must have those assignments resolved before it can move to Queue; history is not discarded. Queued Case demand does not drive active Product Increment planning or schedule alerts.

Schema version 3 requires every Need to own exactly one Case. Existing standalone Needs migrate once into a queued intake Case, with a full pre-migration archive. Both domain validation and PostgreSQL enforce ownership. Queued Cases may omit owner/group until promotion. Case `poc` is a separate optional point-of-contact field; Need inspectors and editors show live inherited Case metadata. Need-specific model/reviewer metadata remains on the Need.

The self-contained parser agent package is `docs/Toadmap_Parser_Agent_Handoff.md`. It includes schema, ERDs, queue-first JSON/CSV examples, provenance and re-import rules, and a proposed atomic bulk receiver contract. Bulk upload is a future integration, not an existing endpoint.

The small **+** at the right end of the calendar adds one month and pushes the Capability queue right. The extended end date is remembered in this browser. Existing record dates stay unchanged. Product Increment guides stop before the Case queue, which is labeled **Untracked · awaiting Product review**.

## Stakeholder intake

**Intake**, directly below Roadmap, accepts a new candidate Case (with optional Needs), or additional Needs for an existing queued Case. The questionnaire collects the Case title, stakeholder function, category, owner/submitter, contact, problem, desired outcome, optional source reference and timing context. Each Need has a statement, acceptance context, and priority. Shared contact metadata stays on the Case; Needs start as Candidate / Proposed without capability mappings or milestone commitments.

`POST /api/intake` validates and saves a Case and up to ten Needs atomically, with workspace-version checks and audit entries. It accepts the constrained questionnaire payload defined in `src/intake.ts`, not arbitrary imported records. Existing queued Cases retain their metadata. The browser demo uses the same validation and saves the batch once to local storage. The Intake page reserves a clearly marked area for future source automations (including Notion); none are connected yet. Generic bulk upload remains future work.

## Product Increment numbering

Product Increments use **PI3, PI4, PI5**, while capability revisions use **r1, r2**. New Product Increments opened from the palette default to the next sequence and a matching PI title. Existing conventional titles are updated once on load/startup; custom titles are preserved. The title changes do not reschedule work or change IDs. History and downloaded historical snapshots keep their original captured wording.
