'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,Square,LoaderCircle} from 'lucide-react';
import {api} from '../lib/client';
import type {Language,Step} from '../lib/types';
import {Button} from './ui/button';
export default function VoiceMic({language,step,onText,onError,disabled=false,label='Speak',scope}:{language:Language;step:Step;onText:(t:string,cached:boolean)=>void;onError:(t:string)=>void;disabled?:boolean;label?:string;scope?:string}){
 const instance=useRef<{recorder:MediaRecorder;stream:MediaStream;cancelled:boolean}|null>(null),timer=useRef<ReturnType<typeof setInterval>|null>(null),mounted=useRef(false);const [seconds,setSeconds]=useState<number|null>(null),[busy,setBusy]=useState(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timer.current)clearInterval(timer.current);if(instance.current){instance.current.cancelled=true;if(instance.current.recorder.state==='recording')instance.current.recorder.stop();instance.current.stream.getTracks().forEach(t=>t.stop());}}},[]);
 async function toggle(){
  if(instance.current?.recorder.state==='recording'){instance.current.recorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia)return onError('Microphone access requires HTTPS or localhost. You can type instead.');
  let stream:MediaStream|undefined;
  try{setBusy(true);stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return;}
   const recorder=new MediaRecorder(stream,{audioBitsPerSecond:48000}),record={recorder,stream,cancelled:false},chunks:Blob[]=[];instance.current=record;
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onstop=async()=>{if(timer.current)clearInterval(timer.current);record.stream.getTracks().forEach(t=>t.stop());instance.current=null;if(record.cancelled||!mounted.current)return;setSeconds(null);setBusy(true);try{const type=recorder.mimeType||'audio/webm',ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';const form=new FormData();form.append('file',new File(chunks,'voice.'+ext,{type}));form.append('language',language);form.append('step',JSON.stringify(step));const d=await api<{text:string}>('transcribe',form,scope);if(mounted.current)onText(d.data.text,d.cached);}catch(e){if(mounted.current)onError((e as Error).message)}finally{if(mounted.current)setBusy(false)}};
   recorder.start();setBusy(false);setSeconds(15);const start=Date.now();timer.current=setInterval(()=>{const remain=Math.max(0,15-Math.floor((Date.now()-start)/1000));setSeconds(remain);if(remain===0&&recorder.state==='recording')recorder.stop()},200);
  }catch{stream?.getTracks().forEach(t=>t.stop());setBusy(false);onError('Microphone unavailable. You can type your question.')}
 }
 return <Button className={seconds!==null?'recording-mic':''} variant="secondary" disabled={busy||(disabled&&seconds===null)} onClick={toggle} type="button">{busy?<LoaderCircle size={16} className="animate-spin"/>:seconds!==null?<Square size={16} fill="currentColor"/>:<Mic size={18}/>} {busy?'Transcribing…':seconds!==null?'Stop · '+seconds+'s':label}</Button>;
}
