import { migrateProductIncrements } from './migrate-product-increments';
/**
 * Persistence boundary selected by the generated HTML data-mode attribute.
 * Standalone mode migrates/writes localStorage; server mode uses the Fastify API.
 * These stores are independent. Web Locks coordinate browser writes when available.
 */
import {applyIntake,type IntakeSubmission} from './intake';
import { apply, type State, type Item, type CommandOptions } from './model';
import { adjustDemoReleases } from './demo-releases';
import { migrateNeedOwnership } from './migrate-need-ownership';
import { migrateNeeds } from './migrate-needs';
import { migrateCategories } from './categories';
import { seed } from './seed';
export const preview = document.documentElement.dataset.mode === 'standalone';
const key = 'toadmap.synthetic.v1';
function current(): State {
  const value = localStorage.getItem(key);
  const original: State = value ? JSON.parse(value) : seed();
  const upgraded = adjustDemoReleases(migrateCategories(migrateNeedOwnership(migrateNeeds(original))));
  const migrated = migrateProductIncrements(upgraded);
  if (value && migrated !== upgraded && !localStorage.getItem(key+'.before-product-increments')) localStorage.setItem(key+'.before-product-increments',JSON.stringify(upgraded));
  if (value && (original.schemaVersion||1) < 2 && !localStorage.getItem(key+'.before-independent-needs')) localStorage.setItem(key+'.before-independent-needs',value);
  if (value && migrated.items.some(r=>r.id==='r3') && !original.items.some(r=>r.id==='r3') && !localStorage.getItem(key+'.before-r3-r4')) localStorage.setItem(key+'.before-r3-r4',value);
  if (value && (original.schemaVersion||1)<3 && !localStorage.getItem(key+'.before-required-case')) localStorage.setItem(key+'.before-required-case',value);
  if (migrated !== original) localStorage.setItem(key, JSON.stringify(migrated));
  return migrated;
}
export async function load(): Promise<State> {
  if (preview) return current();
  const r = await fetch('/api/state', {
    cache: 'no-store'
  });
  if (!r.ok) throw new Error('Could not open the local database.');
  return r.json();
}
export async function save(version: number, item: Item, options: CommandOptions = {}): Promise<State> {
  if (preview) {
    const write = () => {
      const s = apply(current(), {
        version,
        item, ...options
      });
      localStorage.setItem(key, JSON.stringify(s));
      return s;
    };
    return navigator.locks ? navigator.locks.request(key, write) : write();
  }
  const r = await fetch('/api/command', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      version,
      item, ...options
    })
  });
  const result = await r.json();
  if (!r.ok) throw new Error(result.error || 'Could not save.');
  return result;
}

export async function submitIntake(input:IntakeSubmission):Promise<State> {
  if(preview) {
    const write=()=>{const s=applyIntake(current(),input);localStorage.setItem(key,JSON.stringify(s));return s;};
    return navigator.locks ? navigator.locks.request(key,write) : write();
  }
  const r=await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  const result=await r.json();if(!r.ok) throw new Error(result.error || 'Could not submit intake.');return result;
}
