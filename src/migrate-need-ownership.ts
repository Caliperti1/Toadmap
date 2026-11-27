/**
 * Schema-v3 ownership migration. Standalone Needs retain identity and content but
 * gain a queued intake Case. Repeated application must be a no-op.
 */
import {by,intakeCase,of,val,validate,type State} from './model';
/** Version 3 requires a Case for every Need; preserve old standalone Needs in a queued intake Case. */
export function migrateNeedOwnership(s: State): State {
  if((s.schemaVersion||1)>=3) return s;
  const orphaned=of(s,'need').filter(n=>!val(n,'case'));
  if(!orphaned.length) return {...s,schemaVersion:3};
  const intake=intakeCase(s), ids=new Set(orphaned.map(n=>n.id));
  const items=s.items.map(n=>ids.has(n.id)?{...n,data:{...n.data,case:intake.id}}:n);
  if(!by(s,intake.id)) items.push(intake);
  const at=new Date().toISOString();
  const events=items.filter(r=>by(s,r.id)!==r).map(r=>({at,action:'Assigned required Case ownership',item:r.id,title:r.title}));
  const next={...s,schemaVersion:3,items,version:s.version+events.length,events:[...events,...s.events]};
  validate(next);return next;
}
