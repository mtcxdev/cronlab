import { useEffect, useMemo, useState } from 'react';
import { parseCron, nextRuns, describe } from './cron.js';

const presets = [
  ['Every minute','* * * * *'],['Every 15 minutes','*/15 * * * *'],
  ['Hourly','0 * * * *'],['Daily','0 0 * * *'],['Weekdays','0 9 * * 1-5'],
  ['Weekly','0 0 * * 0'],['Monthly','0 0 1 * *'],
] as const;
const fields = [['Minute','0–59'],['Hour','0–23'],['Day of month','1–31'],['Month','1–12'],['Weekday','0–7']] as const;
const dayFormat = new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short',day:'2-digit',month:'short',year:'numeric'});
const timeFormat = new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function read(key:string):string|null { try{return localStorage.getItem(key)}catch{return null} }
function store(key:string,value:string){try{localStorage.setItem(key,value)}catch{/* optional storage */}}
function initialExpression(){return (new URLSearchParams(location.search).get('cron') ?? read('cronlab.expression') ?? '0 */6 * * 1-5').slice(0,512);}
function initialTheme(){const saved=read('cronlab.theme');return saved==='dark'||saved==='light'?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}

export default function App(){
  const [expression,setExpression]=useState(initialExpression);
  const [theme,setTheme]=useState(initialTheme);
  const [now,setNow]=useState(()=>new Date());
  const [notice,setNotice]=useState('');
  const result=useMemo(()=>{
    try{const cron=parseCron(expression);return {cron,runs:nextRuns(cron,now),error:null};}
    catch(error){return {cron:null,runs:[],error:error instanceof Error?error.message:'Invalid expression'};}
  },[expression,now]);
  const {cron,runs,error}=result;
  useEffect(()=>{document.documentElement.dataset.theme=theme;store('cronlab.theme',theme)},[theme]);
  useEffect(()=>{if(cron)store('cronlab.expression',cron.expression)},[cron]);
  useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),15000);return ()=>clearInterval(timer)},[]);
  useEffect(()=>{setNotice('')},[expression]);
  const slots=expression.split(' ');
  const parts=slots.length===5?slots:expression.trim().split(/\s+/);
  const updateField=(index:number,value:string)=>{
    const next=parts.length===5?[...parts]:['*','*','*','*','*'];
    next[index]=value.replace(/\s/g,'');setExpression(next.join(' '));
  };
  async function copy(value:string,success:string){
    try{await navigator.clipboard.writeText(value);setNotice(success)}
    catch{setNotice('Clipboard unavailable. Select and copy the expression or share URL manually.')}
  }
  async function share(){
    if(!cron)return;
    const url=new URL(location.href);url.searchParams.set('cron',cron.expression);
    history.replaceState(null,'',url);await copy(url.href,'Share link copied');
  }
  const first=runs[0];
  const timelineEnd=runs.at(-1)?.getTime()??0;
  const timelineStart=first?.getTime()??0;
  return <div className="shell">
    <header><a className="brand" href="./" aria-label="CronLab home"><span className="brand-mark">◷</span> cronlab</a><div className="header-actions"><span className="utc">UTC</span><button className="icon-button" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={'Switch to '+(theme==='dark'?'light':'dark')+' mode'}>{theme==='dark'?'Light':'Dark'}</button><a className="icon-button" href="https://github.com/mtcxdev/cronlab" target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <main>
      <div className="intro"><p className="eyebrow">DEVELOPER UTILITIES / 01</p><h1>Time, on your terms.</h1><p className="muted">Build cron expressions and inspect upcoming schedules. Everything runs in your browser.</p></div>
      <section className="panel editor" aria-labelledby="editor-title">
        <div className="section-heading"><h2 id="editor-title">Cron expression</h2><span className={'status '+(error?'invalid':'valid')}>{error?'Invalid syntax':'Valid syntax'}</span></div>
        <label htmlFor="expression" className="sr-only">Five-field cron expression</label>
        <input id="expression" className="expression" spellCheck={false} autoComplete="off" value={expression} maxLength={512} onChange={e=>setExpression(e.target.value)} aria-invalid={!!error} aria-describedby="expression-description"/>
        <p id="expression-description" className={error?'error':'description'} aria-live="polite">{error??(cron?describe(cron):'')}</p>
        <div className="field-grid">{fields.map(([label,range],i)=><label className="field" key={label}><span>{label}</span><input aria-label={label} spellCheck={false} value={parts.length===5?parts[i]:''} maxLength={100} onChange={e=>updateField(i,e.target.value)}/><small>{range}</small></label>)}</div>
        <div className="actions"><button className="primary" disabled={!cron} onClick={()=>cron&&copy(cron.expression,'Expression copied')}>Copy expression</button><button disabled={!cron} onClick={share}>Share link</button></div>
        <p className="notice" role="status">{notice}</p>
        <div className="presets"><h3>Quick presets</h3><div className="preset-list">{presets.map(([label,value])=><button key={value} aria-pressed={expression===value} onClick={()=>setExpression(value)}>{label}</button>)}</div></div>
      </section>
      <div className="output-grid">
        <section className="panel" aria-labelledby="next-title"><div className="section-heading"><h2 id="next-title">Upcoming runs</h2><span className="muted small">UTC · Next 10</span></div>
          {!runs.length?<p className="empty">{error?'Enter a valid expression to view runs.':'No matching run within the 50-year search horizon.'}</p>:<ol className="runs">{runs.map((run,i)=><li key={run.toISOString()}><span className="run-index">{String(i+1).padStart(2,'0')}</span><span>{dayFormat.format(run)}</span><time dateTime={run.toISOString()}>{timeFormat.format(run)}</time></li>)}</ol>}
        </section>
        <div className="side"><section className="panel" aria-labelledby="timeline-title"><div className="section-heading"><h2 id="timeline-title">Timeline</h2><span className="muted small">UTC</span></div>
          {first?<><p className="muted small">Next execution</p><p className="next-time">{timeFormat.format(first)} <small>UTC</small></p><p className="muted">{dayFormat.format(first)}</p><svg role="img" aria-label="Upcoming runs positioned proportionally in time" className="timeline" viewBox="0 0 320 60"><line x1="12" x2="308" y1="30" y2="30"/>{runs.map(run=><circle key={run.toISOString()} cx={12+(timelineEnd===timelineStart?0:(run.getTime()-timelineStart)/(timelineEnd-timelineStart))*296} cy="30" r="4"/>)}</svg><div className="timeline-label"><span>{dayFormat.format(first)}</span><span>{dayFormat.format(runs.at(-1)!)}</span></div><p className="muted small">Markers represent actual scheduled runs; close executions may overlap.</p></>:<p className="empty">No upcoming runs to display.</p>}
        </section>
        <section className="panel reference"><h2>Syntax reference</h2><dl>{[['*','Every value'],[',','List of values'],['-','Inclusive range'],['/','Step in a range or *'],['SUN–SAT','Weekday names'],['JAN–DEC','Month names']].map(([symbol,meaning])=><div key={symbol}><dt>{symbol}</dt><dd>{meaning}</dd></div>)}</dl><p className="muted small">Five fields, UTC only. If both day fields are restricted, either may match; a leading wildcard in either field requires both to match.</p></section></div>
      </div>
    </main><footer><span>Open source · MIT</span><span>No accounts. No tracking. No server.</span></footer>
  </div>;
}
