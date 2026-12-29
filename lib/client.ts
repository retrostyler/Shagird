import {photoQualityHint} from './local-learning';
import {readLocal,writeLocal,clearLocal} from './browser-cache';
import type {ApiResult} from './types';
let workspaceScope:string|undefined;let persistentGuest=false;
type Success=Extract<ApiResult<unknown>,{ok:true}>;
const voiceCache=new Map<string,{value:Success;size:number;expires:number}>(),voicePending=new Map<string,Promise<Success>>();
let voiceBytes=0,cacheGeneration=0;
export function resetClientCache(guest=false){persistentGuest=guest;workspaceScope=undefined;voiceCache.clear();voicePending.clear();voiceBytes=0;cacheGeneration++;}

export async function clearBrowserCache(){resetClientCache(persistentGuest);try{sessionStorage.removeItem('shagird-cache-scope-v6')}catch{}await clearLocal()}
function requestScope(){if(workspaceScope)return workspaceScope;if(persistentGuest){try{const saved=sessionStorage.getItem('shagird-cache-scope-v6');if(saved&&/^[a-f0-9-]{36}$/i.test(saved))return workspaceScope=saved;workspaceScope=crypto.randomUUID();sessionStorage.setItem('shagird-cache-scope-v6',workspaceScope);return workspaceScope}catch{}}return workspaceScope=crypto.randomUUID();}
async function request<T>(path:string,data:unknown,scope?:string):Promise<Extract<ApiResult<T>,{ok:true}>>{
 const form=data instanceof FormData; let r:Response;
 try{r=await fetch('/api/'+path,{method:'POST',headers:{'x-shagird-session':scope||requestScope(),...(form?{}:{'Content-Type':'application/json'})},body:form?data:JSON.stringify(data),signal:AbortSignal.timeout(60000)});}catch{throw Error('Connection interrupted. Try again. [SYS_001]');}
 let result:ApiResult<T>;try{result=await r.json() as ApiResult<T>;}catch{throw Error('The service did not respond. Try again. [SYS_002]');}
 if(!result.ok)throw Error(result.error+(result.code?' ['+result.code+']':''));
 if(!r.ok||!result.data)throw Error('The service did not respond. Try again. [SYS_002]');
 return result;
}
export async function api<T>(path:string,data:unknown,scope?:string):Promise<Extract<ApiResult<T>,{ok:true}>>{
 if(!['speak','curriculum','translate-skill'].includes(path))return request<T>(path,data,scope);
 if(path!=='speak'){
  const k=JSON.stringify([path==='translate-skill'?'v9':'v8',path,data]),generation=cacheGeneration;
  if(persistentGuest){const hit=await readLocal<Extract<ApiResult<T>,{ok:true}>>(k);if(hit&&generation===cacheGeneration)return {...hit,cacheHit:true}}
  const result=await request<T>(path,data,scope);
  if(persistentGuest&&generation===cacheGeneration)void writeLocal(k,result);
  return result;
 }
 const key=JSON.stringify([scope||requestScope(),data]),now=Date.now(),generation=cacheGeneration;
 for(const [k,v] of voiceCache)if(v.expires<=now){voiceCache.delete(k);voiceBytes-=v.size}
 const hit=voiceCache.get(key);
 if(hit)return {...hit.value,cacheHit:true} as Extract<ApiResult<T>,{ok:true}>;
 const pending=voicePending.get(key);
 if(pending)return {...await pending,cacheHit:true} as Extract<ApiResult<T>,{ok:true}>;
 const promise=(async()=>{const durableKey=JSON.stringify(['v8',path,data]);if(persistentGuest){const cached=await readLocal<Success>(durableKey);if(cached&&generation===cacheGeneration)return {...cached,cacheHit:true}}const result=await request<unknown>(path,data,scope);if(persistentGuest&&!result.cached&&generation===cacheGeneration)void writeLocal(durableKey,result);return result})();voicePending.set(key,promise);
 try{const value=await promise,size=JSON.stringify(value).length;
  // Only successful live voice: transient offline fallbacks must be retryable.
  if(!value.cached&&generation===cacheGeneration&&size<3_000_000){while(voiceBytes+size>6_000_000||voiceCache.size>=12){const oldest=voiceCache.keys().next().value;if(!oldest)break;voiceBytes-=voiceCache.get(oldest)!.size;voiceCache.delete(oldest)}voiceCache.set(key,{value,size,expires:now+600_000});voiceBytes+=size}
  return value as Extract<ApiResult<T>,{ok:true}>;
 }finally{if(voicePending.get(key)===promise)voicePending.delete(key)}
}
export async function compressPhoto(file:File,onHint?:(hint:string|undefined)=>void):Promise<File>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choose a JPEG, PNG or WebP photo under 20 MB.');
 const bitmap=await createImageBitmap(file);const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw Error('Image compression is unavailable.');}
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 if(onHint){try{const sample=document.createElement('canvas');sample.width=32;sample.height=32;const sampleCtx=sample.getContext('2d',{willReadFrequently:true});if(sampleCtx){sampleCtx.drawImage(canvas,0,0,32,32);onHint(photoQualityHint(sampleCtx.getImageData(0,0,32,32).data,canvas.width,canvas.height))}}catch{/* preflight is optional */}}
 const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',.8));if(!blob||blob.size>3*1024*1024)throw Error('Try a smaller photo.');return new File([blob],'practice.jpg',{type:'image/jpeg'});
}

