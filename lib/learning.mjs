export const WORKSPACE_KEY='shagird-workspace-v2';
export const blankEntry=()=>({done:false,practiced:false,answer:'',assessment:null,photo:null,history:[],photoAttempts:[],conceptAttempts:[],reflection:'',drill:null,completedAt:null});
export function makeSession(lesson,language,profile,source,id=crypto.randomUUID(),now=new Date().toISOString()){
 return {id,created:now,updated:now,lesson,language,profile,source,index:0,entries:lesson.steps.map(blankEntry)};
}
export function normalizeSession(s){if(!s||typeof s.id!=='string'||!Array.isArray(s.lesson?.steps)||!s.lesson.steps.length||!Array.isArray(s.entries)||s.entries.length!==s.lesson.steps.length)return null;return {...s,index:Math.max(0,Math.min(s.lesson.steps.length-1,Number(s.index)||0)),profile:s.profile||{goal:s.lesson.title,level:s.lesson.level||'Beginner'},entries:s.entries.map(e=>({...blankEntry(),...e,photoAttempts:Array.isArray(e.photoAttempts)?e.photoAttempts:[],conceptAttempts:Array.isArray(e.conceptAttempts)?e.conceptAttempts:[],history:Array.isArray(e.history)?e.history:[]}))};}
export function migrateWorkspace(raw,old){const input=Array.isArray(raw?.sessions)?raw.sessions:old?[old]:[];const sessions=input.map(normalizeSession).filter(Boolean);return {sessions,activeId:sessions.some(s=>s.id===raw?.activeId)?raw.activeId:sessions[0]?.id||null};}
export function stats(session){const entries=session.entries;return {completed:entries.filter(e=>e.done).length,total:entries.length,photos:entries.filter(e=>e.photo).length,aligned:entries.filter(e=>e.photo?.status==='aligned').length,concepts:entries.filter(e=>e.assessment?.status==='understood').length,attempts:entries.reduce((n,e)=>n+e.photoAttempts.length+e.conceptAttempts.length,0)};}
export function readiness(entry){
 if(entry.photo?.status==='needs_work'||entry.assessment?.status==='retry'||entry.assessment?.status==='partial')return {state:'retry',label:'Practice again',description:'Use the feedback to improve before logging this attempt as complete.'};
 if(entry.photo?.status==='unclear')return {state:'uncertain',label:'Evidence inconclusive',description:'Retake the photo or explain what could not be observed.'};
 if(entry.photo?.status==='aligned'&&entry.assessment?.status==='understood')return {state:'reviewed',label:'Two checks reviewed',description:'Visible evidence aligns and your explanation covers the concept. Confirm your own physical work.'};
 if(entry.photo||entry.assessment)return {state:'partial',label:'Partially reviewed',description:'One form of evidence is available. Add the other if useful.'};
 return {state:'unreviewed',label:'Not reviewed yet',description:'You can log practice yourself, or add a photo and teach-back for AI feedback.'};
}
export function appendAttempt(entry,kind,result,now=new Date().toISOString()){
 const field=kind==='photo'?'photoAttempts':'conceptAttempts', current=kind==='photo'?'photo':'assessment';
 return {...entry,[current]:result,[field]:[...entry[field],{at:now,status:result.status,feedback:result.feedback||'',next:result.next||''}].slice(-12),drill:null};
}
export function updateEntry(session,index,patch,now=new Date().toISOString()){
 if(index<0||index>=session.entries.length)return session;
 return {...session,updated:now,entries:session.entries.map((e,i)=>i===index?(typeof patch==='function'?patch(e):{...e,...patch}):e)};
}
export function finalizeStep(session,index,now=new Date().toISOString()){
 const entry=session.entries[index];if(!entry||!entry.practiced||entry.done)return session;
 const next=updateEntry(session,index,{done:true,completedAt:now},now);
 return {...next,index:Math.min(index+1,session.entries.length-1)};
}
