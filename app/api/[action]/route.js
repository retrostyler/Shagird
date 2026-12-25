import {createSarvam,validateLang} from '../../../lib/sarvam.mjs';
import {projects} from '../../../lib/lessons.mjs';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const api=createSarvam({key:process.env.SARVAM_API_KEY,maxCalls:Number(process.env.MAX_API_CALLS)||250});
const rate=new Map();
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const text=(v,n=4000)=>{if(typeof v!=='string'||!v.trim()||v.length>n)throw fail('Enter valid text within the length limit.');return v.trim();};
function context(v){if(!v||typeof v!=='object')return {};const out={};for(const key of ['goal','tools','constraints','outcome','time','level','reflection','photoFeedback','photoStatus','conceptFeedback','conceptStatus','previous','attempts']){if(typeof v[key]==='string')out[key]=v[key].slice(0,1500);else if(typeof v[key]==='number'&&Number.isFinite(v[key]))out[key]=v[key];}return out;}
function step(v){if(!v||typeof v!=='object')throw fail('Invalid step.');return {title:text(v.title,120),instruction:text(v.instruction,1000),rubric:text(v.rubric,500),question:text(v.question,400),key:text(v.key,500)};}
export async function GET(_req,{params}){const {action}=await params;return action==='status'?json({ok:true,data:{live:Boolean(process.env.SARVAM_API_KEY)},cached:false}):json({ok:false,error:'Not found'},404);}
export async function POST(req,{params}){
 try{
 const {action}=await params;
 if(!['curriculum','coach','adapt','photo','assess','transcribe','dictate','speak','translate','document'].includes(action))return json({ok:false,error:'Not found'},404);
 const now=Date.now(),ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown';
 for(const [k,v] of rate)if(now-v.start>60000)rate.delete(k);
 const bucket=rate.get(ip)||{start:now,n:0};bucket.n++;rate.set(ip,bucket);
 if(bucket.n>15)throw fail('Please wait a minute.',429);
 const declared=Number(req.headers.get('content-length')||0);if(declared>4*1024*1024)throw fail('Request too large.',413);
 let data;
 if(['photo','transcribe','dictate','document'].includes(action)){
  const form=await req.formData(),file=form.get('file'),language=validateLang(form.get('language'));
  if(!(file instanceof Blob)||!file.size||file.size>3*1024*1024)throw fail('Choose a valid file under 3 MB.');
  if(action==='photo')data=await api.photo({file,language,step:step(JSON.parse(form.get('step')))});
  else if(action==='document'){if(!['application/pdf','image/jpeg','image/png'].includes(file.type))throw fail('Choose PDF, JPEG or PNG.');data=await api.importDoc(file,language);}
  else{if(!/^(audio\/|video\/webm|video\/mp4)/.test(file.type))throw fail('Choose an audio recording.');data=await api.transcribe(file,language,action==='dictate');}
 }else{
  const input=await req.json(),language=validateLang(input.language);
  if(action==='curriculum'){const base=projects.find(p=>p.id===input.projectId);const skill=base?base.title:text(input.skill,160);data=await api.curriculum({skill,level:['Intermediate','Advanced'].includes(input.level)?input.level:'Beginner',language,reference:typeof input.reference==='string'?input.reference.slice(0,10000):'',base,profile:context(input.profile)});}
  if(action==='coach')data=await api.coach({step:step(input.step),question:text(input.question,2000),language,history:(Array.isArray(input.history)?input.history:[]).slice(-4).map(x=>({question:String(x?.question||'').slice(0,500),answer:String(x?.answer||'').slice(0,1000)})),context:context(input.context)});
  if(action==='adapt')data=await api.adapt({step:step(input.step),language,context:context(input.context)});
  if(action==='assess')data=await api.assess({step:step(input.step),answer:text(input.answer,2000),language});
  if(action==='speak')data=await api.speak(text(input.text,2500),language);
  if(action==='translate')data=await api.translate(text(input.text,1000),language);
 }
 return json({ok:true,data,cached:false});
 }catch(e){return json({ok:false,error:e.status?e.message:e instanceof SyntaxError?'Invalid request.':'Request failed. Please retry.'},e.status|| (e instanceof SyntaxError?400:502));}
}
