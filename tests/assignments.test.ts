import { describe, expect, it } from 'vitest';
import { apply, by, milestoneNeedChoices, of, val, validate, type Item } from '../src/model';
import { migrateCategories, orderedCategories, roadmapCategories } from '../src/categories';
import { seed, legacySeed } from '../src/seed';
import { migrateNeeds } from '../src/migrate-needs';
const need: Item = {id:'new-need',kind:'need',title:'New stakeholder Need',notes:'',data:{status:'Candidate',priority:'Must',disposition:'Proposed',capabilities:['health']}};
const milestone: Item = {id:'new-milestone',kind:'milestone',title:'New milestone',notes:'',data:{case:'birch',due:'2027-06-01',dateKind:'Target'}};
const save = (s:ReturnType<typeof seed>,item:Item,options={}) => apply(s,{version:s.version,item,...options});
describe('Independent Need ownership', () => {
  it('keeps independent Needs with the same capability and assigns a single Case and milestone', () => {
    const s = seed(), next = save(s,{...need,data:{...need.data,case:'birch',milestone:'birch2'}});
    expect(val(by(next,need.id),'case')).toBe('birch');
    expect(val(by(next,need.id),'milestone')).toBe('birch2');
    expect(next.version).toBe(s.version+1);
    expect(next.items.some(r => ['caseNeed','scope'].includes(r.kind))).toBe(false);
    const other = save(next,{...need,id:'independent',data:{...need.data,case:'alder',milestone:'alder1'}});
    const edited = save(other,{...by(other,need.id)!,title:'Changed independently'});
    expect(by(edited,'independent')?.title).toBe(need.title);
    expect(val(by(edited,'independent'),'case')).toBe('alder');
  });
  it('rejects cross-Case, missing, multiple and unowned milestone assignments atomically', () => {
    const s=seed();
    for (const data of [{case:'birch',milestone:'alder1'},{case:'birch',milestone:'missing'},{milestone:'birch1'},{case:['birch','alder']},{case:'birch',milestone:['birch1','birch2']}] as Item['data'][]) {
      expect(() => save(s,{...need,data:{...need.data,...data}})).toThrow();
      expect(by(s,need.id)).toBeUndefined();
    }
    const next=save(s,{...need,data:{...need.data,case:'birch',milestone:'birch1'}});
    expect(() => save(next,{...by(next,need.id)!,data:{...by(next,need.id)!.data,case:'alder'}})).toThrow(/Case/);
    expect(() => apply(next,{version:0,item:need})).toThrow(/Reload/);
    expect(() => save(s,{...need,kind:'caseNeed'})).toThrow(/relationships/);
  });
  it('manages ownership and a milestone from the Case, and unlinks both on removal', () => {
    let s=save(seed(),{...need,data:{...need.data,case:'case-need-intake'}});const c=by(s,'birch')!;
    const existing=of(s,'need').filter(n=>val(n,'case')===c.id).map(n=>({id:n.id}));
    s=save(s,c,{needs:[...existing,{id:need.id,milestone:'birch2'}]});
    expect(val(by(s,need.id),'milestone')).toBe('birch2');
    expect(() => save(s,by(s,'alder')!,{needs:[{id:need.id}]})).toThrow(/another Case/);
    s=save(s,c,{needs:existing});expect(val(by(s,need.id),'case')).toBe('case-need-intake');expect(val(by(s,need.id),'milestone')).toBe('');
  });
  it('moves delivery scope between milestones and rejects other-Case or standalone Needs', () => {
    let s=save(seed(),{...need,data:{...need.data,case:'birch'}});
    expect(milestoneNeedChoices(s,'birch').unallocated.map(n=>n.id)).toContain(need.id);
    s=save(s,milestone,{needs:[{id:need.id}]});
    expect(val(by(s,need.id),'milestone')).toBe(milestone.id);
    const existing=of(s,'need').filter(n=>val(n,'milestone')==='birch2').map(n=>({id:n.id}));
    s=save(s,by(s,'birch2')!,{needs:[...existing,{id:need.id}]});
    expect(val(by(s,need.id),'milestone')).toBe('birch2');
    expect(of(s,'need').filter(n=>val(n,'milestone')===milestone.id)).toHaveLength(0);
    expect(() => save(s,milestone,{needs:[{id:'battery'}]})).toThrow(/Case/);
    expect(() => save(s,milestone,{needs:[{id:'candidate'}]})).toThrow(/Case/);
    expect(() => save(s,{...milestone,data:{...milestone.data,case:'alder'}},{needs:[{id:need.id}]})).toThrow(/Case/);
  });
});
describe('Migration and category upgrades', () => {
  it('splits each legacy placement, preserves scope overrides and original identities, and is idempotent', () => {
    const old=legacySeed(), snapshot={id:'snapshot-old',kind:'snapshot' as const,title:'Saved',notes:'',data:{status:'Draft'},manifest:JSON.stringify(old.items)};
    old.items.push(snapshot);const original=structuredClone(old), next=migrateNeeds(old);
    validate(next);expect(old).toEqual(original);expect(migrateNeeds(next)).toBe(next);
    expect(of(next,'need')).toHaveLength(22);expect(of(next,'caseNeed')).toHaveLength(0);expect(of(next,'scope')).toHaveLength(0);
    for (const n of of(old,'need')) expect(by(next,n.id)?.kind).toBe('need');
    for (const sc of of(old,'scope')) {
      const cn=by(old,val(sc,'caseNeed'))!, source=by(old,val(cn,'need'))!;
      const n=of(next,'need').find(n=>n.title===source.title && val(n,'case')===val(cn,'case') && val(n,'milestone')===val(sc,'milestone'))!;
      expect(n).toBeDefined();expect(val(n,'priority')).toBe(val(sc,'priority')||val(cn,'priority'));
      expect(val(n,'disposition')).toBe(val(sc,'disposition')||val(cn,'disposition'));
      expect(val(n,'reason')).toBe(val(sc,'reason'));
    }
    expect(by(next,snapshot.id)).toEqual(snapshot);
    expect(of(next,'release')).toEqual(of(old,'release'));
    const n=save(next,{...by(next,'battery')!,title:'Independent edit'});
    expect(by(n,'need-birch2-battery')?.title).toBe('Read battery status');
  });
  it('preserves IDs, capabilities and snapshots when updating categories', () => {
    const s=seed();s.items=s.items.filter(r=>r.kind!=='category'||['cat0','cat1','cat2'].includes(r.id));
    for(const c of roadmapCategories.filter(c=>c.previous)) by(s,c.id)!.title=c.previous!;
    const next=migrateCategories(s);expect(orderedCategories(next).map(c=>c.title)).toEqual(roadmapCategories.map(c=>c.title));
    expect(of(next,'capability')).toEqual(of(s,'capability'));expect(migrateCategories(next)).toBe(next);
  });
});

it('requires Case ownership, migrates standalone Needs once, and preserves source metadata', async () => {
  const {migrateNeedOwnership}=await import('../src/migrate-need-ownership');
  const s=seed();
  expect(()=>save(s,need)).toThrow('Case is required');
  const old={...s,schemaVersion:2,items:s.items.filter(r=>r.id!=='case-need-intake').map(r=>r.id==='candidate'?{...r,data:{...r.data,case:''}}:r)};
  const before=structuredClone(old), next=migrateNeedOwnership(old);
  expect(old).toEqual(before);expect(next.schemaVersion).toBe(3);
  expect(val(by(next,'candidate'),'case')).toBe('case-need-intake');
  expect(migrateNeedOwnership(next)).toBe(next);validate(next);
  expect(next.items.filter(r=>r.id!=='candidate'&&r.id!=='case-need-intake')).toEqual(old.items.filter(r=>r.id!=='candidate'));
  const updated=save(next,{...by(next,'birch')!,data:{...by(next,'birch')!.data,poc:'Case contact'}});
  expect(of(updated,'need')).toEqual(of(next,'need'));
  const moved=save(next,by(next,'case-need-intake')!,{needs:[]});
  expect(val(by(moved,'candidate'),'case')).not.toBe('case-need-intake');
  expect(by(moved,val(by(moved,'candidate'),'case'))?.kind).toBe('case');validate(moved);
});
