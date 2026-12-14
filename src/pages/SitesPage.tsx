// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import '@/styles/websites.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDown, Pause, Play, ChevronDown, Globe2, Megaphone, Workflow } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { WebDesignPreview } from '@/components/websites/WebDesignPreview';
import { WebsitePortfolio } from '@/components/websites/WebsitePortfolio';
import { WebsitePricing } from '@/components/websites/WebsitePricing';
import { WebsiteEngineering, WebsiteAtmosphere, websiteTrust } from '@/components/websites/WebsiteEngineering';
import { websitePlans, websitePlanPrice, websitePromotionState, type WebsiteStyle } from '@/data/websiteOffers';
const faqs=[
 {q:tr("La gestione mensile serve per tutti i siti?"),a:tr("Per una vetrina statica non imponiamo un canone di gestione: hosting, dominio e manutenzione sono definiti a parte. Blog e riviste con database prevedono 79 €/mese; e-commerce 99 €/mese. I canoni comprendono 30 € di infrastruttura/database e rispettivamente 49 o 69 € di gestione tecnica e assistenza.")},
 {q:tr("Cosa comprende la gestione dei siti dinamici?"),a:tr("Infrastruttura e database, aggiornamenti, controlli, backup e assistenza tecnica secondo l’ambito concordato. Frequenza dei controlli, modalità di backup e interventi inclusi sono scritti nella proposta. Il primo periodo è di 3 mesi, con pagamento mensile. Scrittura articoli, caricamenti continuativi di catalogo e gestione operativa degli ordini si valutano a parte.")},
 {q:tr("Quando un progetto diventa un gestionale?"),a:tr("Un blog o un e-commerce possono avere accessi e database restando siti web. Quando servono processi interni, ruoli articolati, magazzino, automazioni o integrazioni aziendali complesse, progettiamo un sistema software dedicato, con un’offerta distinta.")},
 {q:tr("Come iniziamo, e cosa ricevo prima del lancio?"),a:tr("Partiamo da obiettivi e materiali, definiamo struttura, ambito, tempi e costi. Ti mostriamo un’anteprima e raccogliamo le revisioni concordate. Prima della pubblicazione controlliamo navigazione, moduli e resa sui dispositivi; definiamo anche accessi e gestione successiva.")},
];
export function SitesPage(){
 const reduced=useReducedMotion();const [paused,setPaused]=useState(false);const motionEnabled=!reduced&&!paused;
 const [style,setStyle]=useState<WebsiteStyle>('studio');
 return <div className={'rf-site rf-web-page sw-page '+(!motionEnabled?'sw-motion-off':'')}>
  <Seo title={tr("Siti web, blog ed e-commerce — RE: Flaxel | EDO Industries")} description={tr("Siti web su misura: Portfolio 550 €, Business ")+websitePlanPrice(websitePlans[1]).setup+tr(" €, E-commerce ")+websitePlanPrice(websitePlans[2]).setup+' €.'+(websitePromotionState().active?tr(" Promo per i prossimi 5 clienti."):'')+tr(" Design, sviluppo e gestione dedicata.")} path="/siti-web"/>
  <WebsiteAtmosphere/>
  <section className="sw-hero" id="web-design" aria-labelledby="sw-page-title"><div className="rf-wrap sw-hero-layout">
   <div className="sw-hero-copy">
    <h1 id="sw-page-title">{tr('Siti web su misura.')} <em>{tr('Dall’idea al lancio.')}</em></h1>
    <p className="rf-hero-description">{tr('Portfolio, siti aziendali, blog ed e-commerce. Definiamo con te cosa deve fare il sito, lo sviluppiamo e lo proviamo su computer e telefono prima del lancio.')}</p>
    <div className="rf-hero-actions" data-mobile-cta-trigger>
     <a className="rf-button rf-button-dark" href={localizeHref("#prezzi-siti")}>{tr('Confronta i piani')}<ArrowDown size={17} aria-hidden="true"/></a>
     <a href={localizeHref("#progetti")} className="sw-text-link">{tr("Guarda i lavori")}<ArrowUpRight size={17} aria-hidden="true"/></a>
    </div>
   </div>
   <WebDesignPreview style={style} onStyleChange={setStyle} motionEnabled={motionEnabled}/>
  </div><div className="rf-wrap sw-hero-bottom"><button type="button" onClick={()=>setPaused(value=>!value)} disabled={reduced}>{motionEnabled?<Pause size={13}/>:<Play size={13}/>} {reduced?tr("Movimento ridotto"):paused?tr("Riattiva animazioni"):tr("Pausa animazioni")}</button></div></section>
  <nav className="rf-wrap sw-page-nav" aria-label={tr("Esplora la pagina siti web")}><a href={localizeHref("#progetti")}>{tr("I progetti")}</a><a href={localizeHref("#come-lo-costruiamo")}>{tr("Come lo costruiamo")}</a><a href={localizeHref("#prezzi-siti")}>{tr("Prezzi e gestione")}</a><a href={localizeHref("#lavorare-insieme")}>{tr("Lavorare insieme")}</a></nav>
  <WebsitePortfolio motionEnabled={motionEnabled}/>
  <WebsiteEngineering/>
  <WebsitePricing style={style}/>
  <section className="sw-trust" id="lavorare-insieme"><div className="rf-wrap"><div className="sw-section-heading"><div><h2>{tr('Come lavoriamo al tuo sito')}</h2></div><p>{tr("Il progetto è tuo.")}<br/>{tr("Devi sapere dove siamo,")}<br/>{tr("cosa stiamo facendo e cosa succede dopo.")}</p></div><div className="sw-trust-grid">{websiteTrust.map((item,i)=>{const Icon=item.icon;return <motion.article key={item.title} initial={motionEnabled?{opacity:0,y:24}:false} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.2}} transition={{duration:.45,delay:i*.06}}><span>0{i+1}<Icon size={25} strokeWidth={1.2}/></span><h3>{item.title}</h3><p>{item.text}</p></motion.article>;})}</div><div className="sw-faq">{faqs.map(item=><details key={item.q}><summary>{item.q}<ChevronDown size={19}/></summary><p>{item.a}</p></details>)}</div></div></section>
  <section className="sw-after"><div className="rf-wrap"><div className="sw-section-heading"><div><p className="rf-eyebrow">{tr("ONLINE È UN INIZIO.")}</p><h2>{tr("Il sito ti presenta.")}<br/><em>{tr("Il resto lo colleghiamo.")}</em></h2></div><p>{tr("Una presenza da curare,")}<br/>{tr("persone da raggiungere,")}<br/>{tr("lavoro da organizzare.")}</p></div><div className="sw-after-path">{[{icon:Globe2,title:tr("Il tuo sito"),text:tr("Il posto in cui riconoscerti."),href:'#prezzi-siti',label:tr("Partiamo da qui")},{icon:Megaphone,title:tr("Il marketing"),text:tr("Un motivo per farti scoprire."),href:'/marketing',label:tr("Diamo voce al progetto")},{icon:Workflow,title:tr("La gestione"),text:tr("Ogni richiesta, nel flusso giusto."),href:'/software',label:tr("Organizziamo il lavoro")}].map((item,i)=><div key={item.title}><span>0{i+1}<item.icon size={22}/></span><h3>{item.title}</h3><p>{item.text}</p>{item.href.startsWith('#')?<a href={localizeHref(item.href)}>{item.label}<ArrowUpRight size={15}/></a>:<Link to={item.href}>{item.label}<ArrowUpRight size={15}/></Link>}</div>)}</div></div></section>
  <section className="sw-closing"><div className="rf-wrap"><div><p className="rf-eyebrow">{tr("PROSSIMA FINESTRA DA APRIRE: LA TUA.")}</p><h2>{tr("Ti va di")}<br/><em>{tr("vederlo online?")}</em></h2><p>{tr("Raccontaci cosa fai e cosa vorresti costruire.")}<br/>{tr("Mettiamo a fuoco il progetto, prima di scrivere la prima riga.")}</p></div><div><Link className="rf-button rf-button-cream" to="/?service=sites#contatti">{tr("Parliamo del tuo sito")}<ArrowUpRight size={21}/></Link><a href={localizeHref("#prezzi-siti")}>{tr("Prima voglio vedere i prezzi")}<ArrowDown size={16}/></a><span>{tr("Una conversazione per capire da dove iniziare.")}</span></div></div></section>
 </div>;
}
