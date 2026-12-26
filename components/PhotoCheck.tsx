'use client';
import {useEffect,useState} from 'react';
import {Camera,Upload,LoaderCircle,CheckCircle2,RotateCcw,Scan} from 'lucide-react';
import {Button} from './ui/button';
import AudioControl from './AudioControl';
import {Badge} from './ui/badge';
import {api,compressPhoto} from '../lib/client';
import type {Feedback,Language,Step} from '../lib/types';
export default function PhotoCheck({step,language,review,offline,onReview,onError}:{step:Step;language:Language;review?:Feedback;offline:boolean;onReview:(f:Feedback)=>void;onError:(m:string)=>void}){
 const [file,setFile]=useState<File|null>(null),[url,setUrl]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(!file){setUrl('');return}const value=URL.createObjectURL(file);setUrl(value);return()=>URL.revokeObjectURL(value)},[file]);
 async function choose(photo?:File){if(!photo)return;setBusy(true);try{setFile(await compressPhoto(photo));}catch(e){onError((e as Error).message)}finally{setBusy(false)}}
 async function inspect(sample=false){if(!file&&!sample)return;setBusy(true);try{const form=new FormData();if(file)form.append('file',file);else {form.append('sample','true');}form.append('language',language);form.append('step',JSON.stringify(step));const r=await api<Feedback>('vision',form);onReview({...r.data,cached:r.cached});}catch(e){onError((e as Error).message)}finally{setBusy(false)}}
 return <section className="photo-section" aria-label="Work photo review"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow"><Scan size={15}/> SHOW</p><h2 className="section-title">Show your work</h2></div><span className="photo-mark"><Camera size={22}/></span></div><p className="muted">Take a safe, clear photo away from heat or moving equipment, or upload a screenshot.</p>
 <div className="photo-drop">{url?<img src={url} alt="Your uploaded evidence" className="practice-photo"/>:<div className="photo-placeholder"><Camera size={30}/><b>Capture your progress</b><span>Photo or screenshot · compressed on-device</span></div>}<div className="flex flex-wrap justify-center gap-2"><label className="upload-button"><Camera size={16}/> Take photo<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy} onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/></label><label className="upload-button"><Upload size={16}/> Upload<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/></label></div></div>
 <div className="mt-3 flex flex-wrap gap-2"><Button className="flex-1" disabled={busy||!file} onClick={()=>void inspect()}>{busy?<LoaderCircle size={17} className="animate-spin"/>:<Scan size={17}/>} {busy?'Reviewing evidence…':'Review my work'}</Button>{offline&&<Button variant="outline" disabled={busy} onClick={()=>void inspect(true)}>Try cached example</Button>}</div>
 {review&&<div className={'review-result '+(review.status==='aligned'?'positive':'caution')} role="status"><div className="flex flex-wrap items-center gap-2">{review.status==='aligned'?<CheckCircle2 size={21}/>:<RotateCcw size={20}/>}<strong>{{aligned:'Visible criteria align',retry:'One adjustment to try',retake:'Retake or clarify',unverified:'Cached practice example'}[review.status]}</strong>{review.cached&&<Badge cached>Cached · not photo analysis</Badge>}</div><p>{review.observation}</p><p>{review.feedback}</p><AudioControl text={review.observation+' '+review.feedback} language={language} label="Hear feedback" onError={onError}/></div>}
 </section>;
}
