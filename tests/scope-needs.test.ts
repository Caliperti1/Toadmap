import {expect,it} from 'vitest';
import {apply,by,connections,needRevisions,revisionDemand,risk,schedule,val,refs,type Item} from '../src/model';
import {relationshipFocus} from '../src/canvas';
import {seed} from '../src/seed';

const scopedNeed: Item={id:'scope-linked-need',kind:'need',title:'Recover the telemetry link',notes:'',data:{status:'Candidate',case:'birch',milestone:'birch2',priority:'Must',disposition:'Committed',revisionScopes:['demo-scope-tern1-tern-reconnect']}};
const save=(s:ReturnType<typeof seed>,r:Item)=>apply(s,{version:s.version,item:r});

it('persists typed scope references and derives revision scheduling and prerequisites',()=>{
  const base=seed();base.items=base.items.map(r=>r.kind==='need'?{...r,data:{...r.data,disposition:'Proposed'}}:r);
  let s=save(base,scopedNeed);
  expect(needRevisions(s,scopedNeed)).toEqual(['tern1']);
  expect(refs(scopedNeed)).toContain('demo-scope-tern1-tern-reconnect');
  expect(revisionDemand(s,'tern1').needs.has(scopedNeed.id)).toBe(true);
  expect(revisionDemand(s,'health1').needs.has(scopedNeed.id)).toBe(true);
  expect(schedule(s,by(s,'r5')!).demand.id==='birch2').toBe(true);
  expect(risk(s,by(s,'birch2')!)).toBe('Potentially feasible');
  const revision=by(s,'tern1')!;s=save(s,{...revision,data:{...revision.data,release:'r6'}});
  expect(risk(s,by(s,'birch2')!)).toBe('At risk');
  expect(needRevisions(s,{...scopedNeed,data:{...scopedNeed.data,revisions:['tern1']}})).toEqual(['tern1']);
  for(const revisionScopes of [['missing'],['tern1'],'ch-tern1']) {
    expect(()=>save(s,{...scopedNeed,data:{...scopedNeed.data,revisionScopes}})).toThrow(/Required revision scope items/);
  }
});

it('focuses scope-to-Need and Need-to-scope with parent context and no sibling scope leakage',()=>{
  const s=save(seed(),scopedNeed), scope=by(s,'demo-scope-tern1-tern-reconnect')!;
  const focus=relationshipFocus(s,scope)!;
  expect(focus.needs).toEqual(new Set([scopedNeed.id]));
  expect(focus.revisions).toEqual(new Set(['tern1']));
  expect(focus.capabilities).toEqual(new Set(['tern']));
  expect(focus.changes).toEqual(new Set([scope.id]));
  expect(focus.subcaps).toEqual(new Set(['tern-reconnect']));
  expect(focus.expandCapabilities).toEqual(new Set(['tern']));
  const fromNeed=relationshipFocus(s,by(s,scopedNeed.id))!;
  expect(fromNeed.changes).toEqual(new Set([scope.id]));
  expect(fromNeed.revisions).toEqual(new Set(['tern1','health1']));
  expect(fromNeed.capabilities).toEqual(new Set(['tern','health']));
  for(const id of [scope.id,'tern1','tern',scopedNeed.id]) {
    const linked=connections(s,by(s,id)!).map(r=>r.id);
    if(id!==scopedNeed.id) expect(linked).toContain(scopedNeed.id);
    if(id!==scope.id) expect(linked).toContain(scope.id);
  }
});
