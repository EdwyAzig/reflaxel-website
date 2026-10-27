// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDown, Heart, Pause, Play, PencilLine, ChevronDown } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { Link, useLocation } from 'react-router-dom';
import { MarketingPlans, MarketingWorkflow } from '@/components/marketing/MarketingPlans';
import { MarketingInvestment, MarketingAtmosphere } from '@/components/marketing/MarketingInvestment';
import { MarketingAds } from '@/components/marketing/MarketingAds';
import { CreativePlayground } from '@/components/marketing/CreativePlayground';
import { MarketingClosing } from '@/components/marketing/MarketingClosing';
import { defaultCreativeBrief } from '@/data/marketingCreative';
import { useReducedMotion } from '@/hooks/useReducedMotion';
export function MarketingPage(){
  const {hash}=useLocation();const services=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{const reveal=()=>{if(['#piani-social','#campagne','#risultati-marketing','#servizi-marketing'].includes(window.location.hash)){if(services.current)services.current.open=true;if(window.location.hash==='#risultati-marketing'){const advanced=document.querySelector<HTMLDetailsElement>('.mk-ad-advanced');if(advanced)advanced.open=true;}requestAnimationFrame(()=>document.getElementById(window.location.hash.slice(1))?.scrollIntoView({block:'start'}));}};reveal();window.addEventListener('hashchange',reveal);return()=>window.removeEventListener('hashchange',reveal);},[hash]);
  const reduced=useReducedMotion();const [motionPaused,setMotionPaused]=useState(false);
  const [creative,setCreative]=useState({...defaultCreativeBrief});const motionEnabled=!reduced&&!motionPaused;
  return <div className={`rf-site rf-marketing-page mk-page ${motionEnabled?'':'mk-motion-off'}`}>
    <MarketingAtmosphere/>
    <Seo title={tr("Marketing che ti somiglia — RE: Flaxel | EDO Industries")} description={tr("Contenuti, creatività e campagne con un carattere tutto tuo. Prova il mini studio, personalizza una direzione e scegli il tuo piano marketing.")} path="/marketing"/>
    <section className="mk-hero"><div className="rf-wrap mk-hero-layout">
      <div className="mk-hero-copy"><p className="rf-eyebrow">{tr("RE: FLAXEL / PICCOLE IDEE, BELLE CONNESSIONI.")}</p><h1>{tr("Fatti notare.")}<br/><em>{tr("Ma a modo tuo.")}</em><span className="mk-title-underline" aria-hidden="true"/></h1><p className="rf-hero-description">{tr("Un po’ di carattere. Le immagini giuste. Un messaggio che resta.")}<br/>{tr("Trasformiamo foto e video della tua attività in contenuti e campagne che ti somigliano.")}</p><div className="rf-hero-actions"><a className="rf-button rf-button-dark" href={localizeHref("#creative-studio")}>{tr("Prova il tuo stile")}<ArrowUpRight size={18}/></a><a className="rf-text-link" href={localizeHref("#simula-investimento")}>{tr("Simula il tuo investimento")}<ArrowDown size={15}/></a></div><div className="mk-hero-signoff"><span><Heart size={16}/></span><p>{tr("Tu mettici quello che fai.")}<br/><strong>{tr("Noi troviamo il modo di raccontarlo.")}</strong></p></div></div>
      <div className="mk-hero-art">
        <motion.div className="mk-hero-photo" initial={motionEnabled?{opacity:0,rotate:6,y:25}:false} animate={{opacity:1,rotate:2,y:0}} transition={{duration:motionEnabled ? 0.8 : 0}}><img src="/images/marketing/marketing-atelier.webp" alt={tr("Un megafono lilla, un nastro corallo e ciliegie: un set creativo realizzato per RE: Flaxel")} width="1536" height="1024" fetchPriority="high"/><span className="mk-photo-label">{tr("ALZIAMO IL VOLUME ALLE TUE IDEE.")}</span></motion.div>
        <div className="mk-art-tag mk-art-tag-one"><PencilLine size={15}/>{tr("Un carattere tutto tuo.")}</div>
        <div className="mk-art-tag mk-art-tag-two"><Heart size={17}/>{tr("Fatto per farsi ricordare.")}</div>
        <div className="mk-mini-print mk-mini-cafe"><img src="/images/marketing/marketing-content-camera.webp" alt={tr("Fotocamera color pesca su un set lilla e pistacchio, concept per i tuoi contenuti")} width="1080" height="1080"/><span>{tr("Il tuo prossimo contenuto.")}</span></div>
        <div className="mk-mini-print mk-mini-beauty"><img src="/images/marketing/campaign-beauty.webp" alt={tr("Concept beauty nei toni pesca e lilla")} width="1080" height="1080"/><span>{tr("Piccoli, bei rituali.")}</span></div>
        <div className="mk-light-trails" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      </div>
    </div><div className="rf-wrap mk-hero-bottom"><a href={localizeHref("#creative-studio")}>{tr("C’È UN PICCOLO STUDIO QUI SOTTO. GIOCACI.")}<ArrowDown size={14}/></a><button type="button" aria-pressed={!motionPaused} onClick={()=>setMotionPaused(value=>!value)} disabled={reduced}>{motionEnabled?<Pause size={12}/>:<Play size={12}/>} {reduced?tr("Movimento ridotto"):motionPaused?tr("Riattiva animazioni"):tr("Pausa animazioni")}</button></div></section>
    <nav className="mk-page-nav rf-wrap" aria-label={tr("Esplora la pagina marketing")}><a href={localizeHref("#contenuti")}><span>01</span>{tr("Come lavoriamo")}</a><a href={localizeHref("#creative-studio")}><span>02</span>{tr("Prova il tuo stile")}</a><a href={localizeHref("#simula-investimento")}><span>03</span>{tr("Simula l’investimento")}</a><a href={localizeHref("#servizi-marketing")}><span>04</span>{tr("Servizi singoli")}</a></nav>
    <MarketingWorkflow/><CreativePlayground brief={creative} onChange={setCreative} motionEnabled={motionEnabled}/>
    <MarketingInvestment creative={creative} motionEnabled={motionEnabled}/>
    <details ref={services} className="mk-single-services" id="servizi-marketing"><summary className="rf-wrap"><span><strong>{tr("Sai già cosa ti serve?")}</strong><small>{tr("Apri il listino dei servizi singoli: solo social, solo pubblicità o una combinazione scelta da te.")}</small></span><ChevronDown size={24}/></summary><MarketingPlans creative={creative}/><MarketingAds creative={creative}/></details>
    <section className="mk-after rf-wrap"><div><p className="rf-eyebrow">{tr("IL POST È SOLO L’INIZIO.")}</p><h2>{tr("Un bel «ciao».")}<br/><em>{tr("E poi si continua.")}</em></h2></div><div><p>{tr("Dietro ogni richiesta c’è una persona da seguire. Colleghiamo la comunicazione al tuo sito e agli strumenti che usi per gestire contatti e lavoro.")}</p><div className="mk-after-path"><Link to="/siti-web">{tr("Siti e landing")} <ArrowUpRight size={15}/></Link><Link to="/software">{tr("Gestire i contatti")} <ArrowUpRight size={15}/></Link><Link to="/partners">Growth Hub <ArrowUpRight size={15}/></Link></div></div></section>
    <MarketingClosing creative={creative}/>
  </div>;
}
