import {requireIdentity,AccountError,ok,fail,sameOrigin} from '../../../lib/account';
import {readWorkspace,saveLanguage,saveRecord,removeRecord} from '../../../lib/db';
import {getWorkspace} from '../../../lib/learning';
import {BodyError,readJsonObject} from '../../../lib/request-body';
import {languages,type Language} from '../../../lib/types';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
export async function GET(){try{const account=await requireIdentity();return ok({account,...await readWorkspace(account.uid)})}catch(e){return fail(e)}}
export async function POST(req:Request){
 try{
  sameOrigin(req);const u=await requireIdentity(),d=await readJsonObject(req,800000);
  if(d.action==='language'){
   if(typeof d.language!=='string'||!Object.hasOwn(languages,d.language))throw new AccountError('REC_001','Invalid teaching language.');
   await saveLanguage(u.uid,d.language as Language);return ok({});
  }
  if(d.action==='remove'&&validId(d.id)){await removeRecord(u.uid,d.id);return ok({})}
  if(d.action==='save'){
   const session=getWorkspace([d.session])[0];
   if(!session||!validId(session.id)||JSON.stringify(session).length>180000||!session.skill.title||session.skill.steps.length>7||!Object.hasOwn(languages,session.skill.language))throw new AccountError('REC_001','Invalid or oversized learning record.');
   await saveRecord(u.uid,session);return ok({});
  }
  throw new AccountError('REC_001','Invalid learning record action.');
 }catch(e){return fail(e instanceof BodyError?new AccountError('REC_001','Invalid or oversized learning record.',e.kind==='too-large'?413:400):e)}
}
