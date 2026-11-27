import {expect,it} from 'vitest';
import {apply,by,isQueued,orderedCases,risk,schedule,type Item} from '../src/model';
import {seed} from '../src/seed';
import {scheduleAlerts} from '../src/alerts';
import {caseLayout,timeline} from '../src/canvas';
const put=(s:ReturnType<typeof seed>,item:Item)=>apply(s,{version:s.version,item});
it('queues incomplete intake Cases and Capabilities but requires classification to promote',()=>{
  let s=seed();
  const c:Item={id:'intake-case',kind:'case',title:'Intake',notes:'',data:{placement:'Queue'}};
  const cap:Item={id:'intake-cap',kind:'capability',title:'Proposed capability',notes:'',data:{placement:'Queue'}};
  s=put(s,c);s=put(s,cap);
  expect(orderedCases(s,'Queue').map(r=>r.id)).toEqual([c.id,'case-need-intake']);
  expect(()=>put(s,{...c,data:{placement:'Roadmap'}})).toThrow(/Case group/);
  expect(()=>put(s,{...cap,data:{placement:'Roadmap'}})).toThrow(/Category/);
  s=put(s,{...c,data:{placement:'Roadmap',group:'Opportunity',owner:'Product'}});
  s=put(s,{...cap,data:{placement:'Roadmap',category:'cat-core',type:'Behavior'}});
  expect(orderedCases(s,'Queue')).toHaveLength(1);
  expect(isQueued(by(s,cap.id))).toBe(false);
});
it('preserves a queued Case’s demand but excludes it from active dates and alerts',()=>{
  const initial=seed(),c=by(initial,'cove')!;
  const next=put(initial,{...c,data:{...c.data,placement:'Queue'}});
  expect(scheduleAlerts(initial).some(a=>a.milestone.id==='cove1')).toBe(true);
  expect(scheduleAlerts(next).some(a=>a.milestone.id==='cove1')).toBe(false);
  expect(risk(next,by(next,'cove1')!)).toBe('No hard demand');
  expect(schedule(next,by(next,'r5')!).demand.id).not.toBe('cove1');
  expect(by(next,'need-cove1-overlay')).toEqual(by(initial,'need-cove1-overlay'));
  const t=timeline(next,true);expect(caseLayout(next,by(next,'cove')!,t).start).toBe(216);
  const restored=put(next,c);expect(scheduleAlerts(restored).some(a=>a.milestone.id==='cove1')).toBe(true);
});
it('does not hide release-assigned revisions in the Capability queue',()=>{
  let s=seed();const cap=by(s,'tern')!;
  expect(()=>put(s,{...cap,data:{...cap.data,placement:'Queue'}})).toThrow(/Queue/);
  const rev=by(s,'tern1')!;s=put(s,{...rev,data:{...rev.data,release:''}});
  s=put(s,{...cap,data:{...cap.data,placement:'Queue'}});
  expect(()=>put(s,rev)).toThrow(/Queue/);
  expect(isQueued(by(s,'tern'))).toBe(true);
});
