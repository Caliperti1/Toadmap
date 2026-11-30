> **Horizon boundary correction — 2026-11-24:** Horizon 0 starts today and ends at the next future unreleased delivery, regardless of Planned/Draft/In development status. Delivered baselines never define this boundary. This supersedes the status-dependent shading in the earlier Product Increment-planning amendment. H0 change confirmation also covers revisions allocated to that next Product Increment.

> Terminology updated: Product Increment (PI), for example PI4. This document retains historical designs/findings; current behavior is defined by the handoff and decisions. Stored `release` fields and `Released` enum values remain compatibility names.

> **Current UX amendment — RELEASE-PLANNING-2026-11-24:** Cases now span their earliest/latest milestone, superseding traced-capability/introduction bounds when milestones exist. Add a sidebar Product Increment summary with live revision descriptions, planned hours (separate from team-weeks), Jira references and near-horizon gaps. Explicit Product Increment status In development identifies Horizon 0 and requires confirmation for changes to active revision/scope/Product Increment plans. Roadmap-only translucent horizons are red H0, orange H1 through +3 calendar months, yellow H2 through +12 months, and blue H3 beyond; active development takes precedence over fixed boundaries. Existing data is not inferred to be active. See README for operational details.

# TOADMAP
## Master Product, Domain, UX, Process & Implementation Specification

**Primordial Labs | Version 0.3 | 21 November 2026**

**Status:** Consolidated implementation baseline for the local planning pilot; company approval, security review, and external-tool verification are still required where indicated.

**Primary audience:** Product & Systems, Engineering, Programs, BD, and coding agents (including Codex).

**Tagline:** *From Need to Product Increment.*

> **24 November 2026 category/assignment amendment — CATEGORY-ASSIGNMENT-2026-11-24:** Roadmap groupings, in order, are Core; Platform control; Comms; Sensors and effectors; GUI/COP; Integration/adapters; Deployment/infra; Test and sustainment. Preserve existing category IDs when replacing Controller behaviors → GUI/COP, Vehicle behaviors → Platform control, Adapters → Integration/adapters. Create the other groups without replacing capability records or historical snapshots. When creating a milestone, offer unallocated CaseNeeds from that same Case first, plus already-allocated CaseNeeds separately for reuse. When creating a Need with a selected Case, offer that Case's milestones for multi-selection. Create the Need/CaseNeed/MilestoneNeed records in one atomic save; inherit priority/disposition and reject cross-Case selections. Changing Case clears pending selections. “Unallocated” means no active (non-Cut/non-Deferred) milestone allocation in that Case.

> **Latest 24 November 2026 amendment — CALENDAR-FOCUS-2026-11-24:** This later user decision supersedes both the original dual-view design and conflicting parts of the earlier canvas amendment. Keep a single **Calendar canvas**; remove the ordinal Product Increment view and view switch. Wheel/two-finger scroll zooms in/out; background drag pans. Selecting a Capability Revision hides every Case without a CaseNeed requiring that revision (including prerequisite dependencies and milestone overrides), and highlights only matching Need tiles in the remaining Cases. Provide a clear Show all cases action; clearing selection restores the map. Markers show **r1, r2, ...** and maturity color, without visible maturity words; retain maturity in accessible names, tooltips and details. **Build is archived for now:** no Build lane, palette entry, active record/search listing or new Build authoring. Preserve existing Build records and their historical links/coverage, available read-only from linked details. Capability inspectors group related records by item type and retain Add revision at the bottom. On this calendar, dragging a draft Product Increment guide changes its forecast subject to engineering feasibility; guide-only ordinal spacing is retired.

> **24 November 2026 canvas amendment (user decision):** The primary interface is an open, freely pannable and zoomable canvas with separate Roadmap and Need map regions. Horizontal lines denote categories; movable vertical Product Increment guides replace the strict equal-width requirement. A side palette adds Case, Need, Capability, Product Increment, Milestone and Build. Capabilities expose Add revision in their inspector; each revision moves independently left/right. Selecting a Need highlights all downstream Needs and their Case containers. Need tiles and milestones move horizontally within their Case; Cases move vertically within their section to reprioritize. Containers span the earliest traced capability or Case introduction through the last milestone, including distant strategic milestones. The five Need map sections, in order, are Active deployments, Programs/contracts, Tech debt, Opportunities and Strategic initiatives. This amendment supersedes conflicting older UX and Case-ordering language below; technical Product Increment-history and evidence rules remain applicable.

> **Handoff contract.** This is the single product/design reference for implementing the **local Toadmap pilot**. It reconciles the November 14 29-page design with decisions captured in the November 20 update and the intervening discussions. It is deliberately self-contained: agents should not need to consult earlier chat transcripts to understand the intended product. It does **not** claim to describe an existing codebase, a deployed system, or company-approved policy. All sample IDs, dates, program names, capacities and monetary amounts are invented.

> **Source limitation.** A separate **Toadmap Data Schema**, **Toadmap Operating Workflows**, a **Toadmap handoff ZIP**, and a Lucid process diagram were visible or referenced in screenshots but their full editable contents were not available for this consolidation. If those files or an existing repository are supplied, compare them against this specification and log discrepancies before modifying working code. Do not assume unseen documents agree with this one.

---

# 0. How coding agents must use this specification

## 0.1 Precedence and normative language

1. Explicit user decisions through **20 November 2026** take precedence over earlier proposals. The changes are integrated here rather than delegated to a second update document.
2. In this document, **MUST** describes an implementation invariant or local-pilot acceptance requirement; **SHOULD** describes a strong design default; **MAY** describes an optional extension. A heading labeled **Open Decision** must not be silently promoted to an approved requirement.
3. If an existing codebase, `AGENTS.md`, migration history, or tests exist, inspect them first. Preserve compatible implementations, add migrations, and record conflicts in an ADR/change log. Never overwrite a real schema simply because the proposed examples below look cleaner.
4. Build with synthetic data first. The design is intended for Primordial-controlled infrastructure and source control; it does not authorize loading proprietary, export-controlled, CUI, classified, or contract-restricted information into any unapproved service or coding agent.
5. The initial pilot is **manual-integration and local-first**. Do not let long-term API, cloud, or SSO ambitions derail the one-month planning-meeting objective.

## 0.2 What this document defines

The specification covers product mission and scope; organizations and decisions; terminology; authoritative systems; an implementable relational model; domain invariants and state machines; UI interactions; Product Increment/date/capacity logic; model/Jira/test handoffs; local architecture and API contracts; workflow and approval points; demo fixtures; validation scenarios; rollout; and explicit unresolved questions.

It is not a contract, a statement of work, a cybersecurity authorization, an internal systems engineering standard, or a substitute for verification of the actual SysML repository, Jira configuration, Docker/IT policy, or test infrastructure.

## 0.3 Version and phase naming

Earlier discussions called the local-only single-user product **V0**; a photographed handoff called the same prototype **V1**. For clarity, this document calls it **V0 / Local Pilot**. The term **V1 / Connected Pilot** is reserved for a later phase with approved automated integrations, subject to a product decision. If Primordial's repository already uses a different version name, preserve the repository convention and record the mapping.

---

# 1. Executive product charter

## 1.1 Product thesis

**Toadmap is an internal, model-driven product planning console** connecting customer and internal demand to reusable Anura capabilities, capability revisions, Product Increment sequencing, system definitions, and engineering delivery. It is *not* a replacement for the authoritative environments used by BD, Programs, Systems, or Engineering. Product coordinates planning and manual review inside Toadmap while those teams keep working in Notion, program records, the SysML v2 Git repository, Jira, and build/test systems.

The tool should let the Head of Product answer, in one meeting:

- What do customer, IRAD, and Tech Debt Cases need, for which milestones, and how important is each Need in that context?
- Which **Behavior** and **Adapter** capabilities address those Needs, which sub-capabilities are already supported, and which capability revisions need to be modeled, built, tested, or delivered?
- What can be delivered in the next variable-length product Product Increment, given engineering capacity and reserves, and where do program dates outpace feasible delivery?
- What does the SysML design prescribe, which Jira Epic implements each revision, and what evidence supports a Product Increment-readiness claim?

## 1.2 Success criterion for the local pilot

**Within approximately one month**, the product leader can run a real cross-directorate product planning meeting directly from Toadmap on a company-managed laptop. Starting with a Case, attendees can see dated milestones, shared Needs and priority, map them to the capability catalog, inspect persistent sub-capabilities, evaluate an Epic-backed revision, move that proposed revision between Product Increments, see affected Cases and demand-versus-feasibility warnings, switch between Product Increment-ordinal and calendar views, and export the agreed roadmap. No other directorate changes its day-to-day workflow or begins using Toadmap as its source of truth.

This is an **acceptance target**, not an assertion that all integrations will be production-ready in four weeks.

## 1.3 V0 deliverable boundaries

| In V0 / Local Pilot | Explicitly deferred |
|---|---|
| Local web UI and API; local database with persistent draft planning | AWS hosting, company-wide collaboration, corporate SSO |
| Customer/IRAD/Tech Debt Cases, owners, milestones, shared Need catalog | Replacement CRM, program scheduling software, or detailed financial planning |
| Candidate Need intake, manual Systems PR handoff, typed SysML links | Automated creation/editing of SysML elements or complete model indexing |
| Capability categories, Behavior/Adapter type, persistent sub-capabilities | Automated discovery/semantic equivalence of capabilities |
| Exactly one Capability Revision to one Jira Epic, manually linked | Automatic Epic creation, Jira Story management in Toadmap |
| Product Increments, capacity/reserves, ordinal roadmap, calendar roadmap | Sprint optimizer, critical-path engine, automatic multi-team leveling |
| Per-item maturity and tested-before-ship gate with manual evidence refs | Automatic CI/test execution ingestion or full certification system |
| Dated demos with externally created Build references; bug references | Build system, artifact repository, custom bug tracker |
| Manual/CSV/JSON import, provenance, snapshot/Epic-brief export | Mandatory integrations or changed workflows for colleagues |
| Demo and real workspaces isolated at database level | Shared data tenant/organization administration |

## 1.4 Six design principles

1. **Authoritative domains remain authoritative.** Product planning is local; technical semantics live in SysML; engineering work in Jira; actual artifacts and test outcomes in engineering systems.
2. **A Need is not an engineering task.** Product authors candidate stakeholder Needs; Systems reviews and accepts canonical Needs into the model. Capabilities are the bridge from Need to supply; **one Capability Revision corresponds to exactly one Jira Epic**.
3. **Separate identity from evolution.** Cases, accepted Needs, Capabilities, and SubCapabilities have persistent identities; a capability's revisions, milestone priority, Product Increment allocations, and verification evidence change over time.
4. **Do not mistake planning for reality.** “Modeled,” “Built,” “Tested,” and “Delivered” are separate, evidence-sensitive states; “Epic done” does not prove Product Increment qualification.
5. **Product Increment sequence and calendar time are different axes.** Ordinal Product Increment guides with adjustable spacing support planning and movement; dated programs and capacity produce schedule constraints, not a fake evenly spaced timeline.
6. **Keep the meeting canvas readable.** Show inter-object edges only when selected; keep category collapse, highlights, warnings, and manual review fast enough to use live.

---

# 2. Decisions that are now fixed

The decisions below are a compact, auditable index. Detailed rules occur later.

| ID | Fixed decision | Engineering implication |
|---|---|---|
| D01 | V0 is a locally hosted, product-lead-operated planning tool. | No external system writes or mandatory login for colleagues; retain migration path. |
| D02 | Customer, IRAD and Tech Debt are different **Case types**. Customer Cases move Opportunity → Program → Deployment under one ID. | Customer stage conditional on Case type; internal Cases have no customer stage. |
| D03 | Each Case has an owner; Customer and internal Cases have different monetary concepts. | Store explicit optional fields, with final finance semantics TBD. |
| D04 | Accepted Needs may serve many Cases and may be merged by Systems. | **Case M:N Need** via CaseNeed; preserve aliases and provenance. |
| D05 | Product alone authors candidate Needs. Systems accepts, rejects or merges using the existing SysML Git PR workflow. | Manual model references in V0; never turn candidate into accepted merely by linking a URL. |
| D06 | Must/Should/Stretch is on the **CaseNeed** association. A milestone may optionally override it. | Do not store priority on canonical Need. Cut items survive as visible history. |
| D07 | Capability **type** is Behavior or Adapter. Category is a separate organizational field. | Platform-specific demand ordinarily needs one or more Behaviors **and** compatible Adapters. |
| D08 | Capabilities have persistent SubCapabilities, independent of revision numbers. | RevisionScopeItems `add`, `improve`, `retire` SubCapabilities without regenerating identity. |
| D09 | Exactly one CapabilityRevision ↔ one Jira Epic. | Enforce uniqueness; proposed revisions may lack an Epic key until handoff. |
| D10 | Revisions can depend on other revisions, including across capabilities. | Acyclic dependency graph; visible readiness/dependency cues. |
| D11 | Product and Engineering jointly define a Product Increment containing **whole** revisions/Epics, not fragments. | Variable Product Increment duration; no mandatory fixed PI data type. |
| D12 | Engineering supplies available team-weeks after reserving routine bug/debt/enabler work. | Capacity is gross minus reserve; show estimate provenance and unknowns. |
| D13 | Demand-by and feasible/forecast dates are distinct for each Product Increment. | Compare dated milestones with delivery forecast; report risk and unknown honestly. |
| D14 | Calendar is the sole roadmap projection; Product Increment guides use real dates. | Remove the ordinal Product Increment view and its switch. Calendar guide movement changes forecast subject to feasibility. Latest update 24 November 2026. |
| D15 | Old full-height modeled/built/tested/delivered vertical lines are removed. | Color **individual revisions/scope items**: orange modeled, yellow built, blue tested, green delivered; neutral for proposed. |
| D16 | Revision markers appear only where introduced, with thin carry-forward lanes. | A Product Increment column still reveals the complete supported capability set. |
| D17 | Default relationship lines are hidden; selecting entities highlights linked demand and targeted dependencies. | Selection/filter logic and derived graph edges, no default spaghetti. |
| D18 | Demo Builds can contain unreleased preview functionality on a delivered base without changing the base Product Increment. | Store immutable external Build reference and qualification limits. |
| D19 | A Product Increment ships only when every included revision scope item is tested and approval criteria are satisfied. | No automatic “Delivered” from Jira progress; immutable delivered manifest. |
| D20 | V0 handoffs to Jira, SysML and evidence systems are manual. | Epic brief export, typed links, timestamps; approved adapters later. |
| D21 | Current candidate stack: React+TypeScript+SVG / Fastify+TypeScript / Drizzle+PostgreSQL+Docker. | Supersedes older React/Next-or-SQLite suggestions for the local pilot. |
| D22 | Demo and real-data workspaces have separate databases; local admin/editor/viewer role model is proposed. | Strong isolation and future SSO seam; confirm first-demo login necessity. |
| D23 | Two Product Owner responsibilities are proposed: intake/coverage and Engineering PO/scrum bridge; Head of Product owns prioritization. | Roles are configurable assignments, not hardcoded individuals. |

**Explicitly superseded:** single owner `Need.case_id`; priority only on `MilestoneNeed`; bars drawn across every Product Increment; global maturity horizon lines; SQLite as primary pilot DB; automated real Jira/SysML integrations in the first month; a separate “Capability Change” object; one Epic spanning multiple capability revisions.

---

# 3. People, organizations and decision rights

## 3.1 Four directorates and leadership

| Organization / role | Owns in its established tools | Participates in Toadmap |
|---|---|---|
| BD / Growth | Customer relationships, opportunities, capture, proposals, commercial terms | Provides source context, reviews coverage and opportunity impacts; **does not create formal Needs**. |
| Programs / PM | Contract/program delivery, cost/schedule, milestones, customer demonstrations and acceptance | Supplies dates, commitments and demo conditions; validates scheduling conflicts and milestone scope. |
| Product within Product & Systems | Need intake, product strategy, portfolio priorities, canonical Capabilities, Product Increment decisions with Engineering | Authors Candidate Needs, owns CaseNeed decisions, capability mapping, revisions and roadmap proposals. |
| Systems within Product & Systems | Canonical accepted Needs, SysML use cases, requirements, architecture, interfaces, verification definitions and model baselines | Accepts/merges candidate Needs via PR; supplies design maturity and model references; approves technical definition. |
| Engineering | Software design/implementation, Jira Epics/Stories/Bugs, effort/capacity, builds, tests, technical delivery | Creates/owns Epics, supplies estimates and evidence refs; jointly defines Product Increments and readiness. |
| Head of Product & Systems / continuing Chief Engineer | Cross-directorate product priority and system-level technical leadership | Resolves tradeoffs, chairs roadmap reviews, escalates technical risk, requests other directors' decisions. |
| CEO / delegated executives | Company objectives, budget/resource arbitration | Resolve unresolved cross-directorate priorities or funding conflicts. |

**Proposed staffing (not fixed org policy):** Intake Product Owner (Rob in photographed notes) manages Cases, Needs, coverage and intake. Engineering Product Owner (Cassidy in those notes), also serving a scrum-master coordination role, bridges approved roadmap to Engineering's sprint system. These responsibilities can be staffed differently. Do **not** hard-code names into permissions or schema.

## 3.2 Authority rules

- Product can propose a revision/Product Increment allocation but cannot promise engineering feasibility or waive required test evidence.
- Systems can reject, merge or reframe a candidate during model acceptance; the original submitted text and reason remain auditable. Product governs stakeholder wording and priorities.
- Engineering owns implementation design and estimation; Product+Engineering jointly agree Product Increment scope and forecast; designated technical authorities gate safety/security/verification.
- Programs owns contractual due dates and delivery commitments. Editing a date in Toadmap is **a local planning representation**, not a contract modification. BD participates in commercial amendments.
- Any approved plan must be shareable via a versioned snapshot or a company-authorized status record. Screen-sharing is fine for V0, but no unrecorded private commitment should be treated as the official Product Increment plan.

## 3.3 Operating cadence (proposed)

| Ceremony | Lead | Input | Output |
|---|---|---|---|
| Demand triage | Intake PO | BD/CS/mission engineering/Programs notes | Candidate Cases/Needs, duplicate candidates, review queue |
| Needs disposition | Systems + Intake PO | Candidate Need brief, PR | Accepted/merged/rejected result with model ID and provenance |
| Capability coverage review | Product + Systems | CaseNeeds, Behavior+Adapter catalog | Mapping and revision gaps; category exceptions |
| PO handoff / Epic brief | Head of Product / Engineering PO | Approved revision scope and model refs | Manually created Jira Epic and linked key |
| Roadmap/capacity sync | Product + Engineering + Programs | Needed-by milestones, scope, reserved capacity | Tentative sequence, feasible dates, risks |
| Sprint planning | Engineering PO + Engineering | Agreed Jira Epics and execution priorities | Jira Stories/Tasks; Toadmap unchanged except manual aggregate updates |
| Product Increment approval | Product + Engineering + technical authorities | All scope tests, build/config evidence, blockers | Approved immutable manifest and delivered state |
| Monthly portfolio review | Head of Product/leadership | Published Toadmap snapshot | Priority/arbitration decisions, communicated plan |

V0 meetings can combine these agenda segments; the table is a responsibility interface, not a mandate to create eight new recurring meetings.

---
# 4. System context, boundaries and provenance

## 4.1 Four authoritative domains, one planning workspace

```text
               Existing company workflow (unchanged)

  BD / Notion and Programs       Systems / SysML GitHub PR
           |                                |
      source context                      model IDs
           |                                |
           v                                v
     +------------------------------------------------+
     |             TOADMAP LOCAL PILOT                |
     |                                                |
     | Case + Shared Need + Capability Catalog       |
     | Revision scope + Releases + Dated Milestones   |
     | Planning scenarios + capacity + exported plan  |
     +------------------------------------------------+
                ^                          ^
                |                          |
     Jira Epic/status refs        Build/test/report refs
                |                          |
         Engineering / Jira     CI, test and artifact systems

V0: copied/typed/imported references only; no required external writes.
```

| Domain | Authoritative information | Local pilot treatment |
|---|---|---|
| Business and Programs | Existing BD page, opportunity status, contractual facts, milestones, active-license facts | Product enters a reviewed **local projection** of Case and Milestone facts, retaining origin/verified-at. Toadmap's portfolio plan is authoritative only for its own decisions. |
| SysML v2 Git repository | Accepted Need text and identity, requirements, use cases, logical design, interfaces, verification-case definitions, model commit | Product records PR, repository path, stable Need ID/element identifier and model commit **after Systems confirms acceptance**. Candidate remains local until then. |
| Jira | One Epic per Revision, Stories, Bugs, estimates, actual execution state | Engineering creates Epic using a Toadmap brief. Toadmap stores unique Epic key and typed/manual progress observations with source/as-of date. No Jira writing in V0. |
| Build/test/artifact infrastructure | Immutable build artifacts, configurations, raw test executions, verification evidence, Product Increment manifests | Toadmap stores typed references and explicit human-reviewed readiness assertions, not the raw data. |

**Notion pages, SysML files and Jira issues may contain sensitive internal customer facts.** Treat their content as restricted unless Primordial's security owner approves the intended local handling, export and coding-agent access.

## 4.2 Two connections to the SysML model

**Need → SysML** is the *problem* interface. A candidate becomes a shared accepted Need that Systems refines into operational use cases, requirements, architecture and verification-case definitions. Its ID and approved definition remain model-controlled.

**Capability Revision → SysML** is the *solution/design baseline* interface. Each revision/Epic points to an approved model commit and a bounded set of relevant element IDs, packages, requirements, use cases, interfaces and verification definitions. This link is still needed when a revision adds an internal architectural enabler, security/performance requirement or cross-cutting interface improvement that cannot be reconstructed from all currently linked customer Needs. It also prevents a later Need merge from rewriting what an earlier Epic was designed to implement.

There is **no required native SysML `Capability` metaclass** in this product convention. `Capability` and `SubCapability` remain stable Product-catalog identities; their semantics are expressed through controlled product definitions and links to model scopes. Model package/metadata conventions may be adopted later but are not a blocker for V0.

## 4.3 Manual provenance contract

Every externally sourced fact displayed in Toadmap SHOULD carry:

```text
source_system         notion | sysml_git | jira | programs | ci | test | manual
source_locator        immutable native ID or URL/path when available
source_version        model Git commit, Jira issue version, or document revision
observed_at           when Product last checked the source
entered_by            local actor
entered_at            Toadmap recording time
confidence            confirmed | reported | assumed
is_current            optional boolean; never auto-imply if not rechecked
```

A Jira Epic status manually copied yesterday must show **“reported from Jira, checked yesterday”**, not a live synchronization icon. A broken external reference is an explicit unresolved item, not grounds to delete a Need, Epic or plan record.

## 4.4 Ownership and eventual connections

Build **adapter ports** now, but only manual adapters in V0. Future replaceable adapters may support Notion read, SysML Git diff/index or standard API where the chosen modeler supports it, Jira REST read, and CI/test reference sync. Implementing such adapters in V0 is not required for acceptance. Do not design the local database so a later move to company AWS or PostgreSQL-managed infrastructure requires rebuilding the domain model.

---

# 5. Canonical domain model and identity rules

## 5.1 Entity map

The core of Toadmap is **not a tree**. It is a controlled many-to-many graph with the following business-facing path:

```text
Case (Customer / IRAD / Tech Debt)
  ├── Milestone(s) --- MilestoneNeed (priority/disposition override)
  └── CaseNeed(s) --- Shared Need --- SysML accepted Need
        [Case-specific priority, state, source, context]
                          |
                      NeedCapability (M:N)
                          |
                    Capability [Behavior | Adapter]
                          ├── Category (visual grouping)
                          ├── SubCapability (persistent identity)
                          └── CapabilityRevision 1..N
                                  ├── RevisionScopeItem: add/improve/retire SubCapability
                                  ├── RevisionDependency → other Revision
                                  ├── ModelScopeRef → SysML design baseline
                                  ├── Jira Epic (exactly one once accepted)
                                  └── ReleaseAllocation → Release (one introducing slot)

Case Milestone → qualified external Build OR approved Release
Release → immutable approved manifest → external Build(s), tests and defect status
```

## 5.2 Customer Case, IRAD Case and Tech Debt Case

`Case` is the persistent container for a defined investment or commitment. Every Case has an immutable ID, type, title, owner and audit history.

- **Customer Case:** A potential contract opportunity that may convert to funded program and later active license/deployment, **without changing `case_id` or replacing its Need links**. `customer_stage` is `opportunity`, `program` or `deployment`. An active customer program may have many demonstrations, deliveries and deployment records; stage is a portfolio label, not a substitute for these child records. If several contracts or installations later demand distinct accounting, introduce child program/deployment references—not a second Case ID for the same history.
- **IRAD Case:** Internal investment for product or technical capability development; no customer lifecycle stage. It has planned investment and internal owner. Its Needs may map to capabilities shared with Customer Cases.
- **Tech Debt Case:** A product-relevant technical investment large enough to compete for planned engineering capacity; no customer lifecycle stage. Small routine maintenance is covered by engineering reserve rather than automatically making a Tech Debt Case. The boundary is an **Open Decision**.

Case money fields must not become fabricated values. Customer fields may include contract value, probability of win and milestone value; internal fields may include budgeted or planned investment. Definitions, currency treatment and visibility await BD/Finance agreement. Until then, all financial values are optional and excluded from computed ROI or pipeline valuation.

## 5.3 Shared canonical Need and Case-specific demand

A `Need` represents an accepted stakeholder objective/constraint in a form Systems can model. It is a shared catalog object, not a unique child of one Case. Product creates a **Candidate Need** with a stable local ID and proposed statement; Systems decides whether to accept it as a new model Need, merge it with an existing Need, or reject it. **A single accepted Need may link to several Cases.**

`CaseNeed` records how a Case uses that Need: requested context, source, owner/reviewer, priority (Must/Should/Stretch), and disposition. The same Need can be Must for Case A and Stretch for Case B. Case-specific platform, latency, environment or acceptance qualifiers must be recorded in `requested_context` or formal milestone conditions, rather than silently broadening shared canonical Need text.

**Need merges:** Systems selects a surviving canonical Need and documents the merge. Toadmap repoints active CaseNeed and model links to the survivor, records retired aliases and old IDs, preserves original requests and source references, and avoids duplicate CaseNeed rows. If the same Case linked to both merged Needs, create a review item for conflicting priorities/contexts; do not silently discard either contribution.

A candidate may be **linked to an existing accepted Need** rather than generating a new model element. Its original draft remains as a provenance event even after canonical linkage.

## 5.4 Need mapping and coverage

`NeedCapability` links one accepted or candidate Need to one or more Capabilities. Because accepted Needs can serve multiple Cases, **canonical mapping** and **case-specific satisfaction** are deliberately distinct:

- `NeedCapability` answers **“Which types of product ability address this Need?”**; it is many-to-many.
- `CaseNeedCoverage` answers **“Which revision/configuration meets the need in this Case's conditions?”**; it includes optional required revision, assessor, state and evidence reference.
- `MilestoneCoverageOverride` is optional where a demonstration can meet a lesser subset of the Need than the later acceptance milestone. It must refer to a specific `MilestoneNeed` and Capability. **Don't require a milestone override when none is needed.**

Use an explicit `unknown` state for uncovered or unassessed targets. Do not interpret missing required revision as Rev 1. A higher revision number is not proof of backward-compatible support, especially if sub-capability scope is retired.

## 5.5 Capability, category and type are three separate ideas

**Capability** is the persistent named product-level ability (for example, “Natural-Language Platform Tasking” or “Ground Vehicle Adapter”).

**Capability type** is a single classification: `behavior` or `adapter`.
- **Behavior:** platform-agnostic behavior or product functionality.
- **Adapter:** integration to a specific platform, autonomy stack, communications system or related external interface. Adapter includes platform, autonomy-stack and communications connectors; it is not limited to vehicles.

**Capability Category** is only for display and guided review. Examples: Platform Integrations, Behaviors, Communications Integrations. A category is collapsible in Product Increment View and orderable by Product; it is not a second technical hierarchy. The category and the type need not be the same. Optional tags support further search.

Platform-specific CaseNeeds should normally map to a **Behavior and compatible Adapter**, e.g. “waypoint tasking behavior” + “UGV interface adapter.” If only one type is appropriate, Product records a deliberate category/type coverage exception; Toadmap should warn of an unchecked mapping, not auto-create fake capabilities.

## 5.6 Persistent SubCapability

`SubCapability` is the finest stable useful unit of product behavior/compatibility used for roadmap coverage (e.g. “formation position hold” or “adapter supports command rejection”). It belongs to exactly one canonical Capability in the V0 model. Its identity persists as revisions are introduced, improved, or retired. It has its own name, operational description, optional SysML links and long-lived history.

A SubCapability is **not** a Jira Story. It represents something the product can do. Stories remain Engineer-owned implementation work, often several per SubCapability or spanning several ones.

A cross-capability shared software refactor is not a license to link one Jira Epic to multiple Capability Revisions. Model a coherent primary revision and explicit dependencies, or keep the enabler as separate non-roadmap Jira work. If a Capability/Epic is too broad to be managed coherently, split the Capability before scope commitment and migrate mappings with review.

## 5.7 Revision and scope rules

- Every Capability has ordered Rev 1, Rev 2, ...; Rev 1 introduces the Capability.
- Every **accepted/planned engineering revision** has exactly one unique Jira Epic; the same Epic cannot back any other revision. A **proposed** revision MAY have no Epic key until the manual handoff is completed.
- Every Revision contains at least one `RevisionScopeItem` once proposed scope is approved. Each ScopeItem targets one persistent SubCapability and performs `add`, `improve`, or `retire`; stores acceptance intent, readiness and reviewer references. Scope Items must be internally coherent and avoid contradictory `add`/`retire` actions on the same SubCapability within one revision.
- A Revision can depend on other Revisions. The dependency graph MUST reject cycles; dependents can be in the same or later Product Increment, never earlier than prerequisites in a committed plan.
- One Revision has at most one **current proposed or committed Product Increment allocation**. A shipped Revision has exactly one immutable **introducing** Product Increment. Later Product Increments *carry forward* effective support until superseded or retired.
- The Revision's model reference must identify the actual design context, e.g. SysML repository/project, selected Git commit and model scope references. It does **not** make Toadmap a SysML editor.
- Bug-only fixes do **not** create new Capability Revisions. Planned changes to defined behavior or supported outcomes do.

## 5.8 Milestones, priority, dispositions and history

One Case can contain many Milestones (`demo`, `acceptance`, `delivery`, `fielding`, etc.), each with date, date kind (`contractual`, `target`, `forecast`), owner, value if defined, and optional Build/Product Increment target. `MilestoneNeed` associates an existing CaseNeed with that Milestone; the same CaseNeed can be included in multiple milestones.

**Priority is independent of disposition:**

| Priority | Meaning | Stored at |
|---|---|---|
| `must` | Necessary to satisfy that Case or milestone's agreed objective | CaseNeed default; optional MilestoneNeed override |
| `should` | Important but negotiable | Same |
| `stretch` | Desirable if resources allow; absorbs old “Want” label | Same |

| Disposition | Meaning | Visual behavior |
|---|---|---|
| `proposed` | Under consideration | Neutral/uncommitted |
| `committed` | In current approved scope | Normal/prominent |
| `deferred` | Explicitly moved or postponed | Muted with next milestone if known |
| `cut` | Removed from current scope | **Greyed, still visible**, with actor/time/reason |
| `completed` | Milestone-specific delivery/acceptance recorded | Success marker with evidence reference |

Milestone-level overrides are null by default, inheriting CaseNeed values. A case need may be Must for later Acceptance but Stretch for an early Demo. Moving an allocation retains the Need ID, appends audit events and, where needed, marks the former scope deferred/cut without erasing history. **Cases have a persistent priority order within their Need map section**, changed by dragging vertically (24 November 2026 amendment). This order is separate from CaseNeed Must/Should/Stretch priority.

---

# 6. Lifecycle state machines and technical truth

## 6.1 Candidate Need

```text
candidate → review_requested → model_linked
      |             |          ^
      +→ rejected   +→ merged/linked-to-existing
      +→ withdrawn
```

`model_linked` requires a Systems-confirmed model reference and accepted Git commit/PR, not just a pasted URL. Candidate ID and source text persist in an audit log after acceptance. On merge, a survivor Need link and aliases must be recorded; rejected drafts remain searchable and excluded from approved demand by default.

## 6.2 Capability Revision maturity

Current visual convention:

| Maturity | Color | Meaning and gate |
|---|---|---|
| `proposed` / unknown | Neutral gray | Product scope tentative; not an approved model or proven implementation. |
| `modeled` | Orange | Reviewed technical definition and model scope exists. Approval identity required for explicit attestation. |
| `built` | Yellow | Required implementation scope has been completed in Engineering, with referenced build/issue facts; **not** equivalent to tests passed. |
| `tested` | Blue | Each included ScopeItem has passed the applicable verification/acceptance criteria for the target build/configuration, recorded by a responsible reviewer. |
| `released` | Green | Revision is part of an approved immutable Product Increment manifest. |

A ScopeItem may have a different maturity than its parent Revision. The Revision's effective maturity is capped by the least mature **included** ScopeItem and must not exceed documented evidence; a reviewer explicitly approves the rollup. **A previously green delivered revision stays green while its next revision is orange/yellow.** A defect overlay is separate; it may block a proposed Product Increment without rewriting historical green status.

The old **four vertical modeled/built/tested/delivered horizons are removed**. All states are rendered at item level. The system may retain a reference “latest deployed” marker for orientation, but it MUST NOT reintroduce the superseded full-height maturity lines.

## 6.3 Product Increment state

```text
draft → scoped → committed → `release_candidate` → approved → `released`
                              |                  |
                              +→ returned/blocked+
```

Product and Engineering define content and scope jointly. A Product Increment may have variable duration; the planning cycle is about building the **next Product Increment**, not a separate fixed-time Program Increment object. Only whole Revisions/Epics may be assigned to the committed Product Increment. A new patch Product Increment may contain only corrective bugs/fixes without introducing a new Capability Revision.

**Product Increment gate:** Every included RevisionScopeItem must be **tested** against its accepted criteria, required system test/evidence and security/safety reviews must be approved, no unresolved unwaived Product Increment-blocking defect may remain, and the Product Increment manifest must reference exact approved artifacts/configurations. Technical waivers, if policy permits, require separately authorized evidence and cannot be entered by Product alone. On `released`, lock manifest, membership, approval identities and historical dates. Never reopen a shipped revision to fix an unrelated issue.

## 6.4 Build, deployment and defect

A **Build** is a specific immutable package/commit/configuration manifest created by Engineering. It can be development, demo-only, Product Increment candidate or production approved. A **Product Increment** is a formally approved set of Capability Revisions and build/configuration artifacts. A **Deployment** is a specific customer installation using a build/configuration and often a licensed product Product Increment; not every customer runs the latest Product Increment.

A demo Build may derive from an approved Product Increment plus **preview Revisions**, adapters or configuration flags. It qualifies only for its explicitly documented demo objective, not automatically for the entire new Revision. Record base Product Increment, preview scope, exact Build reference and limitations.

A Jira **Bug** means behavior fails an approved requirement/expected outcome. Before ship, a blocking Bug blocks readiness; after ship, attach it to affected Build/Product Increment/configuration and display a known-issue/restriction overlay without retroactively changing the original approved manifest. A corrective patch Product Increment may ship without a new Capability Revision. If the requested behavior was never approved, treat it as a new/revised Need, not a defect.

## 6.5 Invariants that must have automated tests

1. A Case ID never changes on Customer stage transition, and an internal Case cannot have Customer stage.
2. A canonical Need is not owned by one Case; Cases link through `CaseNeed` with independent priority/disposition.
3. A MilestoneNeed must reference a CaseNeed belonging to its own Case; overrides cannot cross Cases.
4. Merge/alias operations preserve every Case association and request provenance.
5. Behavior/Adapter type is distinct from the primary visual Category.
6. SubCapabilities and delivered revision history persist across improvement/retirement; no duplicate SubCapability IDs are invented in each Product Increment.
7. Exactly one accepted CapabilityRevision has exactly one unique Jira Epic; draft may be pending handoff.
8. RevisionDependency is acyclic; committed Product Increment ordering honors dependencies.
9. A Revision cannot be introduced in two different Product Increments; an immutable delivered revision cannot be dragged.
10. Every committed/delivered Revision has scope items; a delivered Revision's scope items are tested with recorded evidence/reviewer.
11. A generated carry-forward line is not a new Revision record.
12. Demand-by and engineering-feasible dates are distinct; unknown inputs never produce a fabricated “on time” or “late.”
13. Demo preview scope cannot change an approved Product Increment manifest.
14. Each workspace uses a separate database. A Demo/real query, export or merge cannot cross workspace boundaries unintentionally.
15. Manual external facts show source and observation time; local data must not masquerade as live Jira/SysML/CI truth.
16. Cutting or moving a Need scope allocation never deletes its canonical Need or SysML identity.
17. Model baseline references attached to delivered/approved revisions cannot be retroactively rewritten.

---
# 7. Roadmap UX, interaction specification and accessibility

## 7.1 Primary navigation

The local pilot SHOULD expose a compact sidebar with: **Roadmap**, **Cases**, **Intake**, **Capability Catalog**, **Product Increments & Capacity**, **Source References / Review Queue**, and **Published Snapshots**. A details drawer opens from every major record without destroying the current selection and scroll position. Product should be able to perform an entire meeting without changing applications.

Expected views:

| Screen | Primary operations | V0 boundary |
|---|---|---|
| Roadmap / Product Increment View | Collapse category, select Capability/SubCapability/Revision, highlight linked Needs, drag proposed revision, show Case swimlanes | No Jira/SysML write on drag |
| Roadmap / Calendar View | Compare dated milestones and Product Increment demand/feasible dates; inspect at-risk cases | Same underlying allocations as Product Increment View |
| Case detail | Owner/type/stage, source context, monetary fields if defined, milestone scope and shared Needs | No replacement CRM/prog tool |
| Intake / Need review | Draft Candidate Need, link to Case, map to existing Need, record Systems PR outcome | No automatic model creation |
| Capability catalog | Create/type/category/tag Capability; define SubCapabilities; proposed revision scope | No standalone SysML model editor |
| Revision detail | Epic brief, unique Jira key, SysML references, scope items, maturity and dependencies | No story list in main UI |
| Product Increment/Capacity | Product Increment sequence, team-week availability, forecast, demand dates, readiness | No optimizing scheduler |
| Evidence/Build references | Typed artifact/test/defect links, qualified demo scope, Product Increment manifest | No binary test storage |
| Export / Snapshot | Approved or clearly watermarked draft PDF/HTML/PNG; Epic brief | No automatic external publishing |

## 7.2 Product Increment View: ordinal, not time-scaled

The x-axis is **Product Increment order**, not elapsed time. Product Increments initially have equal spacing, but the user may drag vertical Product Increment guides horizontally to adjust the working canvas. `release.sequence` remains authoritative for ordering; spacing alone does not change Product Increment dates. Revisions allocated to a guide follow its position, while dragging one revision changes only that revision's allocation. Each guide label may show `PI5`, demand-by date, feasible date, warning indicator and a concise status. The canvas supports free horizontal/vertical panning and zooming beyond the current viewport (24 November 2026 amendment).

The y-axis is **collapsible primary Capability Category**, then persistent Capability rows, optionally expandable to SubCapability rows. A new Revision is drawn as a small marker in the Product Increment that introduces it, labeled with revision number and maturity; a thin carry-forward line continues in later columns while support persists. **Do not draw a filled rectangular capability bar across PI2–PI4 as though revisions were recreated each Product Increment.**

Reading down **PI4** must reveal the *effective* list of capabilities/sub-capabilities available in PI4, not merely those first introduced in PI4. The effective list is a projection over all revisions introduced at or before PI4, adjusted for improvements/retirements and actual delivered state. For a future proposed Product Increment, distinguish a **planned effective set** from the actual supported set so the UI cannot present unshipped features as deployed.

The category-collapse preference is user-local view state; it must not affect category contents, exports unless explicitly filtered, Need mappings or Product Increment scope.

### Example: persistent row / markers

```text
Category: Behaviors                              PI2       PI3       PI4       PI5       PI6
▾ Natural Language Tasking
    Waypoint tasking sub-capability            [Rev1 G] ------ ------- [Rev2 M] -----
    Task confirmation                           [Rev1 G] ------ ------- ------- -----
    Disconnected operation                         --      --       --    [Rev2 M] ----

Category: Platform Integrations                 PI2       PI3       PI4       PI5       PI6
▸ UGV Adapters                                (collapsed - 6 capabilities)
```

Colors above are semantic examples only; future revision maturity differs from the last delivered version. In the actual UI, provide **text/icons as well as colors**.

## 7.3 Relationship visibility and selection rules

Default roadmap view MUST render no unsolicited cross-grid Need-to-Capability connection lines. Selection triggers a bounded highlighted subgraph:

- **Case selected:** its CaseNeeds, Milestones, linked Capabilities and current Product Increment dependencies.
- **Need/CaseNeed selected:** linked Capabilities and the Case/Milestone contexts, with external accepted SysML Need reference when present.
- **Capability selected:** all associated Needs and CaseNeed containers, subject to workspaces/visibility, and its Revision history.
- **SubCapability selected:** revisions adding/improving/retiring it, relevant Needs through reviewed coverage associations, and linked Cases.
- **Revision selected:** only CaseNeeds/Milestones whose required Revision or applicable SubCapability scope makes them dependent on the selected Revision. Mere reference to the same parent Capability is **not enough** to mark all Cases at risk.
- **Milestone selected:** linked MilestoneNeeds, their effective priority/disposition, planned Build/Product Increment and schedule confidence.

A clear-selection button restores normal canvas without losing the current view, scroll position, category collapse or scenario. For large graphs, show a short count+list rather than every link; geometry is strictly a presentation concern.

## 7.4 Drag and planning behavior

Dragging a **draft/proposed** Revision marker from PI5 to PI6 performs a *local planning command*:

1. Validate Product Increment existence and ordering; reject edits to delivered/locked history.
2. Validate revision dependencies: if prerequisite is in PI7, PI6 cannot be committed.
3. Update only a draft/scenario ReleaseAllocation in Toadmap and append an AuditEvent with actor, old/new Product Increment, reason and timestamp.
4. Recompute the effective planned Product Increment support projection, demand-by/feasible-date warnings and the selected subgraph highlights.
5. Display affected Case/Milestone names and classification: **Linked**, **Dependent**, **At Risk**, or **Unknown**.
6. Do **not** mutate Jira, SysML, Build manifests or contractual Milestone dates.
7. Permit Undo before publishing/committing a plan; keep durable history after commit.

Click-based `Move to release...` controls and keyboard selection MUST provide an alternative to drag-and-drop. A delivered Revision has no draggable affordance. Draft plan changes must be visibly distinguished from approved Product Increments.

## 7.5 Calendar View: dates, not separate data

Calendar View is a projection of **the same Product Increments, Allocations, CaseNeeds, Milestones, Builds and planning scenarios**. Horizontal spacing is proportional to real dates. Show dated program milestones (contractual/target/forecast distinctly), expected Product Increment dates, estimated development windows when known, Build-based demonstrations and warnings. If no plausible date exists for a proposed Product Increment, place it in an **Undated/Unscheduled** lane rather than invent a timestamp.

Switching Product Increment ↔ Calendar MUST retain selected Case/Capability/Revision, active filters, proposed plan and the exact same record IDs. A change made in one view must appear in the other immediately. A contractual deadline is not automatically moved merely because the Revision slides to another Product Increment.

## 7.6 Maturity and defect presentation

- Proposed/unmodeled: neutral marker.
- Modeled: orange.
- Built: yellow.
- Tested: blue.
- Delivered: green.
- A Product Increment-blocking Bug displays a badge/flag overlay; it does not change a previously approved green Revision marker.
- Display evidence/attestation freshness in details; an unverified human entry must be labeled **reported**, not *validated*.
- Use icon + label for each maturity; never rely on hue alone.
- A sub-capability's maturity at a given Product Increment is a versioned derived projection, not a single mutable global flag.

## 7.7 Case swimlanes

The **Need map** is a separate region below the capability Roadmap on the same open canvas. Its five sections, in order, are **Active deployments**, **Programs/contracts**, **Tech debt**, **Opportunities**, and **Strategic initiatives** (including existing IRAD Cases). Horizontal rules denote these sections, independently of the Roadmap's collapsible capability categories. Internal Cases don't inherit fake Customer stages.

A Case is a container showing title, owner, stage/type, milestones and smaller Need boxes. Its left extent is the earliest traced capability introduction or its own introduction; its right extent follows its final milestone, with no artificial short horizon for strategic initiatives. Need tiles and milestones drag horizontally in their own Case; dragging a milestone changes its due date and updates the container extent. Cases drag vertically within their own section to change priority order. Each Need tile is a CaseNeed presentation of a shared canonical Need. Selecting it highlights all downstream Needs and every Case container containing those Needs.

A milestone chip shows date kind, due date, number of Must/Should/Stretch items and the number Cut/Deferred. Clicking it reveals every scoped Need; cut items remain visually greyed with reason. The same Need can appear under several Cases with different priority and under several milestones with optional overrides.

## 7.8 Required interaction affordances

- A persistent side palette offers **Case, Need, Capability, Product Increment, Milestone, Build** through click and drag-to-canvas creation. Dropping into a Case supplies that context. A Capability inspector has **Add revision** at the bottom; revisions can then be dragged independently left/right to reschedule.
- Roadmap and Need map navigation moves the viewport between distinct regions of the same open canvas. Category rules and Product Increment guides provide structure without constraining free panning and zooming.
- Typeahead search by Case ID, Need ID, Capability, SubCapability, Revision, Jira Epic key, model ref, Product Increment and milestone.
- Filters by category, Behavior/Adapter, Case type/stage, maturity, Case owner, review state, milestone date window and risk status.
- Detail drawers show authoritative source, source reference, last manually observed time and outstanding missing information.
- Exports must specify applied filters and contain a **“Draft / Not Approved”** watermark if applicable.
- Accessible keyboard navigation, visible focus ring, label on every icon, and non-color-only warning status.
- Avoid any UI that implies a collaborator's private systems were modified by a local Toadmap edit.

## 7.9 UX non-goals

Do not implement a Jira Story dashboard, inline SysML diagram editor, test-running interface, full WBS/Gantt critical path scheduler, sales CRM or customer-access portal. The roadmap is for planning at the **Capability Revision / Epic** resolution, with SubCapability scope for meaning, not a replacement scrum board.

---

# 8. Product Increment planning, dependencies, dates and capacity calculations

## 8.1 Terminology

- **Product Increment:** Jointly defined Product + Engineering deliverable containing complete Capability Revisions, with potential corrective patches. Product Increment interval is variable.
- **Planning period:** Engineer-provided capacity interval used to evaluate feasibility, possibly one Product Increment or a few calendar blocks; it is not a mandated fixed PI.
- **Demand-by date:** Earliest applicable milestone requirement driving a Revision/Product Increment availability need, with source and date-kind.
- **Feasible date:** Engineering's best achievable completion/qualification forecast based on capacity, dependencies and effort; may be a reviewed estimate rather than an algorithmic result.
- **Product Increment forecast date:** Current proposed general availability date, often not earlier than feasible completion plus verification/Product Increment lead time.
- **Actual Product Increment date:** Date the immutable manifest was approved/delivered.

## 8.2 Engineering team-week capacity

Engineering reports team-weeks for a specified team and period. Capacity left for roadmap revisions is:

`available_team_weeks = max(0, gross_team_weeks - reserve_team_weeks)`

Reserved capacity covers **routine bug fixes, small tech debt and recurring enablers** that should not be double-counted as explicit large Tech Debt Cases. Reserve is a company/Engineering planning decision, not a hard-coded percentage. V0 accepts fractional team-weeks and records estimator, date, team, and assumption note.

Example: 12 gross team-weeks − 3 reserved = **9 roadmap-allocatable team-weeks**. If planned Revision estimates total 11 team-weeks, show **2 team-weeks over capacity** for that team/period; **do not** automatically claim a two-week calendar slip without a team/staffing schedule model.

A period with no estimate or missing reserve has **Unknown feasibility**. Cross-team effort must not be summed as if all “team-weeks” were interchangeable; retain team identity and constraints.

## 8.3 Demand-date derivation

V0 computes the earliest **eligible** dated, active commitment requiring a Revision in a Product Increment. Suggested baseline policy:

- Include `MilestoneNeed` allocations whose effective disposition is `committed` and effective priority is `must`.
- Consider the CaseNeed's reviewed required Capability Revision or Milestone-specific override, including applicable revision dependencies.
- Use the milestone's `due_at` as a *need-by* input, and preserve `date_kind = contractual | target | forecast`.
- Exclude `cut`, `deferred`, `proposed` scope from the **hard demand** minimum. Show Should/Stretch target dates in a separate **soft demand** panel, not as contractual obligations.
- If two Cases need the same Revision at different times, show the earliest hard demand and its Case(s). Do not assign the Case's entire contract value to one Revision.
- If the required Revision is not reviewed/mapped, demand-by is **Unknown** rather than inferred from the parent Capability alone.

This is a **proposed V0 derivation policy** and should be configurable after Programs/Product review; Codex should implement it with named functions and test fixtures, not bury it in a component.

## 8.4 Engineering-feasible and Product Increment forecast dates

V0 is deliberately **not** a resource-leveling optimizer. Engineering provides coarse estimates, dependencies and a reviewed feasible date or planned completion period. Capacity calculations show whether the Product Increment appears overbooked. The product may provide a *tentative simple projection* where all needed inputs exist, but must clearly label it **illustrative/unapproved**, and must not infer a real date from story-point completion percentage.

If `demand_by < feasible_on`, mark **At Risk** and identify the controlling Case/Milestone. If `demand_by >= feasible_on`, show **Potentially feasible**, not guaranteed on time. If either is missing, show **Unknown**. `forecast_on` may differ from `feasible_on` due to integration, system verification, demo qualification, or Product Increment process lead time; when a published Product Increment forecast exists, calculate customer availability risk against that later forecast too.

## 8.5 Revision dependency graph

`RevisionDependency(dependent_revision, prerequisite_revision)` means the dependent cannot be committed into a Product Increment earlier in sequence than its prerequisite. Cycle detection MUST run at create/update. A dependency on a later **unreleased** revision means the plan is invalid until it is rescheduled or the relationship changes with approval. Show dependency edges only in revision detail or on selection.

If an accepted delivered Revision is already available in the baseline, its dependency is satisfied by the prior Product Increment; do not demand redundant Epic work. A Revision can remain designed in SysML while the implementation feasibility is unknown. Maturity state is not proof that dependency scope is available to an actual Build.

## 8.6 Basic coverage/risk engine pseudocode

```ts
type Risk = "at_risk" | "potentially_feasible" | "unknown";
function releaseDateRisk(demandBy?: string, feasibleOn?: string): Risk {
  if (!demandBy || !feasibleOn) return "unknown";
  return Date.parse(demandBy) < Date.parse(feasibleOn)
    ? "at_risk"
    : "potentially_feasible";
}

function effectivePriority(cn: CaseNeed, mn?: MilestoneNeed) {
  return mn?.priorityOverride ?? cn.priority;
}
function effectiveDisposition(cn: CaseNeed, mn?: MilestoneNeed) {
  return mn?.dispositionOverride ?? cn.disposition;
}

// Never infer a satisfied requirement only because Revision number increased.
// Coverage must be assessed for a Case's context and specific Build/Release.
```

**Calendar note:** Use date-only values for milestones understood as calendar days and timestamps with explicit time zones only when required. All date comparisons must normalize date-kind and target timezone; no silent UTC offset shifts of contractual due dates. Capture the relevant timezone when it materially affects a deadline.

---

# 9. Manual workflows: the complete V0 operating process

## 9.1 Process A — Case and candidate intake

1. BD/Programs/mission engineering/Customer Success supplies an existing source page, email-approved summary or meeting information in its normal environment. No new required BD tool.
2. Intake PO manually creates/updates Case, type, owner, current Customer stage if relevant, source references, milestone(s) and optional reviewed values. Unconfirmed fields remain null.
3. Intake PO authors Candidate Need from the actual operational/business outcome, with candidate ID and provenance. Review duplicates in the canonical Need catalog and available Capability categories.
4. Candidate can be attached to several Cases through CaseNeed associations. Each receives its own Must/Should/Stretch, disposition, rationale and requested context. The request may remain candidate/unmodeled while Product triages.
5. Where a platform-specific need exists, Product reviews both Behavior and Adapter coverage and records an exception if either is deliberately not applicable.
6. Intake PO requests Systems review using the **existing** engineering channel/PR convention; Toadmap stores its review request/status and a link to the PR.

## 9.2 Process B — Systems accepts or merges the Need

1. Systems reviews the candidate and the relevant mission context.
2. Systems uses normal Git branch/PR workflow to create a SysML v2 stakeholder Need element or link/merge to an existing accepted one. Model notation may be a designated requirement usage or concern with a controlled `PortfolioNeed` convention; the exact syntax is **Open Decision**.
3. Systems resolves naming/identity, refines/decomposes into use cases, system requirements, logical behavior/parts/interfaces and verification definitions as needed; approval remains within the company's model process.
4. Systems returns **accepted ID, repository/path, commit/PR and merge details**. Intake PO enters them in Toadmap; a reviewed source-link record changes candidate to `model_linked`.
5. On merge, Toadmap updates the canonical Need link, retains aliases and source histories, checks CaseNeed conflicts and preserves all affected Cases. The accepted Need can continue to be reused on future Cases.
6. Product owns planning decisions around this Need. Systems owns approved model text and technical interpretation. Candidate text changes do not automatically amend the model.

## 9.3 Process C — Capability mapping and revision proposal

1. Product opens the Case/Milestone or accepted Need and searches the canonical Capability catalog by Category, Behavior/Adapter Type, tags and existing SubCapabilities.
2. Map the shared Need to relevant Capabilities. Record Case-specific satisfaction/required revision if assessed; do not equate string similarity with semantic equivalence.
3. Identify uncovered outcomes or incompatible adapters. Propose Rev 1 of a new Capability or Rev N+1 of an existing Capability, including named SubCapability scope items (`add/improve/retire`).
4. Consult Systems for model scope, model maturity and verification intent. If a Revision is too large, split the underlying Capability or refine sub-capability boundaries **before** committing the Epic.
5. Capture dependencies on other Revisions and propose target Product Increment. This remains draft until reviewed with Engineering.

## 9.4 Process D — Epic brief and engineering handoff

1. Toadmap exports a **Capability Revision / Epic Brief** containing Capability ID/name/type/category, Rev number, scope items, operational outcome, acceptance/test intent, required SysML model refs, dependent Revisions, requested Product Increment, related Case demand summary, proposed owner, evidence gaps and estimate assumptions.
2. Engineering PO (scrum bridge) and Engineering create **one Jira Epic** through their existing process. Engineering may ask Product to adjust/split scope. No Toadmap API write to Jira in V0.
3. Product records the **exact Jira Epic key** in the Revision. DB constraints prevent the same Epic linking to another Revision.
4. Engineering creates and manages Stories, Tasks, Bugs and sprints exclusively in Jira. If company policy requires Story-to-SysML trace links, Engineering/Systems implement those in their existing systems; Toadmap need only point to the Epic and aggregate reported state.
5. Product/Engineering review effort estimates, dependency and available capacity; update Product Increment proposal.

## 9.5 Process E — Roadmap planning meeting

1. Select the planning scenario (Draft or current approved snapshot); confirm source/reference freshness and scenario owner.
2. Review Case milestone demand, Must/Should/Stretch items and internal IRAD/Tech Debt investments.
3. Review Capability/Revision coverage and available engineering team-weeks after reserve.
4. In Product Increment View, propose moving one or more Revision/Epic markers; Toadmap highlights dependent Cases, dates and feasibility warnings. Changes do not alter Jira or the model.
5. Switch to Calendar View and review contractual versus target milestones, Product Increment demand-by/feasible dates and demos served by preview Builds.
6. Product and Engineering agree proposed full Revision scope and target Product Increment. Programs confirms contractual effects; Systems confirms design readiness and critical verification concerns.
7. Save approved plan version, record decision owners/notes, export read-only plan to a company-approved shared location. Any external changes still occur in existing systems under existing responsibilities.

## 9.6 Process F — Engineering, verification and Product Increment

1. Engineering develops the Epic scope through Jira. Design references point to approved SysML model packages/elements and a pinned commit; needed changes are handled by Systems' model process.
2. Engineering builds versioned software artifacts and records test runs/evidence in approved external tools. Toadmap's V0 reported fields are updated manually with source provenance.
3. Systems verifies that each modeled RevisionScopeItem has applicable acceptance/verification coverage; Engineering reports implementation and execution evidence. A failed scope item or blocking defect prevents `tested`/`released` progression.
4. Product and Engineering jointly determine Product Increment readiness; authorized technical personnel approve formal verification and any policy-permitted deviation.
5. Product Increment approval captures an **immutable reference manifest** with included Revisions, fixes, actual Build/configuration and evidence. Toadmap locks the Product Increment history. Programs uses approved Builds/Product Increments for contractual deliveries.

## 9.7 Process G — Demonstrations and post-Product Increment defects

**Demo:** Programs creates dated Milestone and chooses the planned Build. Engineering may produce B-1078 based on Delivered PI5 plus prototype changes toward PI6. Systems records the restricted qualification scope and limitations. Toadmap shows B-1078 as **Demo Build**, not PI5.1 or an PI6 Product Increment. Actual Build and results are entered via external references after the event.

**Before-Product Increment Bug:** Jira Bug is associated with affected Revision/ScopeItem, failing requirement/test and target Build; if Product Increment-blocking, readiness cannot advance. Fix and retest.

**After-Product Increment Bug:** Keep PI5 manifest and historical green Product Increment marker. Reference Bug against affected Build/Product Increment/configuration and relevant Capability/SubCapability; show known issue, restriction or withdrawal where applicable. A corrective patch PI5.1 may keep the same Capability Revision. If a newly desired behavior was never specified, it enters Product intake as new/changed Need rather than being called a bug.

---
# 10. Reference relational schema (PostgreSQL / Drizzle)

## 10.1 Schema purpose and implementation discipline

The following is an **implementation reference**, not evidence of an existing database. Use Drizzle-generated migrations, reviewed with the actual repo, to implement equivalent constraints. The DDL intentionally focuses on core keys, cardinalities, and auditability; normal app metadata (`created_at`, `updated_at`, version counter, actor) should be added consistently to mutable tables. Timestamps are UTC with timezone; milestone **date-only** fields may use `DATE` with an explicit local date convention.

**Identity:** Internal IDs are stable opaque IDs (`UUID` or ULID, represented below as `TEXT` for portability). Display IDs such as `CASE-001`, `NEED-024`, `CAP-005` are distinct unique public codes. External Jira keys, Git commit hashes and model element IDs are not primary keys for local records. Never infer an external ID from display text.

**Plan versions:** The pilot maintains one mutable draft plan at a time plus immutable approved/exported snapshots. The schema supports `plan_version` so prospective allocations cannot silently change the last approved plan. Parallel what-if scenarios beyond one draft may be deferred; the DB must not bake planning state into a sole mutable `capability_revision.release_id` field.

## 10.2 Core DDL: Case, Need and milestone demand

```sql
-- Postgres reference. Schema is adapted into Drizzle by coding agents.
CREATE TABLE cases (
  id TEXT PRIMARY KEY,
  public_code TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('customer','irad','tech_debt')),
  customer_stage TEXT CHECK (customer_stage IN ('opportunity','program','deployment')),
  title TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  account_ref TEXT,
  context_summary TEXT,
  contract_value NUMERIC(18,2),
  probability_of_win NUMERIC(5,4) CHECK (probability_of_win BETWEEN 0 AND 1),
  planned_investment NUMERIC(18,2),
  currency_code CHAR(3),
  source_ref TEXT,
  version_no BIGINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((kind='customer' AND customer_stage IS NOT NULL)
     OR (kind<>'customer' AND customer_stage IS NULL))
);

CREATE TABLE case_stage_events (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id),
  from_stage TEXT, to_stage TEXT,
  actor_id TEXT NOT NULL, reason TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE needs (
  id TEXT PRIMARY KEY,
  public_code TEXT NOT NULL UNIQUE,
  candidate_statement TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN (
    'candidate','review_requested','model_linked','merged','rejected','withdrawn')),
  canonical_statement TEXT,
  sysml_repository TEXT,
  sysml_element_id TEXT,
  sysml_accepted_commit TEXT,
  sysml_pr_url TEXT,
  merged_into_id TEXT REFERENCES needs(id),
  submitted_by TEXT NOT NULL,
  accepted_by TEXT,
  reviewed_at TIMESTAMPTZ,
  version_no BIGINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (state <> 'model_linked' OR
    (sysml_repository IS NOT NULL AND sysml_element_id IS NOT NULL
     AND sysml_accepted_commit IS NOT NULL)),
  CHECK (state <> 'merged' OR merged_into_id IS NOT NULL),
  CHECK (id IS DISTINCT FROM merged_into_id)
);
CREATE UNIQUE INDEX uniq_accepted_sysml_need
  ON needs(sysml_repository, sysml_element_id)
  WHERE state='model_linked';

CREATE TABLE need_aliases (
  id TEXT PRIMARY KEY,
  canonical_need_id TEXT NOT NULL REFERENCES needs(id),
  alias_code TEXT NOT NULL,
  alias_source TEXT NOT NULL,
  source_ref TEXT,
  merged_at TIMESTAMPTZ,
  UNIQUE(alias_source, alias_code)
);

CREATE TABLE case_needs (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id),
  need_id TEXT NOT NULL REFERENCES needs(id),
  priority TEXT NOT NULL CHECK (priority IN ('must','should','stretch')),
  disposition TEXT NOT NULL CHECK (disposition IN (
    'proposed','committed','deferred','cut','completed')),
  requested_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  rationale TEXT,
  source_ref TEXT,
  version_no BIGINT NOT NULL DEFAULT 1,
  UNIQUE(case_id, need_id),
  UNIQUE(id, case_id)
);

CREATE TABLE milestones (
  id TEXT PRIMARY KEY,
  public_code TEXT NOT NULL UNIQUE,
  case_id TEXT NOT NULL REFERENCES cases(id),
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN (
    'demo','acceptance','delivery','fielding','review','other')),
  date_kind TEXT NOT NULL CHECK (date_kind IN (
    'contractual','target','forecast')),
  due_on DATE,
  due_timezone TEXT,
  owner_user_id TEXT,
  milestone_value NUMERIC(18,2),
  planned_build_id TEXT,
  actual_build_id TEXT,
  target_release_id TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  actual_on DATE,
  version_no BIGINT NOT NULL DEFAULT 1,
  UNIQUE(id, case_id)
);

CREATE TABLE milestone_needs (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  milestone_id TEXT NOT NULL,
  case_need_id TEXT NOT NULL,
  priority_override TEXT CHECK (priority_override IN ('must','should','stretch')),
  disposition_override TEXT CHECK (disposition_override IN (
    'proposed','committed','deferred','cut','completed')),
  decision_reason TEXT,
  decided_by TEXT,
  decided_at TIMESTAMPTZ,
  UNIQUE(milestone_id, case_need_id),
  FOREIGN KEY(milestone_id, case_id) REFERENCES milestones(id, case_id),
  FOREIGN KEY(case_need_id, case_id) REFERENCES case_needs(id, case_id)
);

-- Complete source/accepted-model alias history is in audit_events and need_aliases.
-- No 'need.case_id' column: an accepted Need is shared among Cases.
```

**Deferred/migration detail:** `milestones.planned_build_id`, `.actual_build_id`, and `.target_release_id` receive formal FKs after the Build/Product Increment tables exist. Their presence as optional references is not authorization to create Build objects in Toadmap's artifact store. `milestone_value` may remain hidden until BD/Finance confirms definition.

## 10.3 Core DDL: Capability catalog and revision/Epic scope

```sql
CREATE TABLE capability_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE capabilities (
  id TEXT PRIMARY KEY,
  public_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  definition TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('behavior','adapter')),
  category_id TEXT NOT NULL REFERENCES capability_categories(id),
  adapter_target TEXT,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  owner_user_id TEXT,
  version_no BIGINT NOT NULL DEFAULT 1
);

CREATE TABLE subcapabilities (
  id TEXT PRIMARY KEY,
  capability_id TEXT NOT NULL REFERENCES capabilities(id),
  public_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  definition TEXT NOT NULL,
  lifecycle TEXT NOT NULL DEFAULT 'proposed'
    CHECK(lifecycle IN ('proposed','active','retired')),
  version_no BIGINT NOT NULL DEFAULT 1,
  UNIQUE(id, capability_id)
);

CREATE TABLE capability_revisions (
  id TEXT PRIMARY KEY,
  capability_id TEXT NOT NULL REFERENCES capabilities(id),
  revision_number INT NOT NULL CHECK (revision_number > 0),
  title TEXT NOT NULL,
  outcome TEXT NOT NULL,
  jira_epic_key TEXT UNIQUE,
  lifecycle TEXT NOT NULL DEFAULT 'proposed' CHECK(lifecycle IN (
    'proposed','scope_approved','in_progress','implemented','verified','released')),
  maturity TEXT NOT NULL DEFAULT 'proposed' CHECK(maturity IN (
    'proposed','modeled','built','tested','released')),
  model_repository TEXT,
  model_commit TEXT,
  model_scope_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  design_approval_ref TEXT,
  version_no BIGINT NOT NULL DEFAULT 1,
  UNIQUE(capability_id, revision_number),
  UNIQUE(id, capability_id),
  CHECK (lifecycle='proposed' OR jira_epic_key IS NOT NULL)
);

CREATE TABLE revision_scope_items (
  id TEXT PRIMARY KEY,
  revision_id TEXT NOT NULL,
  capability_id TEXT NOT NULL,
  subcapability_id TEXT NOT NULL,
  change_action TEXT NOT NULL CHECK(change_action IN ('add','improve','retire')),
  acceptance_intent TEXT NOT NULL,
  maturity TEXT NOT NULL DEFAULT 'proposed'
    CHECK(maturity IN ('proposed','modeled','built','tested','released')),
  version_no BIGINT NOT NULL DEFAULT 1,
  UNIQUE(revision_id, subcapability_id, change_action),
  FOREIGN KEY(revision_id, capability_id)
    REFERENCES capability_revisions(id, capability_id),
  FOREIGN KEY(subcapability_id, capability_id)
    REFERENCES subcapabilities(id, capability_id)
);

CREATE TABLE revision_dependencies (
  dependent_revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  prerequisite_revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  reason TEXT,
  PRIMARY KEY(dependent_revision_id, prerequisite_revision_id),
  CHECK(dependent_revision_id <> prerequisite_revision_id)
);

CREATE TABLE need_capabilities (
  need_id TEXT NOT NULL REFERENCES needs(id),
  capability_id TEXT NOT NULL REFERENCES capabilities(id),
  relation TEXT NOT NULL DEFAULT 'required'
    CHECK(relation IN ('required','supporting')),
  rationale TEXT,
  mapped_by TEXT NOT NULL,
  mapped_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(need_id, capability_id)
);

CREATE TABLE case_need_coverage (
  id TEXT PRIMARY KEY,
  case_need_id TEXT NOT NULL REFERENCES case_needs(id),
  capability_id TEXT NOT NULL REFERENCES capabilities(id),
  required_revision_id TEXT REFERENCES capability_revisions(id),
  assessment TEXT NOT NULL DEFAULT 'unknown' CHECK(assessment IN (
    'unknown','existing','partial','planned','not_satisfied','verified')),
  assumed_configuration_ref TEXT,
  evidence_ref TEXT,
  reviewer_id TEXT,
  review_note TEXT,
  assessed_at TIMESTAMPTZ,
  UNIQUE(case_need_id, capability_id)
);

CREATE TABLE milestone_coverage_overrides (
  id TEXT PRIMARY KEY,
  milestone_need_id TEXT NOT NULL REFERENCES milestone_needs(id),
  capability_id TEXT NOT NULL REFERENCES capabilities(id),
  required_revision_id TEXT REFERENCES capability_revisions(id),
  subset_acceptance_note TEXT,
  reviewer_id TEXT,
  UNIQUE(milestone_need_id, capability_id)
);

-- Application transaction checks:
-- 1) coverage capability must exist in the underlying need_capabilities row;
-- 2) required Revision, if set, belongs to the selected capability;
-- 3) revision numbers are sequential per Capability;
-- 4) revision_dependencies remain acyclic;
-- 5) a scope item cannot 'add' an already-active SubCapability without review.
```

**Important:** `required_revision_id` is a **case-/milestone-specific reviewed coverage target**, not a direct `Need → Jira Story` mapping. The Need remains a non-engineering object. If a user maps a canonical Need to a capability but has not assessed its required revision, this field remains null and date-impact calculations produce **Unknown**.

## 10.4 Core DDL: Product Increments, capacity, external evidence and approval

```sql
CREATE TABLE plan_versions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('draft','approved','archived')),
  base_plan_id TEXT REFERENCES plan_versions(id),
  approved_by_product TEXT,
  approved_by_engineering TEXT,
  approved_at TIMESTAMPTZ,
  snapshot_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE releases (
  id TEXT PRIMARY KEY,
  public_code TEXT NOT NULL UNIQUE,
  sequence_no INT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN (
    'draft','scoped','committed','release_candidate','approved','released','withdrawn')),
  feasible_on DATE,
  feasible_source TEXT,
  forecast_on DATE,
  actual_on DATE,
  approved_manifest_ref TEXT,
  approved_manifest_digest TEXT,
  version_no BIGINT NOT NULL DEFAULT 1
);

CREATE TABLE release_allocations (
  id TEXT PRIMARY KEY,
  plan_version_id TEXT NOT NULL REFERENCES plan_versions(id),
  revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  release_id TEXT NOT NULL REFERENCES releases(id),
  planning_state TEXT NOT NULL DEFAULT 'proposed'
    CHECK(planning_state IN ('proposed','committed','released')),
  rationale TEXT,
  updated_by TEXT NOT NULL,
  UNIQUE(plan_version_id, revision_id)
);

CREATE TABLE capacity_periods (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  begins_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  CHECK (ends_on >= begins_on)
);

CREATE TABLE engineering_capacity (
  id TEXT PRIMARY KEY,
  plan_version_id TEXT NOT NULL REFERENCES plan_versions(id),
  period_id TEXT NOT NULL REFERENCES capacity_periods(id),
  team TEXT NOT NULL,
  gross_team_weeks NUMERIC(8,2) NOT NULL CHECK(gross_team_weeks >= 0),
  reserve_team_weeks NUMERIC(8,2) NOT NULL CHECK(reserve_team_weeks >= 0),
  estimate_source TEXT,
  recorded_by TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(plan_version_id, period_id, team)
);

CREATE TABLE revision_effort_estimates (
  id TEXT PRIMARY KEY,
  plan_version_id TEXT NOT NULL REFERENCES plan_versions(id),
  revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  team TEXT NOT NULL,
  estimated_team_weeks NUMERIC(8,2) CHECK(estimated_team_weeks >= 0),
  estimate_source TEXT,
  reviewed_at TIMESTAMPTZ,
  UNIQUE(plan_version_id, revision_id, team)
);

CREATE TABLE build_refs (
  id TEXT PRIMARY KEY,
  external_build_id TEXT NOT NULL UNIQUE,
  build_kind TEXT NOT NULL CHECK(build_kind IN (
    'development','demo_only','release_candidate','production_approved','hotfix')),
  base_release_id TEXT REFERENCES releases(id),
  source_commit TEXT,
  artifact_locator TEXT,
  artifact_digest TEXT,
  configuration_hash TEXT,
  qualification_note TEXT,
  source_observed_at TIMESTAMPTZ,
  CHECK (build_kind <> 'demo_only' OR qualification_note IS NOT NULL)
);

CREATE TABLE build_preview_revisions (
  build_id TEXT NOT NULL REFERENCES build_refs(id),
  revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  preview_scope TEXT,
  PRIMARY KEY(build_id, revision_id)
);

CREATE TABLE release_manifest_refs (
  id TEXT PRIMARY KEY,
  release_id TEXT NOT NULL UNIQUE REFERENCES releases(id),
  external_manifest_locator TEXT NOT NULL,
  immutable_digest TEXT NOT NULL,
  model_commit TEXT,
  verification_summary_ref TEXT,
  approved_at TIMESTAMPTZ NOT NULL,
  approved_by_product TEXT NOT NULL,
  approved_by_engineering TEXT NOT NULL,
  technical_signoff_ref TEXT NOT NULL
);

-- One approved product Release may consist of multiple build artifacts.
CREATE TABLE release_manifest_builds (
  manifest_ref_id TEXT NOT NULL REFERENCES release_manifest_refs(id),
  build_id TEXT NOT NULL REFERENCES build_refs(id),
  component_role TEXT,
  PRIMARY KEY(manifest_ref_id, build_id)
);

CREATE TABLE bug_refs (
  id TEXT PRIMARY KEY,
  jira_bug_key TEXT NOT NULL UNIQUE,
  severity TEXT,
  is_release_blocking BOOLEAN NOT NULL DEFAULT FALSE,
  fix_target_ref TEXT,
  reported_at TIMESTAMPTZ,
  source_observed_at TIMESTAMPTZ,
  notes TEXT
);

-- A defect may affect multiple released configurations and capabilities.
CREATE TABLE bug_affected_revisions (
  bug_id TEXT NOT NULL REFERENCES bug_refs(id),
  revision_id TEXT NOT NULL REFERENCES capability_revisions(id),
  PRIMARY KEY(bug_id, revision_id)
);
CREATE TABLE bug_affected_builds (
  bug_id TEXT NOT NULL REFERENCES bug_refs(id),
  build_id TEXT NOT NULL REFERENCES build_refs(id),
  PRIMARY KEY(bug_id, build_id)
);
CREATE TABLE bug_affected_releases (
  bug_id TEXT NOT NULL REFERENCES bug_refs(id),
  release_id TEXT NOT NULL REFERENCES releases(id),
  PRIMARY KEY(bug_id, release_id)
);
CREATE TABLE bug_affected_subcapabilities (
  bug_id TEXT NOT NULL REFERENCES bug_refs(id),
  subcapability_id TEXT NOT NULL REFERENCES subcapabilities(id),
  PRIMARY KEY(bug_id, subcapability_id)
);

CREATE TABLE verification_refs (
  id TEXT PRIMARY KEY,
  scope_item_id TEXT REFERENCES revision_scope_items(id),
  sysml_verification_case_ref TEXT,
  sysml_model_commit TEXT,
  external_test_run_id TEXT,
  build_id TEXT REFERENCES build_refs(id),
  configuration_hash TEXT,
  verdict TEXT CHECK(verdict IN (
    'not_run','running','passed','failed','inconclusive','waived_with_authority')),
  artifact_locator TEXT,
  artifact_digest TEXT,
  reviewer_id TEXT,
  approved_at TIMESTAMPTZ,
  source_observed_at TIMESTAMPTZ
);

-- Add FKs milestones.planned_build_id/actual_build_id -> build_refs(id),
-- and milestones.target_release_id -> releases(id) in a subsequent migration.
-- Bug-to-target join tables preserve multiple affected builds/releases/revisions.
```

`verification_refs` are **manual references/attestations**, not copies of test data. A `passed` verdict alone is insufficient for technical approval: scope, build/configuration, model version and reviewer authorization must be checked by the Product Increment gate. If an external execution is waived, record the designated technical authority and policy basis; waiver does not automatically count as “tested” in V0 without the explicit ship-gate policy.

## 10.5 Operational tables: provenance, approvals, views and export

```sql
CREATE TABLE source_references (
  id TEXT PRIMARY KEY,
  system_name TEXT NOT NULL,
  native_id TEXT,
  locator TEXT,
  source_version TEXT,
  observed_at TIMESTAMPTZ,
  entered_by TEXT NOT NULL,
  entered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confidence TEXT NOT NULL DEFAULT 'reported'
    CHECK(confidence IN ('confirmed','reported','assumed'))
);

CREATE TABLE review_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK(status IN ('open','accepted','rejected','resolved')),
  source_ref_id TEXT REFERENCES source_references(id),
  assigned_to TEXT,
  decision_note TEXT,
  decided_at TIMESTAMPTZ
);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  before_state JSONB,
  after_state JSONB,
  reason TEXT,
  correlation_id TEXT
);

CREATE TABLE published_snapshots (
  id TEXT PRIMARY KEY,
  plan_version_id TEXT NOT NULL REFERENCES plan_versions(id),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  generated_by TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('draft','approved')),
  data_digest TEXT NOT NULL,
  export_locator TEXT NOT NULL,
  source_freshness_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE local_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','editor','viewer')),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Per-workspace UI prefs are scoped to the workspace DB and local user.
CREATE TABLE view_preferences (
  user_id TEXT NOT NULL REFERENCES local_users(id),
  preference_key TEXT NOT NULL,
  preference_value JSONB NOT NULL,
  PRIMARY KEY(user_id, preference_key)
);
```

Operational append-only history MUST be retained for: candidate promotion/merge, Case stages, priority/disposition changes, revision Product Increment moves, model baseline references, approval events, Product Increment manifest sealing and export publication. Direct `DELETE` of historical delivered entities should be prohibited in the service layer, even if physical FK constraints permit it.

## 10.6 Indices, concurrency and row-level checks

At minimum index foreign keys frequently used for matrix traversal: `case_needs(case_id)`, `case_needs(need_id)`, `milestones(case_id, due_on)`, `need_capabilities(capability_id)`, `subcapabilities(capability_id)`, `capability_revisions(capability_id)`, `release_allocations(plan_version_id, release_id)`, `revision_scope_items(revision_id)`, and `verification_refs(scope_item_id, build_id)`. Add targeted compound indexes after measuring actual local pilot data volume.

- **Optimistic concurrency:** mutable user-editable records have a `version_no` or ETag. Update requires expected version; conflict returns structured `409` with current record and attempted fields, never silent last-write-wins.
- **Transactional merge:** Need merge updates all links and aliases in one transaction; checks for collisions and creates review items for ambiguous CaseNeed priority/context.
- **Immutable approval:** approved PlanVersion is a frozen snapshot; a new draft forks it. Delivered manifest and delivered revision membership cannot be mutated by ordinary PATCH.
- **Cross-entity semantic checks:** expected Capability kind, scope-item foreign keys, required-revision ownership, milestone Case relationship, dependency cycles and status transition guards are transactional domain-service checks in addition to SQL constraints.
- **Deletion policy:** soft-delete/retire Cases and Capabilities rather than erasing IDs relied on by previous Product Increments and source links.
- **Financial values:** optional until validated by BD/Finance; never assume a NULL is zero.

## 10.7 Separate databases for Demo vs company workspaces

Two independent PostgreSQL databases are required: a **synthetic Demo** database and a **company-data** database (only after authorization). Switching workspace explicitly replaces the entire database connection/context. It must never assemble a mixed query across both; imports/exports require a deliberate user action and validated destination. Both databases use identical migrations and separate backups. Do not implement the separation merely as `workspace_id` columns in shared tables.

For local auth, the **exact first-demo login requirement remains open**, but the service must be structured for admin/editor/viewer roles. The safe default is loopback-only access and a single local administrator, with strong password hashing if login is enabled. Never bind the pilot to `0.0.0.0` or use a hard-coded shared password.

---
# 11. Technical implementation and service contracts

## 11.1 Chosen local-pilot stack

| Layer | V0 choice | Reason / constraint |
|---|---|---|
| Language | TypeScript throughout | One shared domain/type system and validation contracts |
| Web UI | React + SVG roadmap canvas | Fine-grained interactions, labels, markers, carry-forward lanes and selected edges |
| API | Fastify | Explicit REST contracts and domain-service boundaries |
| Validation | Zod or equivalent | Runtime schemas shared with API clients; no unsafe implicit casts |
| Database | PostgreSQL | Relational integrity, migrations, versioned references and audit |
| ORM/migrations | Drizzle | Reviewed schema evolution; test with real Postgres, not a fake in-memory substitute |
| Local runtime | Dockerized PostgreSQL, frontend/API on company laptop | Single-user local access; verify Docker licensing/IT approval |
| UI testing | Playwright (or equivalent) | Live Product Increment planning/drag/selection/export end-to-end tests |
| Unit/contract testing | Vitest (or equivalent) | Invariants, date/capacity calculation and adapter contract tests |
| Configuration | Environment variables and approved OS credential store | No secrets in git, logs, exports or fixture data |

Do not install optional libraries simply because they are fashionable. Pick an SVG layout component or light renderer adequate for V0; no requirement for commercial roadmap components or graph database.

## 11.2 Recommended monorepo layout

```text
toadmap/
  AGENTS.md                  # repo-specific instructions; preserve if already present
  README.md                  # local setup and known constraints
  docs/
    TOADMAP_MASTER_SPEC.md   # copy of this authoritative Markdown
    adr/                     # architectural decisions and unresolved choice log
    workflows/               # approved swimlanes as later team artifacts
  apps/
    web/                     # React UI, SVG canvas, accessible controls
    api/                     # Fastify routes/controllers
  packages/
    domain/                  # states, invariants, risk and coverage projections
    db/                      # Drizzle schema, migrations and DB helpers
    import/                  # manual CSV/JSON import, provenance and dedupe
    export/                  # read-only snapshot/PDF/HTML, Epic brief
    auth/                    # local roles, future SSO adapter seam
    adapters/                # manual refs now; future SysML/Jira/Notion/CI ports
    ui/                      # shared labels/components and design tokens
  tests/
    fixtures/                # entirely synthetic Toadmap demo workspace seed
    unit/
    integration/
    e2e/
  scripts/                   # start/stop/migrate/backup/export operations
  docker-compose.yml        # approved local database service(s)
  .env.example              # placeholders only, never real tokens
```

If an actual company repository exists, adapt this structure rather than blindly moving files. `AGENTS.md` is a repo control artifact, not a substitute for the master product spec; coding agents must consult both and report conflicts.

## 11.3 Architecture modules

- `caseService`: Case stage/type, ownership, milestone association, shared CaseNeed links and history.
- `needService`: candidate authoring, review, merge/alias, SysML reference, CaseNeed provenance, capability mapping.
- `catalogService`: categories, Capability kind, SubCapability identity, split/retire governance.
- `revisionService`: Revision scope, Jira Epic uniqueness, dependencies, model scope and manual maturity attestations.
- `planningService`: PlanVersion, Product Increment allocations, effective state/carry-forward projection, demand/feasible dates, risk classification, capacity checks.
- `deliveryService`: external Build, Bug, verification and Product Increment manifest references and Product Increment gate.
- `sourceReviewService`: import/reference provenance, typed manual source observations, review queue.
- `exportService`: immutable published plan snapshot, source-as-of labels, Epic brief and full dataset backup.

Controllers must be thin and call typed domain services; do not embed `requiredRevision`, dependency-cycle, or `releaseGate` logic only inside React components.

## 11.4 V0 API contracts (local endpoints, not vendor APIs)

Prefix examples with `/api/v0`. Names are proposed product APIs and do not claim to be actual Jira or SysML endpoints.

| Method and path | Inputs / operation | Main result / rules |
|---|---|---|
| `GET /health` | None | Runtime/database status without secrets |
| `GET /cases` | Filters `kind`, `customer_stage`, owner, search | Paged Cases with source freshness |
| `POST /cases` | kind, title, owner, stage if Customer, refs | Create stable Case ID and audit event |
| `PATCH /cases/:id` | If-Match version and changed attributes | Conditional edit, stage/history audit |
| `POST /cases/:id/needs` | need ID, priority, context, disposition | Create `CaseNeed`, never new canonical Need by accident |
| `POST /needs/candidates` | statement, provenance, submitted_by | Candidate only; no SysML mutation |
| `POST /needs/:id/review-request` | PR/request link, reviewer | Set review_requested |
| `POST /needs/:id/accept-model-link` | verified repo/element/commit/PR | `model_linked` only when Systems confirmation recorded |
| `POST /needs/:id/merge` | survivor ID, merge reason/authority | Transactionally merge and flag collisions |
| `POST /needs/:id/capabilities` | capability ID, relationship | Map canonical Need to Capability |
| `PUT /case-needs/:id/coverage/:capabilityId` | required_revision?, coverage status, reviewer | Case-context coverage; unknown allowed |
| `POST /cases/:id/milestones` | date/date kind/type/owner | Milestone in same Case |
| `PUT /milestones/:id/needs/:caseNeedId` | optional priority/disposition override | Enforce same Case, retain previous decision |
| `POST /capabilities` | kind/category/definition/owner | Canonical Capability identity |
| `POST /capabilities/:id/subcapabilities` | stable definition | Persistent SubCapability |
| `POST /capabilities/:id/revisions` | Rev number/title/outcome/scope | Proposed Revision; Epic key nullable until handoff |
| `POST /revisions/:id/epic-link` | unique Jira key and source/as-of | Bind one Epic to one Revision |
| `POST /revisions/:id/dependencies` | prerequisite ID and reason | Reject self/cyclic dependency |
| `POST /revisions/:id/scope-items` | action, subcapability ID, intent | `add/improve/retire`, valid parent required |
| `POST /revisions/:id/maturity-attestation` | maturity, refs, reviewer | Guard evidence and status ordering |
| `GET /roadmap` | `view=release|calendar`, plan ID, filters | Same canonical data; view-specific derived geometry |
| `POST /plans/:id/move-revision` | revision ID, from/to Product Increment, reason | Draft-only audited move + impact preview |
| `POST /plans/:id/approve` | Product and Engineering approvers | Seal plan snapshot; draft fork afterward |
| `POST /capacity` | period/team/gross/reserve/source | Store entry and recalc availability |
| `GET /releases/:id/readiness` | Product Increment ID and plan ID | Scope/test/blockers/manifest gate report |
| `POST /delivery/build-refs` | immutable external Build and provenance | Reference only, never create artifact |
| `POST /delivery/verification-refs` | execution/evidence/model/build context | Manual attestation with source information |
| `POST /releases/:id/approve-manifest` | immutable digest/refs, authorities | Gate before releasing, lock manifest |
| `POST /exports/snapshots` | plan ID, view/filters, state | Versioned read-only export with as-of data |
| `POST /exports/epic-brief` | revision ID | Agent/Engineering-readable brief |

### Mutation envelope and error cases

All mutation requests SHOULD send an `expected_version` or `If-Match` token. Server responses return ID, public code, new version, `updated_at` and authoritative/provenance flags. Expected errors:

| HTTP | Meaning | UI handling |
|---|---|---|
| `400` | Invalid/unknown field or missing required information | Inline per-field errors |
| `403` | Role/permission restricted | Read-only view; don't pretend edit succeeded |
| `404` | Local object not found (external ref may still exist) | Broken-link resolution |
| `409` | Concurrent edit, duplicate Epic, invalid dependency or immutable Product Increment | Show current value and conflict reason |
| `422` | Domain invariant/state transition violation | Explain and offer permitted next step |
| `503` | Local DB/source adapter unavailable | Preserve draft form if safe; source stale indicator |

For V0, API requests do **not** include raw company Jira/SysML credentials. Connectors are manual and receive only typed source information the user is authorized to enter.

## 11.5 Example: creating a Candidate Need

```http
POST /api/v0/needs/candidates
Content-Type: application/json

{
  "statement": "Operator can assign a waypoint navigation objective using natural language.",
  "submitted_by": "intake-po",
  "provenance": {
    "source_system": "notion",
    "source_locator": "synthetic://customer-atlas/notes/7",
    "observed_at": "2026-11-20T15:00:00Z"
  }
}
```

Example response: `201`, `{ "id": "n-local-1", "public_code": "NEED-010", "state": "candidate", "version_no": 1 }`.

A separate `POST /cases/:id/needs` attaches that shared Need to the Case with Case-specific Must/Should/Stretch and requested context. **Do not add `case_id` as an intrinsic required property of the canonical Need.**

## 11.6 Example: Revision/Epic brief payload

```json
{
  "capability_id": "CAP-005",
  "capability_type": "behavior",
  "revision_number": 2,
  "title": "Network-resilient platform tasking",
  "outcome": "Task request behavior remains safe and recoverable under interrupted connectivity.",
  "scope_items": [
    {"subcapability": "SUB-005-A", "action": "improve", "acceptance_intent": "Approved recovery behavior"},
    {"subcapability": "SUB-005-C", "action": "add", "acceptance_intent": "Disconnected mode response"}
  ],
  "sysml": {"repository": "anura-model", "commit": "<approved-commit>", "element_refs": ["REQ-100", "VC-100"]},
  "required_revisions": ["CAP-011/rev1"],
  "target_release": "PI6",
  "case_need_demands": ["CASE-001 / NEED-010"],
  "epic_key": null,
  "estimate": {"team": "platform", "team_weeks": null},
  "status": "draft - ready for Engineering PO handoff"
}
```

After Engineering creates the Epic in Jira, Product binds the returned key with unique constraints. The Toadmap Revision is **not** a duplicate engineering-work issue; the payload is its product scope and handoff document.

## 11.7 Example: local Product Increment move

```http
POST /api/v0/plans/plan-draft-1/move-revision
Content-Type: application/json
If-Match: "plan-version-8"

{
  "revision_id": "CAP-005/rev2",
  "from_release": "PI5",
  "to_release": "PI6",
  "reason": "Review of engineering capacity and Program Atlas demo"
}
```

The result includes `plan_version_no`, `affected_case_need_ids`, `affected_milestone_ids`, `dependency_warnings`, and `schedule_risk` computed from known dates. It must NOT include a claim that a Jira issue was changed or a SysML model commit was created.

## 11.8 Synthetic source adapter interfaces

```ts
export interface ReferenceProvider {
  kind: "notion" | "sysml_git" | "jira" | "programs" | "build" | "test";
  resolve(ref: ExternalRef): Promise<ResolvedReference>;
  validateFormat(ref: ExternalRef): ValidationResult;
}

export interface ManualReferenceProvider extends ReferenceProvider {
  // Validates typed provenance, not underlying remote truth.
  recordObservation(input: ManualObservation): Promise<SourceReference>;
}

// Future adapters MAY fetch remote facts, but V0 MUST be usable
// with ManualReferenceProvider and no network/API tokens.
```

Manual observations must have **observed_at** and source ID; if no actual provider integration exists, `resolve` returns a `manual_unverified` or `not_connected` state rather than fabricating success.

## 11.9 Local runtime and security

- Bind web/API processes to `127.0.0.1` by default. Work-laptop encryption, endpoint controls and corporate VPN govern host access; localhost alone is not permission to store restricted data.
- Store credentials using approved OS mechanisms or scoped `.env` not committed to git. Provide `.env.example` with placeholders only.
- Support `admin`, `editor`, `viewer` in the domain/API layer even if a single administrator operates the pilot. The decision to require interactive login for the first demo remains open; do not add weak dummy authentication.
- Keep Demo and real-data Postgres DBs physically separate, with explicit workspace indicator. Use separate backup paths; never test destructive migrations first against the company DB.
- Implement local versioned backups, restore validation, migration rollback plan, audit events and export provenance.
- All code, test data and actual customer information remain in approved Primordial locations; external coding agents require company permission before handling real source content.
- If Primordial later hosts Toadmap, introduce company SSO, RBAC, managed DB and controlled network access without changing core entity identifiers or public APIs.

---
# 12. Synthetic demonstration dataset and expected behavior

## 12.1 Fixture purpose

Coding agents MUST ship a deterministic **synthetic Demo workspace** that demonstrates all new cardinalities and planning risks without using real customer, technical or financial data. The fixture should be seedable from scratch, idempotent and resettable without touching the company-data database. It is a test artifact and a meeting rehearsal tool, not a claim about Anura's current abilities.

## 12.2 Suggested demo records

| Object | Synthetic record | Important property |
|---|---|---|
| Customer Case | `CASE-A: Program Atlas` | Customer stage `program`, owner, two milestones |
| Customer Case | `CASE-B: Opportunity Beacon` | Customer stage `opportunity`; shares Need N-010 |
| Customer Case | `CASE-C: Fielded Delta` | Customer stage `deployment`; runs older approved configuration |
| IRAD Case | `CASE-I: Adapter Framework` | Internal investment; no customer stage |
| Tech Debt Case | `CASE-T: Transport Refactor` | Large planned improvement, distinct from routine reserve |
| Accepted Need | `N-010: Waypoint Tasking` | Shared across Atlas and Beacon, Case priority differs |
| Accepted Need | `N-020: Network-resilient Tasking` | Must for Atlas later acceptance, Stretch for early demo |
| Candidate Need | `N-030: Additional telemetry behavior` | Product-authored, not model-linked |
| Behavior Capability | `CAP-B1: Platform Tasking` | SubCapabilities: text tasking, confirmation, offline recovery |
| Adapter Capability | `CAP-A1: UGV Adapter` | SubCapabilities: movement commands, status telemetry |
| Adapter Capability | `CAP-A2: Tactical Transport Adapter` | Communications integration category |
| Revision | `CAP-B1 Rev1 / EPIC-101` | Delivered in PI4; tested/delivered scope items |
| Revision | `CAP-B1 Rev2 / EPIC-202` | Modeled for PI5; adds offline behavior |
| Revision | `CAP-A1 Rev1 / EPIC-115` | Planned and built for PI5, prerequisite where relevant |
| Revision dependency | `CAP-B1 Rev2 requires CAP-A1 Rev1` | Acyclic ordering test |
| Product Increments | PI4 delivered, PI5 proposed, PI6 future | Initially equal-spaced movable guides, distinct dated feasibility |
| Milestones | Atlas Demo 1, Atlas Acceptance | Demo earlier than Acceptance |
| Build | `B-DEMO-7` | Derived from PI4 with preview Rev2; marked demo-only |
| Defect | `BUG-017` | Product Increment-blocking in planned Rev2 / specific Build |
| Capacity | 12 gross / 3 reserve team-weeks | 9 available; optionally 11 estimated for shortage test |

## 12.3 Worked scenario: Case priority inheritance

`N-010` is shared by `CASE-A` and `CASE-B`. Atlas CaseNeed priority = Must; Beacon CaseNeed priority = Stretch. Atlas Demo 1 overrides N-010 to Should; Atlas Acceptance inherits Must. Editing Beacon's priority MUST NOT modify Atlas. Cutting Atlas Demo 1's allocation must grey only that allocation, not remove N-010 from Atlas Acceptance or Beacon.

## 12.4 Worked scenario: Behavior plus Adapter

Atlas's platform-specific waypoint Need maps to `CAP-B1` (Behavior) and `CAP-A1` (Adapter). If an Intake PO maps only CAP-B1, Toadmap warns that compatible Adapter coverage was not reviewed. User may record an explicit `not_applicable` rationale, with reviewer and date. Do not duplicate behavior as “UGV waypoint behavior” and “UAV waypoint behavior” without real semantic differences; adapter variation is separate.

## 12.5 Worked scenario: demand against capacity

Atlas Acceptance requires N-020 by hypothetical **2027-03-15**. `CAP-B1 Rev2` targets PI5. Engineering supplies a feasible Product Increment date of **2027-04-01** and a capacity estimate exceeding allocatable team-weeks. Toadmap flags Atlas Acceptance and PI5 **At Risk**, showing both the controlling required-by date and feasibility source. Moving Rev2 to PI6 must retain Atlas's earlier obligation; it cannot move the contract date. Moving an unrelated adapter Revision must not flag Beacon unless Beacon's coverage actually depends on that Revision.

## 12.6 Worked scenario: demo Build versus Product Increment

PI4's immutable manifest contains CAP-B1 Rev1. Demo Build B-DEMO-7 is derived from PI4 with an incomplete preview of CAP-B1 Rev2. Link that Build to Atlas Demo 1 with qualifications. PI4 remains unchanged; CAP-B1 Rev2 remains not delivered; demo functionality is never shown as fielded/verified in the general baseline. A failure in B-DEMO-7 can create a Bug without reopening PI4's approved Revision state.

---

# 13. Acceptance tests, quality gates and Definition of Done

Use automated unit, integration and Playwright end-to-end coverage for domain invariants, not just screenshot checks. Existing test frameworks in the company repository may be retained if equivalent. The following table is normative for the **local pilot** unless a row is marked **Later**.

## 13.1 Business-domain and catalog tests

| ID | Given / action | Expected result |
|---|---|---|
| AT01 | Create Customer, IRAD, Tech Debt Cases | Customer has stage; internal types reject customer_stage; owner required. |
| AT02 | Promote Customer Opportunity → Program → Deployment | Same Case ID and links survive; transitions are audited. |
| AT03 | Same accepted N-010 linked to Cases A and B | Both CaseNeed rows exist; one canonical Need; priorities independent. |
| AT04 | Atlas CaseNeed Must, Demo override Stretch | Demo resolves Stretch; later Acceptance inherits Must. |
| AT05 | Cut a Stretch MilestoneNeed | Greyed record remains, with actor/date/reason; canonical Need not deleted. |
| AT06 | Move N-020 from Demo 1 to Demo 2 | Preserves Need and CaseNeed; move history visible; no model edit. |
| AT07 | Systems merges two accepted Needs | Surviving Need + alias history; all Case links kept, conflict review created if needed. |
| AT08 | Candidate remains unaccepted | Display as candidate; no fabricated SysML acceptance, requirement or model commit. |
| AT09 | Product binds Systems-confirmed PR + model element | Candidate becomes model_linked; exact repo/element/commit source retained. |
| AT10 | Capability Category collapse | UI hides rows only; DB mappings and roadmap content unchanged. |
| AT11 | Platform-specific Need mapped to Behavior only | Unreviewed Adapter warning, explicit exception possible. |
| AT12 | Category and type differ | UI still groups by Category and filters by Behavior/Adapter correctly. |
| AT13 | New Rev adds SubCapability and later Rev improves it | Same SubCapability ID survives across Product Increments; scope/action history intact. |
| AT14 | Rev retires SubCapability | Effective support disappears only in later applicable Product Increments; old manifest unchanged. |
| AT15 | One Epic key assigned to two Revisions | Second assignment rejected with unique error. |
| AT16 | Proposed Revision without Epic | Allowed; not Engineering-approved until one unique Epic linked. |
| AT17 | Add cyclic Revision dependency | Server rejects; UI explains cycle path. |

## 13.2 Roadmap, dates and capacity tests

| ID | Given / action | Expected result |
|---|---|---|
| AT18 | Rev1 introduced PI2, no change PI3/PI4, Rev2 introduced PI5 | Only PI2 and PI5 have markers; thin carry-forward lanes in between. |
| AT19 | Read PI4 column | Shows effective carried capabilities/sub-capabilities, not only PI4-created revisions. |
| AT20 | Previously delivered Rev1 and proposed Rev2 | Rev1 green, Rev2 neutral/orange; no global maturity lines. |
| AT21 | Default canvas opens with many mapped Needs | No cross-graph edge spaghetti; lines appear on selection only. |
| AT22 | Select Capability | Highlights all linked Needs/Case containers, including shared Need across Cases. |
| AT23 | Select Rev2 | Highlights only reviewed Case/Milestone coverage targets that require Rev2; unrelated users of Rev1 not marked at risk. |
| AT24 | Drag a proposed Revision PI5 → PI6 | Draft allocation updated and audited; no Jira/SysML mutation. |
| AT25 | Attempt to drag delivered Revision | Rejected; immutable historical manifest untouched. |
| AT26 | Move dependent Revision earlier than prerequisite | Plan cannot be committed; dependency warning shown. |
| AT27 | Demand March 15, feasibility April 1 | `At Risk`, controlling Case/Milestone shown. |
| AT28 | Missing feasibility or no reviewed required Revision | `Unknown`; never shows green “on time” without basis. |
| AT29 | Gross 12, reserve 3 team-weeks | Available 9; refreshes capacity comparison, no fabricated calendar slip. |
| AT30 | Switch Product Increment → Calendar → Product Increment | Same plan IDs/allocations; selection/filter retained. |
| AT31 | Calendar shows dated demo Build milestone between Product Increments | Correct date and Build qualification; Product Increment sequence unaffected. |

## 13.3 Delivery, source boundaries and security tests

| ID | Given / action | Expected result |
|---|---|---|
| AT32 | Epic reports 100% Story points but test not attested | Revision not Tested/Delivered; Product Increment gate fails. |
| AT33 | One included ScopeItem untested | Product Increment approval fails with exact ScopeItem and missing evidence. |
| AT34 | Product Increment contains unresolved blocking Bug | Product Increment approval fails unless formally approved technical exception supported by policy. |
| AT35 | Approve Product Increment PI5 with complete tests/manifests | PI5 state/manifest/history locked; exact Build refs retained. |
| AT36 | Demo Build based on PI4 includes preview Rev2 | PI4 manifest unchanged; Rev2 not automatically green. |
| AT37 | Post-Product Increment defect discovered in PI5 | PI5 historical approval unchanged; known-issue overlay; patch PI5.1 can fix without Rev3. |
| AT38 | Manual Jira status entered without source date | Validation requests provenance; UI never implies live Jira sync. |
| AT39 | Workspace switched from Demo to company DB | Queries/exports remain isolated; no mixed data. |
| AT40 | Viewer tries to mutate a draft | Denied in role layer (if local auth enabled). |
| AT41 | Generate draft export | Timestamp, author, source-as-of and Draft watermark present. |
| AT42 | Generate approved export | Identifies approved PlanVersion and exact scope/date assumptions. |
| AT43 | External link unavailable | No data deleted; UI shows unresolved/stale reference and repair action. |
| AT44 | Two clients edit same Case version | Stale edit gets 409; audit/canonical data preserved. |
| AT45 | Need merge repeats due to retry | Idempotent; no duplicate links or aliases. |
| AT46 | Restore backup to isolated new DB | Schema, audit history and snapshots reproduce; no impact on working DB. |

## 13.4 Automated quality and operational gates

Before any live planning use:

1. **Typecheck and lint** pass; no `any` in core domain without explicit documented exception.
2. **Migrations** apply cleanly to empty Demo DB and upgrade supported prior schema without erasing historical records.
3. **Unit tests** cover all state machines, dates and maturity calculations.
4. **Integration tests** use a real local PostgreSQL instance for FKs, uniqueness, transaction/merge and plan approval behavior.
5. **E2E tests** cover the meeting demo scenario (Section 12), keyboard alternatives, category collapse, multi-select/highlights and export.
6. **Security checks:** no secrets in repo/export, localhost binding, workspace separation, approved backup path and access review.
7. **Source-boundary checks:** no outside-system writes from a roadmap drag or a candidate review; no unverified import promoted as real model/Jira truth.
8. **Product Increment confidence:** untested scope and blocking defects cannot silently produce a green Delivered marker.

## 13.5 Pilot Definition of Done

V0 is Done when the Head of Product can, unaided and without editing raw database tables, open a populated Case, examine Need priority per milestone, trace it to a shared accepted Need with typed SysML reference, see Behavior+Adapter coverage and persistent sub-capabilities, create a new revision scope, export the Epic brief, record a manually created Jira Epic key, schedule that revision in a proposed Product Increment, review capacity/date risk, change Product Increment placement, see impacted Cases, publish the approved plan, and reopen the app with all state and audit history intact. All acceptance scenarios applying to that flow pass and no external directorate has been forced into Toadmap for its normal work.

---

# 14. Phased implementation plan for coding agents

This is a **dependency order**, not a promise of completion in fixed elapsed time. Validate the actual codebase, tooling and company approvals before estimating each phase. Keep the meeting-ready Product Increment in view and avoid beginning with automatic API integrations.

| Phase | Deliverables | Exit / gate |
|---|---|---|
| **0 — Repo and decisions** | Confirm company repo, tool/agent approval, Docker, local work data policy; create source conflict log, architecture ADRs, synthetic fixture/CI | Safe local development, no unanswered P0 blocker hidden |
| **1 — Domain foundation** | Case types/stages, shared Need/CaseNeed, milestone overrides, taxonomy, SubCapabilities, Revisions/ScopeItems, unique Epic link and dependency DAG | AT01–AT17 + DB migration tests |
| **2 — Product Increment canvas** | Product Increment ordinal model, markers/carry lanes, per-item maturity, collapse, selection-only edges, Case swimlanes | AT18–AT25; working meeting canvas |
| **3 — Planning dates/capacity** | Capacity periods, team-week reserve, demand-by vs feasible/forecast, Calendar View, date risk, move proposal | AT26–AT31; dual-view invariants |
| **4 — Manual handoffs** | Candidate→Systems PR review, typed SysML IDs; Epic brief + manually linked Jira key; read-only source observations | AT08–AT09, AT15–AT16, AT38–AT45 |
| **5 — Delivery/evidence references** | Demo Build, bug/test refs, scope-item test attestation, Product Increment gate and locked manifest, exports | AT32–AT37, AT41–AT42 |
| **6 — Hardening / meeting rehearsal** | Demo/real DB isolation, backup restore, local roles, accessibility, snapshots, meeting walkthrough | AT39–AT46; pilot Definition of Done |

## 14.1 Agent work packages

- **Domain agent:** typed entities, enums, service invariants, merge logic, effective coverage, dependency DAG, audited Product Increment moves.
- **Database agent:** Drizzle schema/migrations, constraints, seed and backup/restore; coordinate breaking schema changes with Domain agent.
- **UI agent:** Product Increment and Calendar projections, SVG canvas, category collapse, relation selection, Case/milestone drawers and keyboard flow.
- **Process/integration agent:** Manual intake, source provenance, SysML PR references, Epic brief and manual Jira status reference, review queue.
- **Delivery agent:** Capacity planning, Product Increment-readiness engine, Build/Bug/Evidence refs, immutable manifest and export/snapshot pipeline.
- **QA agent:** Synthetic fixture, acceptance scenario suite, UX accessibility and security/data-isolation checks.

Use one integration owner to resolve naming/schema conflicts. **No agent may independently change cardinality from shared Need M:N or violate the Epic one-to-one invariant.**

## 14.2 Suggested first backlog tickets

| Ticket | Acceptance objective |
|---|---|
| TOAD-001 | Repo readme, source precedence, synthetic-only bootstrap and Docker/DB migrations |
| TOAD-002 | Shared CaseNeed and Need merge/alias transaction |
| TOAD-003 | Case type/stage/owner and milestone overrides |
| TOAD-004 | Behavior/Adapter taxonomy, categories and SubCapabilities |
| TOAD-005 | Capability Revision/ScopeItems, one unique Epic, dependency DAG |
| TOAD-006 | Product Increment/PlanVersion model, carry-forward effective support projection |
| TOAD-007 | SVG Product Increment View, collapse/select/highlight, accessible move |
| TOAD-008 | Calendar View and demand-versus-feasible risk engine |
| TOAD-009 | Engineering team-week capacity and reserve summaries |
| TOAD-010 | Candidate Need review, manual SysML PR/link acceptance |
| TOAD-011 | Epic brief, manual Jira key/progress reference, source freshness |
| TOAD-012 | Demo Build/Bug/Verification references and ship gate |
| TOAD-013 | Published snapshots, PDF/HTML export, approved-vs-draft labelling |
| TOAD-014 | Workspace isolation, local auth seam, backup/restore and E2E regression |

These are *Toadmap project tasks*, not Anura Capability Revision Epics. Do not use this list to create Anura Jira Epics without Product approval.

## 14.3 Meeting rehearsal script

1. Open a synthetic Customer Case in Program stage and an upcoming dated Demo milestone. Show its Needs: Must, Should, Stretch and one greyed-out Cut.
2. Open a shared Need also used by an Opportunity; demonstrate independent CaseNeed priority and accepted SysML reference.
3. Navigate to a Behavior and its companion Adapter and expand their persistent SubCapabilities.
4. Select a proposed Revision marker and show Epic key, model reference, scope items and maturity. Show no Story-level ticket list.
5. Change engineering reserve from 3 to 4 team-weeks in a draft plan; explain resulting capacity warning without claiming an automatic date slip.
6. Drag proposed Revision from PI5 to PI6 and highlight exactly the dependent Cases/Milestones. Switch to Calendar View to show the date risk.
7. Open a Demo Build derived from PI4 with preview work. Show that PI4's delivered history remains locked.
8. Generate an Epic brief and a read-only dated Draft snapshot. Approve the plan with named Product+Engineering decision records, publish the approved snapshot, and reopen to verify persistence.

---

# 15. Open decisions, risks and change control

A **standalone specification is not permission to invent organizational policy**. The items below require decision or actual-environment inspection. Agents should implement safe null/unknown state where possible rather than silently hard-coding answers.

| Priority | Open decision / blocker | Owner | Safe V0 behavior until resolved |
|---|---|---|---|
| P0 | Company-owned repo, coding agent/tool authorization, real data classification/local work policy | Engineering / IT / Security | Synthetic Demo only; do not load protected data |
| P0 | Actual existing repo, `AGENTS.md`, Data Schema/Workflow/ZIP handoff reconciliation | Engineering/Product | Create conflict report; do not overwrite unseen implementation |
| P0 | Docker availability/license under company policy | IT | Use approved company-provided Postgres runtime; no unauthorized install |
| P0 | Canonical SysML v2 stakeholder Need construct, unique ID, merge/alias convention and Git PR response | Systems + Product | Typed manual refs; `model_linked` only with Systems confirmation |
| P0 | Technical authority for “Tested” scope item and ship gate / defect waiver | Systems + Engineering | Block Delivered without documented approval/evidence |
| P1 | Local account login required now versus roles reserved for later | Product + IT | Implement role seam; do not use insecure bypass on network interface |
| P1 | Planning period/capacity granularity and engineering forecast signoff | Product + Engineering | Manual periods, no automated feasible date without source |
| P1 | Customer money definitions (contract amount, Pwin, milestone values); internal cost/investment fields | BD + Finance | Optional fields, no aggregate financial ranking |
| P1 | Boundary between routine reserve and modeled Tech Debt Cases | Engineering + Product | Require explicit “in reserve / explicit Case” classification; prevent double count |
| P1 | Whether Tech Debt Needs require formal SysML acceptance | Systems + Product | Allow candidate linked to internal Case; don't claim accepted model truth |
| P1 | Behavior/Adapter exception policy and compatibility metadata | Product + Systems | Warning with reviewer rationale, never auto-create fictitious adapter |
| P1 | Model-scope package/element conventions for Epic briefs | Systems | Store bounded typed refs and commit as manually entered data |
| P1 | Which system owns formal approved Product Increment manifest and deployment configuration records | Engineering + Programs | Typed external references, immutable local approval snapshot |
| P2 | Exact role assignment for intake PO/engineering PO | Head of Product | Roles configurable; people not embedded in schema |
| P2 | Automated Notion/Jira/SysML/test integrations | Product / Engineering / Systems | Deferred; adapters remain manual |
| P2 | Multi-user AWS hosting, corporate SSO, detailed role access | IT / Product | Local isolated DBs, service-layer role seam |
| P2 | Automated dependency resource leveling and financial scenario prioritization | Product + Engineering | Manual qualitative review and simple capacity warning |

## 15.1 Risks and mitigations

- **Requirements-source confusion:** Candidate is mistaken for canonical model Need. Mitigation: explicit acceptance state, model ID, Git commit/PR and source badge.
- **False engineering readiness:** Jira says Epic done but a ScopeItem has not passed tests. Mitigation: independent maturity/test gate with evidence refs.
- **Inaccurate schedule confidence:** Variable Product Increments plotted as fixed time or date calculated from story points. Mitigation: ordinal view + explicit feasibility date provenance; unknown status when necessary.
- **Duplicated demand:** Shared Need stored separately for each customer and merged text loses history. Mitigation: `CaseNeed` relationship, alias retention, reviewed merge.
- **Exploding capability catalog:** Every platform-Behavior combination becomes its own Capability. Mitigation: Behavior/Adapter split and stable SubCapabilities.
- **Bloated Epics:** One Revision tries to represent disjoint outcomes. Mitigation: coherent revision-scope review and Capability split before approval.
- **Historical truth corruption:** Demo preview Build presented as delivered capability, or post-Product Increment Bug rewrites old PI5 baseline. Mitigation: immutable Product Increment manifest and separate defect overlay.
- **IP/controlled data leakage:** local company information put into unauthorized personal repo/cloud tool. Mitigation: Primordial-owned repo/company device, synthetic fixture, security approval and proven backup/restore.
- **Product gatekeeping:** only Product sees approved roadmap and colleagues act on an old plan. Mitigation: timestamped approved snapshots, documented approvals and dissemination via existing company channels.

## 15.2 Change-control procedure

When future stakeholders change a decision, write an ADR/change log entry with `decision_id`, previous rule, new rule, reason, owner, date, affected entities, migration and acceptance-test impact. Update the master Markdown and regenerate PDF from it. Coding agents must not implement a feature request that contradicts this document without an explicit revision to the relevant decision and tests.

### Change record: CANVAS-2026-11-24

- **Owner/date:** user direction, 24 November 2026.
- **Previous:** fixed equal-width Product Increment columns, deferred Case priority, older customer/IRAD group labels.
- **New:** free canvas with category rules, movable Product Increment guides, side palette, separate Roadmap/Need map regions, Case containers and within-section priority ordering; five Need map sections as specified in 7.7.
- **Reason:** align planning interactions with the user's AAce-style canvas workflow.
- **Affected entities:** Product Increment guide position, revision allocation, Case rank/introduction, CaseNeed tile position, milestone due date, Need trace graph.
- **Migration:** existing guideX, rank, introduced, positionOn and parent-Need fields remain compatible; legacy IRAD maps to Strategic initiatives. No destructive data migration.
- **Acceptance impact:** extend AT18–AT31 with live guide/revision alignment, independent revision drag, downstream container highlighting, Case reprioritization, horizontal tile dragging and distant milestone extent checks. Equal-width spacing is an initial default, not a fixed invariant.

### Change record: CALENDAR-FOCUS-2026-11-24 (supersedes conflicting earlier canvas decisions)

- **Owner/date:** subsequent user direction, 24 November 2026.
- **Previous:** Product Increment/Calendar switch, scroll-to-pan, visible maturity words with v-number markers, Build authoring/canvas lane, flat related-record lists, highlight-only revision selection.
- **New:** one calendar canvas, scroll-to-zoom/background-drag-to-pan, color/r-number revision markers, Builds archived, grouped capability inspector and revision-specific Case filtering with highlighted matching Need tiles.
- **Affected components:** canvas navigation/rendering, revision demand projection, record palette/search/editor, capability inspector. Core maturity/evidence guards remain applicable.
- **Migration:** none. Keep persisted records, Product Increment allocations, maturity values and historical Build references. Legacy guideX values remain stored but are not used by the calendar UI.
- **Acceptance impact:** AT30 dual-view switching is retired; AT31/AT36 remain historical Build-data invariants, not active Build-authoring UI requirements. Extend AT23 to assert unrelated Cases are hidden without highlighting unrelated uses of a shared canonical Need; verify reset, scroll zoom, grouped inspector and absence of active Build/Product Increment-view controls. Full Case ordering is available after clearing revision focus.

---

### Change record: CATEGORY-ASSIGNMENT-2026-11-24

- **Owner/date:** user direction, 24 November 2026.
- **New:** eight ordered Roadmap categories; reciprocal same-Case milestone/Need assignment during creation.
- **Affected entities:** category display names/order, Need, CaseNeed, Milestone, MilestoneNeed.
- **Migration:** idempotent category upgrade for browser and database workspaces; preserve category IDs, capabilities and historical manifests/snapshots. No schema deletion.
- **Acceptance impact:** test both creation paths, multiple selections, inheritance, Case-change reset, atomic rollback on an invalid cross-Case selection, reload/restart persistence and idempotent category migration.

# 16. Coding-agent kickoff: exact starting instructions

1. **Read this entire specification.** Treat it as product behavior and source-of-truth boundaries; it does not override security approval or existing repo's tool-specific safety instructions.
2. Inspect the actual repository layout, `AGENTS.md`, existing migrations/tests, package manager, code style and available tools. Create a short **conformance report** comparing implementation to the invariants in Sections 2, 5, 6, 10 and 13.
3. Open the **Open Decisions** register. Do not make silent guesses about real company finances, customer data permissions, SysML accepted-ID scheme or Product Increment test authorities.
4. Implement **synthetic Demo workspace** and database migrations first. Test shared Need/CaseNeed cardinality and Revision↔Epic uniqueness before UI.
5. Implement the ordered Product Increment View and case/Need interactions; produce a working vertical slice that can run the meeting script with no external services.
6. Add capacity, date-risk and Calendar View against the same data; verify `unknown` and overdue warning semantics.
7. Implement manual source reference and approval flows. Do not auto-write Jira, SysML Git or Notion for V0.
8. Implement strict tested-before-ship reference checks, locked Product Increment manifests and versioned exports.
9. Run all relevant acceptance tests; check real rendered canvas and PDF/HTML export. Document missing features or unverified conditions in the handoff rather than claiming done.
10. Keep every merge reversible through backups/migrations and avoid contaminating the approved company workspace with synthetic fixture or test secrets.

**Codex first prompt, ready to copy:**

> Implement Toadmap V0 using the included `TOADMAP_MASTER_SPEC.md` as the authoritative product/design baseline. Before coding, inspect this repo, identify any conflicting existing schema/workflows, produce an ADR/conformance report, and set up a synthetic Demo workspace. Preserve shared accepted Needs (`CaseNeed` M:N), CaseNeed-level priority with milestone overrides, Behavior/Adapter Capability taxonomy and persistent SubCapabilities, exact 1:1 CapabilityRevision/Jira Epic identity, one proposed Product Increment allocation per revision in a plan, per-item maturity, revision markers/carry-forward lines, Product Increment and Calendar views over identical records, demand-by versus engineering-feasible dates, and read-only/manual external handoffs. Prioritize the live planning-meeting acceptance scenario, enforce Product Increment test gates and immutable history, and do not create real integrations, source writes or company-data imports without authorization. Work in small tested vertical slices, report open decisions, and never invent missing external facts.

---

# Appendix A. Glossary

| Term | Precise meaning in Toadmap |
|---|---|
| Case | Persistent customer or internal demand/investment container; Customer has opportunity/program/deployment stage |
| Candidate Need | Product-authored stakeholder Need proposal, not yet accepted into SysML |
| Accepted Need | Canonical SysML-backed stakeholder need, shareable across Cases |
| CaseNeed | Contextual use of a Need in one Case, with priority, disposition and requested conditions |
| MilestoneNeed | Allocation of one CaseNeed to a dated milestone, with optional overrides |
| Capability | Persistent reusable product ability, classified Behavior or Adapter, grouped by Category |
| SubCapability | Persistent fine-grained product behavior/compatibility, scoped by revisions |
| Capability Revision | Coherent introduced/changed scope within one Capability; 1:1 with Jira Epic after handoff |
| Revision Scope Item | Add/improve/retire change affecting one SubCapability with acceptance/test intent |
| Product Increment | Product+Engineering-approved baseline of complete capability revisions and fixes |
| Build | Immutable engineering artifact/configuration from source and CI; may be demo-only |
| Deployment | Specific fielded/licensed installation of a build/configuration |
| Evidence | External executed test record/artifact bound to requirement, model, build and configuration |
| Demand-by | Customer/internal milestone date that pulls Product Increment planning |
| Feasible-on | Engineering-backed date estimate that pushes Product Increment planning |
| PlanVersion | Draft or approved snapshot of Product Increment allocations/capacity assumptions |
| SourceRef | Typed link to an external authoritative record, including provenance/as-of |

# Appendix B. Source documents and precedence

This master incorporates the following **available** material:

1. **Toadmap Product Roadmap Design Specification v0.1, 14 November 2026** (29-page design): authoritative starting context for four-domain architecture, Need/SysML/Revision links, verification evidence, builds/Product Increments/bugs, user interaction, process and implementation proposal.
2. **Toadmap Updated Product Roadmap Overview & Coding-Agent Handoff v0.2, 20 November 2026** (11 pages): newer decisions for shared Needs, Case types, CaseNeed priority, Behavior/Adapter split, SubCapabilities, per-item maturity, Product Increment/date/capacity rules, manual local V0, the selected stack and 18 acceptance cases.
3. **User-provided 20 November photographs**, including a product-process swimlane and summary of changes; these support the newer decisions above but do not constitute full read access to referenced Data Schema/Operating Workflow/ZIP artifacts.
4. **Subsequent user instructions through 21 November 2026** confirming that the document must stand alone for Codex, rather than requiring reconciliation of two competing handoffs.

This document is the **reconciled product-design baseline**. An actual company repository, modeler/API capabilities, internal policies and unseen workflow/schema files must still be assessed against it before implementation. If they conflict with a decision stated here, record an explicit issue and seek product/technical ownership rather than silently assuming the source is wrong.

# Appendix C. Suggested technical references (validate against actual tools)

- OMG SysML v2 specifications and systems modeling API: <https://www.omg.org/sysml/SysML-2.htm>
- Reference Systems Modeling API/Services: <https://github.com/Systems-Modeling/SysML-v2-API-Services>
- SysML v2 API cookbook: <https://github.com/Systems-Modeling/SysML-v2-API-Cookbook>
- Jira issue/project/version model: <https://support.atlassian.com/jira-software-cloud/>
- PostgreSQL official documentation: <https://www.postgresql.org/docs/>
- Fastify official documentation: <https://fastify.dev/docs/latest/>
- Drizzle ORM official documentation: <https://orm.drizzle.team/docs/overview>

These are orientation references, not validated contracts for Primordial's chosen vendor instances. V0 must work without fetching them at runtime.

---

**End of authoritative Toadmap Master Specification v0.3.**
