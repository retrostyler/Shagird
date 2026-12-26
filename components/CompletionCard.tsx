'use client';
import {useState} from 'react';
import AudioControl from './AudioControl';
import {Award,ArrowRight,Download,Check} from 'lucide-react';
import {Button} from './ui/button';
import {Badge} from './ui/badge';
import {metrics,exportJournal} from '../lib/learning';
import type {Session} from '../lib/types';
export default function CompletionCard({session,onHome}:{session:Session;onHome:()=>void}){
 const m=metrics(session);const [audioError,setAudioError]=useState('');
 return <section className="certificate completion-enter"><div className="certificate-inner"><div className="certificate-seal earned-seal"><Award size={45}/></div><p className="eyebrow justify-center">SHAGIRD · PRACTICE COMPLETED</p><h1>Skills are earned.</h1><p className="certificate-skill">{session.skill.title}</p><div className="certificate-rule"/><div className="certificate-stats"><div><b>{m.practiced}/{m.total}</b><span>Steps practiced</span></div><div><b>{m.realReviews}</b><span>Live photo reviews</span></div><div><b>{m.aligned}</b><span>Visible criteria aligned</span></div></div><div className="reflection-card"><div className="flex items-center gap-2"><Check size={20}/><b>Your ustaad's final note</b>{session.reflection?.cached&&<Badge cached>Cached</Badge>}</div><p>{session.reflection?.feedback}</p><p><b>Next practice:</b> {session.reflection?.nextPractice}</p>{session.reflection&&<AudioControl text={session.reflection.feedback+' '+session.reflection.nextPractice} language={session.skill.language} scope={session.id} label="Hear final note" onError={setAudioError}/>} {audioError&&<p role="status">{audioError}</p>}</div><p className="legal">A personal record of practice, not a professional or safety certification.</p><div className="flex flex-wrap justify-center gap-2"><Button variant="secondary" onClick={()=>exportJournal(session)}><Download size={16}/> Export record</Button><Button onClick={onHome}>Back to workspace <ArrowRight size={16}/></Button></div></div></section>;
}
