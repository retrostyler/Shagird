import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
const step=getSkill('paper','en-IN').steps[0];
test('Prism understanding classification uses the dedicated documented endpoint',async()=>{
 let calls=0;const adapter=createSarvam({key:'test',fetcher:async(url,init)=>{calls++;assert.equal(new URL(String(url)).pathname,'/v2/systemone');const b=JSON.parse(String(init?.body));assert.equal(b.model,MODELS.prism);assert.equal(b.state.learnerAnswer,'Fold and align');assert.equal(b.questions.understanding.type,'choice');assert.equal(b.max_tokens,undefined);return Response.json({answers:{understanding:{choice:'addresses',probabilities:{addresses:.95,review:.03,uncertain:.02}}}})}});
 assert.deepEqual(await adapter.understanding(step,'Fold and align','en-IN'),{status:'addresses'});assert.equal(calls,1);
});
test('Prism low-confidence answers never claim understanding',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({answers:{understanding:{choice:'addresses',probabilities:{addresses:.7,review:.2,uncertain:.1}}}})});
 assert.deepEqual(await adapter.understanding(step,'Maybe','en-IN'),{status:'uncertain'});
});
test('Prism malformed provider results fail closed',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({answers:{understanding:{choice:'addresses'}}})});
 await assert.rejects(adapter.understanding(step,'Some answer','en-IN'),{code:'API_004'});
});
