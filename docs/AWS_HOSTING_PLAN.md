# AWS hosting and migration plan

Status: **design/runbook only**. No AWS resources, credentials, domains, IaC stack or hosted deployment have been created. This plan is a proposed fit for the current single-workspace application, based on the repository and official AWS documentation checked on 2026-11-27. Account, region, access policy, data classification and budget must be chosen for the eventual deployment.

## Recommended initial architecture

```mermaid
flowchart LR
  Staff[Authorized stakeholders] --> Access[Corporate network / access path]
  Access --> ALB[HTTPS Application Load Balancer + identity provider]
  ALB --> ECS[ECS Fargate application task in private subnet]
  ECS --> RDS[(RDS PostgreSQL in private subnets)]
  ECR[ECR image pinned by digest] --> ECS
  Secrets[Secrets Manager] --> ECS
  ECS --> Logs[CloudWatch logs / alarms]
  RDS --> Backup[Automated backups / recovery]
```

Use the existing stateless Node/React application image on ECS Fargate, with PostgreSQL moved to RDS. Start with one application task and one workspace/database. Use an internal ALB behind the organization's approved network access unless external access is an explicit requirement. An internet-facing ALB would require an approved identity/access design; application and database tasks still remain private. Fargate supports Application Load Balancers for HTTP/HTTPS routing. [AWS ECS load balancing](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-load-balancing.html).

Proposed resources: VPC/subnets/security groups, ECR, ECS cluster/service/task definition, ALB/target group/HTTPS listener, ACM certificate and DNS, RDS PostgreSQL, Secrets Manager secret, restricted task/deployment roles, CloudWatch logs/alarms and backup policy. Choose NAT versus VPC endpoints based on required egress; container pulls, logging, secrets and identity flows need an explicit network path. Do not treat the laptop's Compose file as an AWS deployment manifest.

Keep one workspace per isolated deployment/database initially. Persisted product branding travels with the database. Multiple products inside one shared deployment would require a tenant identity and authorization model that does not currently exist.

## Phase 0 — decisions and acceptance targets

Record the target AWS account/region, organization-approved IaC tool, environment names, product identity, DNS name, identity provider, stakeholder roles, allowed network entry points, data policy, recovery point/time objectives, availability and budget. Treat region/service suitability for any restricted data as a separate organization decision, not something this prototype establishes. Decide who approves production Product Increments and owns backups/on-call.

Define staging and production as separate resources. Estimate costs from actual region and capacity choices; include ALB, RDS/storage/backups, Fargate, NAT/endpoints and logs. No hard-coded price estimate is included here.

## Phase 1 — application work before hosted access

The local provisioning path is implemented, but the following hosting requirements remain work:

1. **Authentication and authorization:** integrate the corporate IdP and enforce application roles for read, intake submission, Product edits, Product Increment approval and administration. ALB can authenticate browser traffic through OIDC or Cognito on HTTPS listeners, but authentication alone does not implement those roles. Verify signed identity claims and the expected ALB signer; never trust client-supplied identity headers. Restrict app ingress to the ALB security group. [AWS ALB authentication](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/listener-authenticate-users.html).
2. **Actor-aware audit:** add authenticated actor identity and request identifiers. Current audit history contains before/after records and named attestations, not verified actors. Preserve existing audit/migration records.
3. **Proxy/origin/session handling:** test through the real TLS proxy. Current write routes compare Origin host to the request Host and are a local guard, not a complete CSRF/auth boundary. Add a validated public-origin configuration, explicit trusted-proxy rules and session/CSRF controls appropriate to the chosen IdP. Do not globally trust forwarded headers or remove origin checks to make the proxy work.
4. **Database TLS and roles:** implement/test verified RDS TLS with the current AWS CA bundle; do not use `rejectUnauthorized: false`. Separate runtime DML privileges from migration DDL ownership. Current startup executes schema setup/migrations as the connecting user, so it cannot simply switch to a least-privilege runtime role without refactoring. [AWS RDS PostgreSQL TLS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.SSL.html).
5. **Migration Product Increment job:** extract schema/bootstrap into an explicit, lock-protected one-off task and ensure application tasks only start on a compatible schema. Retain transactionality, migration archives and idempotency. Use empty bootstrap only for a brand-new product database; never run seed against restored data. Do not grant every web task permission to alter schema.
6. **Operational hardening:** immutable image builds/digests, container/dependency scanning, a suitable production runtime image, graceful shutdown, readiness/liveness behavior, bounded DB pools/timeouts, structured request logs with sensitive content redacted, request limits/rate control and monitoring. Current `/api/health` queries PostgreSQL; configure a health-check grace period and private health access deliberately.
7. **Concurrent users and recovery:** exercise stale-version 409 handling, failed/retried Intake submissions and permissions with two actual browser sessions against PostgreSQL. Consider durable intake idempotency receipts before broad rollout. One workspace version lock serializes writes; load-test before scaling tasks or using autoscaling.

Acceptance: unauthenticated users cannot read/write; each role passes positive and negative API tests; actor audit is attributable; proxy requests work without bypasses; verified DB TLS and least-privilege roles work; failed migrations do not partially commit; no demo records appear in fresh production.

## Phase 2 — staging infrastructure

Implement reviewed IaC in a future `infra/` directory, not manual click-only production configuration. Use short-lived deployment identity (for example GitHub OIDC with a narrowly scoped AWS role), not long-lived AWS keys in the public repository. Keep account-specific IaC state and secrets private.

Build and push the application image to ECR tagged by commit and deploy by digest. ECS gets the connection secret from Secrets Manager; task execution and application roles should grant only required access. Environment-injected secrets are read when a task starts; rotation requires new tasks/deployment unless a different runtime retrieval design is implemented. Do not log connection strings. [AWS ECS secrets injection](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html).

Provision encrypted RDS storage, restrict port 5432 to the application's security group (and a temporary controlled migration path), enable deletion protection and define retention/maintenance. Select Multi-AZ based on agreed availability needs. Enable automated backups and prove a restore into a separate instance; RDS point-in-time recovery creates a new instance rather than rewinding the existing instance in place. [AWS RDS recovery](https://docs.aws.amazon.com/AmazonRDS/latest/gettingstartedguide/managing-backup-restore.html).

Staging validation must include the documented feature flows, a fresh empty database, a restored private snapshot, restart/redeployment, concurrent writes, snapshot/evidence/Product Increment locks, backup recovery and role isolation. Browser localStorage preferences do not migrate to the hosted origin, but business data and persisted workspace identity do.

## Phase 3 — migrate local PostgreSQL to RDS

Prefer an explicit maintenance window for this small single-workspace pilot. Do not attempt dual writing or automatic bidirectional synchronization. Preserve the laptop workspace as the pre-cutover recovery source.

1. Rehearse with a private staging copy. Choose a compatible PostgreSQL engine/tool version (local is PostgreSQL 16) and test every schema object, FK, trigger and extension assumption on RDS. Pin the application commit used for the rehearsal.
2. Stop local editing; obtain a final `npm run workspace -- backup --id <product-id>` dump. Record a checksum, row counts, current workspace version and source commit in a private cutover log. Transfer the dump through an approved encrypted private path, never GitHub.
3. Create the target database/roles before starting the web service. If importing, do not first initialize a new application workspace in that database. Run `pg_restore` from a controlled migration task/host that can reach the private RDS endpoint; use `--no-owner --no-privileges` and explicitly assign ownership/permissions to the planned roles. The custom-format `pg_dump`/`pg_restore` path is supported for RDS imports. [AWS PostgreSQL import guide](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Procedural.Importing.html).
4. Validate restore success in a transaction/rehearsal appropriate to dump size. Compare all business records, workspace name/mode/version, audit counts, migration archives and manifests. Check constraints and reference integrity, and confirm no extra seed/demo records were inserted. Retain the original private dump.
5. Execute the reviewed migration job for the deployed commit, then start the app with the target connection secret and expected persisted product identity. Accept bootstrap `empty` only for an already-empty/product-mode database; do not relabel a demo database to bypass identity checks.
6. Test login, read permissions, Intake, Product review, capability/scope links, revision movement/H0 confirmation, alerts and Product Increment summary. Verify audit actors and backup monitoring. Route users to the hosted URL only after these checks.
7. Declare AWS authoritative and keep the old laptop instance stopped/read-only operationally. Local development should use synthetic or separately approved test data, not another writable copy of production.

For a migration operator, a connection should explicitly verify the RDS server identity and certificate chain. The exact secret-injection/CA paths depend on the approved runner; configure `PGHOST`, `PGDATABASE`, `PGUSER`, `PGSSLMODE=verify-full`, `PGSSLROOTCERT` and a securely supplied password there. Do not put the password on a recorded command line or commit a connection file.

## Rollback and recovery

Before hosted writes begin, a failed cutover can leave the hosted service disabled and resume the unchanged local instance after verifying the failure did not affect it. After hosted writes begin, simply reverting to the old laptop backup loses those writes: stop edits, preserve the hosted state, and execute a reviewed forward fix or restore/reconciliation plan. Do not casually switch between two writable databases.

Application rollback to an older image is safe only if its schema/data contract remains compatible. Take pre-migration snapshots; use expand/contract migrations for later changes. Practice restoring RDS backups to a new instance and switching the secret/endpoint under controlled downtime. Define alert ownership and a schedule for recovery exercises before production use.

## Deliverables for the next agent

- Confirmed deployment decisions and role matrix.
- Application changes and tests for the Phase 1 gaps.
- Reviewed IaC, environment separation and protected deployment workflow.
- Staging test evidence and database restore rehearsal.
- Exact cutover/rollback checklist with private metadata handled outside git.
- Monitoring, backup/recovery and secret-rotation runbooks.

This document is the plan; passing local tests or having a Docker image does not mean those AWS deliverables are complete.
