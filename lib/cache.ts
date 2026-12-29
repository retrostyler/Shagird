import { createHash } from 'node:crypto';

export const PROMPT_VERSION = 'shagird-v8.1';
export function validScope(value:unknown):string|undefined {
 return typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)?value:undefined;
}
export function canonicalInput(value:unknown):unknown {
 if(Array.isArray(value))return value.map(canonicalInput);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>[k,canonicalInput(v)]));
 return value;
}
export function promptKey(scope:string, operation:string, input:unknown):string {
 return createHash('sha256').update(JSON.stringify([operation==='translate-skill'?'shagird-translation-v2':PROMPT_VERSION,scope,operation,canonicalInput(input)])).digest('hex');
}
type Entry={value:unknown;expires:number;bytes:number};
/** Warm-process cache. No persistence; exact request only, bounded memory and lifetime. */
export function createPrivateCache({ttlMs=10*60_000,maxEntries=96,maxBytes=12*1024*1024,now=Date.now}={}){
 const cache=new Map<string,Entry>(),pending=new Map<string,Promise<unknown>>();
 let bytes=0,hits=0,misses=0,coalesced=0;
 function remove(key:string){const entry=cache.get(key);if(entry)bytes-=entry.bytes;cache.delete(key);}
 async function get<T>(key:string|undefined,load:()=>Promise<T>):Promise<{data:T;hit:boolean}>{
  if(!key||maxEntries<=0||maxBytes<=0||ttlMs<=0)return {data:await load(),hit:false};
  for(const [id,e] of cache)if(e.expires<=now())remove(id);
  const saved=cache.get(key);
  if(saved){cache.delete(key);cache.set(key,saved);hits++;return {data:structuredClone(saved.value) as T,hit:true};}
  const existing=pending.get(key);
  if(existing){coalesced++;return {data:structuredClone(await existing) as T,hit:true};}
  misses++;
  if(pending.size>=maxEntries)return {data:await load(),hit:false};
  const request=Promise.resolve().then(load);
  pending.set(key,request);
  try{
   const value=await request;
   const size=Buffer.byteLength(JSON.stringify(value)??'');
   if(size<=maxBytes){
    while(cache.size>=maxEntries||bytes+size>maxBytes){const oldest=cache.keys().next().value;if(oldest===undefined)break;remove(oldest);}
    cache.set(key,{value:structuredClone(value),expires:now()+ttlMs,bytes:size});bytes+=size;
   }
   return {data:value,hit:false};
  }finally{pending.delete(key);}
 }
 return {get,stats:()=>({entries:cache.size,bytes,hits,misses,coalesced,pending:pending.size})};
}

/** Cache only successful exact responses. A persistent-cache outage must not block learning. */
export async function getTiered<T>(warm:ReturnType<typeof createPrivateCache>,key:string|undefined,load:()=>Promise<T>,persistent?:{read:()=>Promise<T|undefined>;write:(value:T)=>void}){
 const item=await warm.get(key,async()=>{
  if(persistent){try{const data=await persistent.read();if(data!==undefined)return {data,persisted:true}}catch{/* cache is optional */}}
  const data=await load();if(persistent){try{persistent.write(data)}catch{/* cache is optional */}}
  return {data,persisted:false};
 });
 return {data:item.data.data,hit:item.hit||item.data.persisted};
}

