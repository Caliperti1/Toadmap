// Used only by test-workspace.sh; all records/databases here are disposable.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {chromium} from '@playwright/test';
const mode=process.argv[2],id=process.env.TOADMAP_SETUP_TEST_ID,restoreId=process.env.TOADMAP_RESTORE_TEST_ID;
assert.match(id||'',/^setup-check-/);assert.match(restoreId||'',/^setup-check-/);
if(mode==='restore') {
  const dump=(await readdir('backups')).filter(f=>f.startsWith(id+'-')&&f.endsWith('.dump')).sort().at(-1);assert.ok(dump);
  const args=['scripts/workspace.mjs','restore','--id',restoreId,'--file','backups/'+dump];
  assert.equal(spawnSync(process.execPath,args,{stdio:'inherit'}).status,0);
  assert.notEqual(spawnSync(process.execPath,args,{stdio:'ignore'}).status,0,'Restoring over existing tables must fail');
  process.exit(0);
}
const base='http://localhost:'+(mode==='verify-restore'?4192:4191);
const load=async()=>{const r=await fetch(base+'/api/state');assert.equal(r.status,200);return r.json();};
let s=await load();assert.deepEqual(s.workspace,{name:'Setup verification',description:'Fresh product workspace',mode:'empty'});
assert.equal(s.schemaVersion,3);assert.ok(!s.items.some(r=>['r3','r4','alder','candidate'].includes(r.id)));
if(mode==='create') {
  assert.equal(s.items.length,8);assert.ok(s.items.every(r=>r.kind==='category'));assert.equal(s.version,1);
  const failedInit=spawnSync(process.execPath,['scripts/workspace.mjs','init','--id',id,'--name','Wrong name'],{stdio:'ignore'});assert.notEqual(failedInit.status,0);
  const config=JSON.parse(await readFile('.workspaces/'+id+'.json','utf8'));assert.equal(config.name,'Setup verification');
  const browser=await chromium.launch();try {
    const page=await browser.newPage({viewport:{width:1440,height:960}});await page.goto(base);
    await page.getByRole('button',{name:'Intake',exact:true}).waitFor();assert.ok((await page.title()).includes('Setup verification'));
    assert.ok(!(await page.locator('body').innerText()).includes('Kestrel'));assert.ok((await page.locator('.navfoot').textContent()).includes('Product workspace'));
    await page.locator('.nav').getByRole('button',{name:'Intake',exact:true}).click();
    await page.locator('.nav').getByRole('button',{name:'Roadmap',exact:true}).click();await page.getByRole('button',{name:'Case queue',exact:true}).click();await page.getByRole('button',{name:'Add queued Case',exact:true}).waitFor();
  } finally{await browser.close();}
  const r=await fetch(base+'/api/intake',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:s.version,case:{id:'fresh-case',introduced:'2026-11-27',title:'First stakeholder case',group:'Opportunity',owner:'Product',poc:'example@example.test',stakeholderTeam:'Engineering',source:'',problem:'A fresh product problem',outcome:'A clear outcome',timing:''},needs:[{id:'fresh-need',title:'First Need',notes:'Useful acceptance context',priority:'Should'}]})});assert.equal(r.status,200,await r.clone().text());s=await r.json();assert.equal(s.workspace.mode,'empty');
} else {assert.equal(s.items.length,10);assert.equal(s.items.find(r=>r.id==='fresh-need').data.case,'fresh-case');assert.equal(s.version,3);}
console.log('Verified fresh workspace: '+mode);
