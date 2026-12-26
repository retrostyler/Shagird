import {getApps,initializeApp,cert} from 'firebase-admin/app';
import {getAuth,type DecodedIdToken} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {cookies} from 'next/headers';
import type {Language,Session} from './types';

export const SESSION_COOKIE='shagird_session';
export const SESSION_SECONDS=14*24*60*60;
export type Account={uid:string;name:string;email:string};
export type Workspace={account:Account;language:Language;sessions:Session[]};
export function accountsConfigured(){return process.env.DEMO_MODE!=='true'&&Boolean(process.env.FIREBASE_API_KEY&&process.env.FIREBASE_PROJECT_ID&&process.env.FIREBASE_CLIENT_EMAIL&&process.env.FIREBASE_PRIVATE_KEY)}
function admin(){
 if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured. You can continue as a guest.',503);
 return getApps()[0]??initializeApp({credential:cert({projectId:process.env.FIREBASE_PROJECT_ID!,clientEmail:process.env.FIREBASE_CLIENT_EMAIL!,privateKey:process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g,'\n')})});
}
export function auth(){return getAuth(admin())}
export function db(){return getFirestore(admin())}
export class AccountError extends Error{constructor(public code:string,message:string,public status=400){super(message)}}
export function fail(e:unknown){const f=e instanceof AccountError?e:new AccountError('AUTH_006','Account service temporarily unavailable. Please retry.',503);return Response.json({ok:false,code:f.code,error:f.message},{status:f.status,headers:{'Cache-Control':'no-store'}})}
export const ok=(data:unknown)=>Response.json({ok:true,data},{headers:{'Cache-Control':'no-store'}});
export function sameOrigin(req:Request){
 // Browser mutations must originate from this site; no cross-origin cookie writes.
 const origin=req.headers.get('origin');
 if(!origin||origin!==new URL(req.url).origin||req.headers.get('sec-fetch-site')==='cross-site')throw new AccountError('AUTH_007','This request was not made from Shagird.',403);
}
export async function accountIdentity():Promise<DecodedIdToken|null>{
 if(!accountsConfigured())return null;
 const token=(await cookies()).get(SESSION_COOKIE)?.value;if(!token)return null;
 try{return await auth().verifySessionCookie(token,true)}catch(e){
  const code=(e as {code?:string})?.code||'';
  if(['auth/session-cookie-expired','auth/session-cookie-revoked','auth/invalid-session-cookie','auth/user-disabled','auth/user-not-found','auth/argument-error'].includes(code))return null;
  throw e;
 }
}
export async function requireIdentity(){const identity=await accountIdentity();if(!identity)throw new AccountError('AUTH_002','Sign in again to access your learning records.',401);return identity}
export function publicAccount(u:DecodedIdToken):Account{return {uid:u.uid,email:u.email||'',name:u.name||u.email?.split('@')[0]||'Learner'}}
export async function issueCookie(idToken:string,remember:boolean){
 const decoded=await auth().verifyIdToken(idToken,true);
 if(Date.now()/1000-decoded.auth_time>300||!decoded.email_verified)throw new AccountError('AUTH_003','Verify your email address before signing in.',401);
 const seconds=remember?SESSION_SECONDS:24*60*60;
 const session=await auth().createSessionCookie(idToken,{expiresIn:seconds*1000});
 (await cookies()).set(SESSION_COOKIE,session,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',...(remember?{maxAge:seconds}:{})});
 return publicAccount(decoded);
}
export async function identityRequest(action:string,payload:Record<string,unknown>){
 if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured.',503);
 const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(process.env.FIREBASE_API_KEY!),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(12000),redirect:'error'});
 const out=await res.json();
 if(!res.ok){const code=String(out?.error?.message||'').split(' : ')[0];if(code==='TOO_MANY_ATTEMPTS_TRY_LATER')throw new AccountError('AUTH_004','Too many attempts. Please try again later.',429);
 if(code==='EMAIL_EXISTS')throw new AccountError('AUTH_005','Could not create an account. Try signing in or resetting your password.',400);
 if(['INVALID_PASSWORD','EMAIL_NOT_FOUND','INVALID_LOGIN_CREDENTIALS','USER_DISABLED','INVALID_EMAIL'].includes(code))throw new AccountError('AUTH_003','Check your email and password, or reset your password.',401);
 throw new AccountError('AUTH_006','Account service temporarily unavailable. Please retry.',503)}
 return out;
}
