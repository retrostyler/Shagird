import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { createSarvam } from '../lib/sarvam';
import { getSkill,seedIds } from '../lib/skills';
import { languages,type Language,type Skill,type SkillId } from '../lib/types';

const file='lib/mayura.generated.json';
const args=process.argv.slice(2);
const choice=(key:string)=>args.find(a=>a.startsWith('--'+key+'='))?.split('=')[1];
const onlyLang=choice('language'),onlySkill=choice('skill');
if(!process.env.SARVAM_API_KEY)throw Error('Set SARVAM_API_KEY in your private environment; never commit it.');
if(onlyLang&&(!(onlyLang in languages)||onlyLang==='en-IN'))throw Error('Choose a supported Indian language code.');
if(onlySkill&&!seedIds.includes(onlySkill as SkillId))throw Error('Choose chai, paper or sphere.');
const output=JSON.parse(readFileSync(file,'utf8')) as Record<string,Skill>;
const adapter=createSarvam({maxCalls:Number(process.env.MAX_API_CALLS)||2500});
const selected=(Object.keys(languages) as Language[]).filter(l=>l!=='en-IN'&&(!onlyLang||l===onlyLang));
async function main(){
 for(const language of selected){
  const cache=new Map<string,string>();
  async function tr(s:string){const cached=cache.get(s);if(cached)return cached;const translated=await adapter.translate(s,language);cache.set(s,translated);return translated;}
  for(const id of seedIds.filter(x=>!onlySkill||x===onlySkill)){
   const key=id+':'+language;if(output[key]&&!args.includes('--force'))continue;
   const original=getSkill(id,'en-IN');
   const title=await tr(original.title),description=await tr(original.description);
   const materials=[];for(const item of original.materials)materials.push(await tr(item));
   const steps=[];for(const step of original.steps)steps.push({title:await tr(step.title),instruction:await tr(step.instruction),criterion:await tr(step.criterion),question:await tr(step.question),exampleReply:await tr(step.exampleReply),exampleFeedback:await tr(step.exampleFeedback)});
   output[key]={...original,language,provenance:'mayura',title,description,materials,steps,reflection:await tr(original.reflection),reflectionExample:await tr(original.reflectionExample)};
   writeFileSync(file+'.tmp',JSON.stringify(output,null,2)+'\n');renameSync(file+'.tmp',file);
   console.log('Saved Mayura translation:',key);
  }
 }
 console.log('Completed',Object.keys(output).length,'translated skill-language pairs. Review the translations before committing.');
}
main().catch(e=>{console.error(e instanceof Error?e.message:'Seed generation failed');process.exitCode=1;});
