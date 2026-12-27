'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Account,Workspace} from './account';
import {resetClientCache} from './client';
import {getWorkspace,STORAGE_KEY} from './learning';
import {languages,type Language,type Session} from './types';
export async function accountRequest<T>(path:string,body?:unknown,timeout=25000):Promise<T>{
 const r=await fetch('/api/'+path,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(timeout)});
 let x;try{x=await r.json()}catch{throw Error('Account service unavailable. Please retry.')}if(!r.ok||!x.ok)throw Error(x.error||'Account service unavailable.');return x.data;
}
export function useWorkspace(){
 const [account,setAccount]=useState<Account|null>(null),[configured,setConfigured]=useState(false),[ready,setReady]=useState(false),[offline,setOffline]=useState(true),[sessions,setSessions]=useState<Session[]>([]),[language,setLanguageState]=useState<Language>('hi-IN'),[sync,setSync]=useState<'local'|'saved'|'saving'|'error'>('local'),[problem,setProblem]=useState('');
 const current=useRef<Session[]>([]),currentLang=useRef<Language>('hi-IN'),uid=useRef<string|null>(null),dirty=useRef(new Map<string,unknown>()),running=useRef<Promise<boolean>|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function guest(){
  let list:Session[]=[];let l:Language='hi-IN';
  try{list=getWorkspace(JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'));const v=localStorage.getItem('shagird-language');if(v&&Object.hasOwn(languages,v))l=v as Language}catch{}
  resetClientCache(true);uid.current=null;setAccount(null);current.current=list;setSessions(list);currentLang.current=l;setLanguageState(l);setSync('local');
 }
 const flush=useCallback(async():Promise<boolean>=>{
  if(running.current)return running.current;
  if(!uid.current||!dirty.current.size)return true;
  setSync('saving');
  const job=(async()=>{try{
   while(dirty.current.size){const [key,body]=dirty.current.entries().next().value!;await accountRequest('workspace',body);if(dirty.current.get(key)===body)dirty.current.delete(key)}
   setSync('saved');setProblem('');return true;
  }catch(e){setSync('error');setProblem((e as Error).message);return false}})();
  running.current=job;try{return await job}finally{running.current=null}
 },[]);
 function schedule(key:string,body:unknown){dirty.current.set(key,body);setSync('saving');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void flush(),350)}
 async function loadAccount(a:Account,loaded?:Workspace){
  const w=loaded||await accountRequest<Workspace>('workspace');if(w.account.uid!==a.uid)throw Error('Account changed. Please sign in again.');
  resetClientCache();uid.current=a.uid;setAccount(w.account);current.current=w.sessions;setSessions(w.sessions);currentLang.current=w.language;setLanguageState(w.language);setSync('saved');setProblem('');
 }
 useEffect(()=>{let dispose=false;(async()=>{try{const a=await accountRequest<{account:Account|null;configured:boolean;offline:boolean;workspace?:Workspace}>('account',undefined,8000);if(dispose)return;setConfigured(a.configured);setOffline(a.offline!==false);if(a.account)await loadAccount(a.account,a.workspace);else guest()}catch(e){if(!dispose){guest();setProblem((e as Error).message);try{const r=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(5000)});const status=await r.json();if(!dispose&&status.ok)setOffline(Boolean(status.data.demo))}catch{}}}finally{if(!dispose)setReady(true)}})();return()=>{dispose=true;if(timer.current)clearTimeout(timer.current)}},[]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(dirty.current.size){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[]);
 function storeGuest(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(current.current));localStorage.setItem('shagird-language',currentLang.current)}catch{setProblem('Local storage unavailable; progress is in memory only.')}}
 function change(fn:(old:Session[])=>Session[]){
  const before=current.current,after=fn(before);current.current=after;setSessions(after);
  if(uid.current){const old=new Map(before.map(s=>[s.id,s]));for(const s of after)if(old.get(s.id)!==s)schedule(s.id,{action:'save',session:s});for(const s of before)if(!after.some(x=>x.id===s.id))schedule(s.id,{action:'remove',id:s.id})}else storeGuest();
 }
 function setLanguage(l:Language){currentLang.current=l;setLanguageState(l);if(uid.current)schedule('language',{action:'language',language:l});else storeGuest()}
 async function login(a:Account){await loadAccount(a)}
 async function logout(){if(!await flush())throw Error('Your changes are not saved. Retry sync before signing out.');await accountRequest('account',{action:'logout'});guest()}
 return {account,configured,ready,offline,setOffline,sessions,language,setLanguage,change,sync,problem,flush,login,logout};
}

