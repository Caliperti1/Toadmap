import { describe, expect, it } from 'vitest';
import { apply, by, connections, kinds, milestoneAssessment, of, risk, schedule, needDelivery, val, validate, type Item, type State } from '../src/model';
import { migrateNeeds } from '../src/migrate-needs';
import { seed, legacySeed } from '../src/seed';
const edit = (s: State, id: string, data: Item['data']) => {
  const r = by(s, id)!;
  return apply(s, {
    confirmHorizon0: true,
    version: s.version,
    item: {
      id: r.id,
      kind: r.kind,
      title: r.title,
      notes: r.notes,
      data: {
        ...r.data,
        ...data
      }
    }
  });
};
describe('Synthetic meeting rehearsal', () => {
  it('seeds every Case group and three priorities with dated deliverables', () => {
    const s = seed();
    expect(of(s, 'case')).toHaveLength(6);
    expect(of(s, 'milestone')).toHaveLength(10);
    for (const c of of(s, 'case').filter(c=>val(c,'placement')!=='Queue')) expect(new Set(of(s, 'need').filter(n => val(n, 'case') === c.id).map(n => val(n, 'priority'))).size).toBe(3);
    expect(seed()).toEqual(s);
    expect(of(s, 'build')).toHaveLength(3);
  });
  it('only Birch gains a schedule risk when the Tern adapter slips', () => {
    const s = seed(),
      n = edit(s, 'tern1', {
        release: 'r6'
      });
    expect(of(n, 'milestone').filter(m => risk(s, m) !== risk(n, m)).map(m => m.title)).toEqual(['Tern acceptance']);
    expect(risk(n, by(n, 'birch2')!)).toBe('At risk');
    expect(of(s, 'milestone')).toEqual(of(n, 'milestone'));
    expect(connections(n, by(n, 'tern1')!).some(x => x.id === 'alder')).toBe(false);
    const restored = edit(n, 'tern1', {
      release: 'r5'
    });
    expect(of(restored, 'milestone').map(m => risk(restored, m))).toEqual(of(s, 'milestone').map(m => risk(s, m)));
  });
  it('shows contractual and target demand separately and qualifies preview builds', () => {
    const s = seed(),
      sum = schedule(s, by(s, 'r5')!);
    expect(sum.demand?.id).toBe('cove1');
    expect(sum.contract?.id).toBe('birch2');
    expect(risk(s, by(s, 'birch1')!)).toBe('Potentially feasible');
    expect(needDelivery(s, by(s, 'overlay')!).priority).toBe('Must');
    expect(val(by(s, 'need-birch2-overlay'), 'priority')).toBe('Should');
  });
  it('keeps unknown and soft demand distinct', () => {
    const s = edit(seed(), 'need-birch2-battery', {
      revisions: [], revisionScopes: []
    });
    expect(risk(s, by(s, 'birch2')!)).toBe('Unknown');
    expect(risk(s, by(s, 'slate1')!)).toBe('No hard demand');
  });
  it('distinguishes missing capacity and effort from explicit zero, even with a known overload', () => {
    let s = edit(seed(), 'r6', { capacity: '4.5', reserve: '1' });
    s = edit(s, 'work2', { estimate: '' });
    const plan = () => schedule(s, by(s, 'r6')!);
    expect(plan()).toMatchObject({ available: 3.5, estimatedLoad: 6, load: null, overBy: 2.5 });
    expect(plan().missingEstimates.map(r => r.id)).toEqual(['work2']);
    s = edit(s, 'r6', { capacity: '' });
    expect(plan().available).toBeNull();
    s = edit(s, 'r6', { capacity: '0', reserve: '' });
    expect(plan().available).toBeNull();
    s = edit(s, 'r6', { reserve: '0' });
    s = edit(s, 'work2', { estimate: '0' });
    expect(plan()).toMatchObject({ available: 0, load: 6, overBy: 6, missingEstimates: [] });
    expect(val(by(s, 'r6'), 'forecast')).toBe('2027-05-21');
  });
  it('uses the same delivery limits in release and milestone warnings', () => {
    let s = edit(seed(), 'r5', { feasible: '2027-04-01', forecast: '2027-03-01' });
    const plan = () => schedule(s, by(s, 'r5')!);
    const milestone = () => milestoneAssessment(s, by(s, 'birch2')!);
    expect(plan().dateRisk).toBe('At risk');
    expect(milestone().status).toBe('At risk');
    expect(milestone().findings.some(f => f.record.id === 'tern1' && f.reason.includes('2027-04-01'))).toBe(true);
    s = edit(s, 'r5', { feasible: '' });
    expect(plan().dateRisk).toBe('Unknown');
    expect(milestone().status).toBe('Unknown');
    s = edit(s, 'r5', { forecast: '2027-04-02' });
    expect(milestone().status).toBe('At risk');
  });
  it('evaluates the promised release even when its required revisions ship earlier', () => {
    const s = edit(seed(), 'birch2', { release: 'r6' });
    expect(schedule(s, by(s, 'r6')!).contract?.id).toBe('birch2');
    expect(milestoneAssessment(s, by(s, 'birch2')!).findings.map(f => f.record.id)).toContain('r6');
    expect(risk(s, by(s, 'birch2')!)).toBe('At risk');
  });
  it('shows every tied controlling milestone and excludes build-qualified demand', () => {
    const s = edit(seed(), 'birch2', { due: '2027-03-10' });
    const sum = schedule(s, by(s, 'r5')!);
    expect(sum.drivers.map(r => r.id)).toEqual(['cove1', 'birch2']);
    expect(risk(s, by(s, 'birch1')!)).toBe('Potentially feasible');
    const n = edit(s, 'tern1', { release: '' });
    const findings = milestoneAssessment(n, by(n, 'birch2')!).findings;
    expect(findings.some(f => f.record.id === 'tern1' && f.reason.includes('no Product Increment allocation'))).toBe(true);
  });
  it('protects unrelated cases and locks released revisions, scope, and builds', () => {
    const s = migrateNeeds(legacySeed());
    expect(() => edit(s, 'health1', {
      release: 'r5'
    })).toThrow(/locked/);
    expect(() => edit(s, 'ch-health1', {
      action: 'Retire'
    })).toThrow(/locked/);
    expect(() => edit(s, 'b0', {
      base: 'r5'
    })).toThrow(/build/);
    expect(() => edit(s, 'need-birch2-battery', {
      milestone: 'alder1'
    })).toThrow(/milestone/);
  });
  it('prevents half-applied invalid changes and stale writes', () => {
    const s = seed();
    expect(() => edit(s, 'map2', {
      epic: 'DEMO-101'
    })).toThrow(/unique/);
    expect(() => edit(s, 'map2', {
      requires: ['map2']
    })).toThrow(/acyclic/);
    expect(() => edit(s, 'map2', {
      requires: ['log2']
    })).toThrow(/earlier/);
    expect(() => apply(s, {
      version: 0,
      item: by(s, 'map2')
    })).toThrow(/Reload/);
    expect(() => edit(s, 'birch2', {
      due: '2027-02-31'
    })).toThrow(/valid/);
    expect(() => edit(s, 'need-birch2-battery', {
      due: '2027-02-20'
    })).toThrow(/Unknown field/);
    expect(val(by(s, 'map2'), 'epic')).toBe('DEMO-105');
  });
  it('requires evidence and sign-off to ship, freezes the released manifest', () => {
    let s = seed();
    expect(() => edit(s, 'r5', {
      status: 'Released'
    })).toThrow(/approvals/);
    for (const id of ['map2', 'tern1']) {
      for(const scope of s.items.filter(r=>r.kind==='change' && val(r,'revision')===id)) {
        s = edit(s, scope.id, {evidence:'ev',maturity:'Tested'});
      }
      s = edit(s, id, {
        maturity: 'Tested'
      });
    }
    s = edit(s, 'r5', {
      status: 'Released',
      product: 'P',
      engineering: 'E'
    });
    expect(val(by(s, 'tern1'), 'maturity')).toBe('Released');
    expect(JSON.parse(by(s, 'r5')!.manifest!)).toHaveLength(10);
    expect(() => edit(s, 'r5', {
      forecast: '2028-01-01'
    })).toThrow(/locked/);
  });
  it('creates immutable versioned plan snapshots', () => {
    const s = seed();
    const item = {
      id: 'saved',
      kind: 'snapshot',
      title: 'Review',
      notes: '',
      data: {
        status: 'Approved',
        product: 'P',
        engineering: 'E'
      }
    };
    const n = apply(s, {
      version: s.version,
      item
    });
    expect(JSON.parse(by(n, 'saved')!.manifest!).items).toHaveLength(s.items.length);
    expect(() => edit(n, 'saved', {
      product: 'Other'
    })).toThrow();
  });
  it('can author a complete new chain of linked objects', () => {
    let s = seed();
    const add = (kind: Item['kind'], id: string, data: Item['data']) => {
      s = apply(s, {
        version: s.version,
        item: {
          kind,
          id,
          title: 'Test ' + id,
          notes: '',
          data
        }
      });
    };
    add('case', 'testcase', {
      group: 'Opportunity',
      owner: 'Test'
    });
    add('need', 'testneed', {
      status: 'Candidate',priority:'Must',disposition:'Committed',case:'testcase'
    });
    add('category', 'catnew', {});
    add('capability', 'capnew', {
      category: 'catnew',
      type: 'Behavior'
    });
    add('subcap', 'subnew', {
      capability: 'capnew'
    });
    add('release', 'relnew', {
      sequence: '7',
      status: 'Draft'
    });
    add('revision', 'revnew', {
      sequence: '1',
      release: 'relnew',
      capability: 'capnew',
      maturity: 'Modeled'
    });
    add('evidence', 'evnew', {
      source: 'demo://test',
      reviewer: 'Test',
      observed: '2027-01-01'
    });
    add('change', 'scnew', {
      subcap: 'subnew',
      revision: 'revnew',
      action: 'Add',
      maturity: 'Tested',
      evidence: 'evnew'
    });
    add('mapping','mapnew',{need:'testneed',capability:'capnew',subcap:'subnew',reviewer:'Test'});
    add('build', 'buildnew', {
      base: 'r3',
      built: '2027-02-01',
      qualification: 'Demo',
      source: 'demo://build/x',
      preview: ['revnew']
    });
    add('milestone', 'msnew', {
      case: 'testcase',
      due: '2027-02-10',
      dateKind: 'Target',
      build: 'buildnew'
    });
    s=edit(s,'testneed',{milestone:'msnew',revisions:['revnew'],capabilities:['capnew']});
    add('deployment', 'depnew', {
      case: 'testcase',
      build: 'buildnew',
      installed: '2027-02-02'
    });
    add('defect', 'bugnew', {
      revision: 'revnew',
      severity: 'Advisory',
      status: 'Open'
    });
    add('snapshot', 'snapnew', {
      status: 'Draft'
    });
    expect(s.events.length).toBeGreaterThan(10);
    expect(risk(s, by(s, 'msnew')!)).toBe('Potentially feasible');
    validate(s);
  });
});
