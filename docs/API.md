# Current API

Product terminology: **Product Increment** is the current name for the former release concept. The API/storage kind and reference key remain `release`, and the stored `Released` status/maturity displays as **Delivered**. Existing IDs, custom titles/notes, audit history and manifests are preserved. Conventional titles such as `R4` are upgraded to `PI4`; capability revisions retain r1/r2 labels. Technical catalogs below retain the wire names for compatibility.

Fastify and the frontend share localhost:4178. These routes are for the local single-workspace pilot; there is no production authentication or role enforcement. Writes reject a mismatched Origin when supplied. This is not a substitute for authentication. Host binding defaults to loopback outside Docker; Compose publishes only loopback.

## Routes

| Route | Result |
|---|---|
| `GET /` | Prebuilt server-mode application HTML |
| `GET /api/health` | Database query succeeds → `{ "ok": true }` |
| `GET /api/state` | Current `{ schemaVersion, version, workspace, items, events }`; latest 200 audit summaries |
| `POST /api/command` | Validated full-record save plus optional relationship/reorder instructions |
| `POST /api/intake` | Atomic manual questionnaire submission to Queue |

The current body limit is 150,000 bytes. There is no delete endpoint, bulk import route, provenance registry, source connector API or authentication endpoint.

Server states include persisted `workspace: {name, description, mode}`. This is bootstrap metadata, not an editable planning record or a client-supplied command option. Current mode values are `demo` and `empty`; `empty` denotes non-demo initialization even after real records are added. There is no workspace rename endpoint.

## Ordinary command

Fetch state first and use its actual version. IDs below are examples; do not assume them in another workspace.

```json
{
  "version": 123,
  "item": {
    "id": "case-example",
    "kind": "case",
    "title": "Customer evaluation",
    "notes": "Candidate evaluation for Product review.",
    "data": {
      "placement": "Queue",
      "group": "Opportunity",
      "owner": "Example stakeholder",
      "poc": "stakeholder@example.test"
    }
  }
}
```

`item` replaces the complete record; it is not a partial patch. Preserve fields you are not changing. Never include a `manifest` in an ordinary authored item. Additional command options are:

- `confirmHorizon0: true`: acknowledgment of a change affecting active development. The UI requests this from the user; integrations must not silently bypass it.
- `beforeCase: "other-case-id"` or `null`: reorder an existing Case within its current section; null puts it last. Omit when not reordering.
- `needs: [{ "id": "need-id", "milestone": "milestone-id-or-empty" }]`: Case or milestone membership editing. This is the **complete selected set**, not a list to append. Omitting a Case member moves it to queued intake and clears its milestone; omitting a milestone member clears only its milestone allocation. Case commands can claim Needs from queued Cases; otherwise reassign from the Need editor. For milestone commands, all selected Needs must already belong to that milestone's Case.

Success returns the next State. Stale versions return 409; domain/input errors return 422 with `{ "error": "..." }`. Requests failing Origin validation return 403. Read current state before retrying; no command should overwrite another user's version blindly.

## Manual Intake

The exact schema is `intakeSchema` in `src/intake.ts`. Submit exactly one of `case` or `caseId` and an array of zero to ten Needs. Existing-Case submissions require at least one Need. New Case IDs and all Need IDs must be unique and must not already exist.

```json
{
  "version": 123,
  "case": {
    "id": "case-intake-example",
    "introduced": "2026-11-27",
    "title": "Shared mission planning",
    "group": "Opportunity",
    "owner": "Example owner",
    "poc": "owner@example.test",
    "stakeholderTeam": "Mission engineering",
    "source": "",
    "problem": "Operators re-enter routes across tools.",
    "outcome": "The team works from one route plan.",
    "timing": "Consider for the next exercise."
  },
  "needs": [
    {
      "id": "need-intake-example",
      "title": "Share a route with the team",
      "notes": "All operators can see the same route revision.",
      "priority": "Should"
    }
  ]
}
```

`introduced` comes from the submitting browser's calendar date. The server records actual audit timestamps. The function, owner, POC, group, problem and outcome are required for a new questionnaire Case. `source` and `timing` accept empty strings. Groups are `Active Licenses`, `Program`, `Opportunity`, `Strategic initiative`, `Tech Debt`; functions are listed in `stakeholderTeams`. Need notes here are required acceptance/context text, at most 2,000 characters; priorities are Must/Should/Stretch.

The server builds Case notes from problem/outcome/timing, puts the Case in Queue and creates Needs with Candidate/Proposed defaults and that Case owner. It rejects arbitrary mappings, Product Increments, status overrides or extra payload keys. For an existing queued Case, replace `case` with `caseId`; its metadata is not edited. A Case promoted since the form opened will be rejected.

The entire submission validates before persistence. On failure, no Case/Need subset is saved. Successful submissions append audit entries labeled `Submitted through intake`. There is no durable idempotency receipt: a repeated already-created ID is rejected, and a lost response may require inspecting Queue before retrying. The frontend retains typed fields during a failed submission and refreshes the workspace version when possible; it does not persist drafts across navigation/reload.

## Future import integration

The JSON package, provenance and preview/commit contract in [Toadmap_Parser_Agent_Handoff.md](Toadmap_Parser_Agent_Handoff.md) is a separate proposal. Neither the manual Intake route nor a loop of ordinary command writes implements it. A future batch endpoint needs graph-wide validation, atomic commit, stable source identity, reviewable suggestions and re-import conflict handling.
