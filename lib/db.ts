import {neon,type NeonQueryFunctionInTransaction,type NeonQueryPromise} from '@neondatabase/serverless';
import {getWorkspace} from './learning';
import {languages,type Language,type Session} from './types';
export function neonConfigured(){return process.env.DEMO_MODE!=='true'&&Boolean(process.env.DATABASE_URL)}
function database(timeout=7000){
 if(!neonConfigured())throw Error('Neon database is not configured.');
 return neon(process.env.DATABASE_URL!,{fetchOptions:{signal:AbortSignal.timeout(timeout)}});
}
// Query functions are built only from the authenticated server-side ID. The transaction
// prevents the identity leaking between pooled connections; app predicates also enforce it.
async function userQueries(uid:string,build:(q:NeonQueryFunctionInTransaction<false,false>)=>NeonQueryPromise<false,false>[],timeout=7000){
 if(!uid||uid.length>256)throw Error('Invalid account identifier.');
 const sql=database(timeout);
 const results=await sql.transaction(q=>[q`SELECT set_config('app.shagird_uid', ${uid}, true)`,...build(q)]);
 return results.slice(1);
}
export async function readWorkspace(uid:string){
 const [profile,records]=await userQueries(uid,q=>[
  q`SELECT language FROM shagird_profiles WHERE user_id=${uid}`,
  q`SELECT session FROM shagird_records WHERE user_id=${uid} ORDER BY updated_at DESC LIMIT 100`
 ]);
 const language=profile[0]?.language;
 return {language:typeof language==='string'&&Object.hasOwn(languages,language)?language as Language:'hi-IN' as const,sessions:getWorkspace(records.map(r=>r.session))};
}
export async function saveLanguage(uid:string,language:Language){await userQueries(uid,q=>[q`INSERT INTO shagird_profiles(user_id,language) VALUES(${uid},${language}) ON CONFLICT(user_id) DO UPDATE SET language=EXCLUDED.language,updated_at=now()`])}
export async function saveRecord(uid:string,session:Session){await userQueries(uid,q=>[q`INSERT INTO shagird_records(user_id,id,session) VALUES(${uid},${session.id}::uuid,${JSON.stringify(session)}::jsonb) ON CONFLICT(user_id,id) DO UPDATE SET session=EXCLUDED.session,updated_at=now()`])}
export async function removeRecord(uid:string,id:string){await userQueries(uid,q=>[q`DELETE FROM shagird_records WHERE user_id=${uid} AND id=${id}::uuid`])}
export async function getCachedResponse<T>(uid:string,key:string):Promise<T|undefined>{
 const [rows]=await userQueries(uid,q=>[q`SELECT response FROM shagird_ai_cache WHERE user_id=${uid} AND cache_key=${key} AND expires_at>now()`],1500);
 return rows[0]?.response as T|undefined;
}
export async function putCachedResponse(uid:string,key:string,response:unknown){
 const value=JSON.stringify(response);if(Buffer.byteLength(value)>60000)return;
 await userQueries(uid,q=>[
  q`DELETE FROM shagird_ai_cache WHERE user_id=${uid} AND expires_at<=now()`,
  q`INSERT INTO shagird_ai_cache(user_id,cache_key,response,expires_at) VALUES(${uid},${key},${value}::jsonb,now()+interval '24 hours') ON CONFLICT(user_id,cache_key) DO UPDATE SET response=EXCLUDED.response,expires_at=EXCLUDED.expires_at`,
  q`DELETE FROM shagird_ai_cache WHERE user_id=${uid} AND cache_key IN (SELECT cache_key FROM shagird_ai_cache WHERE user_id=${uid} ORDER BY expires_at DESC OFFSET 100)`
 ]);
}
