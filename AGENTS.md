# Agent instructions for Toadmap

## Start here

Read `docs/HANDOFF.md`, `docs/DEVELOPMENT.md`, `docs/ARCHITECTURE.md` and `docs/DATA_MODEL.md` before changing behavior. Use `docs/WORK_LAPTOP_SETUP.md` for fresh named products and `docs/AWS_HOSTING_PLAN.md` for future hosting. Use `docs/API.md` for writes and `docs/OPERATIONS.md` for data transfer. Latest explicit user instructions take precedence over these guidelines. `docs/DECISIONS.md` records accepted product decisions; older spec passages and the archived conformance review may have been superseded.

This is a TypeScript/React Flow application with two independent stores: PostgreSQL at localhost:4178 and browser demo/localStorage at localhost:4179 or the generated HTML file. Do not mistake demo tests for validation of database persistence.

## Preserve the product model

- Each Need has one stable identity, exactly one owning Case, and at most one milestone in that Case. Similar Needs may share capability links but never shared placement identity. `caseNeed` and `scope` are retired kinds, retained only to read migrations.
- Case owner, contact (`poc`), stakeholder function and source are inherited context. Do not copy them onto each Need.
- A revision scope item is kind `change`, joining one revision and one persistent sub-capability. Needs may require revisions or individual scope items; scope links imply their parent revision and prerequisites.
- Queue is `data.placement`, not a category/group/Product Increment. Empty placement means Roadmap. Queued Capability revisions cannot have Product Increment assignments. Queued Case demand does not drive active schedule alerts/hard demand. Product Increment lines stop above the Case queue.
- Intake submissions save atomically. Needs start Candidate / Proposed, under a Case; do not auto-map or promise Product Increments. The current endpoint is not the future general bulk importer.
- Preserve delivered records/manifests/snapshots and Horizon 0 confirmation. Hours and team-weeks are different fields, not implicit conversions. Unknown values are not zero.
- Focus/expansion, theme and timeline extension are view preferences; selecting a record must not rewrite business records.

## Work in the correct layer

`src/model.ts` is the domain authority. Keep rules there (or pure domain modules), not only in React. The same code runs in standalone storage and Fastify. `src/workspace.ts` owns bootstrap identity; empty products have only categories, never synthetic records. Product identity is persisted separately from business records and must survive every command. `src/canvas.ts` computes layout/graph focus; `src/Board.tsx` renders and handles gestures. Persistence goes through `src/store.ts`; the server owns transactions, optimistic version checks, audit and reference indexing.

For data changes, update declared fields, invariants, relevant UI, migrations when needed, tests and schema documentation together. Do not hand-edit generated HTML. Do not rename persistent IDs just for display. Read migration code before touching schema version handling. Startup migrations must preserve user edits, archive originals when converting data, and be idempotent.

## Verification

Use Node 22. Run `npm ci` and `npx playwright install chromium` on first setup. `npm run check` runs typecheck, domain tests, a build/UI smoke check and Playwright. `npm run build` must precede direct browser-test runs. Database/API/migration changes also require `npm run test:db` and `npm run test:db:current`; these create disposable Compose projects on port 4189 and clean only their own volumes. Run them serially locally. Provisioning/identity changes also require `npm run test:workspace` (isolated ports 4191/4192). No test should reset the user's working database.

After an authorized local deployment, use `docker compose up --build -d --wait`, inspect health and verify the intended behavior. Source edits do not hot-reload the existing server image. Report actual checks and limitations; do not claim checks that were skipped.

## Data, publishing and credentials

Keep live exports, PostgreSQL dumps, browser storage, screenshots, `.env` and credentials out of git. `.gitignore` is intentional; do not force-add excluded files. The Compose password is a synthetic local-only development value; PostgreSQL is not published to the host. Do not expose this pilot as a multi-user service without implementing the missing identity/security boundary.

Use `npm run backup` for the demo or `npm run workspace -- backup --id <id>` for a named product before data-affecting maintenance. Use the workspace wrapper to operate named installations; default `npm run local` targets the separate demo. Never commit `.workspaces/` configurations or put their passwords in logs. Prefer restoring into a fresh Compose project over resetting an existing workspace. Never run `docker compose down -v` against the working project as routine troubleshooting. The disposable test script's project-specific cleanup is intentional.

## Scope and handoff

Keep changes focused. Add comments for invariants, transitions and non-obvious behavior, not line-by-line narration. Update docs when contracts or workflows change. If adding Notion/Jira or other source integration, define identity, provenance, review and idempotency first; the parser handoff describes a proposed contract, not a deployed importer. Do not turn planned integrations into UI claims of active connections.
