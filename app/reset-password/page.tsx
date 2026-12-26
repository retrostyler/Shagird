'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,LockKeyhole} from 'lucide-react';
import {accountRequest} from '../../lib/workspace-client';
export default function ResetPassword(){
 const [token,setToken]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[success,setSuccess]=useState(false);
 useEffect(()=>{const t=new URLSearchParams(location.search).get('token')||'';setToken(t);if(!t)setMessage('The reset link is invalid or expired. Request another from Shagird.');else history.replaceState(null,'',location.pathname)},[]);
 async function reset(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const r=await accountRequest<{message:string}>('account',{action:'reset-password',token,password});setSuccess(true);setMessage(r.message);setPassword('')}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
 return <main className="auth-page"><section className="account-dialog reset-card"><div className="account-emblem"><LockKeyhole size={23}/></div><h2>Choose a new password.</h2>{message&&<p role="status" className={success?'form-message':'form-error'}>{message}</p>}{!success&&token&&<form className="account-form" onSubmit={reset}><label>New password<input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} className="primary-action">{busy?'Updating…':'Update password'}<ArrowRight size={17}/></button></form>}<a className="quiet-button" href="/">Return to Shagird <ArrowRight size={16}/></a></section></main>
}
