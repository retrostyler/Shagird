import {createSarvam,MODELS} from '../lib/sarvam';
import {getSkill} from '../lib/skills';
import {randomUUID} from 'node:crypto';
import {classify} from '../lib/errors';

if(!process.env.SARVAM_API_KEY){
 console.error('SARVAM_API_KEY is not configured. Set it privately before running this live smoke check.');
 process.exit(1);
}
const adapter=createSarvam({maxCalls:24}),scope=randomUUID(),skill=getSkill('paper','en-IN');
const results:{model:string;status:string;ms:number;code?:string}[]=[];
async function verify<T>(model:string,run:()=>Promise<T>):Promise<T|undefined>{
 const started=Date.now();
 try{const value=await run();results.push({model,status:'passed',ms:Date.now()-started});return value}
 catch(e){results.push({model,status:'failed',ms:Date.now()-started,code:classify(e).code});return undefined}
}
await verify(MODELS.chat+' mentor',()=>adapter.coach(skill.steps[0],'Why align the corners?','en-IN','',scope));
await verify(MODELS.chat+' reflection',()=>adapter.reflect(skill,'I will align the corners before pressing the fold.',scope));
await verify(MODELS.chat,()=>adapter.curriculum('Fold a paper boat','en-IN',{},scope));
const speech=await verify(MODELS.voice,()=>adapter.speak('Fold the paper in half.','en-IN'));
if(speech)await verify(MODELS.speech,()=>adapter.transcribe(new File([Buffer.from(speech.audio,'base64')],'check.mp3',{type:speech.mime}),'en-IN'));
else results.push({model:MODELS.speech,status:'blocked by TTS',ms:0});
await verify(MODELS.vision+' + '+MODELS.chat,()=>adapter.vision(new File([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAKAAAACgCAIAAAAErfB6AAABm0lEQVR4nO3cwQkDMRAEwdOh/FNeR+DnYtxUJTCCZr86M/PQ9f76AewSOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHjBI4TOE7gOIHj7vrCOesT/2v/J1gXHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxd31hZn2C71xwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxAscJHCdwnMBxH3JMCD8ZTvh2AAAAAElFTkSuQmCC","base64")],'synthetic-test.png',{type:'image/png'}),{...skill.steps[0],title:'Identify a red rectangle',criterion:'A solid red rectangle on a white background is visible.'},'en-IN',scope));
await verify(MODELS.translate,()=>adapter.translate('Fold the paper in half.','hi-IN'));
console.table(results);
if(results.some(r=>r.status!=='passed'))process.exitCode=1;
