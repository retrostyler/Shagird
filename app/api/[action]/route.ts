import { createSarvam, SarvamError } from '../../../lib/sarvam';
import { getSkill,seedIds,listSkills } from '../../../lib/skills';
import { demoCoach,demoCurriculum,demoPhoto,demoReflection,demoTranscript,offlineSpeak } from '../../../lib/demo';
import { languages,type Language,type SkillId,type Step,type Skill } from '../../../lib/types';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const sarvam=createSarvam();
const rate=new Map<string,{start:number,count:number}>();
const response=(data:unknown,cached=false,source='Sarvam')=>Response.json({ok:true,data,cached,source},{headers:{'Cache-Control':'no-store'}});
const error=(message:string,status=400)=>Response.json({ok:false,error:message},{status,headers:{'Cache-Control':'no-store'}});
const demo=()=>process.env.DEMO_MODE==='true'||!process.env.SARVAM_API_KEY;
function text(v:unknown,max=1800){if(typeof v!=='string'||!v.trim()||v.length>max)throw new SarvamError('Enter valid text.',400);return v.trim();}
function lang(v:unknown):Language{if(typeof v!=='string'||!(v in languages))throw new SarvamError('Choose a supported language.',400);return v as Language;}
function id(v:unknown):SkillId|undefined{return typeof v==='string'&&seedIds.includes(v as SkillId)?v as SkillId:undefined;}
function step(v:unknown):Step{if(!v||typeof v!=='object')throw new SarvamError('Invalid step.',400);const x=v as Record<string,unknown>;return {title:text(x.title,160),instruction:text(x.instruction,1000),criterion:text(x.criterion,500),question:text(x.question,300),exampleReply:text(x.exampleReply,1000),exampleFeedback:text(x.exampleFeedback,1000)};}
function skill(v:unknown):Skill{if(!v||typeof v!=='object')throw new SarvamError('Invalid skill.',400);const x=v as Skill;if(!Array.isArray(x.steps)||x.steps.length<3||x.steps.length>7)throw new SarvamError('Invalid curriculum.',400);return {...x,id:text(x.id,80),title:text(x.title,160),language:lang(x.language),reflection:text(x.reflection,400),reflectionExample:text(x.reflectionExample,700),steps:x.steps.map(step)};}
async function local<T>(live:()=>Promise<T>,cached:()=>T|Promise<T>,source:string,cacheSource='Cached example'){
 if(!demo())try{return response(await live(),false,source);}catch(e){if(e instanceof SarvamError&&e.status===400)return error(e.message,400);return response(await cached(),true,cacheSource+' · live request unavailable');}
 return response(await cached(),true,cacheSource);
}
export async function GET(req:Request,{params}:{params:Promise<{action:string}>}){
 const {action}=await params;
 if(action==='status')return response({live:!demo(),demo:demo(),seedLanguages:11},demo(),demo()?'Demo mode':'Sarvam configured');
 if(action==='skills'){try{return response(listSkills(lang(new URL(req.url).searchParams.get('language')||'en-IN')),true,'Localized seed content');}catch{return error('Choose a supported language.');}}
 return error('Not found',404);
}
export async function POST(req:Request,{params}:{params:Promise<{action:string}>}){
 try{
 const {action}=await params;
 if(!['curriculum','coach','transcribe','speak','vision','reflect'].includes(action))return error('Not found',404);
 const now=Date.now(),ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'local';
 for(const [k,v] of rate)if(now-v.start>60000)rate.delete(k);
 const r=rate.get(ip)||{start:now,count:0};r.count++;rate.set(ip,r);if(r.count>35)return error('Too many requests. Please wait a moment.',429);
 if(Number(req.headers.get('content-length')||0)>4*1024*1024)return error('File too large.',413);
 if(action==='vision'||action==='transcribe'){
  const f=await req.formData(),language=lang(f.get('language')),s=step(JSON.parse(String(f.get('step')||'{}'))),file=f.get('file');
  if(action==='vision'&&f.get('sample')==='true'&&demo())return response(demoPhoto(s,language),true,'Cached example');
  if(!(file instanceof Blob)||file.size===0||file.size>3*1024*1024)return error('Choose a file under 3 MB.');
  const upload=file as File;
  if(action==='vision'){
   if(!['image/jpeg','image/png','image/webp'].includes(upload.type))return error('Choose a JPEG, PNG or WebP image.');
   return local(()=>sarvam.vision(upload,s,language),()=>demoPhoto(s,language),'Token Factory Vision + 105B');
  }
  if(!/^(audio\/|video\/webm|video\/mp4)/.test(upload.type))return error('Choose an audio recording.');
  return local(()=>sarvam.transcribe(upload,language),()=>demoTranscript(s),'Saaras','Sample transcript');
 }
 const d=await req.json(),language=lang(d.language);
 if(action==='curriculum'){
  const seeded=id(d.skillId);
  if(seeded)return response(demoCurriculum(seeded,language),true,'Localized seed curriculum');
  const goal=text(d.goal,180);
  if(demo())return error('Custom AI paths need a live connection. Choose one of the three complete practice paths.',503);
  const ctx:Record<string,string>={};for(const k of ['experience','tools','goal','time'])if(typeof d.context?.[k]==='string')ctx[k]=d.context[k].slice(0,350);
  return response(await sarvam.curriculum(goal,language,ctx),false,'Sarvam 105B');
 }
 if(action==='coach'){const s=step(d.step),q=text(d.question);return local(()=>sarvam.coach(s,q,language,typeof d.previous==='string'?d.previous.slice(0,1500):''),()=>demoCoach(s),'Sarvam 105B');}
 if(action==='speak'){const t=text(d.text,1500);return local(()=>sarvam.speak(t,language),()=>offlineSpeak(t,language),'Bulbul','Offline synthesized voice');}
 if(action==='reflect'){const s=skill(d.skill),a=text(d.answer);return local(()=>sarvam.reflect(s,a),()=>demoReflection(s),'Sarvam 105B');}
 return error('Not found',404);
 }catch(e){return error(e instanceof SarvamError?e.message:'Unable to complete that request. Try again or continue with the written instructions.',e instanceof SarvamError?e.status:400);}
}
