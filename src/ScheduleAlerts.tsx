/**
 * Compact schedule-alert disclosure. Selection returns the complete conflict to
 * the application so both maps can highlight its precise relationship context.
 */
import {useEffect,useRef} from 'react';
import {TriangleAlert} from 'lucide-react';
import {by,val,type State} from './model';
import {type ScheduleAlert} from './alerts';
export function ScheduleAlerts({s,alerts,select}:{s:State;alerts:ScheduleAlert[];select:(a:ScheduleAlert)=>void}) {
  const details=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape' && details.current) details.current.open=false;};
    const outside=(e:PointerEvent)=>{if(details.current && !details.current.contains(e.target as Node)) details.current.open=false;};
    window.addEventListener('keydown',key);window.addEventListener('pointerdown',outside);
    return()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',outside);};
  },[]);
  return <details ref={details} className="scheduleAlerts">
    <summary aria-label={`Schedule alerts: ${alerts.length}`} title="Revisions scheduled after a milestone that needs them"><TriangleAlert size={16}/><span aria-live="polite">{alerts.length}</span></summary>
    <section aria-label="Schedule alerts" className="alertList"><h3>Late revision deliveries</h3><p>One alert per revision and milestone, including scope links and prerequisites. Cut, deferred and rejected Needs are excluded.</p>
      {!alerts.length && <p>No known Product Increment dates fall after their required milestones.</p>}
      {alerts.map(a=><button key={a.id} onClick={()=>{select(a);if(details.current) details.current.open=false;}}>
        <b>{a.milestone.title} · {by(s,val(a.revision,'capability'))?.title} r{val(a.revision,'sequence')}</b>
        <span>Needed {a.due} · {a.release.title} delivers {a.delivery}</span>
        <small>{a.needs.map(n=>n.title).join(', ')}</small>
      </button>)}
    </section>
  </details>;
}
