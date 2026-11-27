/**
 * Ordered product category definitions and an idempotent display-label upgrade.
 * Preserve record IDs so existing Capability references remain valid.
 */
import { apply, by, of, type Item, type State } from './model';

// Retain the existing category IDs so capability and historical references survive.
export const roadmapCategories = [
  { id: 'cat-core', title: 'Core' },
  { id: 'cat1', title: 'Platform control', previous: 'Vehicle behaviors' },
  { id: 'cat-comms', title: 'Comms' },
  { id: 'cat-sensors', title: 'Sensors and effectors' },
  { id: 'cat0', title: 'GUI/COP', previous: 'Controller behaviors' },
  { id: 'cat2', title: 'Integration/adapters', previous: 'Adapters' },
  { id: 'cat-infra', title: 'Deployment/infra' },
  { id: 'cat-sustainment', title: 'Test and sustainment' },
];

export function orderedCategories(s: State): Item[] {
  const rank = (id: string) => {
    const index = roadmapCategories.findIndex(c => c.id === id);
    return index < 0 ? roadmapCategories.length : index;
  };
  return of(s, 'category').sort((a, b) => rank(a.id) - rank(b.id) || a.title.localeCompare(b.title));
}

/** Idempotent upgrade for saved browser and PostgreSQL workspaces. */
export function migrateCategories(s: State): State {
  let next = s;
  for (const category of roadmapCategories) {
    const old = by(next, category.id);
    if (old && (old.kind !== 'category' || old.title !== category.previous)) continue;
    next = apply(next, {
      version: next.version,
      item: old ? { ...old, title: category.title } : {
        id: category.id, kind: 'category', title: category.title, notes: '', data: {},
      },
    });
  }
  return next;
}
