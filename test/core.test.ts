import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSkill,seedIds,listSkills } from '../lib/skills';
import { languages,type Language } from '../lib/types';
import { makeSession,advance,addReview,finish,metrics,getWorkspace } from '../lib/learning';
import { createSarvam,MODELS } from '../lib/sarvam';
import { demoPhoto,offlineSpeak } from '../lib/demo';
import { GET,POST } from '../app/api/[action]/route';
const chai=getSkill('chai','en-IN'),step=chai.steps[0];
const params=(action:string)=>({params:Promise.resolve({action})});
const post=(action:string,body:unknown)=>POST(new Request('http://localhost/api/'+action,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),params(action));
process.env.DEMO_MODE='true';
test('three skills in English and all ten Indian languages',()=>{assert.equal(Object.keys(languages).length,11);for(const l of Object.keys(languages) as Language[]){assert.equal(listSkills(l).length,3);for(const id of seedIds){const s=getSkill(id,l);assert.equal(s.language,l);assert.equal(s.steps.length,{chai:5,paper:4,sphere:3}[id]);assert.ok(s.materials.length&&s.reflection);for(const step of s.steps)for(const val of Object.values(step))assert.ok(val.trim());}}});
test('chai has the required progression and visible criteria',()=>{assert.match(chai.steps[0].criterion,/fibrous|fibres/i);assert.match(chai.steps[1].criterion,/boil/i);assert.match(chai.steps[2].criterion,/amber/i);assert.match(chai.steps[3].criterion,/even|uniform/i);assert.match(chai.steps[4].criterion,/leaves/i);});
test('workspace creates independent sessions and restores valid data',()=>{const a=makeSession(chai),b=makeSession(chai);assert.notEqual(a.id,b.id);assert.equal(getWorkspace([a,b,{}]).length,2);assert.equal(metrics(a).practiced,0);});
test('cached photo reviews never count as live evidence',()=>{const s=addReview(makeSession(chai),0,demoPhoto(step,'en-IN'));assert.equal(metrics(s).attempts,1);assert.equal(metrics(s).realReviews,0);assert.equal(metrics(s).aligned,0);});
test('completion requires all practice steps and reflection',()=>{let s=makeSession(chai);const reflection={feedback:'Good',nextPractice:'Again'};assert.equal(finish(s,reflection).completed,false);for(let i=0;i<5;i++)s=advance(s,i);assert.equal(finish(s,reflection).completed,false);s={...s,reflectionText:'I will crush the ginger.'};assert.ok(finish(s,reflection).completed);});
test('demo status is explicit',async()=>{const r=await GET(new Request('http://localhost/api/status'),params('status'));const d=await r.json();assert.equal(d.data.live,false);assert.equal(d.cached,true);});
test('demo coach, curriculum and reflection have cached labels',async()=>{for(const [a,b] of [['coach',{step,question:'Why crush?',language:'en-IN'}],['curriculum',{skillId:'paper',language:'hi-IN'}],['reflect',{skill:chai,answer:'Crush more',language:'en-IN'}]] as const){const res=await post(a,b);const d=await res.json();assert.equal(res.status,200);assert.equal(d.cached,true);}});
test('sample photo returns unverified, never aligned',async()=>{const f=new FormData();f.set('language','en-IN');f.set('step',JSON.stringify(step));f.set('sample','true');const r=await POST(new Request('http://localhost/api/vision',{method:'POST',body:f}),params('vision'));const d=await r.json();assert.equal(d.data.status,'unverified');assert.equal(d.cached,true);});
test('offline speech generates actual local WAV',async()=>{const a=await offlineSpeak('नमस्ते','hi-IN');assert.equal(Buffer.from(a.audio,'base64').subarray(0,4).toString(),'RIFF');});
test('adapter uses correct paths and server subscription key',async()=>{const requests:{url:string,body:any}[]=[];const adapter=createSarvam({key:'test',fetcher:async(input,init)=>{assert.equal(new Headers(init?.headers).get('api-subscription-key'),'test');const url=String(input),body=init?.body instanceof FormData?init.body:JSON.parse(String(init?.body));requests.push({url,body});return Response.json(url.endsWith('/translate')?{translated_text:'नमस्ते'}:url.endsWith('/speech-to-text')?{transcript:'Hello'}:url.endsWith('/text-to-speech')?{audios:['aGVsbG8=']}:{choices:[{message:{content:'Answer'}}]});}});await adapter.translate('Hello','hi-IN');await adapter.transcribe(new File(['abc'],'test.wav',{type:'audio/wav'}),'en-IN');await adapter.speak('Hello','en-IN');await adapter.coach(step,'Why?','en-IN');assert.deepEqual(requests.map(r=>new URL(r.url).pathname),['/translate','/speech-to-text','/text-to-speech','/v2/chat/completions']);assert.equal(requests[0].body.model,MODELS.translate);assert.equal(requests[1].body.get('model'),MODELS.speech);assert.equal(requests[2].body.model,MODELS.voice);assert.equal(requests[3].body.model,MODELS.chat);});
test('vision sends the image and criteria, then grounds feedback in observations',async()=>{let i=0;const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{const data=JSON.parse(String(init?.body));if(i++===0){assert.equal(data.model,MODELS.vision);assert.match(JSON.stringify(data),/Explicit success criteria/);assert.match(JSON.stringify(data),/data:image\/jpeg;base64/);return Response.json({choices:[{message:{content:'Blurry photo; ginger not identifiable.'}}]});}assert.match(JSON.stringify(data),/Blurry photo/);return Response.json({choices:[{message:{content:JSON.stringify({status:'retake',observation:'The image is blurry.',feedback:'Retake in better light.'})}}]});}});const a=await adapter.vision(new File(['image'],'photo.jpg',{type:'image/jpeg'}),step,'en-IN');assert.equal(a.status,'retake');assert.equal(i,2);});
test('malformed route requests fail safely',async()=>{assert.equal((await post('coach',{language:'xx',step,question:'hi'})).status,400);assert.equal((await post('speak',{language:'en-IN',text:''})).status,400);});

test('curriculum repairs incomplete steps and disables default reasoning',async()=>{
 let requests=0;
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const body=JSON.parse(String(init?.body));if(requests===0){assert.equal(body.reasoning_effort,'none');assert.equal(body.model,MODELS.chat)}else{assert.equal(body.reasoning_effort,undefined);assert.equal(body.model,MODELS.vision)}requests++;
  const value=requests===1?{steps:[null]}:{...chai,steps:chai.steps.slice(0,4)};
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]});
 }});
 const result=await adapter.curriculum('Make tea','en-IN');
 assert.equal(requests,2);assert.equal(result.steps.length,4);assert.ok(result.reflection);
});
test('curriculum rejects missing follow-up or reflection fields after bounded retry',async()=>{
 let requests=0;
 const adapter=createSarvam({key:'test',fetcher:async()=>{requests++;
  return Response.json({choices:[{message:{content:JSON.stringify({...chai,steps:chai.steps.map(s=>({...s,question:''}))})}}]});
 }});
 await assert.rejects(adapter.curriculum('Make tea','en-IN'),{code:'CUR_001'});
 assert.equal(requests,2);
});
test('unsafe curriculum refusal never retries or returns fabricated lesson',async()=>{
 let requests=0;
 const adapter=createSarvam({key:'test',fetcher:async()=>{requests++;return Response.json({choices:[{message:{content:'{"refused":true}'}}]});}});
 await assert.rejects(adapter.curriculum('Unsafe example','en-IN'),{code:'CUR_003',status:400});
 assert.equal(requests,1);
});
test('truncated chat content triggers bounded curriculum recovery',async()=>{
 let requests=0;
 const adapter=createSarvam({key:'test',fetcher:async()=>{requests++;return Response.json({choices:[{finish_reason:'length',message:{content:'{"steps":'}}]});}});
 await assert.rejects(adapter.curriculum('Make tea','en-IN'),{code:'CUR_001'});assert.equal(requests,2);
});
test('API errors provide stable codes without exposing secrets',async()=>{
 const r=await post('speak',{language:'invalid',text:'hi'});assert.equal(r.status,400);
 const data=await r.json();assert.equal(data.code,'REQ_002');assert.equal(data.ok,false);
});

test('curriculum can be generated without unnecessary example text',async()=>{
 const result={title:chai.title,description:chai.description,duration:chai.duration,materials:chai.materials,reflection:chai.reflection,steps:chai.steps.slice(0,4).map(({title,instruction,criterion,question})=>({title,instruction,criterion,question}))};
 const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify(result)}}]})});
 const skill=await adapter.curriculum('Make chai','en-IN');
 assert.equal(skill.steps.length,4);assert.equal(skill.steps[0].exampleReply,skill.steps[0].instruction.slice(0,350));
});
test('live failure is never silently converted to a fabricated mentor reply',async()=>{
 const oldKey=process.env.SARVAM_API_KEY,oldDemo=process.env.DEMO_MODE;
 // The route adapter was initialized without a key in the test environment; the flag now
 // simulates live mode while preserving that deliberate provider failure.
 if(oldKey)return;
 try{process.env.SARVAM_API_KEY='not-used-by-adapter';process.env.DEMO_MODE='false';
  const res=await post('coach',{step,question:'Why?',language:'en-IN'});const body=await res.json();
  assert.equal(res.status,503);assert.equal(body.ok,false);assert.equal(body.code,'API_001');
 }finally{if(oldKey===undefined)delete process.env.SARVAM_API_KEY;else process.env.SARVAM_API_KEY=oldKey;if(oldDemo===undefined)delete process.env.DEMO_MODE;else process.env.DEMO_MODE=oldDemo;}
});
test('interactive planner clarifies an aspirational goal without inventing steps',async()=>{
 let calls=0;
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{calls++;const payload=JSON.parse(String(init?.body));assert.match(payload.messages[0].content,/vague, aspirational/);return Response.json({choices:[{message:{content:JSON.stringify({question:'What practical skill would you enjoy?',suggestions:['Grow herbs','Fold paper','Cook a meal']})}}]})}});
 const result=await adapter.plan('Discover a new way to live','en-IN');assert.equal(result.kind,'clarify');assert.equal(calls,1);
});
test('interactive planner previews a valid skill without starting a session',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify(chai)}}]})});
 const result=await adapter.plan('Make chai','en-IN');assert.equal(result.kind,'ready');if(result.kind==='ready')assert.equal(result.skill.steps.length,5);
});
test('workspace rejects malformed nested personal records',()=>{const a=makeSession(chai);assert.equal(getWorkspace([{...a,entries:a.entries.map(e=>({...e,reviews:[{}]}))}]).length,0);assert.equal(getWorkspace([a]).length,1)});

test('chat compatibility retries once with minimal parameters and remembers accepted shape',async()=>{
 const requests:any[]=[];
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const body=JSON.parse(String(init?.body));requests.push(body);
  return requests.length===1?Response.json({error:{message:'private request detail'}},{status:422}):Response.json({choices:[{message:{content:'Crush ginger.'}}]});
 }});
 await adapter.coach(step,'Why crush?','en-IN');
 await adapter.coach(step,'How finely?','en-IN');
 assert.equal(requests.length,3);
 assert.deepEqual(Object.keys(requests[1]).sort(),['max_tokens','messages','model']);
 assert.deepEqual(Object.keys(requests[2]).sort(),['max_tokens','messages','model']);
});
test('planner recovers a rejected model without retrying credentials or billing',async()=>{
 const seen:string[]=[];
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=JSON.parse(String(init?.body));seen.push(b.model);
  return b.model===MODELS.chat?Response.json({}, {status:404}):Response.json({choices:[{message:{content:JSON.stringify(chai)}}]});
 }});
 assert.equal((await adapter.plan('Make chai','en-IN')).kind,'ready');assert.deepEqual(seen,[MODELS.chat,MODELS.vision]);
 for(const [status,code] of [[401,'API_007'],[402,'API_010'],[429,'API_002']] as const){
  let calls=0;const a=createSarvam({key:'test',fetcher:async()=>{calls++;return Response.json({}, {status})}});
  await assert.rejects(a.plan('Make chai','en-IN'),{code});assert.equal(calls,1);
 }
});
test('incomplete plans never become fabricated lessons when both models fail',async()=>{
 let calls=0;const adapter=createSarvam({key:'test',fetcher:async()=>{calls++;return Response.json({choices:[{message:{content:'{"title":"Tea","steps":[]}'}}]})}});
 await assert.rejects(adapter.plan('Make chai','en-IN'),{code:'CUR_001'});assert.equal(calls,2);
});

test('short mentor requests reserve room for reasoning and recover from truncated output',async()=>{
 const requests:any[]=[];
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=JSON.parse(String(init?.body));requests.push(b);
  return Response.json({choices:[b.model===MODELS.chat?{finish_reason:'length',message:{content:''}}:{finish_reason:'stop',message:{content:'Align the corners and press the crease.'}}]});
 }});
 const result=await adapter.coach(step,'How?','hi-IN');
 assert.equal(requests.length,2);assert.equal(requests[0].max_tokens,1200);assert.equal(requests[1].model,MODELS.vision);assert.match(result.answer,/Align the corners/);
});
