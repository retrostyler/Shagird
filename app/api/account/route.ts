import {accountsConfigured,accountIdentity,publicAccount,AccountError,auth,ok,fail,sameOrigin,authFailure} from '../../../lib/account';
import {readWorkspace} from '../../../lib/db';
import {BodyError,readJsonObject} from '../../../lib/request-body';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const offline=()=>process.env.DEMO_MODE==='true'||!process.env.SARVAM_API_KEY;
export async function GET(){try{
 const account=await accountIdentity();
 let workspace=null;
 if(account)try{workspace={account,...await readWorkspace(account.uid)}}catch{console.warn('shagird_workspace_read_unavailable')}
 return ok({configured:accountsConfigured(),account,offline:offline(),workspace});
}catch(e){return fail(e)}}
export async function POST(req:Request){
 try{
  sameOrigin(req);
  if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured.',503);
  const data=await readJsonObject(req,16000);
  const a=await auth();
  if(data.action==='logout'){const result=await a.signOut();if(result.error)throw new AccountError('AUTH_006','Could not sign out. Try again.',503);return ok({account:null})}
  if(data.action==='reset-password'){
   const token=typeof data.token==='string'?data.token:'',password=typeof data.password==='string'?data.password:'';
   if(!token||token.length>2048||password.length<8||password.length>128)throw new AccountError('AUTH_008','Enter a valid password and use the original reset link.');
   const r=await a.resetPassword({token,newPassword:password});if(r.error)throw new AccountError('AUTH_009','The reset link is invalid or expired. Request a new link.');return ok({message:'Password updated. Sign in again.'})
  }
  const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new AccountError('AUTH_008','Enter a valid email address.');
  const origin=new URL(req.url).origin;
  if(data.action==='reset'){
   const r=await a.requestPasswordReset({email,redirectTo:origin+'/reset-password'});
   if(r.error?.status===429)throw new AccountError('AUTH_010','Too many account requests. Wait a moment and try again.',429);
   if(r.error&&(r.error.status??500)>=500)throw new AccountError('AUTH_006','Could not request a reset. Try again.',503);
   return ok({message:'If the account exists, a password reset link has been sent.'});
  }
  const password=typeof data.password==='string'?data.password:'';
  if(password.length<8||password.length>128)throw new AccountError('AUTH_008','Use a password of 8–128 characters.');
  if(data.action==='signup'){
   const name=typeof data.name==='string'?data.name.trim().slice(0,60):'';
   if(!name)throw new AccountError('AUTH_008','Enter your name.');
   const r=await a.signUp.email({email,password,name});
   if(r.error)throw authFailure(r.error,true);
   // The managed provider can either create a session or require verification.
   // Do not assume verification is enabled or claim that an email was sent.
   if(r.data?.token&&r.data.user)return ok({account:publicAccount(r.data.user)});
   return ok({message:'Account created. Sign in to continue. If verification is required, follow the instructions sent to your email.'})
  }
  if(data.action==='login'){
   const r=await a.signIn.email({email,password,rememberMe:data.remember===true});
   if(r.error)throw authFailure(r.error);
   if(!r.data?.user)throw new AccountError('AUTH_006','Could not establish a session. Please retry.',503);
   const account=publicAccount(r.data.user);return ok({account});
  }
  throw new AccountError('AUTH_008','Unknown account action.');
 }catch(e){return fail(e instanceof BodyError?new AccountError('AUTH_008','Invalid or oversized account request.',e.kind==='too-large'?413:400):e)}
}
