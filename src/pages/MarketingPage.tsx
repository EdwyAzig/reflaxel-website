// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDown, Pause, Play, ChevronDown } from 'lucide-react';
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
    <section className="mk-hero" aria-labelledby="mk-page-title">
      <div className="rf-wrap mk-hero-layout">
        <div className="mk-hero-copy">
          <h1 id="mk-page-title">{tr('Contenuti social.')} <em>{tr('Campagne pubblicitarie.')}</em></h1>
          <p className="rf-hero-description">{tr('Usiamo foto e video della tua attività per creare contenuti e campagne. Ti aiutiamo a scegliere i canali e a capire cosa sta funzionando.')}</p>
          <div className="rf-hero-actions" data-mobile-cta-trigger>
            <a className="rf-button rf-button-dark" href={localizeHref("#simula-investimento")}>{tr("Simula l’investimento")}<ArrowDown size={17} aria-hidden="true"/></a>
            <a className="rf-text-link" href={localizeHref("#creative-studio")}>{tr("Prova il tuo stile")}<ArrowUpRight size={17} aria-hidden="true"/></a>
          </div>
          <p className="mk-ad-budget-note">{tr('Il budget delle inserzioni è separato dal costo dei servizi.')}</p>
        </div>
        <motion.figure className="mk-editorial-art" initial={motionEnabled?{opacity:.85,y:8}:false} animate={{opacity:1,y:0}} transition={{duration:motionEnabled ? .35 : 0}}>
          <img src="/images/marketing/marketing-atelier.webp" alt={tr("Un megafono lilla, un nastro corallo e ciliegie: un set creativo realizzato per RE: Flaxel")} width="1536" height="1024" fetchPriority="high"/>
          <figcaption>{tr('Set creativo RE: Flaxel')}</figcaption>
        </motion.figure>
      </div>
      <div className="rf-wrap mk-hero-bottom"><button type="button" aria-pressed={!motionPaused} onClick={()=>setMotionPaused(value=>!value)} disabled={reduced}>{motionEnabled?<Pause size={13} aria-hidden="true"/>:<Play size={13} aria-hidden="true"/>} {reduced?tr("Movimento ridotto"):motionPaused?tr("Riattiva animazioni"):tr("Pausa animazioni")}</button></div>
    </section>
    <nav className="mk-page-nav rf-wrap" aria-label={tr("Esplora la pagina marketing")}><a href={localizeHref("#contenuti")}>{tr("Come lavoriamo")}</a><a href={localizeHref("#creative-studio")}>{tr("Prova il tuo stile")}</a><a href={localizeHref("#simula-investimento")}>{tr("Simula l’investimento")}</a><a href={localizeHref("#servizi-marketing")}>{tr("Servizi singoli")}</a></nav>
    <MarketingWorkflow/><CreativePlayground brief={creative} onChange={setCreative} motionEnabled={motionEnabled}/>
    <MarketingInvestment creative={creative} motionEnabled={motionEnabled}/>
    <details ref={services} className="mk-single-services" id="servizi-marketing"><summary className="rf-wrap"><span><strong>{tr('Listino dei servizi di marketing')}</strong><small>{tr("Apri il listino dei servizi singoli: solo social, solo pubblicità o una combinazione scelta da te.")}</small></span><ChevronDown size={24}/></summary><MarketingPlans creative={creative}/><MarketingAds creative={creative}/></details>
    <section className="mk-after rf-wrap"><div><p className="rf-eyebrow">{tr("IL POST È SOLO L’INIZIO.")}</p><h2>{tr("Un bel «ciao».")}<br/><em>{tr("E poi si continua.")}</em></h2></div><div><p>{tr("Dietro ogni richiesta c’è una persona da seguire. Colleghiamo la comunicazione al tuo sito e agli strumenti che usi per gestire contatti e lavoro.")}</p><div className="mk-after-path"><Link to="/siti-web">{tr("Siti e landing")} <ArrowUpRight size={15}/></Link><Link to="/software">{tr("Gestire i contatti")} <ArrowUpRight size={15}/></Link><Link to="/partners">Growth Hub <ArrowUpRight size={15}/></Link></div></div></section>
    <MarketingClosing creative={creative}/>
  </div>;
}
