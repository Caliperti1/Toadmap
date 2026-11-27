/**
 * Additive synthetic scope descriptions and estimates for planning demonstrations.
 * Existing user-authored notes, hours and allocations take precedence.
 */
import { apply, by, of, val, type Item, type State } from './model';

/** Additive synthetic examples: preserve user notes, estimates, allocations and existing records. */
export function demoScopeExamples(s: State): Item[] {
  const revisions: Record<string,[string,string]> = {
    map2: ['120','Prepare the shared map for the Birch evaluation and Cove showcase. Operators can create named overlays, control overlay visibility and edit reference pins without losing their selection. Acceptance: save and reload two overlays, switch between them, and verify pin edits remain attached to the correct overlay. Planning: split persistence, map controls and regression testing into Jira stories; review empty-overlay and large-map behavior before acceptance.'],
    tern1: ['160','Connect the Tern battery feed to the common Vehicle health interface for Birch acceptance. Deliver telemetry normalization, recovery after a dropped link and protocol compatibility checks in this revision. Acceptance: replay normal, missing and out-of-order samples; reconnect without duplicate readings; show an actionable error for an unsupported protocol. Dependency: Vehicle health r1. Planning gap: confirm the simulator packet contract and bench access before committing integration stories.'],
    work2: ['80','Make operator workspaces repeatable across planning sessions. Add named layout presets, improve saved-view restoration and provide a safe reset to the default layout. Acceptance: create two presets, restart the app, restore each and reset without deleting the presets. Planning: separate storage migration, preset controls and usability review; obtain operator feedback on the default layout before closing the Epic.'],
    log1: ['120','Provide a consistent vehicle-event timeline for the controller showcase. Capture timestamp, vehicle identity, severity and source while keeping the operator timeline responsive. Acceptance: replay a mixed-vehicle session and verify ordering, filtering and retention across restart. Planning: separate ingestion, timeline presentation and replay regression; the existing synthetic bench report is demo evidence, with integration acceptance still to be scheduled.'],
    health2: ['120','Extend Vehicle health with inspectable battery history for fleet troubleshooting. Preserve source timestamps and identify missing samples so operators can distinguish a telemetry gap from a real battery change. Acceptance: inspect a replay with a ten-minute gap and compare history against recorded source samples. Planning gap: agree retention duration and representative dataset size before finalizing performance stories.'],
    log2: ['120','Export a selected window of vehicle activity for engineering review. Include vehicle identity, timestamps, severity and source fields with stable column names. Acceptance: export a filtered session and reconcile the row count and timestamps with the on-screen timeline. Dependency: Vehicle event log r1. Planning gap: confirm the receiving analyst workflow and maximum export size; access policy and format sign-off remain open.'],
  };
  const eligible = (id: string) => {
    const r=by(s,id);
    return r?.kind==='revision' && val(r,'model')==='demo://model/'+id && val(by(s,val(r,'release')),'status')!=='Released';
  };
  const additions: [string,string,string,string,string][] = [
    ['map2','map-overlay-visibility','Overlay visibility controls','Add','Provide per-overlay show/hide controls and persist visibility with the saved map. Acceptance: toggle two overlapping overlays independently, reload and retain both settings.'],
    ['tern1','tern-reconnect','Connection recovery','Add','Detect a dropped telemetry link, retry with bounded backoff and restore the feed without duplicate samples. Acceptance: disconnect during replay, reconnect and verify the stale indicator clears only after a fresh reading.'],
    ['tern1','tern-handshake','Protocol compatibility checks','Add','Read the peer protocol version before accepting telemetry and reject unsupported versions with a clear diagnostic. Acceptance: exercise supported, missing and incompatible version responses in the simulator.'],
    ['work2','workspace-reset','Reset workspace layout','Add','Restore the default panel layout while retaining named presets. Acceptance: reset a customized layout, then reopen the saved preset and verify no user configuration was lost.'],
    ['map2','mapa','Reference pins','Improve','Allow pin labels and coordinates to be edited within a named overlay while preserving pin identity. Acceptance: update a pin, switch overlays and reload; selection and coordinates must remain correct.'],
    ['work2','workspacea','Saved views','Improve','Restore the selected vehicle, map extent and visible panels together when reopening a saved view. Acceptance: restore two distinct views across restart and handle a missing vehicle gracefully.'],
  ];
  const descriptions: Record<string,string> = {
    map2:'Create, rename and persist named map overlays. Acceptance: save two overlays, reload and verify their names and contents independently. Coordinate the persistence contract with overlay visibility and pin editing stories.',
    tern1:'Normalize Tern battery packets into the common health model, including source timestamps and stale-data flags. Acceptance: replay missing, delayed and out-of-order samples without presenting an old reading as current.',
    work2:'Create and select named panel-layout presets. Acceptance: save two layouts, restart and restore each arrangement. Include keyboard access and a clear unsaved-change indication in the UI review.',
    log1:'Capture vehicle events with source, severity and timestamp. Acceptance: replay mixed-vehicle events, verify deterministic ordering and confirm retained records survive restart.',
    health2:'Store and display timestamped battery history with visible gaps. Acceptance: reconcile sampled values against replay input and distinguish missing data from a zero reading.',
    log2:'Export the selected time window and vehicle filter to an analyst-readable file. Acceptance: reconcile exported rows with the timeline and include a stable header even for an empty result.',
  };
  const result: Item[]=[];
  for(const [rev,id,title,,notes] of additions) if(eligible(rev) && !by(s,id)) {
    result.push({id,kind:'subcap',title,notes,data:{capability:val(by(s,rev),'capability')}});
  }
  for(const [id,[hours,notes]] of Object.entries(revisions)) if(eligible(id)) {
    const r=by(s,id)!;
    if(!r.notes.trim() || !val(r,'plannedHours').trim()) result.push({...r,notes:r.notes.trim()?r.notes:notes,data:{...r.data,plannedHours:val(r,'plannedHours').trim()?val(r,'plannedHours'):hours}});
    const scope=by(s,'ch-'+id);
    if(scope?.kind==='change' && !scope.notes.trim()) result.push({...scope,notes:descriptions[id]});
  }
  for(const [rev,subcap,title,action,notes] of additions) if(eligible(rev) && !of(s,'change').some(c=>val(c,'revision')===rev && val(c,'subcap')===subcap)) {
    result.push({id:'demo-scope-'+rev+'-'+subcap,kind:'change',title:action+' '+title,notes,data:{revision:rev,subcap,action,maturity:val(by(s,rev),'maturity')}});
  }
  return result;
}

export function enrichDemoScope(s: State): State {
  return demoScopeExamples(s).reduce((state,item)=>apply(state,{version:state.version,item}),s);
}
