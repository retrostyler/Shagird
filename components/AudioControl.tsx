'use client';
import {useEffect,useRef,useState} from 'react';
import {Volume2,LoaderCircle,Pause,Play} from 'lucide-react';
import {Button} from './ui/button';
import {api} from '../lib/client';
import {chooseLocalVoice,type VoiceMode} from '../lib/local-learning';
import type {Language} from '../lib/types';
export default function AudioControl({text,language,onError,label='Listen',auto=false,scope,voiceMode='device'}:{text:string;language:Language;onError:(m:string)=>void;label?:string;auto?:boolean;scope?:string;voiceMode?:VoiceMode}){
 const [audio,setAudio]=useState(''),[busy,setBusy]=useState(false),[playing,setPlaying]=useState(false);
 const player=useRef<HTMLAudioElement>(null),mounted=useRef(false),version=useRef(0),inFlight=useRef(false),utterance=useRef<SpeechSynthesisUtterance|null>(null),owner=useRef<object>({});
 function stop(){version.current++;inFlight.current=false;setBusy(false);player.current?.pause();if(utterance.current){utterance.current=null;window.speechSynthesis?.cancel()}setPlaying(false)}
 useEffect(()=>{mounted.current=true;
  const onMic=()=>stop(),onOther=(e:Event)=>{if((e as CustomEvent).detail!==owner.current)stop()};
  window.addEventListener('shagird-voice-start',onMic);window.addEventListener('shaagird-audio-start',onOther);
  return()=>{mounted.current=false;version.current++;inFlight.current=false;player.current?.pause();if(utterance.current){utterance.current=null;window.speechSynthesis?.cancel()}window.removeEventListener('shagird-voice-start',onMic);window.removeEventListener('shaagird-audio-start',onOther)}
 },[]);
 useEffect(()=>{stop();setAudio('')},[text,language,voiceMode]);
 function begin(){window.dispatchEvent(new CustomEvent('shaagird-audio-start',{detail:owner.current}))}
 function localSpeak():boolean{
  if(voiceMode==='cloud'||!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined')return false;
  const synth=window.speechSynthesis,voice=chooseLocalVoice(synth.getVoices(),language);
  if(!voice)return false;
  begin();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;utterance.current=u;
  const done=()=>{if(utterance.current===u){utterance.current=null;if(mounted.current)setPlaying(false)}};
  u.onstart=()=>{if(mounted.current&&utterance.current===u)setPlaying(true)};
  u.onend=done;u.onerror=e=>{if(utterance.current!==u)return;done();if(mounted.current&&e.error!=='canceled'&&e.error!=='interrupted')onError('Device voice could not play. Switch to online voice in course settings or try again.')};
  try{synth.speak(u);setPlaying(true);return true}catch{utterance.current=null;return false}
 }
 async function generate(){if(inFlight.current||!text)return;begin();inFlight.current=true;const current=version.current;setBusy(true);try{const r=await api<{audio:string;mime:string}>('speak',{text,language},scope);if(mounted.current&&current===version.current)setAudio('data:'+r.data.mime+';base64,'+r.data.audio)}catch(e){if(mounted.current&&current===version.current)onError((e as Error).message)}finally{if(mounted.current&&current===version.current){inFlight.current=false;setBusy(false)}}}
 function play(){if(playing||utterance.current){stop();return}if(localSpeak())return;if(audio){begin();void player.current?.play().catch(()=>onError('Tap Listen again to play the audio.'))}else void generate()}
 useEffect(()=>{if(auto&&text)play()},[]);
 useEffect(()=>{if(audio)void player.current?.play().catch(()=>setPlaying(false))},[audio]);
 return <div className={'audio-control '+(playing?'speaking':'')}><div className="flex flex-wrap items-center gap-2"><Button variant="secondary" disabled={busy||!text} onClick={play}>{busy?<LoaderCircle size={18} className="animate-spin"/>:playing?<Pause size={18}/>:audio?<Play size={18}/>:<Volume2 size={19}/>} {busy?'Preparing voice…':playing?'Stop':audio?'Play again':label}</Button>{playing&&<span className="voice-bars" aria-hidden="true"><i/><i/><i/><i/><i/></span>}</div>{audio&&<audio className="mt-2 w-full" controls src={audio} ref={player} onPlay={()=>{begin();setPlaying(true)}} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>}</div>;
}
