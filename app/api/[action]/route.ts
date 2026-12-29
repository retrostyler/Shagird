import {after} from 'next/server';
import {createHash} from 'node:crypto';
import {accountIdentity,accountsConfigured} from '../../../lib/account';
import {getCachedResponse,putCachedResponse} from '../../../lib/db';
import { createSarvam, SarvamError } from '../../../lib/sarvam';
import { getSkill,seedIds,listSkills } from '../../../lib/skills';
import { demoCoach,demoCurriculum,demoPhoto,demoReflection,demoTranscript,offlineSpeak } from '../../../lib/demo';
import { createPrivateCache, getTiered, promptKey, validScope } from '../../../lib/cache';
import { errors, classify, type ErrorCode } from '../../../lib/errors';
import {BodyError,readJsonObject,readMultipart} from '../../../lib/request-body';
import { languages,type Language,type SkillId,type Step,type Skill } from '../../../lib/types';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const sarvam=createSarvam();
const privateCache=createPrivateCache();
const rate=new Map<string,{start:number,count:number}>();
const response=(data:unknown,cached=false,source='Sarvam',cacheHit=false)=>Response.json({ok:true,data,cached,source,cacheHit},{headers:{'Cache-Control':'no-store'}});
const error=(code:ErrorCode,status=400)=>Response.json({ok:false,error:errors[code],code},{status,headers:{'Cache-Control':'no-store'}});
const demo=()=>process.env.DEMO_MODE==='true'||!process.env.SARVAM_API_KEY;
function text(v:unknown,max=1800){if(typeof v!=='string'||!v.trim()||v.length>max)throw new SarvamError('REQ_001',400);return v.trim();}
function lang(v:unknown):Language{if(typeof v!=='string'||!Object.hasOwn(languages,v))throw new SarvamError('REQ_002',400);return v as Language;}
function id(v:unknown):SkillId|undefined{return typeof v==='string'&&seedIds.includes(v as SkillId)?v as SkillId:undefined;}
function step(v:unknown):Step{if(!v||typeof v!=='object')throw new SarvamError('REQ_003',400);const x=v as Record<string,unknown>;return {title:text(x.title,160),instruction:text(x.instruction,1000),criterion:text(x.criterion,500),question:text(x.question,300),exampleReply:text(x.exampleReply,1000),exampleFeedback:text(x.exampleFeedback,1000)};}
function skill(v:unknown):Skill{if(!v||typeof v!=='object')throw new SarvamError('REQ_003',400);const x=v as Skill;if(!Array.isArray(x.steps)||x.steps.length<3||x.steps.length>7)throw new SarvamError('REQ_003',400);if(!Array.isArray(x.materials)||x.materials.length>12||!['editorial','mayura','generated'].includes(x.provenance))throw new SarvamError('REQ_003',400);return {id:text(x.id,80),title:text(x.title,160),description:text(x.description,500),duration:text(x.duration,80),materials:x.materials.map(m=>text(m,100)),provenance:x.provenance,language:lang(x.language),reflection:text(x.reflection,400),reflectionExample:text(x.reflectionExample,700),steps:x.steps.map(step)};}
async function textResult<T>(scope:string|undefined,operation:string,input:unknown,load:()=>Promise<T>){
 // Text cache is durable only for authenticated accounts. Anonymous requests stay in warm memory.
 let owner:string|undefined;
 if(accountsConfigured())try{owner=(await accountIdentity())?.uid}catch{/* cache failure cannot block teaching */}
 const cacheKey=owner?promptKey('account:'+owner,operation,input):scope?promptKey(scope,operation,input):undefined;
 const persistent=owner&&cacheKey?{
  read:()=>getCachedResponse<T>(owner!,cacheKey),
  write:(data:T)=>after(async()=>{try{await putCachedResponse(owner!,cacheKey,data)}catch{/* optional cache */}})
 }:undefined;
 const result=await getTiered(privateCache,cacheKey,load,persistent);if(process.env.SARVAM_LOG_USAGE==='true')console.info('shagird_cache_usage',{operation,hit:result.hit,kind:'text'});return result;
}
async function local<T>(live:()=>Promise<T>,cached:()=>T|Promise<T>,source:string,cacheSource='Demo guidance',key?:string,allowOfflineFallback=false){
 if(demo()){const result=await privateCache.get(key?'offline:'+key:undefined,async()=>cached());return response(result.data,true,cacheSource,result.hit);}
 try{
  const result=await privateCache.get(key,live);
  return response(result.data,false,source,result.hit);
 }catch(e){
  if(!allowOfflineFallback)throw e;
  console.warn('shagird_provider_fallback',{source,code:classify(e).code});
  return response(await cached(),true,cacheSource+' · live request unavailable');
 }
}
export async function GET(req:Request,{params}:{params:Promise<{action:string}>}){
 const {action}=await params;
 if(action==='status')return response({live:!demo(),demo:demo(),seedLanguages:11,configured:!demo(),verified:false,release:process.env.VERCEL_GIT_COMMIT_SHA?.slice(0,12)||'local'},demo(),demo()?'Offline practice':'Online');
 if(action==='skills'){try{return response(listSkills(lang(new URL(req.url).searchParams.get('language')||'en-IN')),true,'Localized seed content');}catch{return error('REQ_002');}}
 return error('REQ_006',404);
}
export async function POST(req:Request,{params}:{params:Promise<{action:string}>}){
 try{
 const {action}=await params;
 if(req.headers.get('sec-fetch-site')==='cross-site'||(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin))return error('REQ_003',403);
 const scope=validScope(req.headers.get('x-shagird-session'));
 const key=(operation:string,value:unknown)=>scope?promptKey(scope,operation,value):undefined;
 if(!['curriculum','coach','understanding','transcribe','speak','vision','reflect','translate-skill'].includes(action))return error('REQ_006',404);
 const now=Date.now(),ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'local';
 for(const [k,v] of rate)if(now-v.start>60000)rate.delete(k);
 if(!rate.has(ip)&&rate.size>=4096)return error('API_002',429);
 const r=rate.get(ip)||{start:now,count:0};r.count++;rate.set(ip,r);if(r.count>35)return error('API_002',429);
 if(Number(req.headers.get('content-length')||0)>4*1024*1024)return error('REQ_005',413);
 if(action==='vision'||action==='transcribe'){
  const f=await readMultipart(req,4*1024*1024),language=lang(f.get('language')),s=step(JSON.parse(String(f.get('step')||'{}'))),file=f.get('file');
  if(action==='vision'&&f.get('sample')==='true'&&demo())return response(demoPhoto(s,language),true,'Cached example');
  if(!(file instanceof Blob)||file.size===0||file.size>3*1024*1024)return error('REQ_004');
  const upload=file as File;
  if(action==='vision'){
   if(!['image/jpeg','image/png','image/webp'].includes(upload.type))return error('REQ_004');
   const digest=scope?createHash('sha256').update(Buffer.from(await upload.arrayBuffer())).digest('hex'):undefined;
   return await local(()=>sarvam.vision(upload,s,language,scope),()=>demoPhoto(s,language),'Token Factory Vision + 105B','Demo guidance',digest?key('vision',{digest,language,title:s.title,criterion:s.criterion}):undefined);
  }
  if(!/^(audio\/|video\/webm|video\/mp4)/.test(upload.type))return error('REQ_004');
  return await local(()=>sarvam.transcribe(upload,language),()=>demoTranscript(s),'Saaras','Sample transcript',undefined);
 }
 const d=await readJsonObject(req,200000),language=lang(d.language);
 if(action==='translate-skill'){
  const s=skill(d.skill),seed=id(s.id);
  if(seed)return response(getSkill(seed,language),true,'Localized lesson');
  if(demo())return error('CUR_004',503);
  const result=await textResult(scope,'translate-skill',{s,language},()=>sarvam.translateSkill(s,language,scope));
  return response(result.data,false,'Sarvam',result.hit);
 }
 if(action==='curriculum'){
  const seeded=id(d.skillId);
  if(seeded)return response(demoCurriculum(seeded,language),true,'Localized seed curriculum');
  const goal=text(d.goal,180);
  if(demo())return error('CUR_004',503);
  const ctx:Record<string,string>={},input=d.context&&typeof d.context==='object'&&!Array.isArray(d.context)?d.context as Record<string,unknown>:{};for(const k of ['experience','tools','time','focus']){const value=input[k];if(typeof value==='string')ctx[k]=value.slice(0,k==='focus'?480:350);}
  const interactive=d.interactive===true;
  if(interactive){const generated=await textResult(scope,'plan',{goal,language,ctx},()=>sarvam.plan(goal,language,ctx,scope));return response(generated.data,false,'Sarvam',generated.hit);}
  const generated=await textResult(scope,'curriculum',{goal,language,ctx},()=>sarvam.curriculum(goal,language,ctx,scope));
  return response(generated.data,false,'Sarvam',generated.hit);
 }
 if(action==='understanding'){const s=step(d.step),a=text(d.answer,800);if(demo())return error('CUR_004',503);const result=await textResult(scope,'understanding',{title:s.title,instruction:s.instruction,criterion:s.criterion,question:s.question,a,language},()=>sarvam.understanding(s,a,language));return response(result.data,false,'Sarvam Prism',result.hit);}
 if(action==='coach'){const s=step(d.step),q=text(d.question),previous=typeof d.previous==='string'?d.previous.slice(0,1500):'';if(demo())return await local(()=>sarvam.coach(s,q,language,previous,scope),()=>demoCoach(s),'Sarvam 105B','Demo guidance',key('coach',{s,q,language,previous}));const result=await textResult(scope,'coach',{title:s.title,instruction:s.instruction,criterion:s.criterion,q,language,previous},()=>sarvam.coach(s,q,language,previous,scope));return response(result.data,false,'Sarvam',result.hit);}
 if(action==='speak'){const t=text(d.text,1500);return await local(()=>sarvam.speak(t,language),()=>offlineSpeak(t,language),'Bulbul','Offline synthesized voice',key('speak',{t,language}),true);}
 if(action==='reflect'){const s={...skill(d.skill),language},a=text(d.answer);if(demo())return await local(()=>sarvam.reflect(s,a,scope),()=>demoReflection(s),'Sarvam 105B','Demo reflection',key('reflect',{title:s.title,question:s.reflection,language:s.language,a}));const result=await textResult(scope,'reflect',{title:s.title,question:s.reflection,language:s.language,a},()=>sarvam.reflect(s,a,scope));return response(result.data,false,'Sarvam',result.hit);}
 return error('REQ_006',404);
 }catch(e){if(e instanceof BodyError)return e.kind==='too-large'?error('REQ_005',413):error('REQ_003',400);const failure=e instanceof SyntaxError?new SarvamError('REQ_003',400):classify(e);console.warn('shagird_request_failed',{code:failure.code,status:failure.status});return error(failure.code,failure.status);}
}

