import {expect,it} from 'vitest';
import {migrateProductIncrements} from '../src/migrate-product-increments';
import {seed} from '../src/seed';
import {apply,by} from '../src/model';

it('renames conventional PI titles without changing IDs, allocations, history or branding', () => {
  const s=seed();
  s.items=s.items.map(r=>r.kind==='release'?{...r,title:'R'+r.data.sequence}:r);
  s.events=[{at:'2026-11-01',action:'Saved',item:'r3',title:'R3'}];
  const before=structuredClone(s), next=migrateProductIncrements(s);
  expect(s).toEqual(before);
  expect(next.version).toBe(s.version+4);
  expect(next.workspace).toEqual(s.workspace);
  expect(next.events.slice(4)).toEqual(s.events);
  for(const old of s.items) expect(by(next,old.id)).toEqual(old.kind==='release'?{...old,title:'PI'+old.data.sequence}:old);
  expect(migrateProductIncrements(next)).toBe(next);
  const {manifest,...baseline}=by(next,'r3')!;
  expect(()=>apply(next,{version:next.version,item:{...baseline,title:'Edited'}})).toThrow(/locked/);
});

it('preserves custom titles, mismatched sequences and capability revision names', () => {
  const s=seed();
  s.items=s.items.map(r=>r.id==='r3'?{...r,title:'Baseline R3'}:r.id==='r4'?{...r,title:'R40'}:r.id==='r5'?{...r,title:'R5 milestone launch'}:r.id==='map1'?{...r,title:'R1'}:r);
  expect(migrateProductIncrements(s)).toBe(s);
});
