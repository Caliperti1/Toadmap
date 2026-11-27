// Optional synthetic-fixture maintenance: backs up first, validates ahead, then saves sequentially.
// This is not a transactional bulk importer and should not run as part of general startup.
import {mkdir,writeFile} from 'node:fs/promises';
import {apply,type State} from '../src/model';
import {demoScopeExamples} from '../src/demo-scope';
import {demoNeedScopeLinks} from '../src/demo-need-scopes';
const base=process.env.TOADMAP_URL || 'http://localhost:4178';
const response=await fetch(base+'/api/state');if(!response.ok) throw Error('Could not load workspace');
let state: State=await response.json();
const edits=[...demoScopeExamples(state),...demoNeedScopeLinks(state)];
// Validate the complete proposed sequence before saving any records.
let proposed=state;for(const item of edits) proposed=apply(proposed,{version:proposed.version,item,confirmHorizon0:true});
if(edits.length) {
  await mkdir('backups',{recursive:true});
  const backup='backups/before-demo-scope-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
  await writeFile(backup,JSON.stringify(state,null,2),{flag:'wx'});
  console.log('Saved workspace backup: '+backup);
  for(const item of edits) {
    const saved=await fetch(base+'/api/command',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:state.version,item,confirmHorizon0:true})});
    if(!saved.ok) throw Error('Stopped at '+item.id+': '+await saved.text());
    state=await saved.json();
  }
}
console.log('Enriched '+edits.length+' demo records; allocations, existing notes and entered hours preserved.');
