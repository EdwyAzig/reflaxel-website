import {useEffect,useState} from 'react';
import {CirclePlay,ExternalLink,Home,LockKeyhole} from 'lucide-react';
import {useSearchParams} from 'react-router-dom';
import {Seo} from '@/components/Seo';
import {translate as tr} from '@/i18n/core';
import {rebitesDemoUrl,rebitesManagementUrl,rebitesTenantDomain} from '@/config/rebites';
import {RebitesDemoLoader} from '@/components/marketing/RebitesDemoLoader';
import {useReducedMotion} from '@/hooks/useReducedMotion';
import '@/styles/rebites.css';

export function RebitesDemoPage(){
  const [params]=useSearchParams();
  const reduced=useReducedMotion();
  const base=rebitesDemoUrl(import.meta.env.VITE_REBITES_DEMO_URL,import.meta.env.DEV);
  const target=base?new URL(base):null;
  const token=params.get('invito');
  if(target&&token&&/^[a-f0-9]{64}$/.test(token))target.searchParams.set('invito',token);
  if(target&&params.get('area')==='collabora')target.searchParams.set('area','collabora');
  const standalone=target?.hostname===rebitesTenantDomain||target?.hostname==='rebites.netlify.app',destination=target?.href;
  useEffect(()=>{
    if(!standalone||!destination)return;
    const timer=window.setTimeout(()=>window.location.replace(destination),reduced?0:1800);
    return()=>window.clearTimeout(timer);
  },[standalone,destination,reduced]);
  return <div className="rb-demo-page">
    <Seo title="Prova REBITES — Demo interattiva" description="Menù, ordini, cucina e gestione da provare con dati di esempio." path="/rebites/demo" noIndex/>
    {standalone&&destination?<RebitesDemoLoader destination={destination}/>:<>
      <header><a href="/rebites" className="rb-demo-home"><Home size={18}/><strong>REBITES</strong><span>DEMO</span></a><span className="rb-demo-hint">{tr('Solo dati di prova')}</span><nav aria-label={tr('Azioni della demo')}><a href={rebitesManagementUrl} aria-label={tr('Accedi al gestionale')}><LockKeyhole size={19}/><span>{tr('Accedi')}</span></a>{target&&<a href={target.href} target="_blank" rel="noopener noreferrer" aria-label={tr('Apri la demo in una nuova scheda')}><ExternalLink size={19}/><span>{tr('Apri a schermo intero')}</span></a>}</nav></header>
      {destination?<DemoFrame key={destination} destination={destination}/>:<main className="rb-demo-unavailable"><CirclePlay size={40}/><h1>{tr('La demo online è in preparazione.')}</h1><p>{tr('Puoi già esplorare le schermate e richiedere una presentazione del prodotto.')}</p><a className="rb-button rb-primary" href="/rebites">{tr('Scopri REBITES')}</a></main>}
    </>}
  </div>;
}
function DemoFrame({destination}:{destination:string}){
  const [loaded,setLoaded]=useState(false),[revealed,setRevealed]=useState(false),[slow,setSlow]=useState(false);
  const reduced=useReducedMotion();
  useEffect(()=>{if(loaded)return;const timer=window.setTimeout(()=>setSlow(true),12000);return()=>window.clearTimeout(timer);},[loaded]);
  useEffect(()=>{if(!loaded)return;const timer=window.setTimeout(()=>setRevealed(true),reduced?0:420);return()=>window.clearTimeout(timer);},[loaded,reduced]);
  return <div className={'rb-demo-frame'+(loaded?' is-loaded':'')}>
    <iframe title={tr('REBITES: menù, cucina e gestione di prova')} src={destination} allow="clipboard-write; web-share; fullscreen" onLoad={()=>setLoaded(true)} tabIndex={revealed?0:-1} inert={!revealed} aria-busy={!loaded}/>
    {!revealed&&<RebitesDemoLoader embedded leaving={loaded} slow={slow&&!loaded} destination={destination}/>}
  </div>;
}
