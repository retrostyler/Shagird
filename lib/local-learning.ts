import type {Language,Skill,Step} from './types';
export type VoiceMode='device'|'cloud';
export type QuickHelp='instruction'|'criterion'|'materials';
/** Use only voices explicitly reported as local; never silently select remote OS speech. */
export function chooseLocalVoice<T extends {lang:string;localService:boolean}>(voices:readonly T[],language:Language):T|undefined{
 const wanted=language.toLowerCase(),base=wanted.split('-')[0];
 const local=voices.filter(v=>v.localService===true);
 return local.find(v=>v.lang.toLowerCase().replaceAll('_','-')===wanted)??local.find(v=>v.lang.toLowerCase().split(/[-_]/)[0]===base);
}
/** Re-show existing course content, not fabricated or inferred answers. */
export function quickHelp(kind:QuickHelp,skill:Skill,step:Step):string{
 if(kind==='instruction')return step.instruction;
 if(kind==='criterion')return step.criterion;
 return skill.materials.length?skill.materials.join('\n'):'—';
}
export function validDailyMinutes(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=5&&value<=240}

/** Low-resolution local preflight: warn only, never claim visual correctness. */
export function photoQualityHint(rgba:ArrayLike<number>,width:number,height:number):string|undefined{
 if(Math.min(width,height)<160)return 'This image is very small. A larger photo may give better feedback.';
 let count=0,total=0,dark=0,bright=0;
 for(let i=0;i+3<rgba.length;i+=4){const y=0.2126*rgba[i]+0.7152*rgba[i+1]+0.0722*rgba[i+2];total+=y;count++;if(y<24)dark++;if(y>244)bright++;}
 if(!count)return;
 if(dark/count>.85&&total/count<38)return 'This photo looks very dark. Try better lighting before uploading.';
 if(bright/count>.85&&total/count>235)return 'This photo looks very bright. Check that the details are visible.';
}

/** Reject mislabeled translations, including provider output that remains in the source script.
 * Technical terms and proper names may remain in English; instructional prose must use the target script.
 * This is a script sanity check, not a substitute for linguistic review. */
const languageScripts:Record<Language,RegExp>={
 'en-IN':/\p{Script=Latin}/u,'hi-IN':/\p{Script=Devanagari}/u,'mr-IN':/\p{Script=Devanagari}/u,
 'bn-IN':/\p{Script=Bengali}/u,'te-IN':/\p{Script=Telugu}/u,'ta-IN':/\p{Script=Tamil}/u,
 'gu-IN':/\p{Script=Gujarati}/u,'kn-IN':/\p{Script=Kannada}/u,'ml-IN':/\p{Script=Malayalam}/u,
 'pa-IN':/\p{Script=Gurmukhi}/u,'od-IN':/\p{Script=Oriya}/u,
};
export function courseUsesLanguage(skill:Skill,language:Language):boolean{
 if(skill.language!==language)return false;
 const script=languageScripts[language];
 const fields=[skill.description,skill.reflection,...skill.steps.flatMap(s=>[s.instruction,s.criterion,s.question])];
 return fields.every(value=>{
  const letters=Array.from(value).filter(c=>/\p{L}/u.test(c));
  return letters.length<5||letters.filter(c=>script.test(c)).length>=Math.ceil(letters.length*.35);
 });
}
export function courseTranslationMatches(source:Skill,translated:Skill,language:Language):boolean{
 if(source.id!==translated.id||source.steps.length!==translated.steps.length||source.materials.length!==translated.materials.length||!courseUsesLanguage(translated,language))return false;
 return source.language===language||source.steps.some((s,i)=>s.instruction.trim()!==translated.steps[i].instruction.trim());
}
