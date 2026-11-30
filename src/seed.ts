import { migrateProductIncrements } from './migrate-product-increments';
/**
 * Synthetic Kestrel fixtures only. legacySeed is retained to exercise historical
 * migrations; seed applies the current upgrades/enrichment for a fresh workspace.
 * Never call seed to repair or overwrite an existing working database.
 */
import { apply, validate, val, type State, type Item, type Kind } from './model';
import { adjustDemoReleases } from './demo-releases';
import { enrichDemoScope } from './demo-scope';
import { demoNeedScopeLinks } from './demo-need-scopes';
import { migrateNeeds } from './migrate-needs';
import { roadmapCategories } from './categories';
export function legacySeed(): State {
  const items: Item[] = [];
  const add = (kind: Kind, id: string, title: string, data: Item['data'] = {}, notes = '') => items.push({
    kind,
    id,
    title,
    data,
    notes
  });
  roadmapCategories.forEach(c => add('category', c.id, c.title));
  const catalog = [['map', 'Map references', '0', 'Reference pins', 'Named overlays'], ['workspace', 'Operator workspace', '0', 'Saved views', 'Layout presets'], ['health', 'Vehicle health', '1', 'Battery status', 'Health history'], ['log', 'Vehicle event log', '1', 'Event capture', 'Activity export'], ['wren', 'Wren adapter', '2', 'Battery feed', 'Event feed'], ['tern', 'Tern adapter', '2', 'Battery feed', 'History import']];
  for (const [id, title, c, a, b] of catalog) {
    add('capability', id, title, {
      category: 'cat' + c,
      type: c === '2' ? 'Adapter' : 'Behavior'
    });
    add('subcap', id + 'a', a, {
      capability: id
    });
    add('subcap', id + 'b', b, {
      capability: id
    });
  }
  add('release', 'r4', 'R4', {
    sequence: '4',
    status: 'Released',
    feasible: '2027-01-08',
    forecast: '2027-01-12',
    capacity: '10',
    reserve: '2',
    product: 'A. Lane',
    engineering: 'J. Vale'
  }, 'First licensed controller baseline.');
  add('release', 'r5', 'R5', {
    sequence: '5',
    status: 'Planned',
    feasible: '2027-03-08',
    forecast: '2027-03-12',
    capacity: '14',
    reserve: '3'
  }, 'Second aircraft and shared health display.');
  add('release', 'r6', 'R6', {
    sequence: '6',
    status: 'Draft',
    feasible: '2027-05-14',
    forecast: '2027-05-21',
    capacity: '12',
    reserve: '3'
  }, 'History, exports and operator workspace.');
  add('evidence', 'ev', 'Bench acceptance report', {
    source: 'demo://evidence/bench-04',
    reviewer: 'J. Vale',
    observed: '2027-01-07'
  });
  const revisions = [['map1', 'map', '1', 'r4', 'Released', '0', 'a'], ['work1', 'workspace', '1', 'r4', 'Released', '0', 'a'], ['health1', 'health', '1', 'r4', 'Released', '0', 'a'], ['wren1', 'wren', '1', 'r4', 'Released', '0', 'a'], ['map2', 'map', '2', 'r5', 'Built', '3', 'b'], ['tern1', 'tern', '1', 'r5', 'Modeled', '4', 'a'], ['log1', 'log', '1', 'r5', 'Tested', '3', 'a'], ['health2', 'health', '2', 'r6', 'Modeled', '3', 'b'], ['work2', 'workspace', '2', 'r6', 'Proposed', '2', 'b'], ['log2', 'log', '2', 'r6', 'Proposed', '3', 'b']];
  revisions.forEach(([id, cap, seq, rel, mat, est, sub], i) => {
    const title = catalog.find(c => c[0] === cap)![1] + ' rev ' + seq;
    add('revision', id, title, {
      capability: cap,
      sequence: seq,
      release: rel,
      epic: 'DEMO-' + (101 + i),
      maturity: mat,
      estimate: est,
      requires: id === 'tern1' ? ['health1'] : id === 'log2' ? ['log1'] : [],
      model: 'demo://model/' + id
    });
    add('change', 'ch-' + id, title + ' scope', {
      revision: id,
      subcap: cap + sub,
      action: 'Add',
      maturity: mat,
      evidence: ['Tested', 'Released'].includes(mat) ? 'ev' : ''
    });
  });
  add('build', 'b0', 'B-040 · Licensed baseline', {
    base: 'r4',
    built: '2027-01-12',
    source: 'demo://build/040',
    qualification: 'Licensed Wren package',
    preview: []
  });
  add('build', 'b1', 'B-051 · Map preview', {
    base: 'r4',
    built: '2027-02-07',
    source: 'demo://build/051',
    qualification: 'Map overlay for a supervised demonstration',
    preview: ['map2']
  });
  add('build', 'b2', 'B-057 · Event preview', {
    base: 'r4',
    built: '2027-04-06',
    source: 'demo://build/057',
    qualification: 'Event viewer for the lab review',
    preview: ['log1']
  });
  const cases = [['alder', 'Alder fleet', 'Active Licenses', 'Morgan Reed'], ['birch', 'Birch evaluation', 'Program', 'Alex Lane'], ['cove', 'Cove trial', 'Opportunity', 'Robin Bell'], ['drift', 'Drift lab', 'IRAD', 'Jules Vale'], ['slate', 'Slate maintenance', 'Tech Debt', 'Taylor Holt']];
  for (const [id, title, group, owner] of cases) add('case', id, title, {
    group,
    owner
  });
  add('deployment', 'depl', 'Alder · Wren controller', {
    case: 'alder',
    build: 'b0',
    installed: '2027-01-15'
  });
  const needs = [['battery', 'Read battery status'], ['pins', 'Place reference pins'], ['overlay', 'Share named overlays'], ['layouts', 'Recall a workspace layout'], ['events', 'Review vehicle events'], ['history', 'Inspect battery history'], ['export', 'Export an activity log'], ['presets', 'Save layout presets']];
  needs.forEach(([id, title]) => add('need', id, title, {
    status: 'Accepted',
    parents: id === 'history' ? ['battery'] : id === 'export' ? ['events'] : id === 'overlay' ? ['pins'] : [],
    model: 'demo://needs/' + id,
    commit: 'demo-04a',
    reviewer: 'J. Vale'
  }));
  add('need', 'candidate', 'Label a saved workspace', {
    status: 'Candidate'
  }, 'Product intake awaiting Systems review.');
  const assignment: [string, string, string, string[]][] = [['alder', 'battery', 'Must', ['health1', 'wren1']], ['alder', 'pins', 'Should', ['map1']], ['alder', 'presets', 'Stretch', ['work2']], ['birch', 'battery', 'Must', ['health1', 'tern1']], ['birch', 'overlay', 'Should', ['map2']], ['birch', 'history', 'Stretch', ['health2']], ['cove', 'overlay', 'Must', ['map2']], ['cove', 'events', 'Should', ['log1']], ['cove', 'layouts', 'Stretch', ['work1']], ['drift', 'events', 'Must', ['log1']], ['drift', 'history', 'Should', ['health2']], ['drift', 'export', 'Stretch', ['log2']], ['slate', 'export', 'Must', ['log2']], ['slate', 'layouts', 'Should', ['work1']], ['slate', 'presets', 'Stretch', ['work2']]];
  assignment.forEach(([c, n, priority, revisions]) => add('caseNeed', c + '-' + n, needs.find(x => x[0] === n)![1] + ' · ' + cases.find(x => x[0] === c)![1], {
    case: c,
    need: n,
    priority,
    disposition: 'Committed',
    revisions
  }));
  for (const [n,cap,sub,context] of [
    ['battery','health','healtha',''],['battery','wren','wrena','alder-battery'],['battery','tern','terna','birch-battery'],
    ['pins','map','mapa',''],['overlay','map','mapb',''],['layouts','workspace','workspacea',''],
    ['events','log','loga',''],['history','health','healthb',''],['export','log','logb',''],['presets','workspace','workspaceb','']
  ]) add('mapping','mapping-'+n+'-'+cap,needs.find(x=>x[0]===n)![1]+' · '+catalog.find(x=>x[0]===cap)![1],{need:n,capability:cap,subcap:sub,caseNeed:context,reviewer:'J. Vale'});
  const milestones = [['alder1', 'alder', 'License handover', '2027-01-20', 'Contractual', 'b0', 'battery,pins'], ['alder2', 'alder', 'Fleet review', '2027-04-20', 'Target', '', 'battery,presets'], ['birch1', 'birch', 'Map preview', '2027-02-10', 'Target', 'b1', 'overlay,history'], ['birch2', 'birch', 'Tern acceptance', '2027-03-15', 'Contractual', '', 'battery,overlay,history'], ['cove1', 'cove', 'Controller showcase', '2027-03-10', 'Target', '', 'overlay,layouts'], ['cove2', 'cove', 'Trial readout', '2027-04-22', 'Forecast', '', 'events,layouts'], ['drift1', 'drift', 'Event lab review', '2027-04-09', 'Target', 'b2', 'events,history'], ['drift2', 'drift', 'Research readout', '2027-05-28', 'Target', '', 'history,export'], ['slate1', 'slate', 'Maintenance review', '2027-03-18', 'Target', '', 'layouts,presets'], ['slate2', 'slate', 'Export handoff', '2027-05-26', 'Target', '', 'export,presets']];
  for (const [id, c, title, due, dateKind, build, list] of milestones) {
    add('milestone', id, title, {
      case: c,
      due,
      dateKind,
      build
    });
    list.split(',').forEach(n => add('scope', id + '-' + n, title + ' · ' + needs.find(x => x[0] === n)![1], {
      milestone: id,
      caseNeed: c + '-' + n,
      priority: id === 'birch1' && n === 'overlay' ? 'Must' : '',
      disposition: id === 'birch1' && n === 'history' ? 'Cut' : '',
      reason: id === 'birch1' && n === 'history' ? 'Deferred beyond the preview demonstration.' : '',
      revisions: []
    }));
  }
  add('defect', 'bug', 'Event labels truncate on narrow display', {
    revision: 'log1',
    build: 'b2',
    severity: 'Advisory',
    status: 'Open'
  });
  const baseline = items.find(r => r.id === 'r4')!;
  const released = new Set(items.filter(r => r.kind === 'revision' && val(r, 'release') === 'r4').map(r => r.id));
  baseline.manifest = JSON.stringify(items.filter(r => released.has(r.id) || r.kind === 'change' && released.has(val(r, 'revision'))));
  const s = {
    version: 1,
    items,
    events: []
  };
  return s;
}

export function seed(): State {
  const s = enrichDemoScope(adjustDemoReleases(migrateNeeds(legacySeed())));
  const linked=demoNeedScopeLinks(s).reduce((state,item)=>apply(state,{version:state.version,item}),s);
  return {...migrateProductIncrements(linked),version:1,events:[]};
}
