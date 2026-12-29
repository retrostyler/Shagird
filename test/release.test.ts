import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
import {makeSession,advance,getWorkspace} from '../lib/learning';
import {courseUsesLanguage,courseTranslationMatches} from '../lib/local-learning';
import {calendarText} from '../lib/reminders';
import {POST} from '../app/api/[action]/route';
const chai=getSkill('chai','en-IN');
test('language variants preserve step order and progress on restore',()=>{
 const s=advance(makeSession(chai),0),translated=getSkill('chai','hi-IN');
 const next={...s,skill:translated,translations:{'en-IN':chai,'hi-IN':translated},deadline:'2027-01-20',archived:false};
 const [restored]=getWorkspace([next]);assert.equal(restored.index,1);assert.equal(restored.entries[0].practiced,true);assert.equal(restored.skill.language,'hi-IN');assert.equal(restored.translations?.['en-IN']?.title,chai.title);
 assert.equal(getWorkspace([{...next,translations:{'en-IN':getSkill('paper','en-IN')}}]).length,0)
});
test('generated translation refuses changed step count',async()=>{
 const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify({...chai,steps:chai.steps.slice(0,2)})}}]})});
 await assert.rejects(adapter.translateSkill(chai,'hi-IN'),{code:'LANG_001'});
});
test('generated translation retains identity, order and count',async()=>{
 const hi=getSkill('chai','hi-IN');const adapter=createSarvam({key:'test',fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify(hi)}}]})});
 const result=await adapter.translateSkill({...chai,id:'custom'},'hi-IN');assert.equal(result.id,'custom');assert.equal(result.steps.length,chai.steps.length);assert.equal(result.language,'hi-IN');
});
test('calendar reminders contain UTC start and alarm and escape title',()=>{
 const s={...makeSession({...chai,title:'Tea, practice; today'}),reminderAt:'2027-01-01T10:00:00.000Z'};
 const ics=calendarText(s);assert.match(ics,/DTSTART:20270101T100000Z/);assert.match(ics,/BEGIN:VALARM/);assert.ok(ics.includes('Tea\\, practice\\; today'));
});
test('adaptive route falls back once from optional model and retains primary for curriculum',async()=>{
 const prev=process.env.SARVAM_ECONOMY_MODEL;process.env.SARVAM_ECONOMY_MODEL='economy-test';const seen:string[]=[];
 try{const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{const b=JSON.parse(String(init?.body));seen.push(b.model);return b.model==='economy-test'?Response.json({choices:[{message:{content:'ESCALATE'}}]}):Response.json({choices:[{message:{content:b.response_format?JSON.stringify(chai):'Crush the ginger.'}}]})}});
  await adapter.coach(chai.steps[0],'Why?','en-IN');assert.deepEqual(seen,['economy-test',MODELS.chat]);await adapter.curriculum('Tea','en-IN');assert.equal(seen.at(-1),MODELS.chat);
 }finally{if(prev===undefined)delete process.env.SARVAM_ECONOMY_MODEL;else process.env.SARVAM_ECONOMY_MODEL=prev}
});
test('cross-site AI requests are blocked',async()=>{const r=await POST(new Request('https://example.com/api/coach',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:'{}'}),{params:Promise.resolve({action:'coach'})});assert.equal(r.status,403)});

test('translation rejects English returned with a Hindi language label',()=>{
 const source={...chai,id:'custom',provenance:'generated' as const};
 assert.equal(courseUsesLanguage({...source,language:'hi-IN'},'hi-IN'),false);
 assert.equal(courseTranslationMatches(source,{...source,language:'hi-IN'},'hi-IN'),false);
});
test('translation retries a source-language echo with one alternate model',async()=>{
 const seen:string[]=[];const hi=getSkill('chai','hi-IN');
 const source={...chai,id:'custom',provenance:'generated' as const};
 const adapter=createSarvam({key:'test',fetcher:async(_,init)=>{
  const body=JSON.parse(String(init?.body));seen.push(body.model);
  assert.match(body.messages[0].content,/hi-IN/);
  const input=JSON.parse(body.messages[1].content);assert.equal(input.target_language_code,'hi-IN');assert.match(input.language,/Hindi/);
  return Response.json({choices:[{message:{content:JSON.stringify(seen.length===1?source:hi)}}]});
 }});
 const out=await adapter.translateSkill(source,'hi-IN');
 assert.deepEqual(seen,[MODELS.chat,MODELS.vision]);assert.equal(out.id,source.id);assert.equal(out.steps.length,source.steps.length);assert.ok(courseUsesLanguage(out,'hi-IN'));
});
test('translation fails rather than caching a mislabeled source-language course',async()=>{
 const source={...chai,id:'custom',provenance:'generated' as const};let calls=0;
 const adapter=createSarvam({key:'test',fetcher:async()=>{calls++;return Response.json({choices:[{message:{content:JSON.stringify(source)}}]})}});
 await assert.rejects(adapter.translateSkill(source,'hi-IN'),{code:'LANG_001'});assert.equal(calls,2);
});
