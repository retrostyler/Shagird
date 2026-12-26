'use client';
import {useEffect,useRef,useState} from 'react';
import {Volume2,LoaderCircle,Pause,Play} from 'lucide-react';
import {Button} from './ui/button';
import {Badge} from './ui/badge';
import {api} from '../lib/client';
import type {Language} from '../lib/types';
export default function AudioControl({text,language,onError,label='Listen to ustaad',auto=false,scope}:{text:string;language:Language;onError:(m:string)=>void;label?:string;auto?:boolean;scope?:string}){
 const [audio,setAudio]=useState(''),[busy,setBusy]=useState(false),[playing,setPlaying]=useState(false),[cached,setCached]=useState(false);const player=useRef<HTMLAudioElement>(null),mounted=useRef(false),requestVersion=useRef(0),inFlight=useRef(false);
 useEffect(()=>{mounted.current=true;const stop=()=>{requestVersion.current++;inFlight.current=false;setBusy(false);player.current?.pause()};window.addEventListener('shagird-voice-start',stop);return()=>{mounted.current=false;window.removeEventListener('shagird-voice-start',stop)}},[]);
 useEffect(()=>{requestVersion.current++;inFlight.current=false;setBusy(false);setAudio('');setCached(false);setPlaying(false)},[text,language]);
 async function generate(){if(inFlight.current)return;inFlight.current=true;const version=requestVersion.current;setBusy(true);try{const r=await api<{audio:string;mime:string}>('speak',{text,language},scope);if(mounted.current&&version===requestVersion.current){setCached(r.cached);setAudio('data:'+r.data.mime+';base64,'+r.data.audio)}}catch(e){if(mounted.current&&version===requestVersion.current)onError((e as Error).message)}finally{if(mounted.current&&version===requestVersion.current){inFlight.current=false;setBusy(false)}}}
 useEffect(()=>{if(auto&&text)void generate()},[]); // One playback request per mounted reply.
 useEffect(()=>{if(audio)void player.current?.play().catch(()=>{setPlaying(false)})},[audio]);
 return <div className={'audio-control '+(playing?'speaking':'')}><div className="flex flex-wrap items-center gap-2"><Button variant="secondary" disabled={busy||!text} onClick={()=>{if(!audio){void generate();return}if(playing)player.current?.pause();else void player.current?.play().catch(()=>{setPlaying(false)})}}>{busy?<LoaderCircle size={18} className="animate-spin"/>:playing?<Pause size={18}/>:audio?<Play size={18}/>:<Volume2 size={19}/>} {busy?'Preparing voice…':playing?'Pause':audio?'Play again':label}</Button>{playing&&<span className="voice-bars" aria-hidden="true"><i/><i/><i/><i/><i/></span>}{cached&&<Badge cached>Offline voice</Badge>}</div>{audio&&<audio className="mt-2 w-full" controls src={audio} ref={player} onPlay={()=>{document.querySelectorAll("audio").forEach(el=>{if(el!==player.current)el.pause()});setPlaying(true)}} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} />}</div>;
}

