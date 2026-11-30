// Only used by the disposable Compose test project.
import assert from 'node:assert/strict';
import pg from 'pg';
const base=process.env.TOADMAP_TEST_URL || 'http://127.0.0.1:4189';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});await client.connect();
const load=async()=>{const r=await fetch(base+'/api/state');assert.ok(r.ok);return r.json();};
let s=await load();const id='check-'+process.env.TOADMAP_CHECK_ID,title='Integration check '+process.env.TOADMAP_CHECK_ID;
const write=(version,item,options={})=>fetch(base+'/api/command',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version,item,...options})});
const save=async(item,options={})=>{const r=await write(s.version,item,options);assert.equal(r.status,200,await r.clone().text());s=await r.json();return s.items.find(n=>n.id===item.id);};
try {
  const renamed=await client.query("SELECT before_state FROM workspace_migration WHERE id='product-increment-titles-v1'");
  assert.equal(renamed.rowCount,1);
  assert.equal(renamed.rows[0].before_state.items.find(r=>r.id==='r4').title,'R4');
  for (const old of renamed.rows[0].before_state.items.filter(r=>r.kind==='release')) {
    const current=s.items.find(r=>r.id===old.id);
    assert.equal(current.title,'PI'+old.data.sequence);
    assert.equal(current.manifest,old.manifest);
  }
  assert.equal((await client.query("SELECT count(*)::int AS count FROM audit_event WHERE action='Renamed Product Increment'")).rows[0].count,4);
  assert.equal(s.schemaVersion,3);assert.ok(!s.items.some(r=>['caseNeed','scope'].includes(r.kind)));
  const correction=await client.query("SELECT before_state FROM workspace_migration WHERE id='demo-r3-r4-2026-11-24'");
  assert.equal(correction.rowCount,1);
  assert.equal(correction.rows[0].before_state.items.find(r=>r.id==='r4').data.status,'Released');
  assert.equal(s.items.find(r=>r.id==='r4').data.status,'Under development');
  assert.equal(s.items.find(r=>r.id==='r4').data.forecast,'2027-01-01');
  assert.equal(s.items.find(r=>r.id==='r3').data.forecast,'2026-11-10');
  assert.equal(s.items.filter(r=>r.id==='r3').length,1);
  const archived=await client.query("SELECT before_state FROM workspace_migration WHERE id='independent-needs-v2'");
  assert.equal(archived.rowCount,1);assert.ok(archived.rows[0].before_state.items.some(r=>r.kind==='caseNeed'));
  for(const kind of ['release','revision','milestone','build']) for(const r of archived.rows[0].before_state.items.filter(r=>r.kind===kind)) {
    if(!['r4','map1','work1','health1','wren1','b0','b1','b2'].includes(r.id) && (process.argv[2]!=='verify' || !['r5','health1'].includes(r.id))) assert.deepEqual(s.items.find(n=>n.id===r.id),r.kind==='release'?{...r,title:'PI'+r.data.sequence}:r);
  }
  if(process.argv[2]==='verify') {
    assert.equal(s.items.find(n=>n.id===id+'-intake-case').data.placement,'Queue');
    assert.equal(s.items.find(n=>n.id===id+'-intake-need').data.case,id+'-intake-case');
    assert.equal(s.items.find(n=>n.id===id+'-intake-case').data.stakeholderTeam,'Engineering');
    assert.equal(s.items.find(n=>n.id===id+'-queued-cap').data.placement,'Queue');
    assert.equal(s.items.find(n=>n.id===id+'-queued-case').data.placement,'Queue');
    assert.equal(s.items.find(n=>n.id===id+'-need').data.milestone,id+'-milestone');
    assert.deepEqual(s.items.find(n=>n.id===id+'-need').data.revisionScopes,['ch-health1']);
    assert.equal((await client.query('SELECT 1 FROM record_link WHERE source=$1 AND target=$2',[id+'-need','ch-health1'])).rowCount,1);
    assert.equal(s.items.find(n=>n.id==='health1').data.plannedHours,'96');
    console.log('Verified upgraded ownership, archive, hours and audit persistence after PostgreSQL/app restart.');
  } else {
    await save({id:id+'-queued-cap',kind:'capability',title:'Unclassified intake capability',notes:'',data:{placement:'Queue'}});
    await save({id:id+'-queued-case',kind:'case',title:'Unclassified intake Case',notes:'',data:{placement:'Queue'}});
    const intake={version:s.version,case:{id:id+'-intake-case',introduced:'2026-11-25',title:'Stakeholder intake',group:'Tech Debt',owner:'Engineering',poc:'engineer@example.test',stakeholderTeam:'Engineering',source:'',problem:'Slow diagnostics',outcome:'Faster diagnosis',timing:''},needs:[{id:id+'-intake-need',title:'Inspect diagnostics',notes:'Show actionable diagnostics.',priority:'Should'}]};
    const sendIntake=body=>fetch(base+'/api/intake',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const beforeIntake=await load();
    const invalid=await sendIntake({...intake,needs:[...intake.needs,{id:id+'-invalid',title:'',notes:'Missing statement',priority:'Should'}]});assert.equal(invalid.status,422);assert.deepEqual(await load(),beforeIntake);
    const accepted=await sendIntake(intake);assert.equal(accepted.status,200,await accepted.clone().text());s=await accepted.json();assert.equal(s.version,beforeIntake.version+2);
    assert.equal((await sendIntake(intake)).status,409);
    assert.equal((await sendIntake({...intake,version:s.version})).status,422);
    assert.equal((await client.query('SELECT 1 FROM record_link WHERE source=$1 AND target=$2',[id+'-intake-need',id+'-intake-case'])).rowCount,1);
    const c={id,kind:'case',title,notes:'',data:{group:'Opportunity',owner:'Local check'}};
    const responses=await Promise.all([write(s.version,c),write(s.version,c)]);assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);s=await load();
    const milestone={id:id+'-milestone',kind:'milestone',title:title+' milestone',notes:'',data:{case:id,due:'2027-06-10',dateKind:'Target'}};await save(milestone);
    const need={id:id+'-need',kind:'need',title:title+' Need',notes:'',data:{case:id,status:'Candidate',priority:'Must',disposition:'Proposed',capabilities:['health'],revisionScopes:['ch-health1']}};await save(need);
    await save(c,{needs:[{id:need.id,milestone:milestone.id}]});
    assert.equal(s.items.find(n=>n.id===need.id).data.case,id);
    await save(milestone,{needs:[]});assert.equal(s.items.find(n=>n.id===need.id).data.milestone,'');
    await save(milestone,{needs:[{id:need.id}]});
    for(const bad of [{...need,data:{...need.data,case:''}},{...need,data:{...need.data,case:id,milestone:'birch1'}},{...need,data:{...need.data,case:id,milestone:[milestone.id,'birch1']}},{...need,kind:'caseNeed'}]) {
      const version=s.version;const r=await write(version,bad);assert.equal(r.status,422);assert.equal((await load()).version,version);
    }
    const version=s.version;const badBatch=await write(version,milestone,{needs:[{id:need.id},{id:'battery'}]});assert.equal(badBatch.status,422);assert.equal((await load()).version,version);
    for(const revisionScopes of [['missing'],['health1'],'ch-health1']) {
      const r=await write(s.version,{...s.items.find(n=>n.id===need.id),data:{...s.items.find(n=>n.id===need.id).data,revisionScopes}});
      assert.equal(r.status,422);
    }
    await assert.rejects(()=>client.query("UPDATE planning_record SET data=data-'case' WHERE id=$1",[need.id]),/need_case_required/);
    // Direct SQL must also enforce Case ownership at commit, independent of the API.
    await client.query('BEGIN');await client.query("UPDATE planning_record SET data=jsonb_set(data,'{milestone}','\"birch1\"') WHERE id=$1",[need.id]);
    await assert.rejects(()=>client.query('COMMIT'),/milestone must belong/);await client.query('ROLLBACK');
    assert.equal((await load()).items.find(n=>n.id===need.id).data.milestone,milestone.id);
    const revision=s.items.find(n=>n.id==='health1');const updated={...revision,data:{...revision.data,plannedHours:'96'}};
    assert.equal((await write(s.version,updated)).status,422);await save(updated,{confirmHorizon0:true});
    console.log('Verified legacy migration, one-Case/one-milestone authoring, atomic rejection, direct SQL constraint and Horizon 0 confirmation.');
  }
} finally {await client.end();}
