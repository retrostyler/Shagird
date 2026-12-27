import type {Language,Session} from './types';
import {neonConfigured} from './db';
export type Account={uid:string;name:string;email:string};
export type Workspace={account:Account;language:Language;sessions:Session[]};
export function accountsConfigured(){return neonConfigured()&&Boolean(process.env.NEON_AUTH_BASE_URL&&(process.env.NEON_AUTH_COOKIE_SECRET?.length||0)>=32)}
export class AccountError extends Error{constructor(public code:string,message:string,public status=400){super(message)}}
export function fail(e:unknown){const f=e instanceof AccountError?e:new AccountError('AUTH_006','Account service temporarily unavailable. Please retry.',503);return Response.json({ok:false,code:f.code,error:f.message},{status:f.status,headers:{'Cache-Control':'no-store'}})}
export const ok=(data:unknown)=>Response.json({ok:true,data},{headers:{'Cache-Control':'no-store'}});
export function sameOrigin(req:Request){
 const origin=req.headers.get('origin');
 if(!origin||origin!==new URL(req.url).origin||req.headers.get('sec-fetch-site')==='cross-site')throw new AccountError('AUTH_007','This request was not made from Shagird.',403);
}
let authInstance:ReturnType<typeof import('@neon/auth/next/server').createNeonAuth>|undefined;
export async function auth(){
 if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured. Continue as a guest.',503);
 const {createNeonAuth}=await import('@neon/auth/next/server');
 return authInstance??=createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL!,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET!,sessionDataTtl:60,sameSite:'lax'}});
}
export function publicAccount(u:{id:string;email:string;name:string}):Account{return {uid:u.id,email:u.email,name:u.name||u.email.split('@')[0]||'Learner'}}
export async function accountIdentity():Promise<Account|null>{
 if(!accountsConfigured())return null;
 const {data,error}=await (await auth()).getSession();
 if(error){if(error.status===401||error.status===403)return null;throw new AccountError('AUTH_006','Could not verify your session. Please retry.',503)}
 // Managed Neon Auth enforces its own email verification policy. A valid server
 // session identifies the account by immutable user ID, never by verified email.
 if(!data?.user)return null;
 return publicAccount(data.user);
}
export async function requireIdentity(){const identity=await accountIdentity();if(!identity)throw new AccountError('AUTH_002','Sign in again to access your learning records.',401);return identity}

/** Translate only known upstream statuses/codes; never expose arbitrary provider messages. */
export function authFailure(error:{status?:number;code?:string}|null|undefined,signup=false):AccountError{
 const status=error?.status,code=error?.code;
 if(status===429)return new AccountError('AUTH_010','Too many account requests. Wait a moment and try again.',429);
 if(code==='EMAIL_NOT_VERIFIED')return new AccountError('AUTH_011','Verify your email using the link or code sent to you, then sign in.',403);
 if(code==='INVALID_ORIGIN'||code==='INVALID_CALLBACK_URL'||code==='INVALID_REDIRECT_URL')return new AccountError('AUTH_012','The account service has a domain configuration issue. Please contact support.',503);
 if(status===undefined||status>=500)return new AccountError('AUTH_006','Account service temporarily unavailable. Please retry.',503);
 return signup?new AccountError('AUTH_005','Could not create an account. Check your details, or try signing in or resetting your password.',400):new AccountError('AUTH_003','Check your email and password, or reset your password.',401);
}
