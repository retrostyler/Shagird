import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
const skill=getSkill('paper','en-IN'),step=skill.steps[0];
const reply=(content:string)=>Response.json({choices:[{message:{content},finish_reason:'stop'}]});
test('coach sends one user message with lesson, previous context and question',async()=>{
 const a=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=JSON.parse(String(init?.body));
  assert.deepEqual(b.messages.map((m:{role:string})=>m.role),['system','user']);
  const input=JSON.parse(b.messages[1].content);
  assert.equal(input.previous,'Previous answer');assert.equal(input.question,'Why?');assert.equal(input.lesson.title,step.title);
  assert.equal(b.reasoning_effort,'none');
  return reply('Align the edges.');
 }});
 assert.equal((await a.coach(step,'Why?','en-IN','Previous answer')).answer,'Align the edges.');
});
test('rejected v2 payload recovers via documented Sarvam v1 endpoint',async()=>{
 const calls:{path:string;body:any}[]=[];
 const a=createSarvam({key:'test',fetcher:async(url,init)=>{
  const path=new URL(String(url)).pathname,body=JSON.parse(String(init?.body));calls.push({path,body});
  return path==='/v1/chat/completions'?reply('Align the edges.'):Response.json({}, {status:422});
 }});
 assert.equal((await a.coach(step,'Why?','en-IN')).answer,'Align the edges.');
 assert.deepEqual(calls.map(x=>x.path),['/v2/chat/completions','/v2/chat/completions','/v1/chat/completions']);
 assert.equal(calls[2].body.reasoning_effort,null);
});
test('reflection schema failure retries alternate model and accepts valid localized text',async()=>{
 const seen:string[]=[];
 const a=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=JSON.parse(String(init?.body));seen.push(b.model);
  assert.deepEqual(b.response_format.json_schema.schema.required,['feedback','nextPractice']);
  return reply(JSON.stringify(seen.length===1?{feedback:'अच्छा प्रयास।'}:{feedback:'किनारों को मिलाएँ।',next_practice:'फिर से मोड़ें।'}));
 }});
 const result=await a.reflect({...skill,language:'hi-IN'},'मैंने कागज़ मोड़ा।');
 assert.deepEqual(seen,[MODELS.chat,MODELS.vision]);
 assert.deepEqual(result,{feedback:'किनारों को मिलाएँ।',nextPractice:'फिर से मोड़ें।'});
});
test('reflection rejects incomplete outputs after bounded recovery',async()=>{
 let calls=0;const a=createSarvam({key:'test',fetcher:async()=>{calls++;return reply('{"feedback":"Good"}')}});
 await assert.rejects(a.reflect(skill,'I folded the paper.'),{code:'REF_001'});assert.equal(calls,2);
});
test('authentication, billing and rate limit failures never trigger compatibility retries',async()=>{
 for(const [status,code] of [[401,'API_007'],[402,'API_010'],[429,'API_002']] as const){
  let calls=0;const a=createSarvam({key:'test',fetcher:async()=>{calls++;return Response.json({}, {status})}});
  await assert.rejects(a.reflect(skill,'I folded the paper.'),{code});assert.equal(calls,1);
 }
});
test('mentor falls through to Gemma when both Sarvam API versions reject the request',async()=>{
 const seen:string[]=[];
 const a=createSarvam({key:'test',fetcher:async(url,init)=>{
  const b=JSON.parse(String(init?.body));seen.push(b.model+':'+new URL(String(url)).pathname);
  return b.model===MODELS.vision?reply('Press the fold flat.'):Response.json({}, {status:400});
 }});
 assert.equal((await a.coach(step,'How?','en-IN')).answer,'Press the fold flat.');
 assert.deepEqual(seen,[MODELS.chat+':/v2/chat/completions',MODELS.chat+':/v2/chat/completions',MODELS.chat+':/v1/chat/completions',MODELS.vision+':/v2/chat/completions']);
});
