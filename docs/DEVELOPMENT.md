# Development and testing

## Environment

- Node 22.12 or later; `.nvmrc` and CI use the Node 22 line. npm and the checked-in `package-lock.json` define dependency installation.
- Docker Engine/Desktop with Compose v2 for the database edition and integration tests.
- Chromium installed by Playwright for browser tests. On Linux CI use `npx playwright install --with-deps chromium`; on desktop `npx playwright install chromium` is normally sufficient.
- Git and optionally GitHub CLI for repository work. No live external connector credentials are needed.
- Commands use a POSIX shell. On Windows use WSL2 with Docker integration or an equivalent shell; do not translate destructive database commands casually.

For a clean product database rather than the demo, follow [WORK_LAPTOP_SETUP.md](WORK_LAPTOP_SETUP.md). Do not use the default `npm run local` command to manage a named product installation.

## Install and build

```sh
npm ci
npx playwright install chromium
npm run build
```

`npm run build` uses esbuild to inline JS and CSS into `dist/index.html` (server mode) and `dist/Toadmap-Demo.html` (standalone mode), also copying the latter to the project root. These are generated, not tracked. There is no Vite development server or hot reload.

To test UI changes quickly, rebuild then reload `npm run demo` at localhost:4179. To update the database-backed UI, rebuild its container with `docker compose up --build -d --wait`; an already running container does not read source changes from your host.

For running Fastify outside Docker: build first, provide `DATABASE_URL` to a separately reachable PostgreSQL database, and run `npm start`. `HOST` defaults to loopback; `PORT` defaults to 4178. Compose does **not** expose its database port to the host by default.

## Commands

| Command | Checks or effect |
|---|---|
| `npm run typecheck` | TypeScript across source, server and tests |
| `npm test` | Vitest domain, migration, layout/focus and intake tests |
| `npm run test:ui` | Rebuild and exercise generated UI in jsdom |
| `npm run test:browser` | Playwright against the generated standalone HTML; build first |
| `npm run check` | Typecheck → domain tests → build/UI smoke → browser tests |
| `npm run test:db` | Disposable legacy-schema migration, API/constraint checks and restart |
| `npm run test:db:current` | Same integration checks starting with a version-2 database |
| `npm run test:workspace` | Disposable empty database, branding, intake, restart and backup/restore on ports 4191/4192 |
| `npm run workspace -- --help` | Named product provisioning and lifecycle commands |
| `npm run local` | Build/start the normal Compose deployment on localhost:4178 |
| `npm run demo` | Serve the generated browser-storage demo on localhost:4179 |
| `npm run backup` | Private custom-format PostgreSQL dump under ignored `backups/` |

Run local database suites **serially**: both use host port 4189. They assign unique Compose project names and clean only the disposable volume with a trap. They do not touch the working `toadmap` volume. The separate workspace suite also uses isolated projects and cleans only those test volumes. Never copy that test cleanup command into normal workspace maintenance.

## Test map

- `domain.test.ts`, `planning.test.ts`: Product Increment gates, risk, capacity, hours and horizons.
- `assignments.test.ts`: Need identity, one-Case/one-milestone ownership, migration and metadata preservation.
- `scope-needs.test.ts`: scope-level requirements, parent revision implication and field validation.
- `canvas.test.ts`: coordinates, relationships, focus and drag previews without persistence.
- `queue.test.ts`, `alerts.test.ts`: queued demand exclusions, promotion and exact schedule-conflict pairs.
- `intake.test.ts`: new/existing queued Cases, candidate defaults, collision/invalid-input rejection and no partial state.
- `product-increments.test.ts`: conventional PI title migration, custom-name/history preservation and idempotency. Browser/database suites also verify backups and restart.
- `demo-*.test.ts`: narrow synthetic fixture enrichment/correction, preserving user edits.
- `meeting.spec.ts`: browser workflows, reload persistence, focus restoration, queues, timeline extension and stakeholder Intake.
- `scripts/ui-smoke.mjs`: broad smoke coverage against built HTML in jsdom.
- `scripts/check-api.mjs`: real Fastify/PostgreSQL concurrency, audit/restart, intake, FK/ownership and rollback checks; only run through the disposable harness unless deliberately targeting a test database.

## CI

`.github/workflows/ci.yml` runs on main pushes, pull requests and manual dispatch. It has read-only repository permissions and pins checkout/setup-node actions to commit IDs. The application job installs Node/dependencies/Chromium and runs `npm run check`. Two separate database jobs run legacy and v2 fixtures. They use separate runners, so their shared test port does not collide. A workspace job verifies the non-demo provisioning and private restore path, including browser branding against PostgreSQL.

## Common problems

| Symptom | Check |
|---|---|
| Demo cannot read HTML | Run `npm run build`; generated HTML is not in git |
| Source edit not visible at 4178 | Rebuild the Compose app, then reload the browser |
| Different records at 4178 and 4179 | Expected: PostgreSQL and browser localStorage are independent |
| “Workspace changed” | Reload current server state and retry; do not bypass the version check |
| Missing Chromium executable | Run `npx playwright install chromium` |
| Port 4178/4179 is occupied | Use `TOADMAP_PORT` / `TOADMAP_DEMO_PORT`; changing demo origin also changes its localStorage |
| Database unhealthy | Inspect `docker compose logs app db`; do not delete the volume to clear the error |
| Import says unknown data field | Compare `src/model.ts` field declarations and the current parser handoff; do not inject arbitrary source metadata into record data |

Use `rg` to locate behavior before editing. The same IDs often appear in fixtures, migrations and tests intentionally; renaming them can change migration detection. Avoid filenames differing only by case (notably UI `IntakePage.tsx` versus domain `intake.ts`) across macOS and Linux.
