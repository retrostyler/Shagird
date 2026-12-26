import {getSkill,seedSource} from './skills';
import type {Language,Skill,SkillId,Step,Feedback,Reflection} from './types';
const localeVoice: Record<Language,string>={'en-IN':'en','hi-IN':'hi','bn-IN':'bn','mr-IN':'mr','te-IN':'te','ta-IN':'ta','gu-IN':'gu','kn-IN':'kn','ml-IN':'ml','pa-IN':'pa','od-IN':'or'};
let queue:Promise<unknown>=Promise.resolve();
// Local speech synthesis: no outbound request, and explicitly not Bulbul.
export async function offlineSpeak(text:string,lang:Language){
 const result=queue.then(async()=>{
   const {default:create}=await import('espeak-ng');
   const module=await create({arguments:['-v',localeVoice[lang],'-s','145','-w','shagird.wav',text],print:()=>{},printErr:()=>{}});
   const audio=Buffer.from(module.FS.readFile('shagird.wav')).toString('base64');
   return audio;
 });
 queue=result.catch(()=>{});
 return {audio:await result,mime:'audio/wav'};
}
export function demoCurriculum(id:SkillId,language:Language){return getSkill(id,language);}
export function demoCoach(step:Step){return {answer:step.exampleReply};}
export function demoTranscript(step:Step){return {text:step.question,sample:true};}
export function demoPhoto(step:Step,lang:Language):Feedback{return {status:'unverified',observation:seedSource(lang).cachedLabel,feedback:step.exampleFeedback,cached:true};}
export function demoReflection(skill:Skill):Reflection{return {feedback:skill.reflectionExample,nextPractice:seedSource(skill.language).next,cached:true};}
