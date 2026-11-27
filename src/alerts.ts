/**
 * Schedule-conflict projection, separate from capacity and missing-data warnings.
 * Group by milestone/revision pair and retain exact affected Needs for inspection.
 */
import {arr,by,closure,deliveryDate,isQueuedRecord,needRevisions,of,val,type Item,type State} from './model';
export type ScheduleAlert={id:string;milestone:Item;revision:Item;release:Item;needs:Item[];due:string;delivery:string};
/** One alert per late revision/milestone pair, with all affected active Needs. */
export function scheduleAlerts(s: State): ScheduleAlert[] {
  const alerts=new Map<string,ScheduleAlert>();
  for(const need of of(s,'need')) {
    if(isQueuedRecord(s,need)) continue;
    if(['Cut','Deferred'].includes(val(need,'disposition')) || val(need,'status')==='Rejected') continue;
    const milestone=by(s,val(need,'milestone')), due=val(milestone,'due');
    if(!milestone || !due) continue;
    const build=by(s,val(milestone,'build')), baseline=by(s,val(build,'base'));
    for(const id of closure(s,needRevisions(s,need))) {
      const revision=by(s,id), release=by(s,val(revision,'release')), delivery=deliveryDate(release);
      if(!revision || !release || !delivery || delivery<=due) continue;
      const covered=build && val(build,'built')<=due && (arr(build,'preview').includes(id) || val(release,'status')==='Released' && Number(val(release,'sequence'))<=Number(val(baseline,'sequence')));
      if(covered) continue;
      const key=milestone.id+'/'+id, existing=alerts.get(key);
      if(existing) existing.needs.push(need);
      else alerts.set(key,{id:key,milestone,revision,release,needs:[need],due,delivery});
    }
  }
  return [...alerts.values()].sort((a,b)=>a.due.localeCompare(b.due)||a.id.localeCompare(b.id));
}
