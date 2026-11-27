import {expect,it} from 'vitest';
import {by,of,val,validate} from '../src/model';
import {demoScopeExamples,enrichDemoScope} from '../src/demo-scope';
import {adjustDemoReleases} from '../src/demo-releases';
import {migrateNeeds} from '../src/migrate-needs';
import {legacySeed} from '../src/seed';

it('adds multiple scope items with planning detail without changing existing allocations or edits',()=>{
  const s=adjustDemoReleases(migrateNeeds(legacySeed()));
  const tern=by(s,'tern1')!;tern.data.release='r6';tern.data.plannedHours='99';tern.notes='Keep my integration plan';
  const before=structuredClone(s), enriched=enrichDemoScope(s);validate(enriched);
  expect(s).toEqual(before);
  expect(by(enriched,'tern1')).toMatchObject({notes:'Keep my integration plan',data:{release:'r6',plannedHours:'99'}});
  for(const id of ['map2','tern1','work2']) {
    const scope=of(enriched,'change').filter(c=>val(c,'revision')===id);
    expect(scope).toHaveLength(3);expect(scope.every(c=>c.notes.includes('Acceptance:'))).toBe(true);
  }
  expect(of(enriched,'need')).toEqual(of(s,'need'));
  expect(of(enriched,'release')).toEqual(of(s,'release'));
  expect(demoScopeExamples(enriched)).toEqual([]);
});
