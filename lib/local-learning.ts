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
