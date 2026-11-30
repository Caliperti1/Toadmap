/**
 * Scrum-planning view and local Markdown export based on current allocations.
 * This is a manual handoff to Jira, not a live Jira integration or effort estimator.
 */
import { useState } from 'react';
import { by, deliveryDate, horizonZeroRelease, releaseStatus, of, val, type Item, type State } from './model';
import { horizons, nextRelease, releaseBrief, todayISO, upcomingReleases } from './planning';

export function ReleaseSummary({s, select, edit}: {s: State; select: (r: Item) => void; edit: (r: Item) => void}) {
  const [chosen, choose] = useState('');
  const releases = upcomingReleases(s), next = nextRelease(s);
  const release = releases.find(r => r.id === chosen) || next || releases[0];
  const today = todayISO(), horizon = horizons(s, today).find(b => b.id === 1)!.end;
  const near = releases.filter(r => !deliveryDate(r) || deliveryDate(r) <= horizon);
  const brief = release && releaseBrief(s, release, today);
  const exportPlan = () => {
    if (!release || !brief) return;
    const text = [`# ${release.title} — Product Increment planning`, `Delivery: ${deliveryDate(release) || 'Undated'}`, `Planned hours: ${brief.hours}${brief.missingHours ? ' (partial; missing estimates)' : ''}`, ...brief.gaps.map(g => '- Gap: '+g), ...brief.entries.flatMap(e => [`\n## ${e.capability?.title} r${val(e.revision, 'sequence')}`, e.revision.notes || 'Description missing', `Planned hours: ${e.hours ?? 'Not estimated'}`, `Jira Epic: ${val(e.revision, 'epic') || 'Not linked'}`, ...e.scope.map(c => `- ${val(c, 'action')}: ${by(s, val(c, 'subcap'))?.title}${c.notes ? ' — '+c.notes : ''}`), ...e.gaps.map(g => '- Gap: '+g)])].join('\n');
    const url = URL.createObjectURL(new Blob([text], {type:'text/markdown'}));
    const a = document.createElement('a'); a.href = url; a.download = release.title.replace(/[^a-z0-9]/gi, '-')+'-planning.md'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="releaseSummary">
    <p>Plan upcoming work in Jira using the current roadmap allocations. Changes to revisions, dates and estimates appear here automatically.</p>
    {!horizonZeroRelease(s) && <p className="planningNotice">Set a future delivery date on a pending Product Increment to define the end of Horizon 0. Delivered baselines are excluded.</p>}
    <div className="summaryToolbar"><label>Planning Product Increment<select aria-label="Planning Product Increment" value={release?.id || ''} onChange={e => choose(e.target.value)}>{releases.map(r => <option key={r.id} value={r.id}>{r.title}{r.id === next?.id ? ' · Next upcoming' : ''} · {releaseStatus(r)}</option>)}</select></label>{release && <><button className="btn" onClick={() => edit(release)}>Edit Product Increment</button><button className="btn" onClick={exportPlan}>Export planning brief</button></>}</div>
    {release && brief ? <>
      <h2>{release.title} <small>{deliveryDate(release) || 'No delivery date'}</small></h2>
      <p><b>{brief.hours} planned hours{brief.missingHours ? ' estimated so far' : ''}</b> across {brief.entries.length} revisions.{brief.missingHours > 0 && ` ${brief.missingHours} revisions still need hours.`} Capacity: {brief.plan.load ?? 'Unknown'} / {brief.plan.available ?? 'Unknown'} team-weeks.</p>
      <p className="muted">Hours are entered per revision; team-weeks remain a separate capacity estimate.</p>
      {!!brief.gaps.length && <ul className="planningGaps">{brief.gaps.map(g => <li key={g}>{g}</li>)}</ul>}
      <div className="releaseEntries">{brief.entries.map(e => <article className="releaseEntry" key={e.revision.id}>
        <header><button onClick={() => select(e.revision)}><b>{e.capability?.title} · r{val(e.revision, 'sequence')}</b></button><strong>{e.hours === null ? 'Hours not estimated' : `${e.hours} h`}</strong></header>
        <p className="revisionDescription">{e.revision.notes || 'Add a revision description for the scrum master.'}</p>
        {e.scope.length > 0 && <ul>{e.scope.map(c => <li key={c.id}>{val(c, 'action')} · {by(s, val(c, 'subcap'))?.title}{c.notes ? ' — '+c.notes : ''}</li>)}</ul>}
        <div className="entryMeta"><span>Jira Epic: {val(e.revision, 'epic') || 'Not linked'}</span><button className="btn" onClick={() => edit(e.revision)}>Edit revision</button></div>
        {!!e.gaps.length && <ul className="planningGaps">{e.gaps.map(g => <li key={g}>{g}</li>)}</ul>}
      </article>)}</div>
    </> : <p>No upcoming Product Increments. Add a Product Increment from the canvas palette.</p>}
    <section className="nearHorizon"><h2>Near-horizon planning gaps</h2><p>Pending work through {horizon}, the end of Horizon 1, plus undated Product Increments.</p>
      {!near.length && <p>No Product Increment is planned through the end of Horizon 1.</p>}
      {near.map(r => {const b = releaseBrief(s, r, today), gaps = [...b.gaps, ...b.entries.flatMap(e => e.gaps.map(g => `${e.capability?.title} r${val(e.revision, 'sequence')}: ${g}`))]; return <article key={r.id}><button className="releaseLink" onClick={() => choose(r.id)}>{r.title} · {deliveryDate(r) || 'Undated'}</button>{gaps.length ? <ul className="planningGaps">{gaps.map((g, i) => <li key={i}>{g}</li>)}</ul> : <p>No gaps detected by the current planning checks.</p>}</article>;})}
      {of(s, 'revision').some(r => !val(r, 'release')) && <p className="planningNotice">{of(s, 'revision').filter(r => !val(r, 'release')).length} revisions have no Product Increment allocation.</p>}
    </section>
  </div>;
}
