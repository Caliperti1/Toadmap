/** Product terminology upgrade, shared by server and browser storage.
 * Only conventional R<number> titles matching their sequence are renamed. IDs,
 * allocations, custom names and immutable historical payloads remain untouched.
 * This metadata-only migration can relabel a delivered baseline; ordinary commands
 * still enforce delivered-history locks. Callers archive the state before saving.
 */
import {val, validate, type State} from './model';

export function migrateProductIncrements(s: State): State {
  const changed = s.items.filter(r => r.kind === 'release' && /^R[1-9]\d*$/.test(r.title)
    && Number(r.title.slice(1)) === Number(val(r, 'sequence')));
  if (!changed.length) return s;
  const ids = new Set(changed.map(r => r.id));
  const items = s.items.map(r => ids.has(r.id) ? {...r, title: 'PI' + r.title.slice(1)} : r);
  const at = new Date().toISOString();
  const events = items.filter(r => ids.has(r.id)).map(r => ({at, action:'Renamed Product Increment', item:r.id, title:r.title}));
  const next = {...s, items, version:s.version + events.length, events:[...events,...s.events]};
  validate(next);
  return next;
}
