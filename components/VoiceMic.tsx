'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,Square,LoaderCircle} from 'lucide-react';
import {api} from '../lib/client';
import type {Language,Step} from '../lib/types';
import {Button} from './ui/button';
const CHUNK_MS=24000,MAX_MS=5*60_000;
export default function VoiceMic({language,step,onText,onError,disabled=false,label='Speak',scope,onRecording}:{language:Language;step:Step;onText:(t:string,cached:boolean,partial?:boolean)=>void;onError:(t:string)=>void;disabled?:boolean;label?:string;scope?:string;onRecording?:(v:boolean)=>void}){
 const mounted=useRef(false),active=useRef<{stream:MediaStream;recorder:MediaRecorder|null;stop:boolean;cancel:boolean;timer:ReturnType<typeof setTimeout>|null;audio:AudioContext|null;frame:number;start:number;pending:Promise<void>;parts:string[];cached:boolean;error:string}|null>(null);
 const [seconds,setSeconds]=useState<number|null>(null),[busy,setBusy]=useState(false),[wave,setWave]=useState<number[]>(Array(16).fill(3));
 function cleanup(a:NonNullable<typeof active.current>){if(a.timer)clearTimeout(a.timer);cancelAnimationFrame(a.frame);a.stream.getTracks().forEach(t=>t.stop());void a.audio?.close().catch(()=>{});}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const a=active.current;if(a){a.cancel=true;a.stop=true;cleanup(a);if(a.recorder?.state==='recording')a.recorder.stop()}}},[]);
 async function toggle(){
  const existing=active.current;if(existing){existing.stop=true;if(existing.recorder?.state==='recording')existing.recorder.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return onError('Microphone unavailable. Type instead.');
  setBusy(true);let stream:MediaStream|undefined;
  try{window.dispatchEvent(new Event('shagird-voice-start'));document.querySelectorAll('audio').forEach(el=>el.pause());stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
   const a:NonNullable<typeof active.current>={stream,recorder:null,stop:false,cancel:false,timer:null,audio:null,frame:0,start:Date.now(),pending:Promise.resolve(),parts:[],cached:false,error:''};active.current=a;setSeconds(0);setBusy(false);onRecording?.(true);
   try{a.audio=new AudioContext();const analyser=a.audio.createAnalyser();analyser.fftSize=256;a.audio.createMediaStreamSource(stream).connect(analyser);const bytes=new Uint8Array(analyser.fftSize);let last=0;
    const tick=(now:number)=>{if(a.stop||a.cancel)return;if(now-last>90){last=now;analyser.getByteTimeDomainData(bytes);setWave(Array.from({length:16},(_,i)=>Math.max(3,Math.min(28,Math.abs(bytes[i*13]-128)*.75))));setSeconds(Math.floor((Date.now()-a.start)/1000))}a.frame=requestAnimationFrame(tick)};a.frame=requestAnimationFrame(tick)
   }catch{/* recording still works without visualization */}
   function chunk(){
    const r=new MediaRecorder(a.stream,{audioBitsPerSecond:48000}),blobs:Blob[]=[];a.recorder=r;
    r.ondataavailable=e=>{if(e.data.size)blobs.push(e.data)};
    r.onstop=()=>{if(a.timer)clearTimeout(a.timer);if(a.cancel)return;
     const type=r.mimeType||'audio/webm',file=new File(blobs,'voice.'+(type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm'),{type});
     if(file.size)a.pending=a.pending.then(async()=>{try{const form=new FormData();form.set('file',file);form.set('language',language);form.set('step',JSON.stringify(step));const result=await api<{text:string}>('transcribe',form,scope);if(!a.cancel){a.parts.push(result.data.text);a.cached||=result.cached}}catch(e){a.error=(e as Error).message}});
     if(!a.stop&&Date.now()-a.start<MAX_MS){chunk();return}
     a.stop=true;cleanup(a);setSeconds(null);setBusy(true);void a.pending.finally(()=>{if(a.cancel||!mounted.current)return;active.current=null;setBusy(false);onRecording?.(false);if(a.parts.length)onText(a.parts.join(' '),a.cached,Boolean(a.error));if(a.error)onError(a.parts.length?'Part of the recording could not be transcribed. Review the text before sending.':a.error)});
    };
    r.start();a.timer=setTimeout(()=>{if(r.state==='recording')r.stop()},CHUNK_MS);
   }
   chunk();
  }catch{stream?.getTracks().forEach(t=>t.stop());if(active.current)cleanup(active.current);active.current=null;setSeconds(null);setBusy(false);onRecording?.(false);onError('Microphone unavailable. Type instead.')}
 }
 return <div className="mic-wrap"><Button className={seconds!==null?'recording-mic':''} variant="secondary" disabled={busy||(disabled&&seconds===null)} onClick={toggle} type="button">{busy?<LoaderCircle size={16} className="animate-spin"/>:seconds!==null?<Square size={16} fill="currentColor"/>:<Mic size={18}/>} {busy?'Transcribing…':seconds!==null?'Stop · '+seconds+'s':label}</Button>{seconds!==null&&<span className="mic-wave" aria-hidden="true">{wave.map((h,i)=><i key={i} style={{height:h}}/>)}</span>}</div>
}
