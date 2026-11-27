/**
 * Optional, narrowly targeted demo enrichment linking known Need IDs to scope
 * items. It illustrates precise requirements without changing general identity rules.
 */
import {arr,by,val,type Item,type State} from './model';
/** Narrow two known synthetic requirements to their matching scope; retain other links. */
export function demoNeedScopeLinks(s: State): Item[] {
  const result: Item[]=[];
  for(const [id,revision,scope] of [['need-birch2-battery','tern1','ch-tern1'],['need-birch2-overlay','map2','ch-map2']]) {
    const need=by(s,id),change=by(s,scope);
    if(need?.kind!=='need' || !val(need,'model').startsWith('demo://needs/') || change?.kind!=='change' || val(change,'revision')!==revision || !arr(need,'revisions').includes(revision)) continue;
    result.push({...need,data:{...need.data,revisions:arr(need,'revisions').filter(v=>v!==revision),revisionScopes:[...new Set([...arr(need,'revisionScopes'),scope])]}});
  }
  return result;
}
