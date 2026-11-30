# Development handoff — 2026-11-29

Product terminology: **Product Increment** is the current name for the former release concept. The API/storage kind and reference key remain `release`, and the stored `Released` status/maturity displays as **Delivered**. Existing IDs, custom titles/notes, audit history and manifests are preserved. Conventional titles such as `R4` are upgraded to `PI4`; capability revisions retain r1/r2 labels. Technical catalogs below retain the wire names for compatibility.

Horizons now start from the delivery ending H0 (active development takes precedence; otherwise the next future scheduled delivery). H1 spans the following 0–3 calendar months, H2 months 3–12, and H3 12+. Summary near-horizon gaps include work through H1. Without a scheduled delivery, today is the provisional anchor; overdue/undated active work retains a one-day H0 marker.

## What this repository is

Toadmap is a working local planning pilot, not a mockup. It has a shared domain layer, real PostgreSQL persistence, a browser-only demo, a React Flow canvas, manual stakeholder intake and regression tests. The original working deployment uses port 4178. The default Compose installation seeds a fictional Kestrel workspace; the workspace wrapper provisions an empty named product database; live user edits are not in git.

The repository was initialized for transfer from the original workstation. There was no earlier local git history to preserve. The initial repository commit contains the current source plus handoff documentation. The owner intends to make the public transfer repository private after cloning; do not change visibility unless asked.

## Last completed product work

1. Open calendar canvas with category lanes, pan/zoom and horizontal Product Increment/revision rescheduling; no alternate Product Increment view.
2. Separate Need map with Active deployments, Programs/contracts, Tech debt, Opportunities, Strategic initiatives and Queue. Cases contain independently identified Needs and milestones. Containers follow earliest/latest milestone positions.
3. Exactly one Case per Need and at most one same-Case milestone, with assignment from Need/Case/milestone editors. Existing orphan Needs migrate to a queued intake Case. Removing a Need through Case management moves it to intake and clears its milestone.
4. Grouped related-record panels, precise scope-to-Need links, relationship focus with restoration, conflict-alert navigation, search by record type, full Need map collapse, focus-mode and theme switches.
5. Product Increment planning summaries with descriptions, scope notes, hours and gaps; H0 warning on active development work; translucent roadmap-only H0–H3 bands. PI3 is the synthetic delivered baseline; PI4 remains under development for January 1, 2027.
6. Collapsible proposed Capability queue at the far right and Case queue at the bottom. Manual queue/promotion controls. The calendar **+** adds a month and shifts the Capability queue. Product Increment guides stop above queued Cases.
7. **Intake** immediately below Roadmap: questionnaire for a new queued Case with up to ten Needs (Case-only allowed), or additional Needs for an existing queued Case. Captures stakeholder function, owner, contact, category, problem, outcome, source, timing and Need priorities. Writes are atomic and audited; Needs are Candidate / Proposed. Shared context stays on the Case.
8. Self-contained parser handoff in this directory. Its generic package receiver and automation system are not implemented. The Intake page identifies future source automation, including Notion, as planned.

9. Fresh product provisioning via `npm run workspace`: private generated configuration, isolated PostgreSQL project/volume, eight categories only, and persisted product branding. Includes restart, backup and refusal-to-overwrite restore. See WORK_LAPTOP_SETUP.md. `004_workspace_identity.sql` adds workspace metadata; business-record schema remains v3.
10. AWS_HOSTING_PLAN.md provides the later hosting/hardening/migration design. No AWS infrastructure or identity integration is implemented.

## Product rules to retain

Read [DECISIONS.md](DECISIONS.md). In particular, do not resurrect multiple placements of one Need, archived Build creation, a separate Product Increment view, summary-number bars, or a generic top-level create-record button. Do not treat revision scope items (`change`) as the retired milestone relationship kind (`scope`). Queue items are not scheduled merely because they have a source deadline in their notes.

The labels “Active deployments” and “Programs/contracts” map to stored groups `Active Licenses` and `Program`. The legacy `IRAD` group displays under Strategic initiatives. “Under development” is the current Product Increment status; legacy `In development` remains readable. Revision markers use r1/r2, with maturity communicated by color and accessible text.

## Good next work, when requested

- Implement the general import preview/commit receiver from `Toadmap_Parser_Agent_Handoff.md`: graph validation, source provenance, stable source IDs, conflict review and idempotent re-import. Do not repurpose `/api/intake` as an arbitrary batch of records.
- Build source adapters only after the destination/source workspace and access are known. Notion, Jira and SysML references are currently manual; there are no source credentials to migrate.
- Add identity, permissions and deployment configuration before exposing this local pilot to multiple stakeholders over a network.
- Improve Intake as actual stakeholder feedback arrives. Current drafts live only in component state and are lost on navigation/reload. Duplicate IDs are rejected; there is no persistent submission receipt/idempotency key or durable draft store. A network failure after commit can require checking Queue before retrying.
- Consider extracting portions of the large `Board.tsx`, `main.tsx` and `model.ts` as functionality grows. Preserve tests and pure-domain parity; do not refactor merely to fit an old design.
- Expand keyboard/accessibility and smaller-screen coverage if the target usage requires it. Current browser regression viewport is desktop 1440×960.

These are known opportunities, not authorization to start all of them.

## Remaining specification gaps to assess deliberately

The historical conformance review is not entirely obsolete. The current pilot still uses one mutable revision-to-Product Increment allocation rather than explicit plan/version allocation entities. Named attestations are not authenticated approvals. Snapshot downloads contain the captured version/items but do not carry a complete signed publication envelope. Evidence and readiness are less rigorous than the original specification's model/build/configuration-bound evidence and maturity rollup requirements. Coverage is primarily revision/scope membership, not a full reviewed satisfaction assessment model.

Review the current implementation before extending those areas; do not claim full original-spec conformance from the passing workflow tests. Conversely, the old shared-Need merge/placement findings have been superseded by independent Need ownership, and the old missing CI/lockfile/backup findings are addressed by this repository handoff.

## Validation baseline

The last product change passed 52 domain tests, 17 Playwright browser tests, typecheck, built-UI smoke tests and PostgreSQL intake/migration/restart checks. Re-run from the current checkout; numbers can grow. CI runs the application suite, both legacy/v2 database upgrade paths, and a separate fresh-workspace/branding/intake/backup/restore suite. Consult the commit's actual CI result rather than treating this document as a live status badge.

## Moving the actual workspace

A fresh clone gives source plus synthetic fixtures and the empty-workspace provisioning tool. A new product does not need to restore the synthetic demo backup. Use [OPERATIONS.md](OPERATIONS.md) to transfer the separately exported database archive privately. It contains full records, audit events, immutable manifests and migration backups. Do not commit it even while the repository is private. Browser localStorage and canvas preferences are separate from this archive.

## Suggested first prompt on the work computer

> Read AGENTS.md and docs/HANDOFF.md, inspect the current branch and working tree, and run the documented baseline checks. Start Toadmap locally without resetting any existing database. Report the current features and known gaps, then continue with my next requested change. Use current decisions over superseded spec text; preserve stable IDs, Case ownership, Queue behavior, Product Increment locks and atomic Intake. Do not assume source automations or bulk upload exist yet.

## Latest numbering update

Conventional Product Increment titles now use PI3/PI4/PI5/PI6. The shared idempotent metadata migration preserves stable IDs and custom titles, archives the prior state and appends audit entries in both storage modes. See DATA_MODEL.md for the exact title predicate and compatibility contract. The README includes logical and physical ERDs.
