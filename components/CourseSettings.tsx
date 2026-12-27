'use client';
import {useState} from 'react';
import {languages,type Language,type Session,type Skill} from '../lib/types';
import {api} from '../lib/client';
import {getSkill,seedIds} from '../lib/skills';
import {calendarReminder,requestReminderPermission} from '../lib/reminders';
export default function CourseSettings({session,update,onError,disabled=false}:{session:Session;update:(fn:(s:Session)=>Session)=>void;onError:(s:string)=>void;disabled?:boolean}){
 const [busy,setBusy]=useState(false),[permissionNote,setPermissionNote]=useState('');
 async function changeLanguage(language:Language){
  if(language===session.skill.language||busy)return;
  setBusy(true);
  try{const original=session.skill;const seed=seedIds.find(id=>id===original.id);const translated=session.translations?.[language]??(seed?getSkill(seed,language):(await api<Skill>('translate-skill',{skill:original,language},session.id)).data);
   if(translated.steps.length!==original.steps.length||translated.language!==language)throw Error('Translation did not match this course.');
   update(s=>({...s,skill:translated,entries:s.entries.map(e=>({...e,questions:e.questions.map(q=>({...q,language:q.language??s.skill.language}))})),translations:{...s.translations,[original.language]:original,[language]:translated}}));
  }catch(e){onError((e as Error).message)}finally{setBusy(false)}
 }
 return <details className="course-settings"><summary>Course settings</summary><div className="course-settings-grid">
 <label>Course language<select value={session.skill.language} disabled={disabled||busy} onChange={e=>void changeLanguage(e.target.value as Language)}>{Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select>{busy&&<small role="status">Translating course…</small>}</label>
 <label>Completion date<input type="date" value={session.deadline||''} onChange={e=>update(s=>({...s,deadline:e.target.value||undefined}))}/></label>
 <label>Practice reminder<input type="datetime-local" value={session.reminderAt?new Date(Date.parse(session.reminderAt)-new Date(session.reminderAt).getTimezoneOffset()*60000).toISOString().slice(0,16):''} onChange={e=>{const v=e.target.value;update(s=>({...s,reminderAt:v?new Date(v).toISOString():undefined}))}}/></label>
 <div className="course-actions"><button type="button" className="quiet-button" onClick={()=>void requestReminderPermission().then(ok=>{setPermissionNote(ok?'Notifications enabled.':'Notifications are unavailable or blocked. Use the calendar reminder.')})}>Enable notifications</button><button type="button" className="quiet-button" disabled={!session.reminderAt} onClick={()=>calendarReminder(session)}>Add to calendar</button>{permissionNote&&<small role="status">{permissionNote}</small>}</div>
 </div><small>Browser reminders work while Shagird is open. Calendar reminders can work when it is closed.</small></details>
}
