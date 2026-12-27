'use client';
import {useRef,useState} from 'react';
import {api} from '../lib/client';
import {Button} from './ui/button';
import type {Language,Step} from '../lib/types';
type Status='addresses'|'review'|'uncertain';
export default function UnderstandingCheck({step,language,scope,offline,disabled,onBusy}:{step:Step;language:Language;scope:string;offline:boolean;disabled:boolean;onBusy:(busy:boolean)=>void}){
 const [answer,setAnswer]=useState(''),[result,setResult]=useState<Status|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[submitted,setSubmitted]=useState('');const pending=useRef(false);
 async function check(){if(pending.current||offline||disabled||!answer.trim()||answer.trim()===submitted)return;pending.current=true;setBusy(true);onBusy(true);setError('');setResult(null);try{const r=await api<{status:Status}>('understanding',{step,language,answer:answer.trim()},scope);setResult(r.data.status);setSubmitted(answer.trim())}catch(e){setError((e as Error).message)}finally{pending.current=false;setBusy(false);onBusy(false)}}
 return <details className="step-notes understanding-check"><summary>Check your understanding</summary><p className="instruction">{step.question}</p><textarea aria-label="Your understanding" value={answer} onChange={e=>{setAnswer(e.target.value);setResult(null);setSubmitted('');setError('')}} placeholder="Answer in your own words…" maxLength={800} rows={3} disabled={disabled||busy}/>{offline?<p className="micro">Compare your answer with the step instructions. Online feedback is unavailable.</p>:<Button variant="secondary" disabled={disabled||busy||!answer.trim()||answer.trim()===submitted} onClick={()=>void check()}>{busy?'Checking…':'Check my answer'}</Button>}{result&&<p role="status" className="understanding-result">{result==='addresses'?'Your answer addresses the question.':result==='review'?'Review the step and try answering again.':'Your answer could not be assessed confidently. Revisit the instructions or ask the mentor.'} This is a knowledge check, not proof of practical skill.</p>}{error&&<p role="alert">{error}</p>}</details>
}
