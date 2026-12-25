'use client';
import {useEffect,useState} from 'react';
import {api,compressPhoto} from '../lib/client.mjs';
export default function PhotoCheck({step,language,review,onReview,onError,disabled}){
 const [photo,setPhoto]=useState(null),[url,setUrl]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(!photo){setUrl('');return;}const u=URL.createObjectURL(photo);setUrl(u);return()=>URL.revokeObjectURL(u);},[photo]);
 async function choose(file){if(!file)return;setBusy(true);try{setPhoto(await compressPhoto(file));}catch(e){onError(e.message);}finally{setBusy(false);}}
 async function inspect(){if(!photo)return;setBusy(true);try{const form=new FormData();form.append('file',photo);form.append('language',language);form.append('step',JSON.stringify(step));onReview(await api('photo',form));}catch(e){onError(e.message);}finally{setBusy(false);}}
 return <section className="evidence"><h3>Show your work</h3><p className="helper">Pause your activity. Take a safe photo; only visible evidence can be reviewed.</p><label className="photo-zone"><span>＋</span><b>Take or upload a photo</b><small>JPEG, PNG, WebP · compressed on your device</small><input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy||disabled} onChange={e=>choose(e.target.files?.[0])}/></label>{url&&<><img className="preview-image" src={url} alt="Uploaded practice evidence"/><button className="primary full" disabled={busy||disabled} onClick={inspect}>{busy?'Reviewing evidence…':'Review my work'}</button></>}{review&&<div className={'feedback '+(review.status==='aligned'?'':'warning')}><strong>{{aligned:'Visible evidence aligns',needs_work:'Try another adjustment',unclear:'Evidence is inconclusive'}[review.status]}</strong><p>{review.observation}</p><p>{review.feedback}</p><p><b>Try next:</b> {review.next}</p><p className="helper">{review.limitation}</p></div>}</section>;
}
