/**
 * React Flow canvas adapter: renders domain-derived nodes, previews gestures, and
 * delegates committed edits to parent callbacks. Normal and inspection expansion
 * states are separate so clearing focus restores the prior user view. Queue regions
 * have no release allocation semantics; see docs/ARCHITECTURE.md.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  Controls,
  ControlButton,
  MiniMap,
  Background,
  BackgroundVariant,
  Panel,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  Moon, Sun, Focus, Plus,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Flag,
  Waypoints,
  Layers3,
  Diamond,
  Map as MapIcon,
  ListTree,
  ChevronsLeftRight,
} from 'lucide-react';
import { statusLabel,
  by, isQueued,
  caseSection,
  deliveryDate,
  releaseStatus,
  downstreamNeeds,
  revisionDemand,
  of,
  orderedCases,
  val,
  risk,
  schedule,
  levels,
  type Item,
  type Kind,
  type State,
} from './model';
import { axis, timeline, caseLayout, needSections, relationshipFocus, scheduleAlertFocus } from './canvas';
import {type ScheduleAlert} from './alerts';
import { horizons, monthsAfter, todayISO } from './planning';
import { orderedCategories } from './categories';
import '@xyflow/react/dist/style.css';

export const shortDate = (s: string) =>
  s
    ? new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
    : 'Undated';
export type CanvasCreate = (kind: Kind, data?: Item['data'], caseId?: string) => void;
type Props = {
  s: State;
  alert: ScheduleAlert | null;
  autoFocus: boolean;
  toggleFocus: () => void;
  dark: boolean;
  toggleTheme: () => void;
  controls: ReactNode;
  selected: string;
  related: Set<string>;
  select: (r: Item) => void;
  move: (r: Item, release: string) => void;
  update: (r: Item, data: Item['data'], beforeCase?: string | null) => void;
  create: CanvasCreate;
  clear: () => void;
  jump: { id: string; n: number } | null;
  back: number;
  onBack: (ok: boolean) => void;
  filter: string;
  subrows: boolean;
};
type CanvasNode = Node<{ content: ReactNode; cls: string; recordId?: string }, 'display'>;
function Display({ data }: NodeProps<CanvasNode>) {
  return <div className={'display ' + data.cls}>{data.content}</div>;
}
const nodeTypes = { display: Display };
type DragRule = { axis: 'x' | 'y'; drop: (position: number) => void };
type LayoutBox = { id: string; x: number; y: number; w: number; h: number };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const chipWidth = 184;

function Surface(p: Props) {
  const flow = useReactFlow<CanvasNode>();
  const [extendedEnd,setExtendedEnd] = useState(()=>{const value=localStorage.getItem('toadmap.timelineEnd') || '';return /^\d{4}-(0[1-9]|1[0-2])-01$/.test(value) ? value : '';});
  useEffect(()=>{if(extendedEnd) localStorage.setItem('toadmap.timelineEnd',extendedEnd);},[extendedEnd]);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const history = useRef<{ v: ReturnType<typeof flow.getViewport>; collapsed: string[]; expanded: string[] }[]>([]);
  const previousBack = useRef(p.back);
  const context = useMemo(() => p.alert ? scheduleAlertFocus(p.s,p.alert) : relationshipFocus(p.s,by(p.s,p.selected)),[p.s,p.selected,p.alert]);
  const focus = p.autoFocus ? context : null;
  const inspection = focus || (p.alert ? context : null);
  const focusKey = inspection ? p.alert?.id || p.selected : '';
  const focusExpansionKey = [...(inspection?.expandCapabilities ?? [])].sort().join(',');
  const focusViewport = useRef<ReturnType<typeof flow.getViewport> | null>(null);
  const [focusCollapsed,setFocusCollapsed] = useState<string[]>([]);
  const [focusExpanded,setFocusExpanded] = useState<string[]>([]);
  const visibleCollapsed = inspection ? focusCollapsed : collapsed;
  const visibleExpanded = inspection ? focusExpanded : expanded;
  const setVisibleCollapsed = inspection ? setFocusCollapsed : setCollapsed;
  const setVisibleExpanded = inspection ? setFocusExpanded : setExpanded;
  const nodes: CanvasNode[] = [];
  const rules = new Map<string, DragRule>();
  const t = useMemo(() => {
    const release = drag && of(p.s, 'release').find(r =>
      ['header', 'needGuide', 'guide'].some(prefix => drag.id === prefix + r.id));
    return timeline(p.s, true, release && drag ? { releaseId: release.id, x: drag.x } : undefined);
  }, [p.s, drag]);
  const revisionFocus = useMemo(() => p.autoFocus && !p.alert && by(p.s, p.selected)?.kind === 'revision'
    ? revisionDemand(p.s, p.selected) : null, [p.s, p.selected,p.autoFocus,p.alert]);
  const layouts = useMemo(() => {
    const moving = drag && of(p.s, 'milestone').find(m => drag.id === 'tile' + m.id);
    const preview = moving && drag ? {...p.s, items: p.s.items.map(r => r.id === moving.id ? {...r, data: {...r.data, due: t.dateAt(drag.x)}} : r)} : p.s;
    return new Map(of(preview, 'case').map(c => [c.id, caseLayout(preview, c, t)]));
  }, [p.s, t, drag]);
  const plans = useMemo(() => new Map(of(p.s, 'release').map((r) => [r.id, schedule(p.s, r)])), [p.s]);
  const statuses = useMemo(() => new Map(of(p.s, 'milestone').map((m) => [m.id, risk(p.s, m)])), [p.s]);
  const caseBoxes: LayoutBox[] = [];
  const sections: { id: string; top: number; end: number }[] = [];
  const categories: { id: string; top: number; end: number }[] = [];
  const today = todayISO();
  const bands = horizons(p.s, today);
  const horizonEnd = monthsAfter(bands.find(b => b.id === 1)!.start, 18);
  const unplaced = of(p.s, 'revision').some((r) => !val(r, 'release'));
  const left = Math.min(0, ...Array.from(layouts.values(), (l) => l.start - 12), t.dateX(t.firstDate) - 12, t.dateX(bands[0].start) - 12);
  const naturalRight = Math.max(
    t.unscheduled + (unplaced ? 200 : 0),
    t.dateX(horizonEnd),
    t.dateX(t.lastDate) + chipWidth + 30,
    ...Array.from(layouts.values(), (l) => l.end + chipWidth + 40),
  );
  // Extending the viewport must move Queue without inventing a release or changing record dates.
  const naturalEnd=monthsAfter(t.dateAt(naturalRight).slice(0,7)+'-01',1);
  const calendarEnd=extendedEnd>naturalEnd ? extendedEnd : naturalEnd;
  const right=t.dateX(calendarEnd);
  const width = right - left;
  const capabilityQueueX=right+40;
  const toggle = (id: string) => setVisibleCollapsed((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  function add(
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    content: ReactNode,
    cls = '',
    recordId?: string,
    rule?: DragRule,
    z = 3,
  ) {
    if (rule) rules.set(id, rule);
    nodes.push({
      id,
      type: 'display',
      position: {
        x: drag?.id === id && rule?.axis === 'x' && !['relNode', 'guideHit', 'guideLabel'].includes(cls) ? drag.x : x,
        y: drag?.id === id && rule?.axis === 'y' ? drag.y : y,
      },
      data: { content, cls, recordId },
      width: w,
      height: h,
      style: { pointerEvents: cls.includes('passive') ? 'none' : undefined },
      draggable: !!rule,
      selectable: false,
      focusable: false,
      zIndex: z,
    });
  }
  const tracedNeeds = useMemo(() => {
    const selected = by(p.s, p.selected);
    if (selected?.kind === 'need') {
      return downstreamNeeds(p.s, selected.id);
    }
    return undefined;
  }, [p.s, p.selected]);
  function related(r: Item) {
    if (context) return context.highlight.has(r.id);
    if (revisionFocus && r.kind === 'need') return revisionFocus.needs.has(r.id);
    if (tracedNeeds && r.kind === 'need')
      return tracedNeeds.has(r.id);
    return p.related.has(r.id);
  }
  function button(r: Item, content: ReactNode, cls: string) {
    return (
      <button
        title={r.kind === 'need' ? r.title + ' · ' + r.id + ' · ' + (by(p.s,val(r,'milestone'))?.title || 'No milestone') : ['revision', 'change'].includes(r.kind) ? r.title + ' · ' + statusLabel(val(r, 'maturity')) : r.title}
        aria-label={r.kind === 'revision' ? r.title + ' · ' + statusLabel(val(r, 'maturity')) : undefined}
        data-record={r.id}
        className={'boardbtn ' + cls + (r.id === p.selected ? ' chosen' : related(r) ? ' related' : '')}
        onClick={() => focus && r.id === p.selected ? p.clear() : p.select(r)}
      >
        {content}
      </button>
    );
  }
  function ruleLine(id: string, y: number, label: string, count: number, section = false) {
    add('band-' + id, left, y, width, 1, <div />, 'bandLine passive', undefined, undefined, 1);
    add(
      'toggle-' + id,
      0,
      y - 15,
      axis - 8,
      30,
      <button
        className={'ruleTitle ' + (section ? 'sectionTitle' : '')}
        aria-expanded={!visibleCollapsed.includes(id)}
        onClick={() => toggle(id)}
      >
        {visibleCollapsed.includes(id) ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        <b>{label}</b>
        <small>{count}</small>
      </button>,
      '',
      id,
    );
  }
  const guideRules = new Map<string, DragRule>();
  for (const r of t.releases) {
    if (val(r, 'status') === 'Released') continue;
    guideRules.set(r.id, {
      axis: 'x',
      drop: (x) => {
        const date = t.dateAt(x);
        p.update(r, { forecast: val(r, 'feasible') > date ? val(r, 'feasible') : date });
      },
    });
  }
  add(
    'roadmap',
    0,
    0,
    axis,
    44,
    <div className="mapTitle">
      <Layers3 size={17} />
      Roadmap
    </div>,
    '',
    undefined,
  );
  t.releases.forEach((r, i) => {
    if (focus && !focus.releases.has(r.id)) return;
    const summary = plans.get(r.id)!,
      x = t.columns[i];
    add(
      'header' + r.id,
      x,
      0,
      180,
      67,
      button(
        r,
        <>
          <span className="relTop">
            <b>{r.title}</b>
            <span>{releaseStatus(r)}</span>
            {guideRules.has(r.id) && <ChevronsLeftRight size={13} />}
          </span>
          <small>
            Demand {summary.demand ? shortDate(val(summary.demand, 'due')) : '—'} · Delivery{' '}
            {shortDate(deliveryDate(r))}
          </small>
          <small>
            {summary.dateRisk}
            {summary.overBy > 0
              ? ' · Over capacity'
              : summary.load === null || summary.available === null
                ? ' · Capacity unknown'
                : ''}
          </small>
        </>,
        'releaseHead',
      ),
      'relNode',
      r.id,
      guideRules.get(r.id),
      5,
    );
  });
  add('extend-roadmap',right+8,70,24,24,<button className="extendRoadmap" aria-label="Extend roadmap by one month" title="Add one month" onClick={()=>setExtendedEnd(monthsAfter(calendarEnd,1))}><Plus size={14}/></button>);
  if (unplaced) add('unscheduled', t.unscheduled, 8, 180, 36, <b className="unscheduled">Unscheduled</b>, 'passive');
  {
    const start = new Date((t.firstDate < bands[0].start ? t.firstDate : bands[0].start) + 'T00:00:00Z'),
      end = new Date(calendarEnd + 'T00:00:00Z');
    start.setUTCDate(1);
    const interval =
      Math.max(1, Math.ceil((end.getUTCFullYear() - start.getUTCFullYear()) / 10)) *
      (end.getUTCFullYear() - start.getUTCFullYear() > 6 ? 12 : 1);
    for (; start < end; start.setUTCMonth(start.getUTCMonth() + interval)) {
      const date = start.toISOString().slice(0, 10);
      add(
        'month' + date,
        t.dateX(date),
        70,
        138,
        19,
        <span className="month">
          {start.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}
        </span>,
        'passive',
      );
    }
  }
  let y = 114;
  for (const cat of orderedCategories(p.s)) {
    if (!inspection && p.filter && p.filter !== cat.id) continue;
    const caps = of(p.s, 'capability').filter((c) => !isQueued(c) && val(c, 'category') === cat.id && (!focus || focus.capabilities.has(c.id)));
    if (focus && !caps.length) continue;
    const top = y - 16;
    ruleLine(cat.id, y, cat.title, caps.length);
    y += 22;
    if (!visibleCollapsed.includes(cat.id))
      for (const cap of caps) {
        const open = p.subrows || visibleExpanded.includes(cap.id);
        add(
          'label' + cap.id,
          4,
          y,
          axis - 16,
          36,
          <div className="rowlabel">
            <button
              aria-label={'Expand ' + cap.title}
              onClick={() => setVisibleExpanded((v) => (v.includes(cap.id) ? v.filter((x) => x !== cap.id) : [...v, cap.id]))}
            >
              {open ? <ChevronDown /> : <ChevronRight />}
            </button>
            {button(cap, cap.title, 'capName')}
          </div>,
          '',
          cap.id,
        );
        const revisions = of(p.s, 'revision')
          .filter((r) => val(r, 'capability') === cap.id && (!focus || focus.revisions.has(r.id)))
          .sort((a, b) => Number(val(a, 'sequence')) - Number(val(b, 'sequence')));
        const levelsAt = new Map<number, number>();
        let height = 44;
        for (const r of revisions) {
          const rel = by(p.s, val(r, 'release'));
          const x = rel ? t.releaseX(rel) : t.unscheduled;
          const slot = levelsAt.get(x) ?? 0;
          levelsAt.set(x, slot + 1);
          const yy = y + slot * 35;
          height = Math.max(height, slot * 35 + 44);
          const next = Math.min(
            right,
            ...revisions
              .map((other) => by(p.s, val(other, 'release')))
              .filter((other) => !!other)
              .map(t.releaseX)
              .filter((v) => v > x),
          );
          const mat = levels.indexOf(val(r, 'maturity'));
          if (rel)
            add(
              'lane' + r.id,
              x + 12,
              yy + 16,
              Math.max(1, next - x - 12),
              2,
              <div className={'lane l' + mat} />,
              'passive',
              undefined,
              undefined,
              1,
            );
          add(
            'rev' + r.id,
            x + 10,
            yy,
            64,
            31,
            button(
              r,
              <>
                <i className={'dot d' + mat} />
                <strong>r{val(r, 'sequence')}</strong>
              </>,
              'revchip',
            ),
            '',
            r.id,
            val(rel, 'status') === 'Released'
              ? undefined
              : {
                  axis: 'x',
                  drop: (left) => {
                    const at = left + 38;
                    if (at < Math.min(...t.columns)) return;
                    const dest = t.releaseAt(at);
                    if (dest || (at >= t.unscheduled && at < t.unscheduled + 200)) p.move(r, dest?.id ?? '');
                  },
                },
          );
        }
        y += height;
        if (open)
          for (const sub of of(p.s, 'subcap').filter((r) => val(r, 'capability') === cap.id && (!focus || focus.subcaps.has(r.id)))) {
            add('sub' + sub.id, 23, y, axis - 30, 29, button(sub, sub.title, 'sublabel'), '', sub.id);
            for (const ch of of(p.s, 'change').filter((r) => val(r, 'subcap') === sub.id && (!focus || focus.changes.has(r.id)))) {
              const rev = by(p.s, val(ch, 'revision')),
                rel = by(p.s, val(rev, 'release'));
              add(
                'change' + ch.id,
                (rel ? t.releaseX(rel) : t.unscheduled) + 18,
                y,
                162,
                26,
                button(
                  ch,
                  <>
                    <i className={'dot d' + levels.indexOf(val(ch, 'maturity'))} />
                    {val(ch, 'action')}
                  </>,
                  'subchip',
                ),
                '',
                ch.id,
              );
            }
            y += 30;
          }
      }
    y += 18;
    categories.push({ id: cat.id, top, end: y });
  }
  const queuedCaps=of(p.s,'capability').filter(c=>isQueued(c) && (!focus || focus.capabilities.has(c.id)));
  if(!focus || queuedCaps.length) {
    const queueOpen=!visibleCollapsed.includes('capability-queue');
    add('capability-queue-heading',capabilityQueueX,0,340,42,
      <button className="queueHeading" aria-label="Toggle Capability queue" aria-expanded={queueOpen} onClick={()=>toggle('capability-queue')}>
        {queueOpen?<ChevronDown size={15}/>:<ChevronRight size={15}/>}<b>Queue</b><small>{queuedCaps.length} capabilities · no Product Increment dates</small>
      </button>);
    let qy=50;
    if(queueOpen) {
      add('capability-queue-add',capabilityQueueX,qy,340,36,<button className="btn" onClick={()=>p.create('capability',{placement:'Queue'})}>Add queued Capability</button>);
      qy+=44;
      if(!queuedCaps.length) {add('capability-queue-empty',capabilityQueueX,qy,340,50,<p className="queueHint">Proposed capabilities awaiting Product review.</p>,'passive');qy+=58;}
      for(const cap of queuedCaps) {
        add('label'+cap.id,capabilityQueueX,qy,340,36,button(cap,cap.title,'queueCapName'),'',cap.id);qy+=40;
        add('queue-note-'+cap.id,capabilityQueueX,qy,340,42,<p className="queueHint">{cap.notes || 'Not assigned to the roadmap. Open to review and promote.'}</p>,'passive');qy+=48;
        const revisions=of(p.s,'revision').filter(r=>val(r,'capability')===cap.id && (!focus || focus.revisions.has(r.id)));
        for(const rev of revisions) {
          add('rev'+rev.id,capabilityQueueX+12,qy,300,30,button(rev,<>r{val(rev,'sequence')} · {rev.title}</>,'queueRevision'),'',rev.id);qy+=34;
          if(p.subrows || visibleExpanded.includes(cap.id)) for(const ch of of(p.s,'change').filter(c=>val(c,'revision')===rev.id && (!focus || focus.changes.has(c.id)))) {
            add('change'+ch.id,capabilityQueueX+24,qy,288,30,button(ch,<>{val(ch,'action')} · {by(p.s,val(ch,'subcap'))?.title}</>,'queueScope'),'',ch.id);qy+=34;
          }
        }
        qy+=16;
      }
    }
    y=Math.max(y,qy+12);
  }
  for (const band of bands) {
    const x = t.dateX(band.start), end = band.end ? t.dateX(band.end) : right;
    if (end > x) add('horizon-' + band.id, x, -26, end - x, y + 50,
      <div className={'horizonBand horizon' + band.id} aria-label={band.label}><span>{band.label}</span></div>, 'horizon passive', undefined, undefined, 0);
  }
  y += 64;
  const needMapY = y;
  // Release guides terminate here even when the queue is collapsed.
  let caseQueueStart: number | undefined;
  const needMapOpen=!visibleCollapsed.includes('need-map');
  add('needmap-divider', left, y - 20, width, 1, <div />, 'mapDivider passive', undefined, undefined, 1);
  add(
    'needmap',
    0,
    y,
    axis,
    44,
    <button className="mapTitle needMapTitle" aria-label="Toggle Need map" aria-expanded={needMapOpen} onClick={()=>toggle('need-map')}>
      <Waypoints size={18} />
      Need map {needMapOpen ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}
    </button>,
    '',
  );
  if(needMapOpen) {
  t.releases.forEach((r, i) => {
    if (focus && !focus.releases.has(r.id)) return;
    add(
      'needGuide' + r.id,
      t.columns[i],
      y + 7,
      110,
      26,
      button(
        r,
        <>
          <b>{r.title}</b>
          <small>{shortDate(deliveryDate(r))}</small>
        </>,
        'needGuideLabel',
      ),
      'guideLabel',
      r.id,
      guideRules.get(r.id),
    );
  });
  y += 64;
  for (const [group, label] of needSections) {
    const peers = orderedCases(p.s, group).filter(c => (!revisionFocus || revisionFocus.cases.has(c.id)) && (!focus || focus.cases.has(c.id)));
    if (focus && !peers.length) continue;
    const top = y - 16;
    if(group==='Queue') caseQueueStart=top-6;
    ruleLine(group, y, label, peers.length, true);
    y += 22;
    if(group==='Queue' && !visibleCollapsed.includes(group)) {
      add('case-queue-context',axis+180,y+5,360,26,<span className="queueHint">Untracked · awaiting Product review</span>,'passive');
      add('case-queue-add',axis,y,170,32,<button className="btn" onClick={()=>p.create('case',{placement:'Queue'})}>Add queued Case</button>);y+=40;
    }
    if (!visibleCollapsed.includes(group))
      for (const c of peers) {
        const layout = layouts.get(c.id)!;
        const { start, end, milestones, assignments } = layout;
        const inset = 10,
          tileWidth = chipWidth,
          frameWidth = Math.max(210, end - start + tileWidth + inset * 2);
        const trace = focus ? focus.cases.has(c.id) : revisionFocus ? revisionFocus.cases.has(c.id) : p.related.has(c.id);
        const tiles: { r: Item; x: number; lane: number; milestone: boolean }[] = [];
        const arrange = (items: Item[], milestone: boolean) => {
          const ends: number[] = [];
          const positioned = items
            .map((r, i) => {
              const date = milestone ? val(r, 'due') : val(r, 'positionOn') || val(by(p.s, val(r,'milestone')), 'due');
              const x = isQueued(c) ? start+(i%3)*196 : date ? t.dateX(date) : start + (i / Math.max(1, items.length - 1)) * (end - start);
              return { r, x: clamp(x, start, end) };
            })
            .sort((a, b) => a.x - b.x || a.r.id.localeCompare(b.r.id));
          for (const { r, x } of positioned) {
            let lane = ends.findIndex((e) => e + 8 <= x);
            if (lane < 0) lane = ends.length;
            ends[lane] = x + tileWidth;
            tiles.push({ r, x, lane, milestone });
          }
          return ends.length;
        };
        const milestoneRows = arrange(milestones.filter(m => !focus || revisionFocus || focus.milestones.has(m.id)), true);
        const needRows = arrange(assignments.filter(n => !focus || revisionFocus || focus.needs.has(n.id)), false);
        const height = 47 + (milestoneRows + needRows) * 37 + 9;
        const frameX = start - inset;
        caseBoxes.push({ id: c.id, x: frameX, y, w: frameWidth, h: height });
        const reorder = (top: number) => {
          const siblings = caseBoxes.filter((b) => b.id !== c.id && (isQueued(by(p.s,b.id)) ? 'Queue' : caseSection(val(by(p.s, b.id), 'group'))) === group);
          const before = siblings.find((b) => top + height / 2 < b.y + b.h / 2)?.id ?? null;
          const index = peers.findIndex((peer) => peer.id === c.id);
          if (before !== (peers[index + 1]?.id ?? null)) p.update(c, {}, before);
        };
        const draggingTitle = drag?.id === 'case' + c.id;
        const moving = draggingTitle || drag?.id === 'frame' + c.id;
        const shift = moving && drag ? drag.y - y - (draggingTitle ? 5 : 0) : 0;
        add(
          'frame' + c.id,
          frameX,
          y + shift,
          frameWidth,
          height,
          <button
            aria-label={'Select ' + c.title + ' container'}
            onClick={() => p.select(c)}
            className={'caseFrame' + (c.id === p.selected ? ' selectedFrame' : trace ? ' tracedFrame' : '')}
          />,
          'caseBody',
          undefined,
          revisionFocus || focus ? undefined : { axis: 'y', drop: reorder },
          0,
        );
        add(
          'case' + c.id,
          start,
          y + 5 + shift,
          Math.min(350, frameWidth - 16),
          33,
          button(
            c,
            <>
              <GripVertical size={13} />
              <strong>{c.title}</strong>
              <small>{val(c, 'owner')}</small>
            </>,
            'caseTitle',
          ),
          '',
          c.id,
          revisionFocus || focus ? undefined : { axis: 'y', drop: (pos) => reorder(pos - 5) },
        );
        for (const { r, x, lane, milestone } of tiles) {
          const need = r;
          const status = milestone ? statuses.get(r.id) : '';
          const yy = y + shift + 42 + (lane + (milestone ? 0 : milestoneRows)) * 37;
          add(
            'tile' + r.id,
            x,
            yy,
            tileWidth,
            30,
            button(
              r,
              milestone ? (
                <>
                  <Flag size={12} />
                  <b>{r.title}</b>
                  <small>{shortDate(val(r, 'due'))}</small>
                  {status === 'At risk' && <i className="riskMark">!</i>}
                </>
              ) : (
                <>
                  <Diamond size={11} />
                  <b>{need?.title}</b>
                  <small>{val(r, 'priority')}</small>
                </>
              ),
              'caseTile ' + (milestone ? 'mileTile' : 'needTile'),
            ),
            '',
            r.id,
            isQueued(c) ? undefined : {
              axis: 'x',
              drop: (pos) => {
                const date = t.dateAt(milestone ? pos : clamp(pos, start, end));
                const key = milestone ? 'due' : 'positionOn';
                const saved = by(p.s, r.id)!;
                if (date !== val(saved, key)) p.update(saved, { [key]: date });
              },
            },
          );
        }
        y += height + 12;
      }
    if (!peers.length) y += 14;
    y += 18;
    sections.push({ id: group, top, end: y });
  }
  if (focus && !revisionFocus && !focus.needs.size) add('no-linked-needs',axis,y,360,32,<span>{by(p.s,p.selected)?.kind === 'milestone' ? 'No Needs assigned to this milestone yet.' : by(p.s,p.selected)?.kind === 'change' ? 'No Needs linked to this scope item yet.' : 'No Needs linked to this capability yet.'}</span>,'passive');
  if (revisionFocus && !revisionFocus.cases.size) add('no-demand', axis, needMapY + 56, 360, 32, <span>No Cases require this revision yet.</span>, 'passive');
  } else y+=48;
  for (const [i, r] of t.releases.entries()) {
    if (focus && !focus.releases.has(r.id)) continue;
    const rule = guideRules.get(r.id);
    const guideX = t.columns[i];
    add(
      'guide' + r.id,
      guideX,
      66,
      10,
      (caseQueueStart ?? y) - 66,
      <div title={r.title + ' Product Increment guide'} className={'releaseGuide ' + (rule ? 'movableGuide' : '')} />,
      rule ? 'guideHit' : 'passive',
      undefined,
      rule,
      1,
    );
  }
  const latest = useRef(nodes);
  latest.current = nodes;
  useEffect(() => {
    if (focusKey) {
      if (!focusViewport.current) { focusViewport.current = flow.getViewport(); setFocusExpanded([...expanded]); }
      if (inspection?.expandCapabilities.size) setFocusExpanded(v => [...new Set([...v,...inspection.expandCapabilities])]);
      const timer = setTimeout(() => {
        const linked = latest.current.filter(n => n.data.recordId && inspection?.highlight.has(n.data.recordId));
        if (linked.length) void flow.fitView({nodes:linked,padding:0.18,minZoom:0.15,maxZoom:1,duration:180});
      }, 100);
      return () => clearTimeout(timer);
    }
    if (focusViewport.current) {
      void flow.setViewport(focusViewport.current,{duration:0});
      focusViewport.current = null;
      setFocusCollapsed([]); setFocusExpanded([]);
    }
  }, [focusKey,focusExpansionKey]);
  function goToQueue(kind: 'capability'|'case') {
    p.clear();
    const key=kind==='capability'?'capability-queue':'Queue';
    setCollapsed(v=>v.filter(id=>id!==key && !(kind==='case' && id==='need-map')));
    setTimeout(()=>{
      const n=latest.current.find(n=>n.id===(kind==='capability'?'capability-queue-heading':'toggle-Queue'));
      if(n) void flow.setViewport({x:30-n.position.x*0.85,y:76-n.position.y*0.85,zoom:0.85},{duration:220});
    },80);
  }
  function goTo(y: number) {
    const zoom = flow.getZoom();
    void flow.setViewport({ x: 14, y: 52 - y * zoom, zoom }, { duration: 220 });
  }
  useEffect(() => {
    if (!p.jump) return;
    const r = by(p.s, p.jump.id);
    if (!r) return;
    history.current.push({ v: flow.getViewport(), collapsed: [...collapsed], expanded: [...expanded] });
    p.onBack(true);
    const cap = r.kind === 'capability' ? r : by(p.s, val(r.kind==='change' ? by(p.s,val(r,'revision')) : r, 'capability'));
    const c = r.kind === 'case' ? r : by(p.s, val(r, 'case'));
    setVisibleCollapsed((v) =>
      v.filter(
        (id) =>
          !(c && id==='need-map') &&
          id !== val(cap, 'category') &&
          !(isQueued(cap) && id==='capability-queue') &&
          !(isQueued(c) && id==='Queue') &&
          id !== caseSection(val(c, 'group')),
      ),
    );
    if (['subcap','change'].includes(r.kind) && cap) setVisibleExpanded((v) => [...new Set([...v, cap.id])]);
    const timer = setTimeout(() => {
      const n = latest.current.find((n) => n.data.recordId === r.id);
      if (n) void flow.setCenter(n.position.x + 80, n.position.y + 15, { zoom: 0.95, duration: 220 });
    }, 80);
    return () => clearTimeout(timer);
  }, [p.jump]);
  useEffect(() => {
    if (p.back === previousBack.current) return;
    previousBack.current = p.back;
    const last = history.current.pop();
    if (last) {
      setCollapsed(last.collapsed);
      setExpanded(last.expanded);
      void flow.setViewport(last.v, { duration: 180 });
    }
    p.onBack(history.current.length > 0);
  }, [p.back]);
  return (
    <div className="flow">
      <ReactFlow<CanvasNode>
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        minZoom={0.1}
        maxZoom={2.5}
        colorMode={p.dark ? 'dark' : 'light'}
        defaultViewport={{ x: 16, y: 52, zoom: 0.86 }}
        nodesConnectable={false}
        elementsSelectable={false}
        deleteKeyCode={null}
        panOnScroll={false}
        zoomOnScroll
        zoomOnPinch
        panOnDrag
        nodeDragThreshold={4}
        onPaneClick={p.clear}
        onNodeDrag={(_, n) => setDrag({ id: n.id, x: n.position.x, y: n.position.y })}
        onNodeDragStop={(_, n) => {
          setDrag(null);
          const rule = rules.get(n.id);
          if (rule) rule.drop(n.position[rule.axis]);
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/toadmap-record')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }
        }}
        onDrop={(e) => {
          const k = e.dataTransfer.getData('application/toadmap-record') as Kind;
          if (!['case', 'need', 'capability', 'release', 'milestone'].includes(k)) return;
          e.preventDefault();
          const point = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
          const hit = caseBoxes.find(
            (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h,
          );
          const group = sections.find((v) => point.y >= v.top && point.y < v.end);
          const cat = categories.find((v) => point.y >= v.top && point.y < v.end);
          const date = t.dateAt(point.x);
          let data: Item['data'] = {};
          if (k === 'case') data = group?.id==='Queue' ? {placement:'Queue'} : { introduced: date, ...(group ? { group: group.id } : {}) };
          if (k === 'milestone') data = { due: date, ...(hit ? { case: hit.id } : {}) };
          if (k === 'capability') {if(point.x>=capabilityQueueX) data.placement='Queue';else if(cat) data.category=cat.id;}
          if (k === 'release') data = { forecast: date };
          p.create(k, data, hit?.id);
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.15} color={p.dark ? '#496057' : '#bccdc2'} />
        <Panel position="top-left" className="mapSwitch">
          <button onClick={() => goTo(0)}>
            <MapIcon size={12} />
            Roadmap
          </button>
          <button onClick={() => {setVisibleCollapsed(v=>v.filter(id=>id!=='need-map'));goTo(needMapY);}}>
            <ListTree size={13} />
            Need map
          </button>
          <button onClick={()=>goToQueue('capability')}>Capability queue</button>
          <button onClick={()=>goToQueue('case')}>Case queue</button>
          {inspection && <button onClick={p.clear} className="clearFocus">Clear focus</button>}
        </Panel>
        <Panel position="top-right" className="canvasActions">{p.controls}</Panel>
        <Controls showInteractive={false}>
          <ControlButton onClick={p.toggleTheme} aria-label={p.dark ? 'Switch to light mode' : 'Switch to dark mode'} title={p.dark ? 'Switch to light mode' : 'Switch to dark mode'}>{p.dark ? <Sun size={15}/> : <Moon size={15}/>}</ControlButton>
          <ControlButton onClick={p.toggleFocus} aria-label="Automatic focus" aria-pressed={p.autoFocus} title={p.autoFocus ? 'Automatic focus on — click to keep all items visible' : 'Automatic focus off — click to collapse unrelated items'}><Focus size={15}/></ControlButton>
        </Controls>
        <MiniMap<CanvasNode>
          pannable
          zoomable
          ariaLabel="Canvas overview"
          style={{ width: 116, height: 82 }}
          maskColor={p.dark ? 'rgba(16,28,24,0.65)' : 'rgba(225,235,227,0.54)'}
          nodeColor={(n) =>
            n.id.startsWith('frame')
              ? '#aac4b7'
              : n.id.startsWith('rev')
                ? '#417857'
                : n.id.startsWith('tile')
                  ? '#81978f'
                  : n.data.cls.includes('passive') || n.data.cls === 'guideHit'
                    ? 'transparent'
                    : '#bccbbf'
          }
        />
      </ReactFlow>
    </div>
  );
}

export default function Board(p: Props) {
  return (
    <ReactFlowProvider>
      <Surface {...p} />
    </ReactFlowProvider>
  );
}
