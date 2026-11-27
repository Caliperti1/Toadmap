/**
 * Pure canvas projections and relationship focus. Coordinate/graph calculations must
 * not persist records; Board.tsx turns explicit drag drops into domain commands.
 * Calendar rendering uses dates; legacy ordinal helpers remain covered by regression tests.
 */
import { arr, by, isQueued, isQueuedRecord, closure, downstreamNeeds, needRevisions, revisionDemand, caseSection, deliveryDate, of, val, type Item, type State } from './model';

export const needSections = [
  ['Active Licenses', 'Active deployments'],
  ['Program', 'Programs/contracts'],
  ['Tech Debt', 'Tech debt'],
  ['Opportunity', 'Opportunities'],
  ['Strategic initiative', 'Strategic initiatives'],
  ['Queue','Queue'],
] as const;
export const groupTitle = (group: string) => needSections.find(([id]) => id === caseSection(group))?.[1] ?? group;
export const axis = 216;
const column = 310;
const dayMs = 86400000;
const day = (value: string) => Date.parse(value + 'T00:00:00Z') / dayMs;
const iso = (n: number) =>
  new Date(Math.max(-719162, Math.min(2932896, Math.round(n))) * dayMs).toISOString().slice(0, 10);

function interpolate(value: number, stops: { from: number; to: number }[], fallbackSlope: number) {
  if (stops.length === 1) return stops[0].to + (value - stops[0].from) * fallbackSlope;
  const after = stops.findIndex((p) => p.from >= value);
  const right = after === -1 ? stops.length - 1 : Math.max(1, after);
  const a = stops[right - 1],
    b = stops[right];
  return a.to + ((value - a.from) * (b.to - a.to)) / (b.from - a.from);
}

export function timeline(s: State, calendar: boolean, guide?: { releaseId: string; x: number }) {
  const releases = of(s, 'release').sort((a, b) => Number(val(a, 'sequence')) - Number(val(b, 'sequence')));
  const dates = s.items.filter(r=>!isQueuedRecord(s,r))
    .flatMap((r) => ['introduced', 'due', 'built', 'feasible', 'forecast', 'positionOn'].map((k) => val(r, k)))
    .filter(Boolean)
    .sort();
  const first = day(dates[0] || new Date().toISOString().slice(0, 10));
  const last = dates.length ? day(dates[dates.length - 1]) : first + 90;
  const ordinal: number[] = [];
  releases.forEach((r, i) => {
    const def = axis + i * column;
    ordinal.push(Math.max(i ? ordinal[i - 1] + 185 : axis, val(r, 'guideX') ? Number(val(r, 'guideX')) : def));
  });
  const moving = releases.findIndex(r => r.id === guide?.releaseId && val(r, 'status') !== 'Released');
  if (!calendar && moving >= 0 && guide) {
    ordinal[moving] = Math.round(Math.max(
      moving ? ordinal[moving - 1] + 185 : axis,
      Math.min(guide.x, moving + 1 < ordinal.length ? ordinal[moving + 1] - 185 : Infinity),
    ));
  }
  const stops: { from: number; to: number }[] = [];
  releases.forEach((r, i) => {
    const d = deliveryDate(r);
    if (d && (!stops.length || day(d) > stops[stops.length - 1].from)) stops.push({ from: day(d), to: ordinal[i] });
  });
  if (!stops.length) stops.push({ from: first, to: axis });
  const inverse = stops.map((p) => ({ from: p.to, to: p.from }));
  const dateX = (v: string) => (calendar ? axis + (day(v) - first) * 5 : interpolate(day(v), stops, 5));
  const dateAt = (x: number) => iso(calendar ? first + (x - axis) / 5 : interpolate(x, inverse, 1 / 5));
  const columns = releases.map((r, i) =>
    calendar ? (deliveryDate(r) ? dateX(deliveryDate(r)) : axis + (last - first) * 5 + column * (i + 1)) : ordinal[i],
  );
  if (calendar && moving >= 0 && guide) {
    const feasible = val(releases[moving], 'feasible');
    columns[moving] = dateX(dateAt(Math.max(guide.x, feasible ? dateX(feasible) : -Infinity)));
  }
  const unscheduled = Math.max(axis, ...columns) + column;
  const releaseX = (r: Item) => columns[releases.indexOf(r)];
  const releaseAt = (x: number) => {
    if (x >= unscheduled || !releases.length) return undefined;
    let pick: Item | undefined;
    let best = -Infinity;
    releases.forEach((r, i) => {
      if (columns[i] <= x && columns[i] >= best) {
        best = columns[i];
        pick = r;
      }
    });
    return pick;
  };
  return {
    releases,
    columns,
    releaseX,
    releaseAt,
    dateX,
    dateAt,
    unscheduled,
    firstDate: iso(first),
    lastDate: iso(last),
  };
}

export function caseLayout(s: State, c: Item, t: ReturnType<typeof timeline>) {
  const assignments = of(s, 'need').filter((a) => val(a, 'case') === c.id);
  const milestones = of(s, 'milestone')
    .filter((m) => val(m, 'case') === c.id)
    .sort((a, b) => val(a, 'due').localeCompare(val(b, 'due')) || a.id.localeCompare(b.id));
  if(isQueued(c)) return {assignments,milestones,start:axis,end:axis+392};
  const milestoneXs = milestones.map((m) => t.dateX(val(m, 'due')));
  const start = milestoneXs.length ? Math.min(...milestoneXs) : val(c, 'introduced') ? t.dateX(val(c, 'introduced')) : axis;
  const positioned = assignments
    .map((a) => val(a, 'positionOn'))
    .filter(Boolean)
    .map(t.dateX);
  const end = milestoneXs.length ? Math.max(...milestoneXs) : Math.max(start + 220, ...positioned);
  return { assignments, milestones, start, end };
}

/** Temporary graph focus never changes saved records or the user's normal expansion state. */
export function relationshipFocus(s: State, selected: Item | undefined) {
  if (!selected || !['need','capability','milestone','revision','change'].includes(selected.kind)) return null;
  const capabilityLinks = (need: Item) => new Set([
    ...arr(need,'capabilities'),
    ...of(s,'mapping').filter(m => val(m,'need') === need.id).map(m => val(m,'capability')),
    ...[...closure(s,needRevisions(s,need))].map(id => val(by(s,id),'capability')),
  ].filter(Boolean));
  const parentRevision=selected.kind==='change' ? by(s,val(selected,'revision')) : selected.kind==='revision' ? selected : undefined;
  const needs = selected.kind === 'need' ? downstreamNeeds(s,selected.id)
    : selected.kind === 'change' ? new Set(of(s,'need').filter(n=>arr(n,'revisionScopes').includes(selected.id)).map(n=>n.id))
    : selected.kind === 'revision' ? revisionDemand(s,selected.id).needs
    : selected.kind === 'milestone' ? new Set(of(s,'need').filter(n => val(n,'milestone') === selected.id).map(n => n.id))
    : new Set(of(s,'need').filter(n => capabilityLinks(n).has(selected.id)).map(n => n.id));
  const linkedNeeds = of(s,'need').filter(n => needs.has(n.id));
  const capabilities = selected.kind === 'capability' ? new Set([selected.id])
    : parentRevision ? new Set([val(parentRevision,'capability')])
    : new Set(linkedNeeds.flatMap(n => [...capabilityLinks(n)]));
  const scopedLinks=new Set(linkedNeeds.flatMap(n=>arr(n,'revisionScopes')));
  const preciseDemand=['need','milestone'].includes(selected.kind) && scopedLinks.size>0;
  const required=closure(s,linkedNeeds.flatMap(n=>needRevisions(s,n)));
  const wholeRevisions=closure(s,linkedNeeds.flatMap(n=>arr(n,'revisions')));
  const targetedCaps=new Set([...required].map(id=>val(by(s,id),'capability')));
  const revisions = parentRevision ? new Set([parentRevision.id]) : new Set(of(s,'revision')
    .filter(r => capabilities.has(val(r,'capability')) && (!preciseDemand || required.has(r.id) || !targetedCaps.has(val(r,'capability')))).map(r => r.id));
  const changes = selected.kind==='change' ? new Set([selected.id]) : new Set(of(s,'change').filter(r => revisions.has(val(r,'revision')) &&
    (!preciseDemand || scopedLinks.has(r.id) || wholeRevisions.has(val(r,'revision')) || !targetedCaps.has(val(by(s,val(r,'revision')),'capability')))).map(r=>r.id));
  const subcaps = new Set(of(s,'subcap').filter(r => parentRevision || preciseDemand
    ? of(s,'change').some(c => changes.has(c.id) && val(c,'subcap') === r.id)
    : capabilities.has(val(r,'capability'))).map(r=>r.id));
  const cases = new Set(linkedNeeds.map(n => val(n,'case')).filter(Boolean));
  const milestones = new Set(linkedNeeds.map(n => val(n,'milestone')).filter(Boolean));
  if (selected.kind === 'milestone') {
    milestones.add(selected.id);
    if (val(selected,'case')) cases.add(val(selected,'case'));
  }
  const releases = new Set(of(s,'revision').filter(r => revisions.has(r.id)).map(r => val(r,'release')).filter(Boolean));
  for (const m of of(s,'milestone').filter(m => milestones.has(m.id))) if (val(m,'release')) releases.add(val(m,'release'));
  const highlight = new Set([...needs,...capabilities,...revisions,...cases,...milestones,...releases,...subcaps,...changes]);
  const expandCapabilities=parentRevision || preciseDemand ? capabilities : new Set<string>();
  return {needs,capabilities,revisions,subcaps,changes,cases,milestones,releases,highlight,expandCapabilities};
}

/** Explicit alert inspection keeps the exact conflicting milestone/Needs/revision together. */
export function scheduleAlertFocus(s: State, alert: import('./alerts').ScheduleAlert) {
  const base=relationshipFocus(s,alert.revision)!;
  const needs=new Set(alert.needs.map(n=>n.id)), cases=new Set(alert.needs.map(n=>val(n,'case')).filter(Boolean)), milestones=new Set([alert.milestone.id]);
  const highlight=new Set([...needs,...cases,...milestones,...base.capabilities,...base.revisions,...base.changes,...base.subcaps,...base.releases]);
  return {...base,needs,cases,milestones,highlight};
}
