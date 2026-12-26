import {db,requireIdentity,publicAccount,AccountError,ok,fail,sameOrigin} from '../../../lib/account';
import {getWorkspace} from '../../../lib/learning';
import {languages,type Language} from '../../../lib/types';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x);
export async function GET(){
 try{
  const u=await requireIdentity(),root=db().collection('shagird_users').doc(u.uid);
  const [profile,records]=await Promise.all([root.get(),root.collection('sessions').orderBy('updatedAt','desc').limit(100).get()]);
  const l=profile.data()?.language;
  return ok({account:publicAccount(u),language:typeof l==='string'&&Object.hasOwn(languages,l)?l:'hi-IN',sessions:getWorkspace(records.docs.map(x=>x.data().session))});
 }catch(e){return fail(e)}
}
export async function POST(req:Request){
 try{
  sameOrigin(req);const u=await requireIdentity(),root=db().collection('shagird_users').doc(u.uid),d=await req.json();
  if(d.action==='language'){
   if(typeof d.language!=='string'||!Object.hasOwn(languages,d.language))throw new AccountError('REC_001','Invalid teaching language.');
   await root.set({language:d.language as Language},{merge:true});return ok({});
  }
  if(d.action==='remove'&&validId(d.id)){await root.collection('sessions').doc(d.id).delete();return ok({})}
  if(d.action==='save'){
   const session=getWorkspace([d.session])[0];
   if(!session||!validId(session.id)||JSON.stringify(session).length>180000||!session.skill.title||session.skill.steps.length>7||!Object.hasOwn(languages,session.skill.language))throw new AccountError('REC_001','Invalid or oversized learning record.');
   await root.collection('sessions').doc(session.id).set({session,updatedAt:Date.now()});return ok({});
  }
  throw new AccountError('REC_001','Invalid learning record action.');
 }catch(e){return fail(e)}
}
