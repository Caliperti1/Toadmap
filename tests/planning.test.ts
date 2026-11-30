import { describe, expect, it } from 'vitest';
import { apply, by, horizonZeroImpact, val, type Item } from '../src/model';
import { horizons, monthsAfter, nextRelease, releaseBrief } from '../src/planning';
import { caseLayout, timeline } from '../src/canvas';
import { seed } from '../src/seed';

const withData = (r: Item, data: Item['data']) => ({...r, data:{...r.data, ...data}});
describe('release planning and horizons', () => {
  it('anchors H1–H3 calendar-month boundaries to the delivery ending H0', () => {
    expect(monthsAfter('2026-11-30',3)).toBe('2027-02-28');
    const s=seed();
    const bands=horizons(s,'2026-11-24');
    expect(bands[0]).toMatchObject({id:0,start:'2026-11-24',end:'2027-01-01'});
    expect(bands[1]).toMatchObject({id:1,start:'2027-01-01',end:'2027-04-01'});
    expect(bands[2]).toMatchObject({id:2,start:'2027-04-01',end:'2028-01-01'});
    expect(bands[3].start).toBe('2028-01-01');
    expect(nextRelease(s)?.id).toBe('r5');
    // An earlier planned release must not displace the explicitly active one.
    s.items=s.items.map(r=>r.id==='r5'?withData(r,{forecast:'2026-12-10',feasible:'2026-12-10'}):r);
    expect(horizons(s,'2026-11-24')[0].end).toBe('2027-01-01');
  });
  it('moves all future horizons with delivery and preserves full windows beyond a year', () => {
    const s = seed();
    s.items = s.items.map(r => r.id === 'r4' ? withData(r, {forecast:'2028-01-31',feasible:'2028-01-31'}) : r);
    const bands = horizons(s, '2026-11-24');
    expect(bands.map(b => [b.id,b.start,b.end])).toEqual([
      [0,'2026-11-24','2028-01-31'], [1,'2028-01-31','2028-04-30'],
      [2,'2028-04-30','2029-01-31'], [3,'2029-01-31',''],
    ]);
  });
  it('uses the next scheduled delivery without active work and today without any schedule', () => {
    const s = seed();
    s.items = s.items.map(r => r.kind === 'release' ? withData(r, {status:'Planned'}) : r);
    expect(horizons(s, '2026-11-24')[1]).toMatchObject({start:'2027-01-01',end:'2027-04-01'});
    s.items = s.items.filter(r => r.kind !== 'release');
    expect(horizons(s, '2026-11-24').map(b => [b.id,b.start,b.end])).toEqual([
      [1,'2026-11-24','2027-02-24'], [2,'2027-02-24','2027-11-24'], [3,'2027-11-24',''],
    ]);
  });
  it('keeps overdue or undated active work visible without inverted horizons', () => {
    for (const date of ['', '2026-11-01']) {
      const s = seed();
      s.items = s.items.map(r => r.id === 'r4' ? withData(r, {forecast:date,feasible:date}) : r);
      expect(horizons(s, '2026-11-24').map(b => [b.id,b.start,b.end])).toEqual([
        [0,'2026-11-24','2026-11-25'], [1,'2026-11-25','2027-02-25'],
        [2,'2027-02-25','2027-11-25'], [3,'2027-11-25',''],
      ]);
    }
  });
  it('requires confirmation for moves in/out, revision edits, scope edits and active release edits', () => {
    let s = seed();
    // Only active R4 revisions require confirmation; R5 is future work.
    for (const item of [withData(by(s,'map1')!, {release:'r6'}), {...by(s,'map1')!, notes:'Changed'}, withData(by(s,'log1')!, {release:'r4'}), withData(by(s,'r4')!, {forecast:'2027-02-10'}), withData(s.items.find(r => r.kind === 'change' && val(r,'revision') === 'map1')!, {maturity:'Modeled'})]) {
      expect(horizonZeroImpact(s,item).length).toBeGreaterThan(0);
      expect(() => apply(s,{version:s.version,item})).toThrow(/Horizon 0/);
    }
    const moved = apply(s,{version:s.version,item:withData(by(s,'map1')!,{release:'r6'}),confirmHorizon0:true});
    expect(val(by(moved,'map1'),'release')).toBe('r6');
    expect(val(by(s,'map1'),'release')).toBe('r4');
    expect(horizonZeroImpact(s, by(s,'birch')!)).toHaveLength(0);
  });
  it('derives hours and gaps from allocation without guessing hours from team-weeks', () => {
    const s = seed();
    s.items=s.items.map(r=>r.kind==='revision'?withData(r,{plannedHours:''}):r);
    const initial = releaseBrief(s,by(s,'r5')!,'2026-11-24');
    expect(initial.missingHours).toBe(initial.entries.length);
    s.items = s.items.map(r => r.id === 'tern1' ? {...withData(r,{plannedHours:'0'}),notes:'Adapter delivery'} : r);
    expect(releaseBrief(s,by(s,'r5')!).entries.find(e => e.revision.id === 'tern1')?.gaps).not.toContain('Missing planned hours');
    s.items = s.items.map(r => r.id === 'tern1' ? withData(r,{plannedHours:'120',release:'r6'}) : r);
    expect(releaseBrief(s,by(s,'r5')!).entries.some(e => e.revision.id === 'tern1')).toBe(false);
    expect(releaseBrief(s,by(s,'r6')!).hours).toBe(120);
  });
  it('bounds Cases by milestones, shrinks again, and falls back to introduction only without milestones', () => {
    const s = seed(), c = by(s,'birch')!;
    let t = timeline(s,true), layout = caseLayout(s,c,t);
    expect(layout.start).toBe(t.dateX('2027-02-10'));
    expect(layout.end).toBe(t.dateX('2027-03-15'));
    s.items = s.items.map(r => r.id === 'birch2' ? withData(r,{due:'2028-06-01'}) : r);
    t = timeline(s,true); expect(caseLayout(s,c,t).end).toBe(t.dateX('2028-06-01'));
    s.items = s.items.map(r => r.id === 'birch2' ? withData(r,{due:'2027-02-01'}) : r);
    t = timeline(s,true); layout = caseLayout(s,c,t);
    expect(layout.start).toBe(t.dateX('2027-02-01'));
    expect(layout.end).toBe(t.dateX('2027-02-10'));
    s.items = s.items.filter(r => r.kind !== 'milestone' || val(r,'case') !== c.id);
    const noMilestones = withData(c,{introduced:'2026-11-24'});
    expect(caseLayout(s,noMilestones,t).start).toBe(t.dateX('2026-11-24'));
  });
});
