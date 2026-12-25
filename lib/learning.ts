import type {Skill, Session, Feedback, Entry, Reflection} from './types';
export const STORAGE_KEY='shagird-learning-v3';
export const emptyEntry=():Entry=>({practiced:false,reviews:[],questions:[],note:''});
export function makeSession(skill:Skill):Session{return {id:crypto.randomUUID(),skill,index:0,entries:skill.steps.map(emptyEntry),started:new Date().toISOString(),reflectionText:'',completed:false};}
export function getWorkspace(raw:unknown):Session[]{
 if(!Array.isArray(raw))return [];
 return raw.filter((s):s is Session=>typeof s?.id==='string'&&Array.isArray(s.skill?.steps)&&s.skill.steps.length>0&&Array.isArray(s.entries)&&s.entries.length===s.skill.steps.length&&Number.isInteger(s.index)&&s.index>=0&&s.index<s.skill.steps.length&&s.entries.every((e:Entry)=>Array.isArray(e.reviews)&&Array.isArray(e.questions)));
}
export function patchEntry(s:Session,index:number,patch:Partial<Entry>|((e:Entry)=>Entry)):Session{return {...s,entries:s.entries.map((e,i)=>i===index?typeof patch==='function'?patch(e):{...e,...patch}:e)};}
export function addReview(s:Session,index:number,feedback:Feedback):Session{return patchEntry(s,index,e=>({...e,reviews:[...e.reviews,{feedback,at:new Date().toISOString()}].slice(-12)}));}
export function advance(s:Session,index:number):Session{return {...patchEntry(s,index,{practiced:true}),index:Math.min(s.skill.steps.length-1,index+1)};}
export function metrics(s:Session){return {practiced:s.entries.filter(e=>e.practiced).length,total:s.entries.length,realReviews:s.entries.reduce((n,e)=>n+e.reviews.filter(a=>!a.feedback.cached&&a.feedback.status!=='unverified').length,0),aligned:s.entries.filter(e=>e.reviews.some(a=>a.feedback.status==='aligned'&&!a.feedback.cached)).length,attempts:s.entries.reduce((n,e)=>n+e.reviews.length,0)};}
export function finish(s:Session,reflection:Reflection):Session{if(!s.entries.every(e=>e.practiced)||!s.reflectionText.trim())return s;return {...s,reflection,completed:true};}
export function exportJournal(s:Session){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='shagird-learning-record.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
