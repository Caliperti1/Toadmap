/**
 * Derived planning views: calendar-month horizons and release briefing gaps.
 * These projections do not change allocations. Hours and team-week capacity are
 * separate measures; unknown values remain explicit rather than becoming zero.
 */
import { arr, by, deliveryDate, horizonZeroRelease, isUnderDevelopment, todayISO, of, schedule, val, type Item, type State } from './model';

export { todayISO } from './model';
export function monthsAfter(date: string, months: number) {
  const d = new Date(date + 'T00:00:00Z'), day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
export const upcomingReleases = (s: State) => of(s, 'release').filter(r => val(r, 'status') !== 'Released')
  .sort((a, b) => (deliveryDate(a) || '9999').localeCompare(deliveryDate(b) || '9999') || Number(val(a, 'sequence')) - Number(val(b, 'sequence')));
export const nextRelease = (s: State) => upcomingReleases(s).find(r => !isUnderDevelopment(r));

export function horizons(s: State, today = todayISO()) {
  const next = horizonZeroRelease(s, today);
  const tomorrow = new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  const activeEnd = next ? (deliveryDate(next) > today ? deliveryDate(next) : tomorrow) : today;
  // Keep contiguous bands anchored to the delivery that ends H0. Without a
  // scheduled delivery, today is the provisional anchor; H0 rules are unchanged.
  const three = monthsAfter(activeEnd, 3), twelve = monthsAfter(activeEnd, 12);
  return [
    ...(next ? [{id: 0, label: 'H0 · Today → ' + next.title + (isUnderDevelopment(next) ? ' · Under development' : ''), start: today, end: activeEnd}] : []),
    {id: 1, label: 'H1 · 0–3 months after Product Increment', start: activeEnd, end: three},
    {id: 2, label: 'H2 · 3–12 months after Product Increment', start: three, end: twelve},
    {id: 3, label: 'H3 · 12+ months after Product Increment', start: twelve, end: ''},
  ];
}
export function releaseBrief(s: State, release: Item, today = todayISO()) {
  const revisions = of(s, 'revision').filter(r => val(r, 'release') === release.id)
    .sort((a, b) => (by(s, val(a, 'capability'))?.title || a.title).localeCompare(by(s, val(b, 'capability'))?.title || b.title) || Number(val(a, 'sequence')) - Number(val(b, 'sequence')));
  const plan = schedule(s, release);
  const entries = revisions.map(revision => {
    const capability = by(s, val(revision, 'capability'));
    const scope = of(s, 'change').filter(c => val(c, 'revision') === revision.id);
    const hours = val(revision, 'plannedHours').trim();
    const gaps: string[] = [];
    if (!revision.notes.trim()) gaps.push('Missing revision description');
    if (!hours) gaps.push('Missing planned hours');
    if (!val(revision, 'epic').trim()) gaps.push('Missing Jira Epic key');
    if (!val(revision, 'estimate').trim()) gaps.push('Missing team-week estimate for capacity planning');
    for (const id of arr(revision, 'requires')) {
      const dependency = by(s, id), target = by(s, val(dependency, 'release'));
      if (!target) gaps.push('Unscheduled prerequisite: ' + (dependency?.title || id));
      else if (val(target, 'status') !== 'Released' && (!deliveryDate(target) || !deliveryDate(release) || deliveryDate(target) > deliveryDate(release))) gaps.push('Prerequisite delivery needs review: ' + dependency?.title);
    }
    return {revision, capability, scope, hours: hours ? Number(hours) : null, gaps};
  });
  const gaps: string[] = [];
  if (!deliveryDate(release)) gaps.push('No delivery date');
  else if (deliveryDate(release) < today) gaps.push('Delivery date is in the past');
  if (!entries.length) gaps.push('No capability revisions allocated');
  if (plan.available === null) gaps.push('Team capacity or reserve is missing');
  if (plan.overBy > 0) gaps.push(`${plan.overBy} team-weeks over capacity`);
  if (plan.dateRisk === 'At risk') gaps.push('Delivery misses committed milestone demand');
  const missingHours = entries.filter(e => e.hours === null).length;
  return {entries, plan, gaps, missingHours, hours: Number(entries.reduce((n, e) => n + (e.hours ?? 0), 0).toFixed(2))};
}
