import {accountsConfigured,accountIdentity,publicAccount,AccountError,auth,ok,fail,sameOrigin} from '../../../lib/account';
import {readWorkspace} from '../../../lib/db';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
const offline=()=>process.env.DEMO_MODE==='true'||!process.env.SARVAM_API_KEY;
export async function GET(){try{
 const account=await accountIdentity();
 return ok({configured:accountsConfigured(),account,offline:offline(),workspace:account?{account,...await readWorkspace(account.uid)}:null});
}catch(e){return fail(e)}}
export async function POST(req:Request){
 try{
  sameOrigin(req);
  if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured.',503);
  const data=await req.json(),a=await auth();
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
   if(r.error&&r.error.status>=500)throw new AccountError('AUTH_006','Could not request a reset. Try again.',503);
   return ok({message:'If the account exists, a password reset link has been sent.'});
  }
  const password=typeof data.password==='string'?data.password:'';
  if(password.length<8||password.length>128)throw new AccountError('AUTH_008','Use a password of 8–128 characters.');
  if(data.action==='signup'){
   const name=typeof data.name==='string'?data.name.trim().slice(0,60):'';
   if(!name)throw new AccountError('AUTH_008','Enter your name.');
   const r=await a.signUp.email({email,password,name,callbackURL:origin+'/'});
   if(r.error)throw new AccountError('AUTH_005','Could not create an account. Try signing in or resetting your password.');
   return ok({message:'Check your email to verify your account, then sign in.'})
  }
  if(data.action==='login'){
   const r=await a.signIn.email({email,password,rememberMe:data.remember===true});
   if(r.error||!r.data?.user)throw new AccountError('AUTH_003','Check your email and password. Verify your email first, or reset your password.',401);
   if(!r.data.user.emailVerified){await a.signOut();return ok({message:'Verify your email address before signing in.'})}
   const account=publicAccount(r.data.user);return ok({account});
  }
  throw new AccountError('AUTH_008','Unknown account action.');
 }catch(e){return fail(e)}
}
