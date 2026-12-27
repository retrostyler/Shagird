import {languages,type Skill, type Session, type Feedback, type Entry, type Reflection} from './types';
import {validDailyMinutes} from './local-learning';
export const STORAGE_KEY='shagird-learning-v3';
export const emptyEntry=():Entry=>({practiced:false,reviews:[],questions:[],note:''});
export function makeSession(skill:Skill):Session{return {id:crypto.randomUUID(),skill,index:0,entries:skill.steps.map(emptyEntry),started:new Date().toISOString(),reflectionText:'',completed:false};}
const isText=(v:unknown):v is string=>typeof v==='string';
const textFields=(v:any,keys:string[])=>v&&typeof v==='object'&&keys.every(k=>isText(v[k]));
export function validSession(s:any):s is Session{
 if(!s||!textFields(s,['id','started','reflectionText'])||typeof s.completed!=='boolean'||!s.skill||!textFields(s.skill,['id','title','description','duration','reflection','reflectionExample'])||!Object.hasOwn(languages,s.skill.language)||!['editorial','mayura','generated'].includes(s.skill.provenance))return false;
 if(!Array.isArray(s.skill.materials)||!s.skill.materials.every(isText)||!Array.isArray(s.skill.steps)||s.skill.steps.length<1||s.skill.steps.length>7||!s.skill.steps.every((x:any)=>textFields(x,['title','instruction','criterion','question','exampleReply','exampleFeedback'])))return false;
 if(!Array.isArray(s.entries)||s.entries.length!==s.skill.steps.length||!Number.isInteger(s.index)||s.index<0||s.index>=s.skill.steps.length)return false;
 if(!s.entries.every((e:any)=>e&&typeof e.practiced==='boolean'&&isText(e.note)&&Array.isArray(e.reviews)&&e.reviews.every((r:any)=>r&&isText(r.at)&&textFields(r.feedback,['observation','feedback'])&&['aligned','retry','retake','unverified'].includes(r.feedback.status)&&(r.feedback.language===undefined||Object.hasOwn(languages,r.feedback.language)))&&Array.isArray(e.questions)&&e.questions.every((q:any)=>textFields(q,['question','answer'])&&typeof q.cached==='boolean'&&(q.language===undefined||Object.hasOwn(languages,q.language)))))return false;
 if(s.deadline!==undefined&&(typeof s.deadline!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s.deadline)))return false;
 if(s.reminderAt!==undefined&&(typeof s.reminderAt!=='string'||!Number.isFinite(Date.parse(s.reminderAt))))return false;
 if(s.dailyMinutes!==undefined&&!validDailyMinutes(s.dailyMinutes))return false;
 if(s.voiceMode!==undefined&&!['device','cloud'].includes(s.voiceMode))return false;
 if(s.archived!==undefined&&typeof s.archived!=='boolean')return false;
 if(s.translations!==undefined&&(!s.translations||typeof s.translations!=='object'||Array.isArray(s.translations)||Object.entries(s.translations).some(([l,t]:[string,any])=>!Object.hasOwn(languages,l)||t?.language!==l||!validSession({...s,translations:undefined,skill:t}))))return false;
 return !s.reflection||textFields(s.reflection,['feedback','nextPractice']);
}
export function getWorkspace(raw:unknown):Session[]{return Array.isArray(raw)?raw.filter(validSession):[];}
export function patchEntry(s:Session,index:number,patch:Partial<Entry>|((e:Entry)=>Entry)):Session{return {...s,entries:s.entries.map((e,i)=>i===index?typeof patch==='function'?patch(e):{...e,...patch}:e)};}
export function addReview(s:Session,index:number,feedback:Feedback):Session{return patchEntry(s,index,e=>({...e,reviews:[...e.reviews,{feedback,at:new Date().toISOString()}].slice(-12)}));}
export function advance(s:Session,index:number):Session{return {...patchEntry(s,index,{practiced:true}),index:Math.min(s.skill.steps.length-1,index+1)};}
export function metrics(s:Session){return {practiced:s.entries.filter(e=>e.practiced).length,total:s.entries.length,realReviews:s.entries.reduce((n,e)=>n+e.reviews.filter(a=>!a.feedback.cached&&a.feedback.status!=='unverified').length,0),aligned:s.entries.filter(e=>e.reviews.some(a=>a.feedback.status==='aligned'&&!a.feedback.cached)).length,attempts:s.entries.reduce((n,e)=>n+e.reviews.length,0)};}
export function finish(s:Session,reflection:Reflection):Session{if(!s.entries.every(e=>e.practiced)||!s.reflectionText.trim())return s;return {...s,reflection,completed:true};}
export function exportJournal(s:Session){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='shagird-learning-record.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

