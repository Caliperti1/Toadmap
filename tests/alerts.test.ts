import {expect,it} from 'vitest';
import {by,val} from '../src/model';
import {seed} from '../src/seed';
import {scheduleAlerts} from '../src/alerts';
import {scheduleAlertFocus} from '../src/canvas';
it('groups late revision demand by milestone, including scopes and prerequisites',()=>{
  const s=seed(), need=by(s,'need-birch2-battery')!;
  s.items.push({...need,id:'second-battery',title:'Second battery Need'});
  by(s,'tern1')!.data.release='r6';
  const alerts=scheduleAlerts(s), alert=alerts.find(a=>a.id==='birch2/tern1')!;
  expect(alert.needs.map(n=>n.id)).toEqual([need.id,'second-battery']);
  expect(alert.delivery).toBe('2027-05-21');
  const focus=scheduleAlertFocus(s,alert);
  expect(focus.needs).toEqual(new Set([need.id,'second-battery']));
  expect(focus.milestones).toEqual(new Set(['birch2']));
  expect(focus.revisions).toEqual(new Set(['tern1']));
  by(s,'r4')!.data.forecast='2027-04-01';
  expect(scheduleAlerts(s).find(a=>a.id==='birch2/health1')?.needs.map(n=>n.id)).toContain(need.id);
  by(s,'r6')!.data.feasible='2027-03-15';by(s,'r6')!.data.forecast='2027-03-15';
  expect(scheduleAlerts(s).some(a=>a.id==='birch2/tern1')).toBe(false);
});
it('ignores inactive demand, unknown dates and timely qualified preview delivery',()=>{
  const s=seed();
  const cove=by(s,'need-cove1-overlay')!;
  expect(scheduleAlerts(s).some(a=>a.id==='cove1/map2')).toBe(true);
  for(const disposition of ['Cut','Deferred']) {
    cove.data.disposition=disposition;expect(scheduleAlerts(s).some(a=>a.id==='cove1/map2')).toBe(false);
  }
  cove.data.disposition='Committed';cove.data.status='Rejected';
  expect(scheduleAlerts(s).some(a=>a.id==='cove1/map2')).toBe(false);
  cove.data.status='Accepted';by(s,'r5')!.data.forecast='';by(s,'r5')!.data.feasible='';
  expect(scheduleAlerts(s).some(a=>a.id==='cove1/map2')).toBe(false);
  by(s,'r5')!.data.forecast='2027-03-12';
  const ms=by(s,'cove1')!;ms.data.build='b1';const build=by(s,'b1')!;
  build.data.built='2027-03-01';build.data.preview=['map2'];
  expect(scheduleAlerts(s).some(a=>a.id==='cove1/map2')).toBe(false);
});
