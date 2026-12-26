import {cookies} from 'next/headers';
import {accountsConfigured,accountIdentity,publicAccount,identityRequest,issueCookie,SESSION_COOKIE,AccountError,auth,ok,fail,sameOrigin} from '../../../lib/account';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
export async function GET(){try{const identity=await accountIdentity();return ok({configured:accountsConfigured(),account:identity?publicAccount(identity):null})}catch(e){return fail(e)}}
export async function POST(req:Request){
 try{
  sameOrigin(req);
  const data=await req.json();
  if(data.action==='logout'){(await cookies()).delete(SESSION_COOKIE);return ok({account:null})}
  const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new AccountError('AUTH_008','Enter a valid email address.');
  if(data.action==='reset'){try{await identityRequest('sendOobCode',{requestType:'PASSWORD_RESET',email})}catch(e){if(e instanceof AccountError&&e.code==='AUTH_003'){}else throw e}return ok({message:'If the account exists, a password reset link has been sent.'})}
  const password=typeof data.password==='string'?data.password:'';
  if(password.length<8||password.length>128)throw new AccountError('AUTH_008','Use a password of 8–128 characters.');
  if(data.action==='signup'){
   const name=typeof data.name==='string'?data.name.trim().slice(0,60):'';
   if(!name)throw new AccountError('AUTH_008','Enter your name.');
   const out=await identityRequest('signUp',{email,password,returnSecureToken:true});
   await auth().updateUser(out.localId,{displayName:name});
   await identityRequest('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:out.idToken});
   return ok({message:'Check your email to verify your account, then sign in.'})
  }
  if(data.action==='login'){
   const out=await identityRequest('signInWithPassword',{email,password,returnSecureToken:true});
   const user=await auth().verifyIdToken(out.idToken);
   if(!user.email_verified){await identityRequest('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:out.idToken});return ok({message:'Verify your email first. A new verification link has been sent.'})}
   const account=await issueCookie(out.idToken,data.remember===true);return ok({account});
  }
  throw new AccountError('AUTH_008','Unknown account action.');
 }catch(e){return fail(e)}
}
