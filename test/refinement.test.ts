import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
const skill=getSkill('paper','en-IN');
test('planner retains original goal and all selected focus options',async()=>{
 const requests:any[]=[];
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{requests.push(JSON.parse(String(init?.body)));return Response.json({choices:[{message:{content:JSON.stringify(skill)}}]})}});
 const result=await adapter.plan('Learn origami','en-IN',{focus:'Paper folding · Creasing',time:'20 minutes per day'});
 assert.equal(result.kind,'ready');
 const input=JSON.parse(requests[0].messages[1].content);
 assert.equal(input.goal,'Learn origami');assert.equal(input.context.focus,'Paper folding · Creasing');
 assert.doesNotMatch(requests[0].messages[0].content,/If the goal is vague/);
});
test('truncated responses still count against actual token totals',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{const b=JSON.parse(String(init?.body));return Response.json({choices:[{finish_reason:b.model===MODELS.chat?'length':'stop',message:{content:'A concise answer.'}}],usage:{prompt_tokens:100,completion_tokens:40,prompt_tokens_details:{cached_tokens:20}}})}});
 await adapter.coach(skill.steps[0],'How?','en-IN');
 const first=adapter.health().find(h=>h.model===MODELS.chat);
 assert.equal(first?.input,100);assert.equal(first?.output,40);assert.equal(first?.cached,20);
});
test('conversation model is optionally routed for simple questions only',async()=>{
 const prev=process.env.SARVAM_CONVERSATIONS;process.env.SARVAM_CONVERSATIONS='true';
 try{
  const models:string[]=[];
  const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{const b=JSON.parse(String(init?.body));models.push(b.model);return Response.json({choices:[{message:{content:'Fold the paper slowly.'}}]})}});
  await adapter.coach(skill.steps[0],'How?', 'en-IN');
  assert.equal(models[0],MODELS.conversation);
 }finally{if(prev===undefined)delete process.env.SARVAM_CONVERSATIONS;else process.env.SARVAM_CONVERSATIONS=prev}
});
