'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,BookOpen,Camera,Hand,MessageCircle,Languages,Check,LoaderCircle,ChevronDown,BookMarked,ArrowUpRight,LifeBuoy,Clock} from 'lucide-react';
import {languages,type Skill,type SkillId,type Language,type Session} from '../lib/types';
import {getSkill,seedIds} from '../lib/skills';
import {getWorkspace,makeSession,metrics,STORAGE_KEY} from '../lib/learning';
import {api} from '../lib/client';
import {Button} from '../components/ui/button';
import {Badge} from '../components/ui/badge';
import LearningRoom from '../components/LearningRoom';

const guide=[
 {title:'Learn',detail:'Listen to your ustaad and read the next instruction.',icon:BookOpen},
 {title:'Do',detail:'Try it yourself. Ask by voice whenever you get stuck.',icon:Hand},
 {title:'Show',detail:'Take a safe photo and get a specific correction.',icon:Camera},
 {title:'Explain',detail:'Teach it back and record what you would improve.',icon:MessageCircle},
];

export default function Home(){
 const [language,setLanguage]=useState<Language>('hi-IN'),[sessions,setSessions]=useState<Session[]>([]),[active,setActive]=useState<string|null>(null),[ready,setReady]=useState(false),[offline,setOffline]=useState(true),[statusLoaded,setStatusLoaded]=useState(false),[notice,setNotice]=useState(''),[goal,setGoal]=useState(''),[experience,setExperience]=useState('Beginner'),[tools,setTools]=useState(''),[time,setTime]=useState('20 minutes'),[busy,setBusy]=useState(false),[demoSkill,setDemoSkill]=useState<SkillId>('chai');
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),current=sessions.find(s=>s.id===active),goalRef=useRef<HTMLTextAreaElement>(null),guideRef=useRef<HTMLElement>(null),busyRef=useRef(false);
 const totals=sessions.reduce((a,s)=>{const m=metrics(s);return {steps:a.steps+m.practiced,completed:a.completed+Number(s.completed),aligned:a.aligned+m.aligned}}, {steps:0,completed:0,aligned:0});
 function notify(t:string){setNotice(t);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setNotice(''),10000)}
 async function checkStatus(){setStatusLoaded(false);try{const r=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const body=await r.json();if(!body.ok)throw Error();setOffline(Boolean(body.data?.demo));}catch{setOffline(true)}finally{setStatusLoaded(true)}}
 useEffect(()=>{void checkStatus();try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');setSessions(getWorkspace(saved));const l=localStorage.getItem('shagird-language');if(l&&Object.hasOwn(languages,l))setLanguage(l as Language);}catch{}setReady(true);return()=>{if(timer.current)clearTimeout(timer.current)}},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem(STORAGE_KEY,JSON.stringify(sessions));localStorage.setItem('shagird-language',language)}catch{notify('Storage unavailable. Your current session will stay in memory.')}},[ready,sessions,language]);
 function start(skill:Skill){const s=makeSession(skill);setSessions(old=>[s,...old]);setActive(s.id);setNotice('');window.scrollTo({top:0,behavior:'instant'})}
 function home(){setActive(null);window.scrollTo({top:0,behavior:'instant'})}
 async function custom(){
  if(busyRef.current)return;
  if(!goal.trim()){goalRef.current?.focus();return notify('Tell us what you want to learn.');}
  busyRef.current=true;setBusy(true);setNotice('');
  try{const r=await api<Skill>('curriculum',{goal:goal.trim(),language,context:{experience,tools:tools.trim(),time}});start(r.data)}
  catch(e){notify((e as Error).message)}
  finally{busyRef.current=false;setBusy(false)}
 }
 return <><header className="site-header"><button className="brand" onClick={home} aria-label="Shagird workspace"><span className="wordmark">shagird<span>.</span></span></button><div className="header-tools"><Badge cached={offline}>{!statusLoaded?'Connecting…':offline?'Offline practice':'Live mode'}</Badge>{current?<Button variant="ghost" size="sm" onClick={home}>Workspace</Button>:<button className="guide-link" onClick={()=>guideRef.current?.scrollIntoView({behavior:'smooth',block:'start'})}><LifeBuoy size={16}/> <span>How to use</span></button>}</div></header>
 <main>{current?<LearningRoom key={current.id} session={current} update={fn=>setSessions(old=>old.map(s=>s.id===current.id?fn(s):s))} onHome={home} offline={offline} onError={notify}/>:<>
 <section className="studio-hero">
  <div className="studio-intro reveal-in"><p className="eyebrow">YOUR PERSONAL USTAAD</p><h1>Skills are earned.<br/><em>Not just watched.</em></h1><p>Pick something you want to make, fix or learn. Your ustaad guides you through real practice in your own language.</p><div className="studio-loop">{guide.map(({title,icon:Icon},i)=><span key={title}><Icon size={18} strokeWidth={1.6}/>{title}{i<3&&<ArrowRight size={13} className="loop-arrow"/>}</span>)}</div></div>
  <section className="studio-composer reveal-in" aria-label="Start a new apprenticeship">
   <div className="composer-heading"><div><h2>What will you learn?</h2><p>One practical goal, one step at a time.</p></div><BookMarked size={27} strokeWidth={1.4}/></div>
   <form onSubmit={e=>{e.preventDefault();void custom()}} className="studio-form">
    <label className="goal-label">Your skill<textarea ref={goalRef} value={goal} maxLength={180} rows={3} onChange={e=>setGoal(e.target.value)} placeholder="Tell your ustaad what you want to learn…" disabled={busy||(offline&&statusLoaded)}/></label>
    <div className="goal-meta"><span>Choose a hands-on, low-risk activity.</span><span>{goal.length}/180</span></div>
    <label className="studio-language"><span><Languages size={16}/> Teaching language</span><select aria-label="Teaching language" value={language} onChange={e=>setLanguage(e.target.value as Language)} disabled={busy}>{Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
    {(!offline||!statusLoaded)&&<details className="studio-preferences"><summary><span>Personalize your lesson</span><ChevronDown size={16}/></summary><div className="two-fields"><label>Experience<select value={experience} onChange={e=>setExperience(e.target.value)} disabled={busy}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Practice time<select value={time} onChange={e=>setTime(e.target.value)} disabled={busy}><option>10 minutes</option><option>20 minutes</option><option>30 minutes</option><option>One hour</option></select></label></div><label>Tools or constraints<input value={tools} onChange={e=>setTools(e.target.value)} maxLength={350} placeholder="What do you have available?" disabled={busy}/></label></details>}
    {offline&&statusLoaded?<div className="offline-recovery"><p>Live lesson generation is unavailable. You can still open a saved session or try offline practice.</p><label>Offline practice<select value={demoSkill} onChange={e=>setDemoSkill(e.target.value as SkillId)}>{seedIds.map(id=><option key={id} value={id}>{getSkill(id,language).title}</option>)}</select></label><Button type="button" className="w-full" onClick={()=>start(getSkill(demoSkill,language))}>Start offline practice <ArrowRight size={17}/></Button><button className="text-link" type="button" onClick={()=>void checkStatus()}>Check connection again</button></div>:<Button type="submit" className="w-full studio-start" disabled={busy||!statusLoaded||!goal.trim()}>{busy?<><LoaderCircle size={18} className="animate-spin"/> Preparing your apprenticeship…</>:<>Create my apprenticeship <ArrowUpRight size={18}/></>}</Button>}
    {busy&&<div className="generation-status" role="status"><span className="loading-track"><i/></span><span>Building instructions, materials and checks for your goal.</span></div>}
   </form>
  </section>
 </section>
 {sessions.length>0&&<section className="studio-journal reveal-in"><div className="section-heading"><div><h2>Your practice journal</h2><p>Pick up where you left off.</p></div></div><div className="journal-totals"><span><b>{totals.steps}</b> steps practiced</span><span><b>{totals.completed}</b> apprenticeships completed</span><span><b>{totals.aligned}</b> photo criteria aligned</span></div><div className="workspace-grid">{sessions.map(s=>{const m=metrics(s);return <article className="saved-card" key={s.id}><div className="flex items-center justify-between gap-2"><Badge>{s.completed?'Completed':'In progress'}</Badge><button className="remove" aria-label={'Remove '+s.skill.title} onClick={()=>{if(confirm('Remove this practice record?'))setSessions(old=>old.filter(x=>x.id!==s.id))}}>×</button></div><h3>{s.skill.title}</h3><p>{m.practiced}/{m.total} steps · {m.realReviews} live photo reviews</p><progress max={m.total} value={m.practiced}/><Button variant="secondary" className="w-full" onClick={()=>{setActive(s.id);window.scrollTo({top:0,behavior:'instant'})}}>{s.completed?'View completion record':'Resume practice'} <ArrowRight size={17}/></Button></article>})}</div></section>}
 <section className="studio-guide reveal-in" ref={guideRef} aria-label="How to use Shagird"><div className="guide-heading"><h2>Learn by doing.</h2><p>Here’s how an apprenticeship works.</p></div><div className="guide-list">{guide.map(({title,detail,icon:Icon},i)=><article key={title} className="guide-step"><div className="guide-icon"><Icon size={23} strokeWidth={1.5}/></div><div><h3>{title}</h3><p>{detail}</p></div>{i<3&&<ArrowRight size={16} className="guide-arrow"/>}</article>)}</div></section>
 </>}
 {notice&&<div className="notice" role="alert"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Dismiss message">×</button></div>}<footer><span>Shagird <span className="footer-dot">·</span> Learn by doing</span><span>Your progress stays on this device. Live requests are processed by Sarvam.</span></footer></main></>
}
