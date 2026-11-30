/**
 * Application shell and orchestration: sidebar pages, search, selection/details,
 * record editing, Horizon 0 confirmation and Undo. The UI delegates persistence to
 * store.ts and derives business meaning from model.ts rather than duplicating it.
 */
import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Inbox, GitBranch, Layers3, History, Plus, Search, X, ArrowLeft, ChevronRight, ArrowUpRight, SlidersHorizontal, Map, Folder, PanelRightClose, Undo2, Download, Diamond, Milestone, PanelLeftClose, PanelLeftOpen, Layers, Columns2 } from 'lucide-react';
import Board, { shortDate, type CanvasCreate } from './Board';
import { groupTitle } from './canvas';
import { orderedCategories } from './categories';
import {demoWorkspace} from './workspace';
import { Intake } from './IntakePage';
import { ReleaseSummary } from './ReleaseSummary';
import { Editor, CaseContext } from './Editor';
import { ScheduleAlerts } from './ScheduleAlerts';
import { scheduleAlerts } from './alerts';
import { statusLabel, isQueued, by, connections, horizonZeroImpact, draft, fields, activeKinds, levels, milestoneAssessment, names, of, risk, schedule, needDelivery, supportedScope, val, type State, type Item, type Kind, type CommandOptions } from './model';
import * as storage from './store';
import './style.css';
type Page = 'Roadmap' | 'Intake' | 'Product Increment summary' | 'Records' | 'Activity';
function exportText(filename: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], {
      type
    })),
    a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function ReleasePlanning({ s, release, select }: { s: State; release: Item; select: (r: Item) => void }) {
  const plan = schedule(s, release);
  const weeks = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  const showDriver = (m: Item) => <button key={m.id} onClick={() => select(m)}>{shortDate(val(m, 'due'))} · {by(s, val(m, 'case'))?.title} / {m.title}</button>;
  return <section className="planningSummary" aria-label="Product Increment planning">
    <h3>Delivery dates</h3>
    <div className="infobox"><b>{plan.dateRisk}</b>
      <small>Earliest committed Must</small>{plan.drivers.length ? plan.drivers.map(showDriver) : <b>None</b>}
      <small>Earliest contractual Must</small>{plan.contract ? showDriver(plan.contract) : <b>None</b>}
      <small>Engineering feasible / delivery forecast</small><b>{shortDate(val(release, 'feasible'))} / {shortDate(val(release, 'forecast'))}</b>
    </div>
    <h3>Engineering capacity</h3>
    <div className="infobox">
      <small>Allocated / available team-weeks</small>
      <b>{plan.load === null ? 'Unknown' : weeks(plan.load)} / {plan.available === null ? 'Unknown' : weeks(plan.available)}</b>
      {plan.available === null && <p>Missing {['capacity', 'reserve'].filter(k => !val(release, k)).map(k => k === 'capacity' ? 'gross capacity' : 'reserve').join(' and ')}.</p>}
      {plan.overBy > 0 && <p className="warning">{plan.load === null ? 'At least ' : ''}{weeks(plan.overBy)} team-weeks over capacity.</p>}
      {plan.missingEstimates.length > 0 && <><small>{weeks(plan.estimatedLoad)} team-weeks estimated. Missing estimates</small>{plan.missingEstimates.map(rev => <button key={rev.id} onClick={() => select(rev)}>{rev.title}</button>)}</>}
    </div>
  </section>;
}

const relatedTitles: Record<Kind, string> = {
  case: 'Cases', need: 'Needs', caseNeed: 'Case Needs', milestone: 'Milestones',
  scope: 'Milestone Needs', category: 'Categories', capability: 'Capabilities',
  subcap: 'Sub-capabilities', revision: 'Revisions', change: 'Revision scope items',
  release: 'Product Increments', build: 'Archived build references', deployment: 'Deployments',
  evidence: 'Evidence', defect: 'Defects', snapshot: 'Snapshots', mapping: 'Coverage mappings',
};

function Detail({
  s,
  r,
  select,
  jump,
  edit,
  close,
  move, create, queue
}: {
  s: State;
  r: Item;
  select: (r: Item) => void;
  jump: (r: Item) => void;
  edit: (r: Item) => void;
  close: () => void;
  create: CanvasCreate;
  queue: (r:Item)=>void;
  move: (r: Item, id: string) => void;
}) {
  const rel = by(s, val(r, 'release'));
  const immutable = r.kind === 'build' || r.kind === 'snapshot' || r.kind === 'release' && val(r, 'status') === 'Released' || r.kind === 'revision' && val(rel, 'status') === 'Released' || r.kind === 'change' && val(by(s, val(by(s, val(r, 'revision')), 'release')), 'status') === 'Released';
  const links = connections(s, r);
  const visible = (x: Item) => ['release', 'category', 'milestone', 'case', 'need', 'capability', 'revision', 'subcap', 'change'].includes(x.kind);
  const assessment = r.kind === 'milestone' ? milestoneAssessment(s, r) : null;
  return <aside className="drawer"><div className="drawerbar"><span>Record detail</span><button className="icon" aria-label="Close details" onClick={close}><PanelRightClose size={17} /></button></div>
 <small className="eyebrow">{r.kind === 'build' ? 'Archived build' : names[r.kind]}</small><h2>{r.title}</h2>{r.kind === 'need' && <small className="recordIdentity">{r.id}</small>}{r.notes && <p>{r.notes}</p>}
 <div className="actions">{visible(r) && <button className="btn" onClick={() => jump(r)}>Show on roadmap <ArrowUpRight size={14} /></button>}{!immutable && <button className="btn" onClick={() => edit(r)}>Edit</button>}</div>
 {r.manifest && <button className="btn" onClick={() => exportText(r.title.replace(/[^a-z0-9]/gi, '-') + '.json', r.manifest!, 'application/json')}><Download size={14} />Download {r.kind === 'snapshot' ? 'snapshot' : 'manifest'}</button>}
 {assessment && <div className="infobox"><b>{assessment.status}</b><small>{val(r, 'dateKind')} · {shortDate(val(r, 'due'))}</small>
   {assessment.findings.map(({ record, reason }) => <p key={record.id}><button onClick={() => select(record)}>{record.title}</button><br />{reason}</p>)}</div>}
 {r.kind === 'release' && <ReleasePlanning s={s} release={r} select={select} />}
 <dl>{fields[r.kind].filter(f => !['many'].includes(f.type) && !(r.kind === 'release' && ['forecast','feasible'].includes(f.key)) && val(r, f.key)).map(f => <div key={f.key}><dt>{f.label}</dt><dd>{f.target ? <button onClick={() => select(by(s, val(r, f.key))!)}>{by(s, val(r, f.key))?.title} ↗</button> : f.key === 'group' ? groupTitle(val(r,f.key)) : ['status','maturity'].includes(f.key) ? statusLabel(val(r, f.key)) : val(r, f.key)}</dd></div>)}</dl>
 {r.kind === 'need' && <CaseContext s={s} caseId={val(r,'case')} />}
 {r.kind === 'revision' && !immutable && <label>Move to Product Increment<select aria-label="Move to Product Increment" value={val(r, 'release')} onChange={e => move(r, e.target.value)}><option value="">Unscheduled</option>{of(s, 'release').filter(x => val(x, 'status') !== 'Released').map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
 {r.kind === 'revision' && <button className="btn" onClick={() => exportText('Epic-brief.md', ['# ' + r.title, r.notes, 'Epic: ' + val(r, 'epic'), 'Model: ' + val(r, 'model'), 'Product Increment: ' + (rel?.title || 'Unscheduled'), '', '## Scope', ...of(s, 'change').filter(x => val(x, 'revision') === r.id).map(x => '- ' + val(x, 'action') + ' ' + by(s, val(x, 'subcap'))?.title), '', '## Linked demand', ...links.filter(x => x.kind === 'need').map(x => '- ' + x.title)].join('\n'))}><Download size={14} />Epic brief</button>}
 {r.kind === 'milestone' && <><h3>Delivery scope</h3>{of(s, 'need').filter(x => val(x, 'milestone') === r.id).map(x => {
        const d = needDelivery(s, x);
        return <button className={'linkrow ' + (d.disposition === 'Cut' ? 'cut' : '')} key={x.id} onClick={() => select(x)}><span>{d.need?.title}<small>{d.priority} · {d.disposition}</small></span><ChevronRight size={14} /></button>;
      })}</>}
 {r.kind === 'release' && <><h3>{val(r, 'status') === 'Released' ? 'Delivered scope' : 'Planned effective scope'}</h3>{supportedScope(s, r).map(x => <button className="linkrow" key={x.id} onClick={() => select(x)}><span>{x.title}<small>{by(s, val(x, 'capability'))?.title}</small></span><ChevronRight size={14} /></button>)}</>}
 {[...activeKinds, 'build' as const].map(kind => ({kind, records: links.filter(x => x.kind === kind)})).filter(group => group.records.length).map(group => <section key={group.kind} className="relatedGroup" aria-label={relatedTitles[group.kind]}><h3>{relatedTitles[group.kind]} <em>{group.records.length}</em></h3>{group.records.map(x => <button key={x.id} className="linkrow" onClick={() => select(x)}><span>{x.title}{x.kind === 'need' && <small>{by(s,val(x,'case'))?.title || 'Unassigned'} · {by(s,val(x,'milestone'))?.title || 'No milestone'} · {x.id}</small>}</span><ChevronRight size={14} /></button>)}</section>)}
 {['case','capability'].includes(r.kind) && <button className="btn inspectorCreate" onClick={()=>isQueued(r)?edit({...r,data:{...r.data,placement:'Roadmap'}}):queue(r)}>{isQueued(r)?'Move to roadmap':'Move to queue'}</button>}
 {r.kind === 'capability' && <button className="primary inspectorCreate" onClick={()=>create('revision',{capability:r.id})}><Plus size={15}/>Add revision</button>}
 {r.kind === 'case' && <div className="actions inspectorCreate"><button className="btn" onClick={()=>create('need',{case:r.id},r.id)}>Add Need</button><button className="btn" onClick={()=>edit(r)}>Manage Needs</button></div>}
 {r.kind === 'need' && <button className="btn inspectorCreate" onClick={()=>edit(r)}>Assign Case / milestone</button>}
 {r.kind === 'milestone' && <div className="actions inspectorCreate"><button className="btn" onClick={()=>edit(r)}>Manage delivery scope</button><button className="btn" onClick={()=>create('need',{case:val(r,'case'),milestone:r.id},val(r,'case'))}>Add Need</button></div>}
 </aside>;
}
function App() {
  const [s, S] = useState<State | null>(null),
    [page, P] = useState<Page>('Roadmap'),
    [selected, sel] = useState(''),
    [alertId, setAlertId] = useState(''),
    [dark,setDark] = useState(()=>localStorage.getItem('toadmap.theme')==='dark'),
    [autoFocus,setAutoFocus] = useState(()=>localStorage.getItem('toadmap.autoFocus')!=='false'),
    [query, Q] = useState(''),
    [searchKind,setSearchKind] = useState<Kind|''>(''),
    [searchOpen, searching] = useState(false),
    [kind, K] = useState<Kind>('case'),
    [riskFilter, setRiskFilter] = useState(''),
    [editor, E] = useState<{
      r: Item;
      create: boolean;
      caseId?: string;
    } | null>(null),
    [error, err] = useState(''),
    [toast, msg] = useState(''),
    [category, F] = useState(''),
    [subrows, subs] = useState(false),
    [palette, showPalette] = useState(true),
    [filters, filtersOpen] = useState(false),
    [jump, J] = useState<{
      id: string;
      n: number;
    } | null>(null),
    [back, B] = useState(0),
    [canBack, CB] = useState(false),
    [undo, U] = useState<{
      r: Item;
      version: number;
    } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(()=>{document.title=(s?.workspace?.name || demoWorkspace.name)+' · Toadmap';},[s?.workspace?.name]);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('toadmap.theme',dark?'dark':'light');},[dark]);
  useEffect(()=>{localStorage.setItem('toadmap.autoFocus',String(autoFocus));},[autoFocus]);
  async function reload() {
    try {
      S(await storage.load());
      err('');
    } catch (e) {
      err((e as Error).message);
    }
  }
  useEffect(() => {
    void reload();
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === 'Escape') {
        searching(false);
        filtersOpen(false);
        if (!document.querySelector('dialog[open]')) {sel('');setAlertId('');}
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => msg(''), 6500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (!s) return <main className="loading"><h1>Toadmap</h1><p>{error || 'Opening workspace…'}</p>{error && <button onClick={reload}>Retry</button>}</main>;
  const identity=s.workspace || demoWorkspace;
  const state = s,
    r = by(s, selected),
    releases = of(s, 'release'),
    revs = of(s, 'revision');
  const alerts=scheduleAlerts(s);
  const activeAlert=alerts.find(a=>a.id===alertId) || null;
  const clearSelection=()=>{sel('');setAlertId('');};
  const select = (x: Item) => {
    setAlertId('');
    sel(x.id);
    searching(false);
    Q('');
  };
  async function guardedSave(version: number, item: Item, options: CommandOptions = {}) {
    const affected = horizonZeroImpact(state, item);
    if (affected.length) {
      if (!window.confirm('Horizon 0 — this change affects the current Product Increment work window.\n\nThis change affects: ' + affected.map(r => r.title).join(', ') + '.\nCoordinate with the scrum master before changing active scope or delivery.\n\nContinue with this change?')) throw new Error('Horizon 0 change canceled. No changes saved.');
      options = {...options, confirmHorizon0: true};
    }
    return storage.save(version, item, options);
  }
  async function save(item: Item, options: CommandOptions = {}) {
    const next = await guardedSave(state.version, item, options);
    S(next);
    U(null);
    sel(item.id);
    setAlertId('');
    msg(names[item.kind] + ' saved.');
    return next;
  }
  async function move(item: Item, id: string) {
    if (id === val(item, 'release')) return;
    try {
      const next = await save({
        ...item,
        data: {
          ...item.data,
          release: id
        }
      });
      U({
        r: item,
        version: next.version
      });
      const newRisk = of(next, 'milestone').filter(x => risk(next, x) === 'At risk' && risk(state, x) !== 'At risk');
      const newUnknown = of(next, 'milestone').filter(x => risk(next, x) === 'Unknown' && risk(state, x) !== 'Unknown');
      const changes = [
        newRisk.length && 'Newly at risk: ' + newRisk.map(x => x.title).join(', '),
        newUnknown.length && 'Now unknown: ' + newUnknown.map(x => x.title).join(', ')
      ].filter(Boolean);
      msg('Moved to ' + (by(next, id)?.title || 'Unscheduled') + ' · ' + (changes.join(' · ') || 'No new milestone risks'));
    } catch (e) {
      err((e as Error).message);
    }
  }
  const jumpTo = (x: Item) => {
    select(x);
    P('Roadmap');
    F('');
    J({
      id: x.id,
      n: Date.now()
    });
  };
  const searchMatches=s.items.filter(x=>activeKinds.includes(x.kind) && (!searchKind || x.kind===searchKind) && (x.title+' '+x.id+' '+Object.values(x.data).join(' ')).toLowerCase().includes(query.toLowerCase()));
  const recordList = of(s, kind).filter(item => kind !== 'milestone' || !riskFilter || risk(s, item) === riskFilter).sort((a, b) => a.title.localeCompare(b.title));
  const navigate = (p: Page) => {
    P(p);
    clearSelection();
    CB(false);
    J(null);
  };
  const create: CanvasCreate = (k, preset = {}, caseId) => {
    const item = draft(k);
    const context = caseId || (r?.kind === 'case' ? r.id : val(r, 'case'));
    if (k === 'case') {
      const today = new Date();
      item.data.introduced = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
    }
    if ((k === 'milestone' || k === 'need') && context) item.data.case = context;
    if (k === 'release') {
      item.data.sequence = String(1+Math.max(0,...releases.map(v=>Number(val(v,'sequence')))));
      item.title = 'PI' + item.data.sequence;
    }
    if (k === 'capability' && r?.kind === 'category') item.data.category = r.id;
    if (k === 'revision' && typeof preset.capability === 'string') {
      const cap = by(state,preset.capability);
      item.data.sequence = String(1+Math.max(0,...revs.filter(v=>val(v,'capability')===cap?.id).map(v=>Number(val(v,'sequence')))));
      item.title = (cap?.title + ' rev ' + item.data.sequence).slice(0,180);
      item.data.release = isQueued(cap) ? '' : [...releases].filter(v=>val(v,'status')!=='Released').sort((a,b)=>Number(val(a,'sequence'))-Number(val(b,'sequence')))[0]?.id || '';
    }
    Object.assign(item.data, preset);
    E({r:item,create:true,caseId:context});
  };
  async function submitIntake(input:Parameters<typeof storage.submitIntake>[0]) {
    try {const next=await storage.submitIntake(input);S(next);U(null);}
    catch(e) {try {S(await storage.load());} catch {} throw e;}
  }
  async function updateCanvas(item: Item, data: Item['data'], beforeCase?:string|null) {
    try {
      const next = await save({...item,data:{...item.data,...data}}, {beforeCase});
      if (beforeCase === undefined) U({r:item,version:next.version});
    } catch (e) { err((e as Error).message); }
  }
  const paletteItems = [['case','Case',Folder],['need','Need',Diamond],['capability','Capability',Layers],['release','Product Increment',Columns2],['milestone','Milestone',Milestone]] as const;
  return <div className="shell"><aside className="nav"><div className="brand"><span className="brandmark"><GitBranch /></span>Toadmap</div><div className="ws"><span className="wslogo">{identity.name.slice(0,1).toUpperCase()}</span><div><b>{identity.name}</b><small>{identity.description}</small></div></div><span className="navlabel">Workspace</span>
 {([['Roadmap', Map], ['Intake', Inbox], ['Product Increment summary', Columns2], ['Records', Layers3], ['Activity', History]] as const).map(([p, I]) => <button key={p} className={'navitem ' + (page === p ? 'active' : '')} onClick={() => navigate(p)}><I size={17} />{p}</button>)}
 {page === 'Roadmap' && <section className="palette"><button className="paletteHeading" aria-label="Toggle canvas palette" aria-expanded={palette} onClick={()=>showPalette(!palette)}><span>Canvas palette</span>{palette?<PanelLeftClose size={15}/>:<PanelLeftOpen size={15}/>}</button>
 {palette && <div className="paletteItems">{paletteItems.map(([type,label,Icon])=><button className={'paletteItem pal-'+type} key={type} aria-label={'Add '+label} title={'Add '+label+' or drag onto canvas'} draggable onDragStart={e=>{e.dataTransfer.setData('application/toadmap-record',type);e.dataTransfer.effectAllowed='copy';}} onClick={()=>create(type)}><i><Icon size={16}/></i><b>{label}</b><Plus size={12}/></button>)}</div>}</section>}
 <div className="navfoot"><i />{storage.preview ? 'Browser demo' : 'PostgreSQL'}<small>{identity.mode==='demo'?'Synthetic workspace':'Product workspace'}</small></div></aside>
 <main><header className="top"><div className="crumb">{identity.name} <ChevronRight size={13} /><b>{page}</b></div><div className="search"><Search size={15} /><select aria-label="Search record type" value={searchKind} onChange={e=>{setSearchKind(e.target.value as Kind|'');searching(true);}}><option value="">All types</option>{activeKinds.map(k=><option key={k} value={k}>{names[k]}</option>)}</select><input ref={search} placeholder="Find any record…" aria-label="Find any record" value={query} onFocus={() => searching(true)} onChange={e => {
            Q(e.target.value);
            searching(true);
          }} /><kbd>⌘ K</kbd>
 {searchOpen && (query || searchKind) && <div className="results">{searchMatches.slice(0,12).map(x => <button key={x.id} onClick={() => select(x)}><b>{x.title}</b><small>{names[x.kind]}</small></button>)}{!searchMatches.length && <small>No matching records</small>}</div>}</div></header>
 <section className="heading"><div><div className="eyebrow"><span className="greenline" /> {identity.name} workspace</div><h1>{page === 'Roadmap' ? 'Product roadmap' : page === 'Intake' ? 'Stakeholder intake' : page === 'Records' ? 'Record library' : page === 'Product Increment summary' ? 'Product Increment summary' : 'Workspace activity'}</h1></div><ScheduleAlerts s={s} alerts={alerts} select={a=>{P('Roadmap');sel(a.milestone.id);setAlertId(a.id);searching(false);J(null);}} /></section>
 {error && <div className="error" role="alert">{error} <button onClick={reload}>Reload workspace</button><button onClick={() => err('')}>Dismiss</button></div>}
 <div className="workarea"><section className="content">{page === 'Roadmap' ? <> <Board controls={<>
<div className="toolbarActions">{canBack && <button className="btn" onClick={() => B(x => x + 1)}><ArrowLeft size={14} />Back</button>}{undo && <button className="btn" onClick={async () => {
                  try {
                    S(await guardedSave(undo.version, undo.r));
                    U(null);
                    msg('Canvas move undone.');
                  } catch (e) {
                    err((e as Error).message);
                  }
                }}><Undo2 size={14} />Undo</button>}<button className="btn" onClick={() => filtersOpen(!filters)} aria-expanded={filters}><SlidersHorizontal size={14} />Filters</button></div>
 {filters && <div className="filterbar"><label>Category <select value={category} onChange={e => F(e.target.value)}><option value="">All categories</option>{orderedCategories(s).map(x => <option value={x.id} key={x.id}>{x.title}</option>)}</select></label><label><input type="checkbox" checked={subrows} onChange={e => subs(e.target.checked)} />Expand sub-capabilities</label><button className="btn" onClick={() => window.print()}>Print draft</button></div>}
 </>} dark={dark} toggleTheme={()=>setDark(v=>!v)} autoFocus={autoFocus} toggleFocus={()=>setAutoFocus(v=>!v)} alert={activeAlert} create={create} clear={clearSelection} update={updateCanvas} s={s} selected={selected} related={new Set(r ? connections(s, r).map(x => x.id) : [])} select={select} move={move} jump={jump} back={back} onBack={CB} filter={category} subrows={subrows} />
 <div className="legend">{levels.map((l, i) => <span key={l}><i className={'dot d' + i} />{statusLabel(l)}</span>)}<small>Draft plan</small></div></> : page === 'Intake' ? <Intake s={s} review={jumpTo} submit={submitIntake}/> : page === 'Product Increment summary' ? <ReleaseSummary s={s} select={select} edit={r => E({r, create:false})} /> : page === 'Records' ? <>
 <div className="tools"><label className="recordtype">Record type <select aria-label="Browse record type" value={kind} onChange={e => { K(e.target.value as Kind); setRiskFilter(''); }}>{activeKinds.map(k => <option value={k} key={k}>{names[k]}</option>)}</select></label>{kind === 'milestone' && <label className="recordtype">Schedule <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)}><option value="">All milestones</option>{['At risk', 'Unknown', 'Potentially feasible', 'No hard demand'].map(status => <option key={status}>{status}</option>)}</select></label>}<span className="muted">{recordList.length} records</span></div><div className="list"><div className="listhead">Record <span>Details</span></div>{recordList.map(x => <button key={x.id} className={'record ' + (x.id === selected ? 'chosen' : '')} onClick={() => select(x)}><b>{x.title}</b><span>{x.kind === 'need' ? [by(s,val(x,'case'))?.title || 'Unassigned',by(s,val(x,'milestone'))?.title || 'No milestone',x.id].join(' · ') : fields[x.kind].filter(f => val(x, f.key)).slice(0, 2).map(f => f.target ? by(s, val(x, f.key))?.title : ['status','maturity'].includes(f.key) ? statusLabel(val(x, f.key)) : val(x, f.key)).join(' · ')}</span><ChevronRight size={14} /></button>)}{!recordList.length && kind === 'milestone' && riskFilter ? <p>No milestones match this schedule filter.</p> : !recordList.length && <button className="btn" onClick={() => create(kind)}>Create first {names[kind].toLowerCase()}</button>}</div></> : <div className="list"><h3>Recent changes</h3>{!s.events.length && <p>Changes appear here when a record is created or edited.</p>}{s.events.map((e, i) => <button className="record" key={i} onClick={() => by(s, e.item) && select(by(s, e.item)!)}><b>{e.action} · {e.title}</b><span>{new Date(e.at).toLocaleString()}</span></button>)}</div>}</section>
 {r && <Detail queue={item=>{void save({...item,data:{...item.data,placement:'Queue'}}).catch(e=>err((e as Error).message));}} create={create} s={s} r={r} close={clearSelection} select={select} jump={jumpTo} edit={r => E({
          r,
          create: false
        })} move={move} />}</div></main>
 {toast && <div role="status" className="toast">{toast}<button onClick={() => msg('')} aria-label="Dismiss notification"><X size={13} /></button></div>}
 {editor && <Editor s={s} initialCase={editor.caseId} initial={editor.r} creating={editor.create} close={() => E(null)} submit={async (item, options) => {
      await save(item, options);
      if (editor.create && page==='Roadmap') jumpTo(item);
    }} />}</div>;
}
createRoot(document.getElementById('root')!).render(<App />);
