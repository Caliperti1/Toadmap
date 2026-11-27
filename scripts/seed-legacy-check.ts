import pg from 'pg';
import {readFile} from 'node:fs/promises';
import {legacySeed} from '../src/seed';
import {migrateNeeds} from '../src/migrate-needs';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try {
  await client.query('BEGIN');
  await client.query(await readFile('db/001_initial.sql','utf8'));
  if ((await client.query('SELECT * FROM workspace')).rowCount) throw new Error('Legacy fixture requires an empty disposable database');
  const legacy=legacySeed(), current=process.argv.includes('--current'), s=current?migrateNeeds(legacy):legacy;
  if(current) { s.schemaVersion=2;s.items=s.items.filter(r=>r.id!=='case-need-intake');delete s.items.find(r=>r.id==='candidate')!.data.case; }
  await client.query('INSERT INTO workspace(id,version,schema_version) VALUES(1,$1,$2)',[s.version,current?2:1]);
  for(const r of s.items) await client.query('INSERT INTO planning_record(id,kind,title,notes,data,manifest) VALUES($1,$2,$3,$4,$5,$6)',[r.id,r.kind,r.title,r.notes,r.data,r.manifest||null]);
  if(current) {
    await client.query("INSERT INTO workspace_migration(id,before_state) VALUES('independent-needs-v2',$1)",[legacy]);
    await client.query(await readFile('db/002_independent_needs.sql','utf8'));
  }
  await client.query('COMMIT');
  console.log('Loaded '+(current?'current v2':'legacy')+' workspace into disposable database for migration test.');
} finally {await client.end();}
