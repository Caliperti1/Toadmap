/**
 * Legacy placement conversion: split shared Need placements into independently
 * owned records with stable IDs. Callers archive the original state transactionally;
 * historical serialized manifests are not rewritten. See docs/DATA_MODEL.md.
 */
import { migrateNeedOwnership } from './migrate-need-ownership';
import { arr, by, of, val, validate, type Item, type State } from './model';

/** One-time, deterministic conversion. The caller archives the complete input before committing. */
export function migrateNeeds(s: State): State {
  if ((s.schemaVersion || 1) >= 2) return s;
  const reserved = new Set(s.items.map(r => r.id));
  const fresh = (base: string) => {
    let id = base.slice(0, 80), n = 1;
    while (reserved.has(id)) id = base.slice(0, 75) + '-' + n++;
    reserved.add(id); return id;
  };
  const variants = new Map<string, Item[]>();
  const placementVariants = new Map<string, Item[]>();
  const needs: Item[] = [];
  for (const source of of(s, 'need')) {
    const placements = of(s, 'caseNeed').filter(cn => val(cn, 'need') === source.id).sort((a,b) => a.id.localeCompare(b.id));
    const copies: Item[] = [];
    const make = (cn?: Item, scope?: Item) => {
      const id = !copies.length ? source.id : fresh('need-' + (scope?.id || cn?.id || source.id));
      const mappings = of(s, 'mapping').filter(m => val(m,'need') === source.id && (!val(m,'caseNeed') || val(m,'caseNeed') === cn?.id));
      const required = scope && arr(scope,'revisions').length ? arr(scope,'revisions') : arr(cn,'revisions');
      const capabilities = [...new Set([...arr(source,'capabilities'), ...mappings.map(m => val(m,'capability')), ...required.map(id => val(by(s,id),'capability'))].filter(Boolean))];
      const {canonical, ...sourceData} = source.data;
      const need: Item = {...source, id, notes:[source.notes, cn?.notes, scope?.notes].filter(Boolean).join('\n\n'), data:{...sourceData,
        status: val(source,'status') === 'Merged' ? 'Candidate' : val(source,'status') || 'Candidate',
        case: val(cn,'case'), milestone: val(scope,'milestone'),
        priority: val(scope,'priority') || val(cn,'priority') || 'Must',
        disposition: val(scope,'disposition') || val(cn,'disposition') || 'Proposed',
        revisions:[...required], capabilities, positionOn:val(cn,'positionOn'), reason:val(scope,'reason'), parents:[],
      }};
      copies.push(need); needs.push(need);
      if (cn) placementVariants.set(cn.id,[...(placementVariants.get(cn.id)||[]),need]);
    };
    if (!placements.length) make();
    for (const cn of placements) {
      const scopes = of(s,'scope').filter(sc => val(sc,'caseNeed') === cn.id).sort((a,b) => val(by(s,val(a,'milestone')),'due').localeCompare(val(by(s,val(b,'milestone')),'due')) || a.id.localeCompare(b.id));
      if (!scopes.length) make(cn);
      else for (const sc of scopes) make(cn,sc);
    }
    variants.set(source.id,copies);
  }
  for (const source of of(s,'need')) for (const need of variants.get(source.id)!) {
    need.data.parents = [...new Set(arr(source,'parents').map(id => {
      const parents = variants.get(id) || [];
      return parents.find(p => val(p,'case') === val(need,'case'))?.id || parents[0]?.id || id;
    }))];
  }
  const mappings: Item[] = [];
  for (const m of of(s,'mapping')) {
    const targets = (val(m,'caseNeed') ? placementVariants.get(val(m,'caseNeed')) : variants.get(val(m,'need'))) || [];
    targets.forEach((n,i) => {
      const {caseNeed, ...data} = m.data;
      mappings.push({...m,id:i ? fresh(m.id+'-'+n.id) : m.id,data:{...data,need:n.id}});
    });
  }
  const items = [...s.items.filter(r => !['need','caseNeed','scope','mapping'].includes(r.kind)),...needs,...mappings];
  const at = new Date().toISOString();
  const changed = items.filter(r => by(s,r.id) !== r);
  const removed = s.items.filter(r => !items.some(n => n.id === r.id));
  const events = [...changed.map(r => ({at,action:'Migrated to independent Needs',item:r.id,title:r.title})),...removed.map(r => ({at,action:'Archived legacy relationship',item:r.id,title:r.title}))];
  const next: State = {schemaVersion:2,items,version:s.version+events.length,events:[...events,...s.events]};
  return migrateNeedOwnership(next);
}
