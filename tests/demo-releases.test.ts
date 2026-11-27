import {expect,it} from 'vitest';
import {adjustDemoReleases} from '../src/demo-releases';
import {migrateNeeds} from '../src/migrate-needs';
import {legacySeed} from '../src/seed';
import {by,of,val,validate} from '../src/model';
it('corrects only the demo baseline, preserves unrelated work and runs once',()=>{
  const old=migrateNeeds(legacySeed()), original=structuredClone(old), next=adjustDemoReleases(old);
  validate(next);expect(old).toEqual(original);expect(adjustDemoReleases(next)).toBe(next);
  expect(by(next,'r3')?.data).toMatchObject({status:'Released',forecast:'2026-11-10'});
  expect(by(next,'r4')?.data).toMatchObject({status:'Under development',forecast:'2027-01-01',feasible:'2027-01-01'});
  expect(by(next,'r4')?.manifest).toBeUndefined();
  expect(val(by(next,'health1'),'maturity')).toBe('Built');
  expect(val(by(next,'b0'),'base')).toBe('r3');
  expect(of(next,'need')).toEqual(of(old,'need'));expect(by(next,'r5')).toEqual(by(old,'r5'));
});
