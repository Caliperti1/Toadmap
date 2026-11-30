/**
 * Manual stakeholder questionnaire. Drafts are component-local; successful batches
 * go through the constrained intake contract. This page does not implement source
 * automation or general bulk import. Keep Case context out of individual Need data.
 */
import {useState} from 'react';
import {Plus,Inbox,CheckCircle2,ArrowUpRight,Trash2} from 'lucide-react';
import {by,isQueued,of,todayISO,type Item,type State} from './model';
import {groupTitle} from './canvas';
import {CaseContext} from './Editor';
import {stakeholderTeams,type IntakeSubmission} from './intake';
type CaseAnswers=Omit<NonNullable<IntakeSubmission['case']>,'stakeholderTeam'> & {stakeholderTeam:typeof stakeholderTeams[number]|''};
const freshCase=():CaseAnswers=>({id:'case-'+crypto.randomUUID(),introduced:todayISO(),title:'',group:'Opportunity',owner:'',poc:'',stakeholderTeam:'',source:'',problem:'',outcome:'',timing:''});
const freshNeed=():IntakeSubmission['needs'][number]=>({id:'need-'+crypto.randomUUID(),title:'',notes:'',priority:'Should'});
export function Intake({s,submit,review}:{s:State;submit:(input:IntakeSubmission)=>Promise<void>;review:(item:Item)=>void}) {
  const [mode,setMode]=useState('new'),[candidate,setCandidate]=useState(freshCase),[caseId,setCaseId]=useState('');
  const [needs,setNeeds]=useState<IntakeSubmission['needs']>(()=>[freshNeed()]);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState<{caseId:string;count:number;newCase:boolean}|null>(null);
  const cases=of(s,'case').filter(isQueued).sort((a,b)=>a.title.localeCompare(b.title));
  const field=(key:keyof typeof candidate,value:string)=>setCandidate(c=>({...c,[key]:value}));
  const needField=(id:string,key:'title'|'notes'|'priority',value:string)=>setNeeds(items=>items.map(n=>n.id===id?{...n,[key]:value} as typeof n:n));
  const reset=()=>{setCandidate(freshCase());setCaseId('');setNeeds([freshNeed()]);setMode('new');setReceipt(null);setError('');};
  return <div className="intakePage"><div className="intakeMain">
    <p className="intakeIntro">Bring an opportunity, customer problem, or internal improvement to Product. Submit a candidate Case with its Needs, or add Needs to a Case already in the queue.</p>
    {receipt ? <section className="intakeSuccess" role="status"><CheckCircle2 size={25}/><h2>Submitted to the queue</h2><p>{receipt.newCase ? `Your candidate Case${receipt.count ? ' and '+receipt.count+' '+(receipt.count===1?'Need':'Needs') : ''} ${receipt.count?'are':'is'} ready for Product review.` : `Added ${receipt.count} ${receipt.count===1?'Need':'Needs'} to this queued Case for Product review.`}</p><p>Product will review the request, map Needs to Capabilities, and decide when to move it onto the roadmap.</p><div className="actions"><button className="primary" onClick={()=>{const c=by(s,receipt.caseId);if(c)review(c);}}>View Case in queue <ArrowUpRight size={14}/></button><button className="btn" onClick={reset}>Submit another request</button></div></section> :
    <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try {
      await submit({version:s.version,...(mode==='new'?{case:candidate as NonNullable<IntakeSubmission['case']>}:{caseId}),needs});
      setReceipt({caseId:mode==='new'?candidate.id:caseId,count:needs.length,newCase:mode==='new'});
    }catch(err){setError((err as Error).message);}finally{setBusy(false);}}}>
    <fieldset className="intakeFields" disabled={busy}>
      <section className="intakeSection"><h2>1. Choose a Case</h2><label>Submission type<select aria-label="Submission type" value={mode} onChange={e=>{setMode(e.target.value);setError('');}}><option value="new">New candidate Case</option><option value="existing">Needs for an existing queued Case</option></select></label>
      {mode==='new' ? <>
      <label>Case title<input required maxLength={180} value={candidate.title} onChange={e=>field('title',e.target.value)} placeholder="A short name for the opportunity or problem"/></label>
      <div className="intakeGrid"><label>Stakeholder function<select aria-label="Stakeholder function" required value={candidate.stakeholderTeam} onChange={e=>field('stakeholderTeam',e.target.value)}><option value="">Select your function…</option>{stakeholderTeams.map(t=><option key={t}>{t}</option>)}</select></label><label>Case category<select aria-label="Case category" value={candidate.group} onChange={e=>field('group',e.target.value)}>{['Active Licenses','Program','Opportunity','Strategic initiative','Tech Debt'].map(g=><option key={g} value={g}>{groupTitle(g)}</option>)}</select></label>
      <label>Case owner / submitter<input required maxLength={2000} value={candidate.owner} onChange={e=>field('owner',e.target.value)} placeholder="Name of the person responsible for this request"/></label><label>Point of contact<input required maxLength={2000} value={candidate.poc} onChange={e=>field('poc',e.target.value)} placeholder="Name and email or contact handle"/></label></div>
      <label>Source reference (optional)<input maxLength={2000} value={candidate.source} onChange={e=>field('source',e.target.value)} placeholder="Link to a Notion page, customer note, contract, or other source"/></label>
      <label>What problem or opportunity are you addressing?<textarea required maxLength={2000} rows={3} value={candidate.problem} onChange={e=>field('problem',e.target.value)} placeholder="Who is affected, what happens today, and why does it matter?"/></label>
      <label>What outcome would make this successful?<textarea required maxLength={2000} rows={3} value={candidate.outcome} onChange={e=>field('outcome',e.target.value)} placeholder="Describe the desired outcome and how you would recognize success."/></label>
      <label>Timing and constraints (optional)<textarea maxLength={1500} rows={2} value={candidate.timing} onChange={e=>field('timing',e.target.value)} placeholder="Known deadlines, commitments, dependencies, or other context"/></label>
      </> : <><label>Queued Case<select aria-label="Queued Case" required value={caseId} onChange={e=>setCaseId(e.target.value)}><option value="">Select a queued Case…</option>{cases.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>{!cases.length && <p>No queued Cases yet. Choose a new candidate Case to start.</p>}<CaseContext s={s} caseId={caseId}/></>}
      </section>
      <section className="intakeSection"><h2>2. Describe the Needs</h2><p>Give each distinct Need its own statement. Shared owner and contact details come from the Case. Product will review priorities and capability mappings.</p>
      {needs.map((n,i)=><fieldset className="intakeNeed" key={n.id}><legend>Need {i+1}</legend><div className="intakeGrid"><label>Need statement<input aria-label={'Need '+(i+1)+' statement'} required maxLength={180} value={n.title} onChange={e=>needField(n.id,'title',e.target.value)} placeholder="The user needs to…"/></label><label>Priority<select aria-label={'Need '+(i+1)+' priority'} value={n.priority} onChange={e=>needField(n.id,'priority',e.target.value)}><option value="Must">Must — essential to the outcome</option><option value="Should">Should — important improvement</option><option value="Stretch">Stretch — useful if possible</option></select></label></div><label>Context and acceptance expectations<textarea aria-label={'Need '+(i+1)+' context'} required maxLength={2000} rows={2} value={n.notes} onChange={e=>needField(n.id,'notes',e.target.value)} placeholder="Describe the behavior, situation, and what meeting this Need would look like."/></label><button type="button" className="btn" aria-label={'Remove Need '+(i+1)} onClick={()=>setNeeds(items=>items.filter(item=>item.id!==n.id))}><Trash2 size={13}/>Remove Need</button></fieldset>)}
      {!needs.length && <p>{mode==='new'?'You can submit the Case now and add Needs during review.':'Add at least one Need for this queued Case.'}</p>}
      <button type="button" className="btn" disabled={needs.length>=10} onClick={()=>setNeeds(items=>[...items,freshNeed()])}><Plus size={14}/>Add another Need</button><small className="muted"> Up to 10 Needs per submission.</small>
      </section>
      <div className="intakeSubmit"><p>Submits {mode==='new'?'one new queued Case and ':''}{needs.length} candidate {needs.length===1?'Need':'Needs'} for Product review. This does not commit Product Increment dates.</p><button className="primary" disabled={mode==='existing'&&!needs.length}><Inbox size={16}/>{busy?'Submitting…':'Submit to queue'}</button></div>
    </fieldset>{error && <div className="error" role="alert">{error}</div>}</form>}
    </div><aside className="intakeAside"><section><h3>What happens next</h3><ol><li>Your Case and Needs enter the queue.</li><li>Product reviews the context and clarifies scope with the Case contact.</li><li>Needs are mapped to Capabilities before work is scheduled.</li></ol></section><section><small className="eyebrow">Planned</small><h3>Sources &amp; automations</h3><p>Connected-source intake will live here, starting with places stakeholders already work, such as Notion.</p><p>For now, paste a source reference into the questionnaire. No automated source connections are active.</p></section></aside>
  </div>;
}
