import { migrateProductIncrements } from '../src/migrate-product-increments';
/**
 * Fastify application and transactional PostgreSQL adapter. Startup upgrades,
 * single-record commands and manual Intake share domain validation. Every write
 * locks workspace row 1, checks the optimistic version, persists records/indexes/
 * audit atomically, and returns the next State. See docs/API.md and OPERATIONS.md.
 */
import {bootstrapWorkspace,demoWorkspace,emptyWorkspace,verifyWorkspaceIdentity,workspaceInfoSchema} from '../src/workspace';
import {applyIntake} from '../src/intake';
import Fastify from 'fastify';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql, eq, desc, inArray } from 'drizzle-orm';
import { readFile } from 'node:fs/promises';
import { audit, records, workspace } from './schema';
import { apply, by, refs, type Item, type State } from '../src/model';
import { seed } from '../src/seed';
import { adjustDemoReleases } from '../src/demo-releases';
import { migrateNeedOwnership } from '../src/migrate-need-ownership';
import { migrateNeeds } from '../src/migrate-needs';
import { migrateCategories } from '../src/categories';
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});
const db = drizzle(pool),
  server = Fastify({
    logger: true,
    bodyLimit: 150_000
  });
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
async function indexLinks(tx: Tx, r: Item) {
  await tx.execute(sql`DELETE FROM record_link WHERE source = ${r.id}`);
  for (const target of new Set(refs(r))) await tx.execute(sql`INSERT INTO record_link(source,target) VALUES (${r.id},${target})`);
}
await db.transaction(async tx => {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(741824)`);
  await tx.execute(sql.raw(await readFile('db/001_initial.sql', 'utf8')));
  await tx.execute(sql.raw(await readFile('db/004_workspace_identity.sql','utf8')));
  if ((await tx.select().from(workspace)).length) {
    await tx.execute(sql`SELECT id FROM workspace WHERE id=1 FOR UPDATE`);
    const before = await load(tx);
    verifyWorkspaceIdentity(before.workspace!,process.env);
    await tx.update(workspace).set({info:before.workspace}).where(eq(workspace.id,1));
    const upgraded = migrateCategories(migrateNeedOwnership(migrateNeeds(before)));
    const corrected = before.workspace?.mode==='demo' ? adjustDemoReleases(upgraded) : upgraded;
    const after = migrateProductIncrements(corrected);
    if (after !== corrected) await tx.execute(sql`INSERT INTO workspace_migration(id,before_state) VALUES ('product-increment-titles-v1',${JSON.stringify(corrected)}::jsonb) ON CONFLICT(id) DO NOTHING`);
    if (corrected !== upgraded) await tx.execute(sql`INSERT INTO workspace_migration(id,before_state) VALUES ('demo-r3-r4-2026-11-24',${JSON.stringify(upgraded)}::jsonb) ON CONFLICT(id) DO NOTHING`);
    if ((before.schemaVersion||1) < 2) await tx.execute(sql`INSERT INTO workspace_migration(id,before_state) VALUES ('independent-needs-v2',${JSON.stringify(before)}::jsonb) ON CONFLICT(id) DO NOTHING`);
    if ((before.schemaVersion||1) < 3) await tx.execute(sql`INSERT INTO workspace_migration(id,before_state) VALUES ('need-case-required-v3',${JSON.stringify(before)}::jsonb) ON CONFLICT(id) DO NOTHING`);
    if (after !== before) await persist(tx, before, after);
    // Finish deferred ownership/FK checks before refreshing table constraints and triggers.
    await tx.execute(sql`SET CONSTRAINTS ALL IMMEDIATE`);
    await tx.execute(sql.raw(await readFile('db/002_independent_needs.sql','utf8')));
    await tx.execute(sql.raw(await readFile('db/003_required_need_case.sql','utf8')));
    return;
  }
  const info=bootstrapWorkspace(process.env);
  const state = info.mode==='demo' ? {...seed(),workspace:info} : emptyWorkspace(info);
  await tx.insert(workspace).values({
    id: 1,
    version: state.version, schemaVersion:3, info
  });
  await tx.insert(records).values(state.items);
  for (const r of state.items) await indexLinks(tx, r);
  await tx.execute(sql.raw(await readFile('db/002_independent_needs.sql','utf8')));
    await tx.execute(sql.raw(await readFile('db/003_required_need_case.sql','utf8')));
});
async function load(tx: Tx): Promise<State> {
  const [w] = await tx.select().from(workspace);
  const items = await tx.select().from(records).orderBy(records.kind, records.title, records.id);
  const events = await tx.select({
    at: audit.at,
    action: audit.action,
    item: audit.item,
    title: audit.title
  }).from(audit).orderBy(desc(audit.seq)).limit(200);
  return {
    version: w.version, schemaVersion:w.schemaVersion,
    workspace:workspaceInfoSchema.parse(w.info ?? demoWorkspace),
    items: items.map(({
      manifest,
      ...row
    }) => manifest ? {
      ...row,
      manifest
    } : row) as Item[],
    events
  };
}
/** Persist one validated transition, including multi-record ownership/intake changes.
 * Audit timestamps can serialize differently after a database read; compare instants,
 * not raw timestamp strings. The caller owns the workspace lock and transaction. */
async function persist(tx: Tx, before: State, after: State) {
    for (const r of after.items) {
      const old = by(before, r.id);
      if (old === r) continue;
      await tx.insert(records).values(r).onConflictDoUpdate({
        target: records.id,
        set: {
          kind: r.kind,
          title: r.title,
          notes: r.notes,
          data: r.data,
          manifest: r.manifest ?? null
        }
      });
    }
    await tx.execute(sql`DELETE FROM record_link`);
    const removed = before.items.filter(r => !by(after,r.id)).map(r => r.id);
    if (removed.length) await tx.delete(records).where(inArray(records.id,removed));
    for (const r of after.items) await indexLinks(tx,r);
    const newEvents = after.events.slice(0, after.version - before.version).reverse();
    if(newEvents.length) await tx.insert(audit).values(newEvents.map(event => ({
      ...event, before: by(before, event.item) ?? null, after: by(after, event.item)
    })));
    await tx.update(workspace).set({
      version: after.version, schemaVersion:3
    }).where(eq(workspace.id, 1));
}
server.get('/api/health', async () => {
  await db.execute(sql`SELECT 1`);
  return {
    ok: true
  };
});
server.get('/api/state', () => db.transaction(load, {
  isolationLevel: 'repeatable read',
  accessMode: 'read only'
}));
server.post('/api/command', async (req, reply) => {
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return reply.code(403).send({
    error: 'Invalid origin.'
  });
  return db.transaction(async tx => {
    await tx.execute(sql`SELECT id FROM workspace WHERE id=1 FOR UPDATE`);
    const before = await load(tx);
    let after: State;
    try {
      after = apply(before, req.body);
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Invalid change';
      return reply.code(error.startsWith('Workspace changed') ? 409 : 422).send({
        error
      });
    }
    await persist(tx, before, after);
    return after;
  });
});
server.post('/api/intake', async (req,reply)=>{
  const origin=req.headers.origin;
  if(origin && new URL(origin).host!==req.headers.host) return reply.code(403).send({error:'Invalid origin.'});
  return db.transaction(async tx=>{
    await tx.execute(sql`SELECT id FROM workspace WHERE id=1 FOR UPDATE`);
    const before=await load(tx);let after:State;
    try {after=applyIntake(before,req.body);} catch(e) {
      const error=e instanceof Error?e.message:'Invalid intake submission';
      return reply.code(error.startsWith('Workspace changed')?409:422).send({error});
    }
    await persist(tx,before,after);return after;
  });
});
const html = await readFile('dist/index.html');
server.get('/', (_req, reply) => reply.type('text/html; charset=utf-8').send(html));
await server.listen({
  port: Number(process.env.PORT || 4178),
  host: process.env.HOST || '127.0.0.1'
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
  await server.close();
  await pool.end();
});
