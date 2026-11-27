import { describe, expect, it } from 'vitest';
import { apply, by, connections, downstreamNeeds, orderedCases, revisionDemand, val, type Item, type State } from '../src/model';
import { caseLayout, needSections, timeline, relationshipFocus } from '../src/canvas';
import { seed } from '../src/seed';

function change(s: State, id: string, data: Item['data']) {
  const r = by(s, id)!;
  return apply(s, { confirmHorizon0: true, version: s.version, item: { ...r, data: { ...r.data, ...data } } });
}
describe('Canvas planning', () => {
  it('focuses individual Need demand and includes revision prerequisites', () => {
    let s=seed();
    expect([...revisionDemand(s,'tern1').cases]).toEqual(['birch']);
    expect([...revisionDemand(s,'tern1').needs]).toEqual(['need-birch2-battery']);
    expect(revisionDemand(s,'health1').cases).toEqual(new Set(['alder','birch']));
    s=change(s,'need-birch2-battery',{revisions:['health1'],revisionScopes:[]});
    expect(revisionDemand(s,'tern1').needs.size).toBe(0);
    expect(revisionDemand(s,'not-a-revision').needs.size).toBe(0);
  });
  it('walks explicit Need traces, not similarity or shared capability, and rejects cycles', () => {
    const s=change(seed(),'candidate',{parents:['need-birch2-history']});
    expect(downstreamNeeds(s,'need-birch2-battery')).toEqual(new Set(['need-birch2-battery','history','need-birch2-history','candidate']));
    expect(downstreamNeeds(s,'need-birch2-battery').has('battery')).toBe(false);
    expect(() => change(s,'need-birch2-battery',{parents:['candidate']})).toThrow(/cycle/);
  });
  it('reorders Cases only inside their display section, including legacy IRAD Cases', () => {
    let s = seed();
    const c = {
      ...by(s, 'drift')!,
      id: 'second',
      title: 'Second initiative',
      data: { ...by(s, 'drift')!.data, group: 'Strategic initiative' },
    };
    s = apply(s, { version: s.version, item: c });
    s = apply(s, { version: s.version, item: c, beforeCase: 'drift' });
    expect(orderedCases(s, 'Strategic initiative').map((v) => v.id)).toEqual(['second', 'drift']);
    expect(() => apply(s, { version: s.version, item: c, beforeCase: 'cove' })).toThrow(/same section/);
    expect(val(by(s, 'cove'), 'rank')).toBe('');
    expect(needSections).toHaveLength(6);
  });
  it('projects far-future dates in both views and round-trips guide positions', () => {
    const s = change(seed(), 'drift2', { due: '2034-06-15' });
    for (const calendar of [true, false]) {
      const t = timeline(s, calendar),
        plan = caseLayout(s, by(s, 'drift')!, t);
      expect(t.dateAt(plan.end)).toBe('2034-06-15');
      expect(plan.start).toBe(t.dateX(val(by(s, 'drift1'), 'due')));
      expect(t.releaseAt(t.releaseX(by(s, 'r6')!) + 10)?.id).toBe('r6');
    }
    const n = change(s, 'r5', { guideX: '800' }),
      t = timeline(n, false);
    expect(t.releaseX(by(n, 'r5')!)).toBe(800);
    expect(val(by(n, 'r5'), 'forecast')).toBe(val(by(s, 'r5'), 'forecast'));
    expect(val(by(n, 'drift2'), 'due')).toBe('2034-06-15');
    const early = change(n, 'drift', { introduced: '2026-10-01' });
    const et = timeline(early, false);
    expect(caseLayout(early, by(early, 'drift')!, et).start).toBe(et.dateX(val(by(early, 'drift1'), 'due')));
  });
  it('previews release-guide movement without changing saved dates or allocations', () => {
    const s = seed(), original = structuredClone(s);
    const baseline = timeline(s, false);
    const moved = timeline(s, false, { releaseId: 'r5', x: 800 });
    expect(moved.releaseX(by(s, 'r5')!)).toBe(800);
    expect(moved.releaseX(by(s, val(by(s, 'tern1'), 'release'))!)).toBe(800);
    expect(moved.releaseX(by(s, 'r6')!)).toBe(baseline.releaseX(by(s, 'r6')!));
    const bounded = timeline(s, false, { releaseId: 'r5', x: 9999 });
    expect(bounded.releaseX(by(s, 'r5')!)).toBe(baseline.releaseX(by(s, 'r6')!) - 185);
    const locked = timeline(s, false, { releaseId: 'r3', x: 400 });
    expect(locked.releaseX(by(s, 'r3')!)).toBe(baseline.releaseX(by(s, 'r3')!));
    const calendar = timeline(s, true);
    const early = timeline(s, true, { releaseId: 'r5', x: 0 });
    expect(early.releaseX(by(s, 'r5')!)).toBe(calendar.dateX('2027-03-08'));
    expect(s).toEqual(original);
  });
});

it('focuses Need/capability links in both directions without expanding through similar Needs', () => {
  const s=seed();
  const fromNeed=relationshipFocus(s,by(s,'need-birch2-battery'))!;
  expect(fromNeed.capabilities).toEqual(new Set(['health','tern']));
  expect(fromNeed.cases).toEqual(new Set(['birch']));
  expect(fromNeed.needs.has('battery')).toBe(false);
  const fromCap=relationshipFocus(s,by(s,'health'))!;
  expect(fromCap.needs.has('battery')).toBe(true);
  expect(fromCap.needs.has('need-birch2-battery')).toBe(true);
  expect(fromCap.capabilities).toEqual(new Set(['health']));
  expect(relationshipFocus(s,by(s,'candidate'))!.capabilities.size).toBe(0);
  expect(relationshipFocus(s,by(s,'r4'))).toBeNull();
});

it('focuses only a milestone’s assigned Needs and their capabilities, retaining empty milestones', () => {
  const s=seed(), milestone=by(s,'birch2')!;
  const focus=relationshipFocus(s,milestone)!;
  expect(focus.needs).toEqual(new Set(['need-birch2-battery','need-birch2-overlay','need-birch2-history']));
  expect(focus.capabilities).toEqual(new Set(['health','tern','map']));
  expect(focus.milestones).toEqual(new Set(['birch2']));
  expect(focus.cases).toEqual(new Set(['birch']));
  expect(focus.highlight.has('birch2')).toBe(true);
  const empty={...s,items:s.items.filter(n=>!focus.needs.has(n.id))};
  const emptyFocus=relationshipFocus(empty,milestone)!;
  expect(emptyFocus.needs.size).toBe(0);
  expect(emptyFocus.capabilities.size).toBe(0);
  expect(emptyFocus.milestones).toEqual(new Set(['birch2']));
  expect(emptyFocus.cases).toEqual(new Set(['birch']));
});

it('focuses one revision and only its own scope, including revisions with no demand',()=>{
  const s=seed(), focus=relationshipFocus(s,by(s,'map2'))!;
  expect(focus.revisions).toEqual(new Set(['map2']));
  expect(focus.capabilities).toEqual(new Set(['map']));
  expect(focus.changes.size).toBe(3);
  expect(focus.changes.has('ch-map1')).toBe(false);
  expect(focus.subcaps).toEqual(new Set(['mapa','mapb','map-overlay-visibility']));
  const empty={...s,items:s.items.filter(r=>r.kind!=='need')};
  const stillVisible=relationshipFocus(empty,by(empty,'map2'))!;
  expect(stillVisible.needs.size).toBe(0);
  expect(stillVisible.revisions).toEqual(new Set(['map2']));
  expect(stillVisible.changes.size).toBe(3);
});
