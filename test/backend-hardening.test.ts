import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BodyError,readJsonObject,readMultipart} from '../lib/request-body';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
import {POST} from '../app/api/[action]/route';
const skill=getSkill('paper','en-IN'),step=skill.steps[0];
const reply=(content:string)=>Response.json({choices:[{message:{content},finish_reason:'stop'}]});
const request=(body:string,headers:Record<string,string>={})=>new Request('http://localhost/api/coach',{method:'POST',headers,body});
test('body reader enforces actual bytes without trusting Content-Length',async()=>{
 for(const headers of [{},{'content-length':'1'}] as Record<string,string>[])
  await assert.rejects(readJsonObject(request('{"text":"'+ 'अ'.repeat(20)+'"}',headers),32),(e:unknown)=>e instanceof BodyError&&e.kind==='too-large');
 assert.deepEqual(await readJsonObject(request('{"text":"ok"}'),32),{text:'ok'});
});
test('malformed, null and array JSON are stable 400 responses',async()=>{
 for(const body of ['null','[]','false','{broken']){
  const res=await POST(request(body),{params:Promise.resolve({action:'coach'})});
  assert.equal(res.status,400);assert.equal((await res.json()).code,'REQ_003');
 }
});
test('chunked oversized JSON and invalid multipart return client errors',async()=>{
 const res=await POST(request('x'.repeat(200001)),{params:Promise.resolve({action:'coach'})});
 assert.equal(res.status,413);assert.equal((await res.json()).code,'REQ_005');
 const form=new Request('http://localhost/api/vision',{method:'POST',body:'not a multipart body'});
 const bad=await POST(form,{params:Promise.resolve({action:'vision'})});
 assert.equal(bad.status,400);assert.equal((await bad.json()).code,'REQ_003');
});
test('bounded multipart preserves uploaded bytes and form fields',async()=>{
 const form=new FormData();form.set('language','en-IN');form.set('file',new File(['content'],'voice.webm',{type:'audio/webm'}));
 const decoded=await readMultipart(new Request('http://localhost',{method:'POST',body:form}),4096);
 assert.equal(decoded.get('language'),'en-IN');assert.equal(await (decoded.get('file') as File).text(),'content');
});
test('photo review validates fields before fallback and never up-rates unclear evidence',async()=>{
 const seen:string[]=[];
 const a=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=JSON.parse(String(init?.body));seen.push(b.model);
  if(seen.length===1)return reply('The photo is blurry.');
  if(seen.length===2)return reply('{"status":"aligned"}');
  return reply('{"status":"aligned","observation":"The photo is blurry.","feedback":"Retake in brighter light."}');
 }});
 const result=await a.vision(new File(['image'],'photo.jpg',{type:'image/jpeg'}),step,'en-IN');
 assert.deepEqual(seen,[MODELS.vision,MODELS.chat,MODELS.vision]);assert.equal(result.status,'retake');
});
test('speech adapters recover from unsupported current models without retrying auth',async()=>{
 const seen:string[]=[];
 const a=createSarvam({key:'test',fetcher:async(_,init)=>{
  const b=init?.body,model=b instanceof FormData?String(b.get('model')):JSON.parse(String(b)).model;seen.push(model);
  if(model===MODELS.speech||model===MODELS.voice)return Response.json({}, {status:404});
  return Response.json(model==='saaras:v3'?{transcript:'Fold it.'}:{audios:['aGVsbG8=']});
 }});
 assert.equal((await a.transcribe(new File(['audio'],'voice.webm',{type:'audio/webm'}),'en-IN')).text,'Fold it.');
 assert.equal((await a.speak('Fold it.','en-IN')).mime,'audio/mpeg');
 assert.deepEqual(seen,[MODELS.speech,'saaras:v3',MODELS.voice,'bulbul:v3']);
 let calls=0;const denied=createSarvam({key:'test',fetcher:async()=>{calls++;return Response.json({}, {status:401})}});
 await assert.rejects(denied.speak('Hello','en-IN'),{code:'API_007'});assert.equal(calls,1);
});
test('malformed provider envelopes and fake audio fail with controlled codes',async()=>{
 const a=createSarvam({key:'test',fetcher:async()=>Response.json(null)});
 await assert.rejects(a.transcribe(new File(['a'],'voice.webm'),'en-IN'),{code:'API_004'});
 const b=createSarvam({key:'test',fetcher:async()=>Response.json({audios:'not an array'})});
 await assert.rejects(b.speak('Hi','en-IN'),{code:'TTS_001'});
});
test('new curriculum recovers from a wrong-language response',async()=>{
 let calls=0;const hindi=getSkill('paper','hi-IN');
 const a=createSarvam({key:'test',fetcher:async()=>reply(JSON.stringify(++calls===1?skill:hindi))});
 const result=await a.curriculum('कागज़ की नाव','hi-IN');
 assert.equal(calls,2);assert.equal(result.language,'hi-IN');assert.equal(result.steps[0].instruction,hindi.steps[0].instruction);
});
test('legacy compatibility is learned after successful recovery',async()=>{
 const paths:string[]=[];
 const a=createSarvam({key:'test',fetcher:async(url)=>{
  const path=new URL(String(url)).pathname;paths.push(path);
  return path==='/v1/chat/completions'?reply('Fold the paper.'):Response.json({}, {status:400});
 }});
 await a.coach(step,'First?','en-IN');await a.coach(step,'Second?','en-IN');
 assert.deepEqual(paths,['/v2/chat/completions','/v2/chat/completions','/v1/chat/completions','/v1/chat/completions']);
});
test('ESCALATE is never presented or cached as an answer',async()=>{
 const a=createSarvam({key:'test',fetcher:async()=>reply('ESCALATE')});
 await assert.rejects(a.coach(step,'Why?','en-IN'),{code:'API_005'});
});
