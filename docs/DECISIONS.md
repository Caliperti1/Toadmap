# Accepted product and engineering decisions

These choices incorporate the user-directed changes through the Product Increment terminology and relative horizon update. They supersede contradictory earlier spec passages.

| Topic | Current decision | Why it matters |
|---|---|---|
| Main view | One freely navigable calendar canvas; separate Roadmap and Need map regions | Do not reintroduce the old separate Product Increment view |
| Need identity | One object, one Case, optional one same-Case milestone | Similar Needs are separate records connected to shared Capabilities |
| Orphan Needs | Not allowed; legacy/removal paths use a queued intake Case | Ownership must be enforced in domain validation and PostgreSQL |
| Shared metadata | Owner, POC, stakeholder function and source live on Case | Need forms display inherited context rather than duplicate it |
| Revision description | Overall revision notes plus multiple scope items (`change`) | A scope item can Add/Improve/Retire a persistent sub-capability |
| Requirement links | Need may target Capability, revision, or specific scope | A scope link implies its revision and prerequisite closure |
| Queue | Bottom Need-map section for Cases, far-right undated panel for Capabilities | Proposed work remains distinct from committed scheduling |
| Queue promotion | Explicit Product action with required classification | A scheduled Capability cannot silently lose Product Increment assignments |
| Timeline extension | Small plus adds a calendar month; queue moves right | Browser preference, not a new Product Increment or a date mutation |
| Case queue guides | Product Increment lines stop above Queue, expanded or collapsed | Queued Cases are visibly untracked |
| Focus | Temporary linked-only expansion/collapse with restoration; user toggle | Selecting records must not mutate scheduling or destroy the prior view |
| Maturity | Colored revision markers labeled r1/r2; full text remains accessible | Avoid clutter while retaining status information |
| Builds | Creation/visualization archived, existing references preserved | Historical evidence/coverage calculations must still work |
| H0 | Today through explicitly active development Product Increment delivery; warning before active changes | Demo PI4 is Under development, due Jan 1, 2027; PI3 is a delivered placeholder |
| H1/H2/H3 | Relative to the delivery ending H0: H1 = 0–3 calendar months, H2 = 3–12, H3 = 12+ | Moving that delivery moves all bands; summary gaps use the end of H1 |
| Numbering | PI followed by sequence for Product Increments; r1/r2 remain capability revisions | Standard legacy titles migrate with archived originals; IDs and custom titles remain stable |
| Terminology | Product Increment replaces the former release noun; completed status displays Delivered | Stored `release` keys/kind and `Released` enum remain compatible; no ID/history rewrite |
| Scrum planning | Live Product Increment summary with descriptions, scope, planned hours and gaps | Jira work breakdown is still a manual downstream activity |
| Estimates | Planned hours separate from team-weeks | Missing values cannot be guessed or treated as zero |
| Manual intake | Questionnaire under Roadmap; queued Case plus candidate Needs atomically | Stakeholders do not directly schedule or auto-map accepted work |
| Automated intake | Planned, not connected | Source identity, provenance and Product review are prerequisites |
| Persistence | Generic typed records in JSONB plus shared domain rules and SQL ownership checks | Browser and PostgreSQL paths must agree |
| Fresh products | Isolated database with categories only and persisted product identity | Never seed fictional Product Increments or reset an existing product via environment changes |
| AWS hosting | Documented future architecture and cutover plan | Local provisioning does not implement production identity or create cloud infrastructure |
| Publication | Source/fixtures/docs only; private database transfer separately | Public git is not a workspace backup mechanism |

User instructions remain the authority for new changes. Update this file when a decision changes, and document how existing data migrates rather than restoring a superseded design accidentally.
