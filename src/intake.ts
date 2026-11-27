/**
 * Shared manual-intake contract and pure batch transition. This is intentionally
 * narrower than the proposed parser import package: only new queued Cases and
 * Candidate/Proposed Needs, with no mappings or release commitments. Callers must
 * persist the returned State once, after the complete batch succeeds.
 */
import {z} from 'zod';
import {apply,by,isQueued,type Item,type State} from './model';
export const stakeholderTeams=['BD / Growth','Programs','Engineering','Mission engineering','Customer success','Other'] as const;
const text=(max:number)=>z.string().trim().min(1,'This field is required.').max(max);
const id=z.string().regex(/^[A-Za-z0-9_-]{1,90}$/);
export const intakeSchema=z.object({
  version:z.number().int().nonnegative(),
  caseId:id.optional(),
  case:z.object({id,introduced:z.iso.date(),title:text(180),group:z.enum(['Active Licenses','Program','Opportunity','Strategic initiative','Tech Debt']),owner:text(2000),poc:text(2000),stakeholderTeam:z.enum(stakeholderTeams),source:z.string().trim().max(2000),problem:text(2000),outcome:text(2000),timing:z.string().trim().max(1500)}).strict().optional(),
  needs:z.array(z.object({id,title:text(180),notes:text(2000),priority:z.enum(['Must','Should','Stretch'])}).strict()).max(10),
}).strict().refine(v=>!!v.case!==!!v.caseId,{message:'Choose a new Case or an existing queued Case.'}).refine(v=>!!v.case||v.needs.length>0,{message:'Add at least one Need to the existing Case.'});
export type IntakeSubmission=z.infer<typeof intakeSchema>;
/** A constrained intake transaction. No active Case edits or Product mappings are accepted here. */
export function applyIntake(s:State,raw:unknown):State {
  const parsed=intakeSchema.safeParse(raw);
  if(!parsed.success) {const issue=parsed.error.issues[0];throw new Error(`${issue.path.join(' · ') || 'Submission'}: ${issue.message}`);}
  const input=parsed.data;
  if(input.version!==s.version) throw new Error('Workspace changed. Please retry your submission.');
  const caseId=input.case?.id || input.caseId!;
  if(!input.case && (by(s,caseId)?.kind!=='case' || !isQueued(by(s,caseId)))) throw new Error('Choose an existing Case that is still in the queue.');
  const items:Item[]=[];
  if(input.case) {
    const c=input.case;
    items.push({id:c.id,kind:'case',title:c.title,notes:`Problem / opportunity\n${c.problem}\n\nDesired outcome\n${c.outcome}${c.timing?'\n\nTiming / constraints\n'+c.timing:''}`,data:{placement:'Queue',group:c.group,owner:c.owner,poc:c.poc,stakeholderTeam:c.stakeholderTeam,source:c.source,introduced:c.introduced}});
  }
  items.push(...input.needs.map(n=>({id:n.id,kind:'need' as const,title:n.title,notes:n.notes,data:{case:caseId,status:'Candidate',disposition:'Proposed',priority:n.priority}})));
  const ids=new Set<string>();
  for(const r of items) {if(ids.has(r.id)||by(s,r.id)) throw new Error('This intake record already exists. Review the queue before submitting again.');ids.add(r.id);}
  // Work on an intermediate value; callers persist only after every record validates.
  let next=s;
  for(const item of items) next=apply(next,{version:next.version,item});
  const created=next.version-s.version;
  return {...next,events:next.events.map((e,i)=>i<created?{...e,action:'Submitted through intake'}:e)};
}
