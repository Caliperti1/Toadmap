/**
 * Narrow historical correction of the synthetic R3/R4 demo, not a general release
 * unlock mechanism. Preserve unrelated user changes and archive the original state.
 */
import { by, of, val, validate, type Item, type State } from './model';

/** Explicit one-time correction of the synthetic R4 fixture; never reopen arbitrary released records. */
export function adjustDemoReleases(s: State): State {
  const r4=by(s,'r4');
  if (!r4 || r4.kind!=='release' || r4.title!=='R4' || val(r4,'status')!=='Released' || by(s,'r3')) return s;
  if (!['map1','work1','health1','wren1'].every(id => by(s,id)?.kind==='revision' && val(by(s,id),'model').startsWith('demo://'))) return s;
  const r3: Item={id:'r3',kind:'release',title:'R3',notes:'Placeholder for the current delivered demo baseline.',data:{sequence:'3',status:'Released',feasible:'2026-11-10',forecast:'2026-11-10',capacity:'0',reserve:'0',product:'Demo baseline',engineering:'Demo baseline'},manifest:'[]'};
  const revisions=new Set(of(s,'revision').filter(r=>val(r,'release')==='r4').map(r=>r.id));
  const items=s.items.map(r => {
    if(r.id==='r4') {
      const {manifest,...record}=r;
      return {...record,notes:'Current demo Product Increment under development; planned delivery January 1, 2027.',data:{...r.data,status:'Under development',developmentStart:'2026-11-24',feasible:'2027-01-01',forecast:'2027-01-01',product:'',engineering:''}};
    }
    if((revisions.has(r.id) || r.kind==='change' && revisions.has(val(r,'revision'))) && val(r,'maturity')==='Released') return {...r,data:{...r.data,maturity:'Built'}};
    // Archived demo builds use the released placeholder and retain their former scope as preview.
    if(r.kind==='build' && val(r,'base')==='r4') return {...r,data:{...r.data,base:'r3',preview:[...new Set([...(Array.isArray(r.data.preview)?r.data.preview:[]),...revisions])]}};
    return r;
  });
  items.push(r3);
  const changed=items.filter(r=>by(s,r.id)!==r),at=new Date().toISOString();
  const events=changed.map(r=>({at,action:'Adjusted demo Product Increment baseline',item:r.id,title:r.title}));
  const next={...s,items,version:s.version+events.length,events:[...events,...s.events]};validate(next);return next;
}
