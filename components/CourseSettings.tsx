'use client';
import {useState} from 'react';
import {languages,type Language,type Session,type Skill} from '../lib/types';
import {api} from '../lib/client';
import {getSkill,seedIds} from '../lib/skills';
import {validDailyMinutes,courseUsesLanguage,courseTranslationMatches,type VoiceMode} from '../lib/local-learning';
import {calendarReminder,requestReminderPermission} from '../lib/reminders';
export default function CourseSettings({session,update,onError,disabled=false,onBusy}:{session:Session;update:(fn:(s:Session)=>Session)=>void;onError:(s:string)=>void;disabled?:boolean;onBusy?:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[permissionNote,setPermissionNote]=useState('');
 async function changeLanguage(language:Language){
  if((language===session.skill.language&&courseUsesLanguage(session.skill,language))||busy)return;
  setBusy(true);onBusy?.(true);
  try{
   const original=session.skill;
   const seed=seedIds.find(id=>id===original.id);
   const source=courseUsesLanguage(original,original.language)?original:Object.values(session.translations??{}).find(s=>s.id===original.id&&s.steps.length===original.steps.length&&courseUsesLanguage(s,s.language))??original;
   const cached=session.translations?.[language];
   const translated=cached&&courseTranslationMatches(source,cached,language)?cached:seed?getSkill(seed,language):(await api<Skill>('translate-skill',{skill:source,language},session.id)).data;
   if(!courseTranslationMatches(source,translated,language))throw Error('Could not translate this course. Your progress is safe. Try again.');
   update(s=>({...s,skill:translated,entries:s.entries.map(e=>({...e,questions:e.questions.map(q=>({...q,language:q.language??s.skill.language})),reviews:e.reviews.map(r=>({...r,feedback:{...r.feedback,language:r.feedback.language??s.skill.language}}))})),translations:{...s.translations,[source.language]:source,[language]:translated}}));
  }catch(e){onError((e as Error).message)}finally{setBusy(false);onBusy?.(false)}
 }
 return <><div className="course-control-bar"><label>Language<select aria-label="Change course language" value={session.skill.language} disabled={disabled||busy} onChange={e=>void changeLanguage(e.target.value as Language)}>{Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>{busy&&<small role="status">Changing language…</small>}{!busy&&!courseUsesLanguage(session.skill,session.skill.language)&&<button type="button" className="quiet-button" disabled={disabled} onClick={()=>void changeLanguage(session.skill.language)}>Retry translation</button>}<span className="course-target">{session.dailyMinutes??20} min/day</span></div>
 <details className="course-settings"><summary>Course preferences</summary><div className="course-settings-grid">
 <label>Daily practice time (minutes)<input type="number" inputMode="numeric" min={5} max={240} step={1} defaultValue={session.dailyMinutes??20} disabled={disabled||busy} onBlur={e=>{const n=Number(e.target.value);if(validDailyMinutes(n)){update(s=>({...s,dailyMinutes:n}))}else e.target.value=String(session.dailyMinutes??20)}}/></label>
 <label>Voice playback<select value={session.voiceMode??'device'} disabled={disabled||busy} onChange={e=>update(s=>({...s,voiceMode:e.target.value as VoiceMode}))}><option value="device">Device first (online fallback)</option><option value="cloud">Online voice</option></select></label>
 <label>Completion date<input type="date" value={session.deadline||''} disabled={disabled||busy} onChange={e=>update(s=>({...s,deadline:e.target.value||undefined}))}/></label>
 <label>Practice reminder<input type="datetime-local" value={session.reminderAt?new Date(Date.parse(session.reminderAt)-new Date(session.reminderAt).getTimezoneOffset()*60000).toISOString().slice(0,16):''} disabled={disabled||busy} onChange={e=>{const v=e.target.value;update(s=>({...s,reminderAt:v?new Date(v).toISOString():undefined}))}}/></label>
 <div className="course-actions"><button type="button" className="quiet-button" disabled={disabled||busy} onClick={()=>void requestReminderPermission().then(ok=>{setPermissionNote(ok?'Notifications enabled.':'Notifications are unavailable or blocked. Use the calendar reminder.')})}>Enable notifications</button><button type="button" className="quiet-button" disabled={!session.reminderAt} onClick={()=>calendarReminder(session)}>Add to calendar</button>{permissionNote&&<small role="status">{permissionNote}</small>}</div>
 </div><small className="course-setting-help">Device voices depend on available language packs. Browser reminders work while Shaagird is open; calendar reminders can work when it is closed.</small></details></>
}
