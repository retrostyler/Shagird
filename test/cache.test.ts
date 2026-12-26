import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateCache,promptKey,validScope} from '../lib/cache';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
const scope='12345678-1234-4234-8234-123456789abc',other='22345678-1234-4234-8234-123456789abc';
test('cache keys bind scope, operation and exact inputs without exposing plaintext',()=>{
 assert.equal(validScope(scope),scope);assert.equal(validScope('not-a-scope'),undefined);
 const k=promptKey(scope,'coach',{question:'a private question'});
 assert.match(k,/^[a-f0-9]{64}$/);
 assert.notEqual(k,promptKey(other,'coach',{question:'a private question'}));
 assert.notEqual(k,promptKey(scope,'coach',{question:'different'}));
 assert.notEqual(k,promptKey(scope,'speak',{question:'a private question'}));
});
test('identical concurrent requests coalesce; cache hits do not mutate stored responses',async()=>{
 const cache=createPrivateCache(),key=promptKey(scope,'curriculum',{goal:'paper craft'});
 let calls=0;
 const load=async()=>{calls++;await new Promise(r=>setTimeout(r,10));return {title:'Practice'};};
 const [a,b]=await Promise.all([cache.get(key,load),cache.get(key,load)]);
 assert.equal(calls,1);assert.equal(a.hit,false);assert.equal(b.hit,true);
 a.data.title='changed';
 assert.equal((await cache.get(key,load)).data.title,'Practice');
 assert.equal(cache.stats().coalesced,1);assert.equal(cache.stats().hits,1);
});
test('expired, oversized and failed responses are not reused',async()=>{
 let now=0,calls=0;
 const cache=createPrivateCache({ttlMs:10,maxEntries:2,maxBytes:20,now:()=>now});
 const load=async()=>{calls++;return 'a';};
 await cache.get('a',load);now=11;await cache.get('a',load);assert.equal(calls,2);
 await assert.rejects(cache.get('bad',async()=>{throw Error('failure')}));
 assert.equal((await cache.get('bad',async()=> 'ok')).hit,false);
 await cache.get('large',async()=> 'x'.repeat(100));assert.equal((await cache.get('large',async()=> 'y')).hit,false);
 assert.ok(cache.stats().bytes<=20);assert.ok(cache.stats().entries<=2);
});
test('request without valid session key bypasses cache',async()=>{
 const cache=createPrivateCache();let calls=0;const load=async()=>++calls;
 await cache.get(undefined,load);await cache.get(undefined,load);assert.equal(calls,2);assert.equal(cache.stats().entries,0);
});
test('Sarvam uses stable operation cache keys and Gemma-only session affinity',async()=>{
 const requests:{headers:Headers;body:any}[]=[];
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const headers=new Headers(init?.headers),body=JSON.parse(String(init?.body));requests.push({headers,body});
  const answer=body.model===MODELS.vision?'A visible rectangle.':body.response_format?JSON.stringify({status:'aligned',observation:'Rectangle.',feedback:'Keep the edge level.'}):'Keep the edge level.';
  return Response.json({choices:[{message:{content:answer}}]});
 }});
 const step=getSkill('paper','en-IN').steps[0];
 await adapter.coach(step,'First?','en-IN','',scope);await adapter.coach(step,'Second?','en-IN','First answer',scope);
 await adapter.vision(new File(['image'],'test.jpg',{type:'image/jpeg'}),step,'en-IN',scope);
 assert.equal(requests[0].body.prompt_cache_key,requests[1].body.prompt_cache_key);
 assert.deepEqual(requests[0].body.messages.slice(0,2),requests[1].body.messages.slice(0,2));
 assert.equal(requests[0].headers.has('x-session-affinity'),false);
 assert.equal(requests[2].headers.get('x-session-affinity'),scope);
 assert.equal(requests[2].body.prompt_cache_key,undefined);
 assert.equal(requests[3].headers.has('x-session-affinity'),false);
});
test('live provider MP3 uses the expected explicit codec',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{assert.equal(JSON.parse(String(init?.body)).output_audio_codec,'mp3');return Response.json({audios:['aGVsbG8=']});}});
 assert.equal((await adapter.speak('Hello','en-IN')).mime,'audio/mpeg');
});
