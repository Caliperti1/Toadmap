import {describe,it,expect} from 'vitest';
import {applyIntake,type IntakeSubmission} from '../src/intake';
import {seed} from '../src/seed';
import {by,of,val,validate} from '../src/model';
const request=(version:number):IntakeSubmission=>({version,case:{id:'case-intake-test',introduced:'2026-11-25',title:'Mission planning opportunity',group:'Opportunity',owner:'Alex',poc:'Alex · alex@example.test',stakeholderTeam:'Mission engineering',source:'https://example.test/source',problem:'Operators need a shared route picture.',outcome:'Coordinate routes without radio re-entry.',timing:'Exercise next quarter.'},needs:[{id:'need-intake-one',title:'Share a route',notes:'Operators can send a route to the team.',priority:'Must'},{id:'need-intake-two',title:'See route changes',notes:'Show the latest route update.',priority:'Should'}]});
describe('Stakeholder intake',()=>{
  it('creates a queued Case and independent candidate Needs together without duplicating metadata',()=>{
    const s=seed(),before=structuredClone(s),next=applyIntake(s,request(s.version));
    expect(s).toEqual(before);validate(next);expect(next.version).toBe(s.version+3);
    const c=by(next,'case-intake-test')!;expect(val(c,'placement')).toBe('Queue');expect(val(c,'stakeholderTeam')).toBe('Mission engineering');expect(c.notes).toContain('Exercise next quarter.');
    for(const id of ['need-intake-one','need-intake-two']) {const n=by(next,id)!;expect(n.data).toEqual({case:c.id,status:'Candidate',disposition:'Proposed',priority:id.endsWith('one')?'Must':'Should'});}
    expect(next.events.slice(0,3).every(e=>e.action==='Submitted through intake')).toBe(true);
  });
  it('supports a Case alone and Needs for an existing queued Case without editing Case metadata',()=>{
    const s=seed(),input=request(s.version);let next=applyIntake(s,{...input,needs:[]});
    const c=by(next,input.case!.id)!;next=applyIntake(next,{version:next.version,caseId:c.id,needs:input.needs});expect(by(next,c.id)).toEqual(c);expect(of(next,'need').filter(n=>val(n,'case')===c.id)).toHaveLength(2);
  });
  it('rejects stale, duplicate, incomplete, active-Case and mapped submissions without partial records',()=>{
    const s=seed(),before=structuredClone(s),input=request(s.version);
    for(const raw of [
      {...input,version:s.version-1},
      {...input,case:{...input.case,poc:' '}},
      {...input,needs:[input.needs[0],{...input.needs[1],id:input.needs[0].id}]},
      {...input,needs:[input.needs[0],{...input.needs[1],id:'candidate'}]},
      {...input,needs:[input.needs[0],{...input.needs[1],notes:''}]},
      {...input,needs:[{...input.needs[0],revisions:['tern1']}]},
      {version:s.version,caseId:'birch',needs:input.needs},
      {version:s.version,caseId:'case-need-intake',needs:[]},
      {...input,caseId:'case-need-intake'},
    ]) {expect(()=>applyIntake(s,raw)).toThrow();expect(s).toEqual(before);}
    const next=applyIntake(s,input);expect(()=>applyIntake(next,{...input,version:next.version})).toThrow(/already exists/);
  });
});
