import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseLocalVoice,quickHelp,photoQualityHint,validDailyMinutes} from '../lib/local-learning';
import {getSkill} from '../lib/skills';
import {makeSession,validSession,advance} from '../lib/learning';
test('device voice selection never picks a remote voice or a mismatched language',()=>{
 const remote={lang:'hi-IN',localService:false},english={lang:'en-IN',localService:true},local={lang:'hi',localService:true},exact={lang:'hi-IN',localService:true};
 assert.equal(chooseLocalVoice([remote,english],'hi-IN'),undefined);
 assert.equal(chooseLocalVoice([remote,local,exact],'hi-IN'),exact);
 assert.equal(chooseLocalVoice([remote,english,local],'hi-IN'),local);
});
test('quick help returns only existing course content without a model request',()=>{
 const skill=getSkill('chai','hi-IN'),step=skill.steps[0];
 assert.equal(quickHelp('instruction',skill,step),step.instruction);
 assert.equal(quickHelp('criterion',skill,step),step.criterion);
 assert.equal(quickHelp('materials',skill,step),skill.materials.join('\n'));
});
test('course preferences preserve practice progress and remain backward compatible',()=>{
 const session=advance(makeSession(getSkill('chai','en-IN')),0);
 assert.equal(validSession(session),true);
 assert.equal(validDailyMinutes(240),true);assert.equal(validDailyMinutes(0),false);assert.equal(validDailyMinutes(5.5),false);
 const updated={...session,dailyMinutes:30,voiceMode:'device' as const};
 assert.equal(validSession(updated),true);assert.equal(updated.entries[0].practiced,true);
 assert.equal(validSession({...updated,dailyMinutes:0}),false);assert.equal(validSession({...updated,voiceMode:'unknown'}),false);
});
test('local photo preflight warns about severe lighting or low resolution only',()=>{
 const dark=new Uint8ClampedArray(4*32*32).fill(0);
 const bright=new Uint8ClampedArray(4*32*32).fill(255);
 const mid=new Uint8ClampedArray(4*32*32).fill(120);
 assert.match(photoQualityHint(dark,1024,768)??'',/dark/);
 assert.match(photoQualityHint(bright,1024,768)??'',/bright/);
 assert.match(photoQualityHint(mid,100,100)??'',/small/);
 assert.equal(photoQualityHint(mid,1024,768),undefined);
});
