/**
 * Shared domain authority for both PostgreSQL and standalone mode.
 * Keep field definitions, validation and commands consistent: React forms and reference
 * indexing consume this metadata. Storage-specific I/O belongs outside this module.
 * See docs/DATA_MODEL.md for identity, ownership, release and Queue invariants.
 */
import { z } from 'zod';
import type {WorkspaceInfo} from './workspace';
export type Field = {
  key: string;
  label: string;
  type: 'text' | 'long' | 'select' | 'ref' | 'many' | 'number' | 'date';
  options?: string[];
  target?: Kind;
  required?: boolean;
};
export const kinds = ['case', 'need', 'caseNeed', 'milestone', 'scope', 'category', 'capability', 'subcap', 'revision', 'change', 'release', 'build', 'deployment', 'evidence', 'defect', 'snapshot', 'mapping'] as const;
export type Kind = typeof kinds[number];
// Build records remain available to historical references, but new authoring is paused.
export const activeKinds = kinds.filter(k => !['build', 'caseNeed', 'scope'].includes(k));
export const names: Record<Kind, string> = {
  case: 'Case',
  need: 'Need',
  caseNeed: 'Case Need',
  milestone: 'Milestone',
  scope: 'Milestone Need',
  category: 'Capability category',
  capability: 'Capability',
  subcap: 'Sub-capability',
  revision: 'Capability revision',
  change: 'Revision scope item',
  release: 'Product Increment',
  build: 'Build',
  deployment: 'Deployment',
  evidence: 'Evidence',
  defect: 'Defect',
  mapping: 'Need coverage mapping',
  snapshot: 'Plan snapshot'
};
const txt = (key: string, label: string, required = false): Field => ({
  key,
  label,
  type: 'text',
  required
});
const pick = (key: string, label: string, options: string[], required = true): Field => ({
  key,
  label,
  type: 'select',
  options,
  required
});
const ref = (key: string, label: string, target: Kind, required = true): Field => ({
  key,
  label,
  type: 'ref',
  target,
  required
});
const many = (key: string, label: string, target: Kind): Field => ({
  key,
  label,
  type: 'many',
  target
});
const date = (key: string, label: string, required = false): Field => ({
  key,
  label,
  type: 'date',
  required
});
const num = (key: string, label: string, required = false): Field => ({
  key,
  label,
  type: 'number',
  required
});
export const priorities = ['Must', 'Should', 'Stretch'],
  dispositions = ['Committed', 'Proposed', 'Deferred', 'Cut'];
// Preserve legacy enum values on the wire; labels are presentation only.
export const statusLabel = (value: string) => value === 'Released' ? 'Delivered' : value === 'In development' ? 'Under development' : value;
export const levels = ['Proposed', 'Modeled', 'Built', 'Tested', 'Released'];
export const fields: Record<Kind, Field[]> = {
  case: [pick('placement','Placement',['Roadmap','Queue'],false), pick('group', 'Case group', ['Active Licenses', 'Program', 'Opportunity', 'Strategic initiative', 'Tech Debt', 'IRAD']), txt('owner', 'Owner', true), txt('poc','Point of contact'), pick('stakeholderTeam','Stakeholder function',['BD / Growth','Programs','Engineering','Mission engineering','Customer success','Other'],false), num('value', 'Contract value / internal investment'), txt('source', 'Source reference'), date('introduced', 'Introduced on'), num('rank', 'Priority order')],
  need: [pick('status', 'Review state', ['Candidate', 'Accepted', 'Rejected']), txt('model', 'Model element / source'), txt('commit', 'Model commit / PR'), txt('reviewer', 'Systems reviewer'), ref('case', 'Case', 'case'), ref('milestone', 'Milestone', 'milestone', false), pick('priority', 'Priority', priorities), pick('disposition', 'Disposition', dispositions), many('capabilities', 'Capabilities', 'capability'), many('revisions', 'Required revisions', 'revision'), many('revisionScopes', 'Required revision scope items', 'change'), date('positionOn', 'Need tile position'), txt('reason', 'Change / cut rationale'), many('parents', 'Parent Needs', 'need')],
  caseNeed: [ref('case', 'Case', 'case'), ref('need', 'Need', 'need'), pick('priority', 'Priority', priorities), pick('disposition', 'Disposition', dispositions), many('revisions', 'Required revisions', 'revision'), date('positionOn', 'Need tile position')],
  milestone: [ref('case', 'Case', 'case'), date('due', 'Due date', true), pick('dateKind', 'Date kind', ['Target', 'Contractual', 'Forecast']), ref('build', 'Deliverable build', 'build', false), ref('release', 'Explicit Product Increment', 'release', false)],
  scope: [ref('milestone', 'Milestone', 'milestone'), ref('caseNeed', 'Case Need', 'caseNeed'), pick('priority', 'Priority override', priorities, false), pick('disposition', 'Disposition override', dispositions, false), many('revisions', 'Revision override', 'revision'), txt('reason', 'Change / cut rationale')],
  snapshot: [pick('status', 'Publication state', ['Draft', 'Approved']), txt('product', 'Product approver'), txt('engineering', 'Engineering approver')],
  mapping: [ref('need','Need','need'),ref('capability','Capability','capability'),ref('subcap','Applicable sub-capability','subcap',false),txt('reviewer','Reviewed by',true)],
  category: [],
  capability: [pick('placement','Placement',['Roadmap','Queue'],false), ref('category', 'Category', 'category'), pick('type', 'Capability type', ['Behavior', 'Adapter'])],
  subcap: [ref('capability', 'Parent capability', 'capability')],
  revision: [ref('capability', 'Capability', 'capability'), num('sequence', 'Revision number', true), ref('release', 'Introducing Product Increment', 'release', false), txt('epic', 'Jira Epic key'), pick('maturity', 'Maturity', levels), many('requires', 'Prerequisite revisions', 'revision'), num('estimate', 'Estimate in team-weeks'), num('plannedHours', 'Planned hours'), txt('model', 'Model reference')],
  change: [ref('revision', 'Revision', 'revision'), ref('subcap', 'Sub-capability', 'subcap'), pick('action', 'Scope action', ['Add', 'Improve', 'Retire']), pick('maturity', 'Scope maturity', levels), ref('evidence', 'Test evidence', 'evidence', false)],
  release: [num('sequence', 'Product Increment sequence', true), num('guideX', 'Product Increment guide position'), pick('status', 'Status', ['Draft', 'Planned', 'Under development', 'In development', 'Released']), date('developmentStart', 'Development started on'), date('feasible', 'Engineering feasible'), date('forecast', 'Delivery forecast'), num('capacity', 'Gross team-weeks'), num('reserve', 'Reserved team-weeks'), txt('product', 'Product approver'), txt('engineering', 'Engineering approver')],
  build: [ref('base', 'Delivered baseline', 'release'), date('built', 'Build date', true), many('preview', 'Qualified preview revisions', 'revision'), txt('qualification', 'Build qualification', true), txt('source', 'Artifact reference', true)],
  deployment: [ref('case', 'Customer Case', 'case'), ref('build', 'Installed build', 'build'), date('installed', 'Installed on', true)],
  evidence: [txt('source', 'Evidence reference', true), txt('reviewer', 'Attested by', true), date('observed', 'Observed on', true)],
  defect: [ref('revision', 'Affected revision', 'revision'), ref('build', 'Affected build', 'build', false), pick('severity', 'Severity', ['Blocking', 'Advisory']), pick('status', 'State', ['Open', 'Closed', 'Waived']), txt('waiver', 'Waiver authority / rationale')]
};
export type Item = {
  id: string;
  kind: Kind;
  title: string;
  notes: string;
  data: Record<string, string | string[]>;
  manifest?: string;
};
export type Event = {
  at: string;
  action: string;
  item: string;
  title: string;
};
export type State = {
  workspace?: WorkspaceInfo;
  schemaVersion?: number;
  version: number;
  items: Item[];
  events: Event[];
};
export const itemSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,90}$/),
  kind: z.enum(kinds),
  title: z.string().trim().min(1).max(180),
  notes: z.string().max(8000),
  data: z.record(z.string(), z.union([z.string().max(2000), z.array(z.string().max(90)).max(500)]))
}).strict();
export const commandSchema = z.object({
  version: z.number().int().nonnegative(),
  item: itemSchema,
  beforeCase: z.string().min(1).nullable().optional(),
  needs: z.array(z.object({id:z.string().min(1), milestone:z.string().optional()}).strict()).max(500).optional(),
  confirmHorizon0: z.boolean().optional(),

}).strict();
export type CommandOptions = Omit<z.infer<typeof commandSchema>, 'version' | 'item'>;
export const val = (r: Item | undefined, key: string): string => typeof r?.data[key] === 'string' ? r.data[key] as string : '';
export const arr = (r: Item | undefined, key: string): string[] => Array.isArray(r?.data[key]) ? r.data[key] as string[] : [];
export const isQueued = (r: Item | undefined) => val(r,'placement')==='Queue';
export function isQueuedRecord(s: State,r: Item): boolean {
  if(isQueued(r)) return true;
  if(['need','milestone'].includes(r.kind)) return isQueued(by(s,val(r,'case')));
  if(['revision','subcap'].includes(r.kind)) return isQueued(by(s,val(r,'capability')));
  if(r.kind==='change') return isQueued(by(s,val(by(s,val(r,'revision')),'capability')));
  return false;
}
export const of = (s: State, k: Kind) => s.items.filter(r => r.kind === k);
export const by = (s: State, id: string) => s.items.find(r => r.id === id);
export const refs = (r: Item) => fields[r.kind].filter(f => f.target).flatMap(f => f.type === 'many' ? arr(r, f.key) : [val(r, f.key)]).filter(Boolean);
/** Reusable queue container for Needs removed from a Case or migrated from old storage. */
export function intakeCase(s: State, excludeId?: string): Item {
  const existing=of(s,'case').find(c=>c.id!==excludeId && isQueued(c) && val(c,'source')==='toadmap://intake/unassigned-needs');
  if(existing) return existing;
  let id='case-need-intake',suffix=1;
  while(by(s,id)) id='case-need-intake-'+suffix++;
  return {id,kind:'case',title:'Unassigned intake',notes:'Needs awaiting Product assignment to a business Case.',data:{placement:'Queue',source:'toadmap://intake/unassigned-needs'}};
}
export function draft(kind: Kind): Item {
  const data: Item['data'] = {};
  for (const f of fields[kind]) data[f.key] = f.type === 'many' ? [] : f.type === 'select' && f.required ? f.options![0] : '';
  return {
    id: kind + '-' + crypto.randomUUID(),
    kind,
    title: '',
    notes: '',
    data
  };
}
/** Scope-level demand inherits scheduling and prerequisites from its parent revision. */
export function needRevisions(s: State, need: Item): string[] {
  return [...new Set([...arr(need,'revisions'), ...arr(need,'revisionScopes').map(id=>val(by(s,id),'revision')).filter(Boolean)])];
}
export function needDelivery(s: State, need: Item) {
  return {need, ms:by(s,val(need,'milestone')), priority:val(need,'priority'), disposition:val(need,'disposition'), revisions:needRevisions(s,need)};
}
export function milestoneNeedChoices(s: State, caseId: string, milestoneId = '') {
  const needs = of(s,'need').filter(n => !!caseId && val(n,'case') === caseId);
  return {unallocated:needs.filter(n => !val(n,'milestone') || val(n,'milestone') === milestoneId), allocated:needs.filter(n => val(n,'milestone') && val(n,'milestone') !== milestoneId)};
}
export function closure(s: State, ids: string[]): Set<string> {
  const out = new Set<string>();
  function visit(id: string) {
    if (out.has(id)) return;
    out.add(id);
    for (const next of arr(by(s, id), 'requires')) visit(next);
  }
  ids.forEach(visit);
  return out;
}
type DateRisk = 'At risk' | 'Unknown' | 'Potentially feasible';
type MilestoneRisk = DateRisk | 'No hard demand';

export function deliveryDate(release: Item | undefined) {
  const feasible = val(release, 'feasible');
  const forecast = val(release, 'forecast');
  return forecast > feasible ? forecast : feasible;
}

export const todayISO = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const isUnderDevelopment = (r: Item | undefined) => ['Under development','In development'].includes(val(r,'status'));
export const releaseStatus = (r: Item) => statusLabel(val(r,'status'));
/** Active development owns H0; a workspace without active status uses its next future delivery. */
export function horizonZeroRelease(s: State, today = todayISO()) {
  const active=of(s,'release').filter(isUnderDevelopment).sort((a,b)=>deliveryDate(b).localeCompare(deliveryDate(a)));
  if(active.length) return active[0];
  return of(s, 'release').filter(r => val(r, 'status') !== 'Released' && deliveryDate(r) > today)
    .sort((a, b) => deliveryDate(a).localeCompare(deliveryDate(b)) || Number(val(a, 'sequence')) - Number(val(b, 'sequence')))[0];
}

function compareDelivery(release: Item | undefined, due: string): DateRisk {
  if (due && deliveryDate(release) > due) return 'At risk';
  if (!due || !val(release, 'feasible')) return 'Unknown';
  return 'Potentially feasible';
}

function committedMust(s: State, scope: Item) {
  if (isQueuedRecord(s,scope)) return undefined;
  const d = needDelivery(s, scope);
  return d.priority === 'Must' && d.disposition === 'Committed' ? d : undefined;
}

function coveredByBuild(s: State, build: Item, revision: Item) {
  if (arr(build, 'preview').includes(revision.id)) return true;
  const rel = by(s, val(revision, 'release'));
  const base = by(s, val(build, 'base'));
  return val(rel, 'status') === 'Released' && Number(val(rel, 'sequence')) <= Number(val(base, 'sequence'));
}

/** Derive hard-demand dates and team-week capacity without treating missing estimates as zero. */
export function schedule(s: State, release: Item) {
  const milestoneIds = new Set<string>();
  for (const scope of of(s, 'need')) {
    const d = committedMust(s, scope);
    if (!d?.ms) continue;
    const build = by(s, val(d.ms, 'build'));
    const needsRelease = [...closure(s, d.revisions)].some(id => {
      const rev = by(s, id);
      return rev && val(rev, 'release') === release.id && !(build && coveredByBuild(s, build, rev));
    });
    if (needsRelease || (!build && val(d.ms, 'release') === release.id)) {
      milestoneIds.add(d.ms.id);
    }
  }
  const requirements = of(s, 'milestone').filter(m => milestoneIds.has(m.id))
    .sort((a, b) => val(a, 'due').localeCompare(val(b, 'due')) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const demand = requirements[0];
  const revisions = of(s, 'revision').filter(r => val(r, 'release') === release.id);
  const missingEstimates = revisions.filter(r => !val(r, 'estimate').trim());
  const roundedWeeks = (n: number) => Number(n.toPrecision(12));
  const estimatedLoad = roundedWeeks(revisions.reduce((sum, r) => sum + Number(val(r, 'estimate')), 0));
  const gross = val(release, 'capacity').trim();
  const reserve = val(release, 'reserve').trim();
  const available = gross && reserve ? roundedWeeks(Number(gross) - Number(reserve)) : null;
  // A known subtotal can already exceed capacity while other revisions are unestimated.
  const overBy = available === null ? 0 : roundedWeeks(Math.max(0, estimatedLoad - available));
  return {
    demand,
    contract: requirements.find(m => val(m, 'dateKind') === 'Contractual'),
    drivers: requirements.filter(m => val(m, 'due') === val(demand, 'due')),
    dateRisk: demand ? compareDelivery(release, val(demand, 'due')) : 'No hard demand',
    available, estimatedLoad, missingEstimates, overBy,
    load: missingEstimates.length ? null : estimatedLoad
  };
}

type ScheduleFinding = { record: Item; reason: string };
export function milestoneAssessment(s: State, ms: Item): { status: MilestoneRisk; findings: ScheduleFinding[] } {
  const due = val(ms, 'due');
  const build = by(s, val(ms, 'build'));
  const explicit = by(s, val(ms, 'release'));
  const hard = of(s, 'need').filter(r => val(r, 'milestone') === ms.id)
    .map(scope => committedMust(s, scope)).filter(d => d !== undefined);
  if (!hard.length) return { status: 'No hard demand', findings: [] };

  const late: ScheduleFinding[] = [];
  const unknown: ScheduleFinding[] = [];
  function assessRelease(rel: Item, record: Item) {
    const result = compareDelivery(rel, due);
    if (result === 'At risk') late.push({ record, reason: rel.title + ' is available ' + deliveryDate(rel) + ', after the ' + due + ' deadline.' });
    if (result === 'Unknown') unknown.push({ record, reason: rel.title + ' has no engineering feasible date.' });
  }
  if (!build && explicit) assessRelease(explicit, explicit);
  if (build && val(build, 'built') > due) late.push({ record: build, reason: 'Build dated ' + val(build, 'built') + ' falls after the ' + due + ' deadline.' });
  const required = closure(s, hard.flatMap(d => d.revisions));
  for (const d of hard) {
    if (!d.revisions.length && d.need) unknown.push({ record: d.need, reason: 'No required revision or revision scope item is recorded for this committed Must.' });
  }
  for (const id of required) {
    const rev = by(s, id)!;
    const rel = by(s, val(rev, 'release'));
    if (build) {
      if (!coveredByBuild(s, build, rev)) unknown.push({ record: rev, reason: 'Outside the baseline and qualified preview scope of ' + build.title + '.' });
    } else if (!rel) {
      unknown.push({ record: rev, reason: 'The required revision has no Product Increment allocation.' });
    } else if (explicit && Number(val(rel, 'sequence')) > Number(val(explicit, 'sequence'))) {
      late.push({ record: rev, reason: 'Allocated to ' + rel.title + ', after the promised ' + explicit.title + ' Product Increment.' });
    } else if (rel.id !== explicit?.id) {
      assessRelease(rel, rev);
    }
  }
  return { status: late.length ? 'At risk' : unknown.length ? 'Unknown' : 'Potentially feasible', findings: [...late, ...unknown] };
}

export function risk(s: State, ms: Item): MilestoneRisk {
  return milestoneAssessment(s, ms).status;
}
/** Validate the entire graph without writing it; throws on any field or relational invariant. */
export function validate(s: State) {
  const lookup = new Map(s.items.map(r => [r.id, r])),
    unique = new Set<string>();
  const assert = (ok: unknown, message: string) => {
    if (!ok) throw new Error(message);
  };
  const once = (key: string, label: string) => {
    assert(!unique.has(key), label + ' must be unique.');
    unique.add(key);
  };
  const checked = new Set<string>();
  const path = new Set<string>();
  function checkParents(id: string) {
    if (checked.has(id)) return;
    assert(!path.has(id), 'Need traces cannot contain a cycle.');
    path.add(id);
    for (const parent of arr(lookup.get(id), 'parents')) checkParents(parent);
    path.delete(id);
    checked.add(id);
  }
  for (const need of of(s, 'need')) checkParents(need.id);
  for (const r of s.items) {
    itemSchema.parse(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'manifest')));
    once('id:' + r.id, 'Record ID');
    for (const key of Object.keys(r.data)) assert(fields[r.kind].some(f => f.key === key), 'Unknown field ' + key);
    for (const f of fields[r.kind]) {
      const value = val(r, f.key),
        raw = r.data[f.key];
      assert(raw === undefined || (f.type === 'many' ? Array.isArray(raw) : typeof raw === 'string'), 'Invalid ' + f.label);
      const queuedOptional=isQueued(r) && (r.kind==='case' && ['group','owner'].includes(f.key) || r.kind==='capability' && ['category','type'].includes(f.key));
      if (f.required && !queuedOptional) assert(value.trim(), f.label + ' is required.');
      if (f.type === 'number' && value) assert(value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0, f.label + ' must be a nonnegative number.');
      if (f.type === 'date' && value) assert(z.iso.date().safeParse(value).success, 'Enter a valid ' + f.label.toLowerCase() + '.');
      if (f.options && value) assert(f.options.includes(value), 'Invalid ' + f.label);
      if (f.target) for (const id of f.type === 'many' ? arr(r, f.key) : value ? [value] : []) assert(lookup.get(id)?.kind === f.target, 'Missing ' + f.label);
    }
    const get = (k: string) => lookup.get(val(r, k));
    if (r.kind === 'release') {
      once('release:' + Number(val(r, 'sequence')), 'Product Increment sequence');
      assert(Number.isInteger(Number(val(r, 'sequence'))) && Number(val(r, 'sequence')) > 0, 'Product Increment sequence must be a positive integer.');
      if (val(r, 'capacity') && val(r, 'reserve')) assert(Number(val(r, 'reserve')) <= Number(val(r, 'capacity')), 'Reserve exceeds gross capacity.');
    }
    assert(!['caseNeed','scope'].includes(r.kind), 'Legacy Need relationships must be migrated.');
    if (r.kind === 'need' && val(r,'milestone')) assert(val(r,'case') && val(get('milestone'),'case') === val(r,'case'), 'Choose a milestone belonging to this Need’s Case.');
    if (r.kind === 'mapping') {
      if (val(r,'subcap')) assert(val(get('subcap'),'capability')===val(r,'capability'),'Select a sub-capability of the mapped capability.');
      once(['mapping',val(r,'need'),val(r,'capability'),val(r,'subcap')].join('/'),'Coverage mapping');
    }
    if (r.kind === 'need' && val(r, 'status') === 'Accepted') assert(val(r, 'model') && val(r, 'commit') && val(r, 'reviewer'), 'Record a model reference, commit and Systems reviewer for an accepted Need.');
    if (r.kind === 'revision') {
      assert(!isQueued(get('capability')) || !val(r,'release'), 'Move the Capability out of Queue before assigning a revision to a Product Increment.');
      const seq = Number(val(r, 'sequence'));
      assert(Number.isInteger(seq) && seq > 0, 'Revision number must be a positive integer.');
      once('rev:' + val(r, 'capability') + '/' + seq, 'Revision number within capability');
      if (val(r, 'epic')) once('epic:' + val(r, 'epic').trim().toUpperCase(), 'Jira Epic key');
      for (const dep of arr(r, 'requires')) {
        assert(!closure(s, [dep]).has(r.id), 'Revision dependencies must be acyclic.');
        const earlier = lookup.get(val(lookup.get(dep), 'release')),
          current = get('release');
        if (current) assert(earlier && Number(val(earlier, 'sequence')) <= Number(val(current, 'sequence')), 'Schedule prerequisites in the same or an earlier Product Increment.');
      }
      if (val(r, 'maturity') === 'Released') assert(val(get('release'), 'status') === 'Released', 'Ship this revision through its Product Increment.');
    }
    if (r.kind === 'change') {
      once('change:' + val(r, 'revision') + '/' + val(r, 'subcap'), 'Sub-capability within a revision');
      assert(val(get('revision'), 'capability') === val(get('subcap'), 'capability'), 'Scope item must belong to the revision’s capability.');
      if (['Tested', 'Released'].includes(val(r, 'maturity'))) assert(get('evidence'), 'Tested scope requires an evidence reference.');
    }
    if (r.kind === 'build') assert(val(get('base'), 'status') === 'Released', 'A build must identify a delivered baseline.');
    if (r.kind === 'deployment') assert(!['Tech Debt', 'IRAD','Strategic initiative'].includes(val(get('case'), 'group')), 'A deployment requires a customer Case.');
    if (r.kind === 'defect' && val(r, 'status') === 'Waived') assert(val(r, 'waiver').trim(), 'Record the waiver authority and rationale.');
  }
}
export const caseSection = (group: string) => group === 'IRAD' ? 'Strategic initiative' : group;

export function orderedCases(s: State, group: string) {
  const rank = (c: Item) => val(c, 'rank') ? Number(val(c, 'rank')) : Infinity;
  return of(s, 'case').filter(c => group==='Queue' ? isQueued(c) : !isQueued(c) && caseSection(val(c, 'group')) === caseSection(group))
    .sort((a,b) => rank(a)-rank(b) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}

/** Includes both sides of a move, scope edits, and release edits that reschedule active work. */
export function horizonZeroImpact(s: State, item: Item): Item[] {
  const old = by(s, item.id);
  const next = horizonZeroRelease(s);
  const active = (r: Item | undefined) => !!r && val(r, 'status') !== 'Released' && (r.id === next?.id || isUnderDevelopment(r));
  const rows = [old, item].filter((r): r is Item => !!r);
  if (item.kind === 'revision') return rows.some(r => active(by(s, val(r, 'release')))) ? [item] : [];
  if (item.kind === 'change') return [...new Map(rows.map(r => by(s, val(r, 'revision'))).filter((r): r is Item => !!r && active(by(s, val(r, 'release')))).map(r => [r.id, r])).values()];
  if (item.kind === 'release' && rows.some(active)) return of(s, 'revision').filter(r => val(r, 'release') === item.id);
  return [];
}

/**
 * Pure optimistic command transition. A relationship edit may change multiple records
 * and advance the version more than once. Callers persist only a successful result.
 */
export function apply(s: State, raw: unknown): State {
  const cmd = commandSchema.parse(raw),
    r = cmd.item;
  if (cmd.version !== s.version) throw new Error('Workspace changed. Reload and retry.');
  const old = by(s, r.id);
  if (horizonZeroImpact(s, r).length && !cmd.confirmHorizon0) throw new Error('Horizon 0 work is under development. Confirm this change before saving.');
  if (['caseNeed','scope'].includes(r.kind)) throw new Error('Use a Need’s Case and Milestone relationships instead.');
  if (cmd.needs && !['case','milestone'].includes(r.kind)) throw new Error('Manage Need relationships from a Case or milestone.');
  if (old && old.kind !== r.kind) throw new Error('Record type is immutable.');
  const locked = (row: Item) => val(by(s, row.kind === 'change' ? val(by(s, val(row, 'revision')), 'release') : val(row, 'release')), 'status') === 'Released';
  if (old?.kind === 'snapshot') throw new Error('Published snapshots are immutable.');
  if (r.kind === 'snapshot' && val(r, 'status') === 'Approved' && (!val(r, 'product').trim() || !val(r, 'engineering').trim())) throw new Error('Both approvers are required to publish an approved plan.');
  if (old?.kind === 'release' && val(old, 'status') === 'Released' || ['revision', 'change'].includes(r.kind) && (locked(r) || old && locked(old))) throw new Error('Delivered history is locked.');
  if (old?.kind === 'capability' && val(old, 'type') !== val(r, 'type') && of(s, 'revision').some(rev => val(rev, 'capability') === old.id && locked(rev))) throw new Error('Delivered capability type is locked.');
  if (old?.kind === 'subcap' && val(old, 'capability') !== val(r, 'capability') && of(s, 'change').some(item => val(item, 'subcap') === old.id && locked(item))) throw new Error('Delivered scope identity is locked.');
  if (old?.kind === 'build' && ['base', 'built', 'preview', 'source', 'qualification'].some(k => JSON.stringify(old.data[k]) !== JSON.stringify(r.data[k]))) throw new Error('Create a new build for a different artifact or qualification.');
  const authored: Item = r;
  if (r.kind === 'snapshot') authored.manifest = JSON.stringify({
    version: s.version,
    items: s.items.filter(x => x.kind !== 'snapshot')
  });
  let items = old ? s.items.map(x => x.id === r.id ? r : x) : [...s.items, r];
  if (cmd.beforeCase !== undefined) {
    if (old?.kind !== 'case' || (val(old,'group') !== val(r,'group') || isQueued(old)!==isQueued(r))) throw new Error('Reorder Cases within their current section.');
    const peers = orderedCases(s, isQueued(r)?'Queue':val(r,'group')).filter(c => c.id !== r.id);
    const index = cmd.beforeCase === null ? peers.length : peers.findIndex(c => c.id === cmd.beforeCase);
    if (index < 0) throw new Error('Choose a Case in the same section.');
    peers.splice(index, 0, r);
    const ranks = new Map(peers.map((c,i) => [c.id, String(i+1)]));
    items = items.map(c => ranks.has(c.id) && val(c,'rank') !== ranks.get(c.id)
      ? {...c, data: {...c.data, rank: ranks.get(c.id)!}} : c);
  }
  if (r.kind === 'release' && val(r, 'status') === 'Released') {
    const revisions = items.filter(x => x.kind === 'revision' && val(x, 'release') === r.id);
    if (!val(r, 'product') || !val(r, 'engineering') || !revisions.length) throw new Error('Shipping requires scoped revisions and named Product and Engineering approvals.');
    for (const rev of revisions) {
      const changes = items.filter(x => x.kind === 'change' && val(x, 'revision') === rev.id);
      if (!changes.length || !changes.every(x => val(x, 'maturity') === 'Tested' && val(x, 'evidence')) || val(rev, 'maturity') !== 'Tested') throw new Error('Every revision and scope item must be tested with scope evidence before shipping.');
      if (items.some(x => x.kind === 'defect' && val(x, 'revision') === rev.id && val(x, 'severity') === 'Blocking' && val(x, 'status') === 'Open')) throw new Error('Resolve or waive blocking defects before shipping.');
    }
    const ids = new Set(revisions.map(x => x.id));
    items = items.map(x => ids.has(x.id) || x.kind === 'change' && ids.has(val(x, 'revision')) ? {
      ...x,
      data: {
        ...x.data,
        maturity: 'Released'
      }
    } : x);
  }
  if (r.kind === 'release' && val(r, 'status') === 'Released') authored.manifest = JSON.stringify(items.filter(x => x.kind === 'revision' && val(x, 'release') === r.id || x.kind === 'change' && val(items.find(v => v.id === val(x, 'revision')), 'release') === r.id));
  let next: State = {
    ...(s.workspace ? {workspace:s.workspace} : {}),
    schemaVersion: 3,
    version: s.version + 1,
    items,
    events: [{
      at: new Date().toISOString(),
      action: old ? 'Updated' : 'Created',
      item: r.id,
      title: r.title
    }, ...s.events]
  };
  if (cmd.needs) {
    const seen = new Set<string>();
    const requested = new Map(cmd.needs.map(link => {
      if (seen.has(link.id)) throw new Error('Select each Need only once.');
      seen.add(link.id);
      const need = by(s,link.id);
      if (need?.kind !== 'need') throw new Error('Select an existing Need.');
      if (r.kind === 'case' && val(need,'case') !== r.id && !isQueued(by(s,val(need,'case')))) throw new Error('This Need already belongs to another Case. Reassign it from the Need.');
      if (r.kind === 'milestone' && val(need,'case') !== val(r,'case')) throw new Error('Choose Needs already belonging to this milestone’s Case.');
      return [link.id,link];
    }));
    const detaching=r.kind==='case' && of(next,'need').some(n=>val(n,'case')===r.id && !requested.has(n.id));
    const intake=detaching ? intakeCase(next,r.id) : undefined;
    if(intake && !by(next,intake.id)) {
      next.items.push(intake);next.version++;
      next.events.unshift({at:new Date().toISOString(),action:'Created intake Case',item:intake.id,title:intake.title});
    }
    next.items = next.items.map(need => {
      if (need.kind !== 'need') return need;
      const link = requested.get(need.id);
      const belongs = val(need,r.kind === 'case' ? 'case' : 'milestone') === r.id;
      if (!link && !belongs) return need;
      const data = r.kind === 'case'
        ? {...need.data, case:link ? r.id : intake!.id, milestone:link ? link.milestone ?? (val(need,'case')===r.id ? val(need,'milestone') : '') : ''}
        : {...need.data, milestone:link ? r.id : ''};
      if (JSON.stringify(data) === JSON.stringify(need.data)) return need;
      const updated = {...need,data};
      next.version++;
      next.events.unshift({at:new Date().toISOString(),action:'Updated Need relationships',item:need.id,title:need.title});
      return updated;
    });
  }
  validate(next);
  return next;
}
/** Directed decomposition between independently identified Needs. */
export function downstreamNeeds(s: State, root: string): Set<string> {
  const children = new Map<string, string[]>();
  for (const need of of(s, 'need')) {
    for (const parent of arr(need, 'parents')) {
      const list = children.get(parent) ?? [];
      list.push(need.id);
      children.set(parent, list);
    }
  }
  const visited = new Set<string>();
  const pending = [root];
  while (pending.length) {
    const id = pending.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    pending.push(...(children.get(id) ?? []));
  }
  return visited;
}

/** Exact demand belongs to individual Needs, including prerequisite revisions. */
export function revisionDemand(s: State, revisionId: string) {
  const needs = of(s,'need').filter(n => closure(s,needRevisions(s,n)).has(revisionId));
  return {needs:new Set(needs.map(n => n.id)),cases:new Set(needs.map(n => val(n,'case')).filter(Boolean))};
}
/** Inspector neighbors; precise canvas inspection uses the focus projections in canvas.ts. */
export function connections(s: State, r: Item): Item[] {
  const ids = new Set([r.id,...refs(r)]);
  if(r.kind==='change') ids.add(val(by(s,val(r,'revision')),'capability'));
  for (const other of s.items) if (refs(other).includes(r.id)) ids.add(other.id);
  for (const need of of(s,'need')) {
    const revisions = [...closure(s,needRevisions(s,need))];
    const capabilities = [...arr(need,'capabilities'), ...revisions.map(id => val(by(s,id),'capability'))];
    const scopes=arr(need,'revisionScopes');
    const path = [need.id,val(need,'case'),val(need,'milestone'),...scopes,...scopes.map(id=>val(by(s,id),'subcap')),...revisions,...capabilities];
    if (path.includes(r.id)) path.filter(Boolean).forEach(id => ids.add(id));
  }
  for (const mapping of of(s,'mapping')) if (refs(mapping).includes(r.id)) {
    ids.add(mapping.id); refs(mapping).forEach(id => ids.add(id));
  }
  if (r.kind === 'need') for (const id of downstreamNeeds(s,r.id)) {
    ids.add(id); const need = by(s,id); if (val(need,'case')) ids.add(val(need,'case'));
  }
  ids.delete(r.id);
  return s.items.filter(x => ids.has(x.id));
}

/** Project cumulative scope into one release column without copying revision records. */
export function supportedScope(s: State, release: Item): Item[] {
  const order = Number(val(release, 'sequence'));
  const revisions = of(s, 'revision').filter(r => {
    const rel = by(s, val(r, 'release'));
    return rel && Number(val(rel, 'sequence')) <= order && (val(release, 'status') !== 'Released' || val(rel, 'status') === 'Released');
  }).sort((a, b) => Number(val(by(s, val(a, 'release')), 'sequence')) - Number(val(by(s, val(b, 'release')), 'sequence')) || Number(val(a, 'sequence')) - Number(val(b, 'sequence')));
  const active = new Set<string>();
  for (const revision of revisions) {
    for (const item of of(s, 'change').filter(c => val(c, 'revision') === revision.id)) {
      if (val(item, 'action') === 'Retire') active.delete(val(item, 'subcap'));else active.add(val(item, 'subcap'));
    }
  }
  return of(s, 'subcap').filter(x => active.has(x.id));
}
