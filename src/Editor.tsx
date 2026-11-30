/**
 * Metadata-driven authoring form plus Case/milestone relationship editing.
 * Command needs arrays describe the complete selected membership, not append-only
 * additions. Shared Case metadata is displayed live through CaseContext.
 */
import { useEffect, useRef, useState } from 'react';
import { groupTitle } from './canvas';
import { orderedCategories } from './categories';
import { X } from 'lucide-react';
import { statusLabel, isQueued, arr, fields, of, milestoneNeedChoices, activeKinds, names, draft, val, by, type Kind, type Item, type State, type CommandOptions } from './model';
export function Editor({
  s,
  initial, initialCase,
  creating,
  close,
  submit
}: {
  s: State;
  initial: Item;
  initialCase?: string;
  creating: boolean;
  close: () => void;
  submit: (item: Item, options: CommandOptions) => Promise<void>;
}) {
  const [r, set] = useState(initial),
    [selectedLinks, selectLinks] = useState<string[]>(of(s,'need').filter(n => val(n,initial.kind === 'case' ? 'case' : 'milestone') === initial.id).map(n => n.id)),
    [milestones, setMilestones] = useState<Record<string,string>>(Object.fromEntries(of(s,'need').map(n => [n.id,val(n,'milestone')]))),
    [error, setError] = useState(''),
    [busy, pending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const data = (key: string, value: string | string[]) => {
    if (key === 'case') selectLinks([]);
    set(v => ({
    ...v,
    data: {
      ...v.data,
      [key]: value,
      ...(key === 'case' && v.kind === 'need' ? {milestone:''} : {})
    }
  }));
  };
  const scopeLabel = (x: Item) => {
    const revision=by(s,val(x,'revision')), capability=by(s,val(revision,'capability'));
    return `${capability?.title || 'Capability'} r${val(revision,'sequence')} · ${val(x,'action')} ${by(s,val(x,'subcap'))?.title || x.title}`;
  };
  const caseId = r.kind === 'case' ? r.id : val(r, 'case');
  const needChoices = milestoneNeedChoices(s,caseId,r.id);
  const caseChoices = of(s,'need').filter(n => isQueued(by(s,val(n,'case'))) || val(n,'case') === r.id);
  const milestoneChoices = of(s,'milestone').filter(m => val(m,'case') === caseId);
  const toggleLink = (id: string, checked: boolean) => { selectLinks(ids => checked ? [...ids,id] : ids.filter(v => v !== id)); if(checked && r.kind==='case' && val(by(s,id),'case')!==r.id) setMilestones(v=>({...v,[id]:''})); };
  const needChecks = (items: Item[], context: 'case' | 'milestone') => items.map(n => <div key={n.id} className="needAssignmentRow"><label><input type="checkbox" checked={selectedLinks.includes(n.id)} onChange={e => toggleLink(n.id,e.target.checked)} />{n.title}<small>{n.id}{context==='case' && val(n,'case')!==r.id ? ' · From '+by(s,val(n,'case'))?.title : ''}</small></label>{context === 'case' && selectedLinks.includes(n.id) && <label>Milestone<select aria-label={'Milestone for '+n.title+' '+n.id} value={milestones[n.id] || ''} onChange={e => setMilestones(v => ({...v,[n.id]:e.target.value}))}><option value="">Unallocated</option>{milestoneChoices.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>}{context === 'milestone' && val(n,'milestone') && val(n,'milestone') !== r.id && <small>Moves from {by(s,val(n,'milestone'))?.title}</small>}</div>);
  return <dialog ref={dialog} className="editor" onCancel={e => {
    e.preventDefault();
    if (!busy) close();
  }} aria-labelledby="editor-heading">
 <header><div><small>Workspace authoring</small><h2 id="editor-heading">{creating ? 'Create record' : 'Edit ' + names[r.kind].toLowerCase()}</h2></div><button className="icon" aria-label="Close editor" onClick={close} disabled={busy}><X /></button></header>
 <form onSubmit={async e => {
      e.preventDefault();
      pending(true);
      setError('');
      try {
        await submit(r, r.kind === 'case' || r.kind === 'milestone' ? {needs:selectedLinks.map(id => ({id,...(r.kind === 'case' ? {milestone:milestones[id] || ''} : {})}))} : {});
        close();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        pending(false);
      }
    }}>
 <div className="formbody">{creating && <label>Record type<select value={r.kind} onChange={e => { set(draft(e.target.value as Kind)); selectLinks([]); }}>{activeKinds.map(k => <option key={k} value={k}>{names[k]}</option>)}</select></label>}
 <label>Title<input required maxLength={180} value={r.title} onChange={e => set({
            ...r,
            title: e.target.value
          })} autoFocus /></label>
 {fields[r.kind].filter(f=>f.key !== 'guideX').map(f => {
          let choices = f.target ? (f.target === 'category' ? orderedCategories(s) : of(s, f.target)).filter(x => x.id !== r.id) : [];
          if (r.kind === 'need' && f.key === 'milestone') choices = choices.filter(x => !!caseId && val(x,'case') === caseId);
          if (r.kind === 'change' && f.key === 'subcap' && val(r, 'revision')) choices = choices.filter(x => val(x, 'capability') === val(by(s, val(r, 'revision')), 'capability'));
          const queuedOptional=isQueued(r) && (r.kind==='case' && ['group','owner'].includes(f.key) || r.kind==='capability' && ['category','type'].includes(f.key));
          const required=f.required && !queuedOptional;
          const extra = {
            'aria-label': f.label,
            required,
            value: val(r, f.key),
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => data(f.key, e.target.value)
          };
          return f.type === 'many' ? <fieldset key={f.key}><legend>{f.label}</legend>{r.kind==='need' && f.key==='revisionScopes' && <p>Link specific scope items when this Need depends on part of a revision. The parent revision and its Product Increment are included automatically; you do not need to select the whole revision too.</p>}<div className="checks">{choices.map(x => <label key={x.id}><input type="checkbox" checked={arr(r, f.key).includes(x.id)} onChange={e => data(f.key, e.target.checked ? [...arr(r, f.key), x.id] : arr(r, f.key).filter(id => id !== x.id))} />{x.kind==='change' ? scopeLabel(x) : x.title}{x.kind === 'need' && <small>{x.id}</small>}</label>)}{!choices.length && <small>No records available</small>}</div></fieldset> : <label key={f.key}>{f.target === 'build' ? f.label + ' (archived reference)' : f.label}{f.type === 'select' || f.type === 'ref' ? <select {...extra}><option value="">{f.key==='placement' ? 'Roadmap (default)' : required ? 'Select…' : 'Not assigned'}</option>{(f.options || choices.map(x => x.id)).filter(v=>(f.key!=='group'||v!=='IRAD'||val(r,'group')==='IRAD') && (v!=='In development'||val(r,f.key)===v)).map(v => <option key={v} value={v}>{f.target ? by(s, v)?.title : f.key === 'group' ? v === 'IRAD' ? 'Strategic initiatives · IRAD' : groupTitle(v) : ['status','maturity'].includes(f.key) ? statusLabel(v) : v}</option>)}</select> : <input {...extra} type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} onInput={f.type === 'date' ? e => data(f.key, e.currentTarget.value) : undefined} />}</label>;
        })}
 {['case','capability'].includes(r.kind) && isQueued(r) && <p className="muted">Queued for Product review. Classification can be completed when you move this item to the roadmap.</p>}
 {r.kind === 'case' && <fieldset className="assignmentPicker"><legend>Needs in this Case</legend><p>Choose Needs from queued Cases to bring into this Case. Unchecking a Need moves it to the queued intake Case and clears its milestone. Each selected Need can belong to one milestone in this Case.</p><div className="checks">{needChecks(caseChoices,'case')}{!caseChoices.length && <small>No Needs available from queued Cases. Add a Need from the Case inspector.</small>}</div></fieldset>}
 {r.kind === 'milestone' && <fieldset className="assignmentPicker"><legend>Delivery scope</legend>{!caseId ? <p>Select a Case first.</p> : <><p>Select Needs already in this Case. Selecting one allocated elsewhere moves it here; unchecking removes its milestone assignment.</p><h3>Available Needs</h3><div className="checks">{needChecks(needChoices.unallocated,'milestone')}{!needChoices.unallocated.length && <small>No unallocated Needs in this Case.</small>}</div>{!!needChoices.allocated.length && <details><summary>Move from another milestone ({needChoices.allocated.length})</summary><div className="checks">{needChecks(needChoices.allocated,'milestone')}</div></details>}</>}</fieldset>}
 {r.kind === 'need' && <CaseContext s={s} caseId={caseId} />}
 {r.kind === 'need' && <p className="muted">This Need is an independent record. Assign it to one Case and, optionally, one milestone within that Case. Similar Needs can link to the same capabilities.</p>}
 <label>Notes<textarea rows={3} value={r.notes} onChange={e => set({
            ...r,
            notes: e.target.value
          })} /></label>
 {error && <div role="alert" className="error">{error}</div>}</div>
 <footer><button type="button" className="btn" onClick={close} disabled={busy}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save ' + names[r.kind].toLowerCase()}</button></footer></form></dialog>;
}

export function CaseContext({s,caseId}:{s:State;caseId:string}) {
 const c=by(s,caseId);
 return <section className="caseContext" aria-label="Inherited Case context"><h3>Case context</h3>{c ? <><small>Inherited from {c.title}; edit the Case to update these details.</small><dl>{['owner','poc','stakeholderTeam','source','group'].map(key=><div key={key}><dt>{fields.case.find(f=>f.key===key)?.label}</dt><dd>{val(c,key) || 'Not provided'}</dd></div>)}</dl></> : <p>Select a Case to see its owner, point of contact, and source.</p>}</section>;
}
