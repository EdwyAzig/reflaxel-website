import { useEffect, useState } from 'react';
import { CirclePlay, ExternalLink, Home, LockKeyhole } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import { translate as tr } from '@/i18n/core';
import { rebitesDemoUrl } from '@/config/rebites';
import '@/styles/rebites.css';
export function RebitesDemoPage(){
  const [params]=useSearchParams(),[loaded,setLoaded]=useState(false);
  const base=rebitesDemoUrl(import.meta.env.VITE_REBITES_DEMO_URL,import.meta.env.DEV);
  const target=base?new URL(base):null;
  const token=params.get('invito');if(target&&token&&/^[a-f0-9]{64}$/.test(token))target.searchParams.set('invito',token);
  if(target&&params.get('area')==='collabora')target.searchParams.set('area','collabora');
  const standalone=target?.hostname==='rebites.netlify.app',destination=target?.href;
  useEffect(()=>{if(standalone&&destination)window.location.replace(destination);},[standalone,destination]);
  if(standalone&&destination)return <div className="rb-demo-page"><Seo title="Prova REBITES — Demo interattiva" description="Menù, ordini, cucina e gestione da provare con dati di esempio." path="/rebites/demo" noIndex/><main className="rb-demo-unavailable"><CirclePlay size={40}/><p role="status">{tr('Prepariamo il tuo spazio di prova…')}</p><a className="rb-button rb-primary" href={destination}>{tr('Apri a schermo intero')}</a></main></div>;
  return <div className="rb-demo-page"><Seo title="Prova REBITES — Demo interattiva" description="Menù, ordini, cucina e gestione da provare con dati di esempio." path="/rebites/demo" noIndex/><header><a href="/rebites" className="rb-demo-home"><Home size={18}/><strong>REBITES</strong><span>DEMO</span></a><span className="rb-demo-hint">{tr('Solo dati di prova')}</span><nav aria-label={tr('Azioni della demo')}><a href="/rebites#accesso" aria-label={tr('Accedi al tuo locale')}><LockKeyhole size={19}/><span>{tr('Accedi')}</span></a>{target&&<a href={target.href} target="_blank" rel="noopener noreferrer" aria-label={tr('Apri la demo in una nuova scheda')}><ExternalLink size={19}/><span>{tr('Apri a schermo intero')}</span></a>}</nav></header>{target?<div className="rb-demo-frame">{!loaded&&<div className="rb-demo-loading" role="status"><CirclePlay size={30}/>{tr('Prepariamo il tuo spazio di prova…')}</div>}<iframe title={tr('REBITES: menù, cucina e gestione di prova')} src={target.href} allow="clipboard-write; web-share; fullscreen" onLoad={()=>setLoaded(true)}/></div>:<main className="rb-demo-unavailable"><CirclePlay size={40}/><h1>{tr('La demo online è in preparazione.')}</h1><p>{tr('Puoi già esplorare le schermate e richiedere una presentazione del prodotto.')}</p><a className="rb-button rb-primary" href="/rebites">{tr('Scopri REBITES')}</a></main>}</div>;
}
