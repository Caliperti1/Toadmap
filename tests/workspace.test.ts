import {describe,it,expect} from 'vitest';
import {bootstrapWorkspace,demoWorkspace,emptyWorkspace,verifyWorkspaceIdentity} from '../src/workspace';
import {apply,val,validate} from '../src/model';
import {timeline} from '../src/canvas';
import {horizons} from '../src/planning';
describe('Workspace provisioning',()=>{
  it('creates only categories for a named non-demo workspace and preserves identity during writes',()=>{
    const info=bootstrapWorkspace({TOADMAP_BOOTSTRAP:'empty',TOADMAP_WORKSPACE_NAME:'Actual product',TOADMAP_WORKSPACE_DESCRIPTION:'Mission planning'});
    const s=emptyWorkspace(info);validate(s);expect(s.items).toHaveLength(8);expect(s.items.every(r=>r.kind==='category')).toBe(true);
    expect(s.workspace).toEqual(info);expect(s.events).toEqual([]);
    const next=apply(s,{version:s.version,item:{id:'first-case',kind:'case',title:'First candidate',notes:'',data:{placement:'Queue'}}});
    expect(next.workspace).toEqual(info);expect(val(next.items.at(-1),'placement')).toBe('Queue');
    expect(Number.isFinite(timeline(s,true).unscheduled)).toBe(true);expect(horizons(s,'2026-11-27').length).toBeGreaterThan(0);
  });
  it('retains demo defaults but requires a name and a valid mode for empty provisioning',()=>{
    expect(bootstrapWorkspace({})).toEqual(demoWorkspace);
    expect(()=>bootstrapWorkspace({TOADMAP_BOOTSTRAP:'empty'})).toThrow();
    expect(()=>bootstrapWorkspace({TOADMAP_BOOTSTRAP:'typo',TOADMAP_WORKSPACE_NAME:'Product'})).toThrow();
  });
  it('rejects attempts to repurpose existing databases through bootstrap configuration',()=>{
    expect(()=>verifyWorkspaceIdentity(demoWorkspace,{TOADMAP_BOOTSTRAP:'empty'})).toThrow(/mode differs/);
    expect(()=>verifyWorkspaceIdentity(demoWorkspace,{TOADMAP_WORKSPACE_NAME:'Another product'})).toThrow(/name differs/);
    expect(()=>verifyWorkspaceIdentity(demoWorkspace,{})).not.toThrow();
  });
});
