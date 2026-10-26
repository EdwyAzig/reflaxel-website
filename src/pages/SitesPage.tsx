import '@/styles/websites.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDown, Check, Code2, Monitor, Smartphone, Braces, Pause, Play, ChevronDown, Globe2, Megaphone, Workflow } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { WebDesignPreview } from '@/components/websites/WebDesignPreview';
import { WebsitePortfolio } from '@/components/websites/WebsitePortfolio';
import { WebsitePricing } from '@/components/websites/WebsitePricing';
import { WebsiteEngineering, WebsiteAtmosphere, websiteTrust } from '@/components/websites/WebsiteEngineering';
import { websitePlans, websitePlanPrice, websitePromotionState, type WebsiteStyle } from '@/data/websiteOffers';
const faqs=[
 {q:'La gestione mensile serve per tutti i siti?',a:'Per una vetrina statica non imponiamo un canone di gestione: hosting, dominio e manutenzione sono definiti a parte. Blog e riviste con database prevedono 79 €/mese; e-commerce 99 €/mese. I canoni comprendono 30 € di infrastruttura/database e rispettivamente 49 o 69 € di gestione tecnica e assistenza.'},
 {q:'Cosa comprende la gestione dei siti dinamici?',a:'Infrastruttura e database, aggiornamenti, controlli, backup e assistenza tecnica secondo l’ambito concordato. Frequenza dei controlli, modalità di backup e interventi inclusi sono scritti nella proposta. Il primo periodo è di 3 mesi, con pagamento mensile. Scrittura articoli, caricamenti continuativi di catalogo e gestione operativa degli ordini si valutano a parte.'},
 {q:'Quando un progetto diventa un gestionale?',a:'Un blog o un e-commerce possono avere accessi e database restando siti web. Quando servono processi interni, ruoli articolati, magazzino, automazioni o integrazioni aziendali complesse, progettiamo un sistema software dedicato, con un’offerta distinta.'},
 {q:'Come iniziamo, e cosa ricevo prima del lancio?',a:'Partiamo da obiettivi e materiali, definiamo struttura, ambito, tempi e costi. Ti mostriamo un’anteprima e raccogliamo le revisioni concordate. Prima della pubblicazione controlliamo navigazione, moduli e resa sui dispositivi; definiamo anche accessi e gestione successiva.'},
];
export function SitesPage(){
 const reduced=useReducedMotion();const [paused,setPaused]=useState(false);const motionEnabled=!reduced&&!paused;
 const [style,setStyle]=useState<WebsiteStyle>('studio');
 return <div className={'rf-site rf-web-page sw-page '+(!motionEnabled?'sw-motion-off':'')}>
  <Seo title="Siti web, blog ed e-commerce — RE: Flaxel | EDO Industries" description={'Siti web su misura: Portfolio 550 €, Business '+websitePlanPrice(websitePlans[1]).setup+' €, E-commerce '+websitePlanPrice(websitePlans[2]).setup+' €.'+(websitePromotionState().active?' Promo per i prossimi 5 clienti.':'')+' Design, sviluppo e gestione dedicata.'} path="/siti-web"/>
  <WebsiteAtmosphere/>
  <section className="sw-hero" id="web-design"><div className="sw-grid-paper" aria-hidden="true"/><div className="rf-wrap sw-hero-layout">
   <div className="sw-hero-copy"><p className="rf-eyebrow"><Code2 size={15}/> 02 / SITI WEB & ESPERIENZE DIGITALI</p><h1>Il tuo mondo.<br/><em>Progettato<br/>{' '}per il web.</em></h1><p className="rf-hero-description">Il carattere della tua attività, in ogni pagina.<br/>Progettiamo siti belli da esplorare, semplici da usare e costruiti per quello che devi fare.</p><div className="rf-hero-actions"><a className="rf-button rf-button-dark" href="#prezzi-siti">Trova il tuo punto di partenza<ArrowUpRight size={18}/></a><a href="#progetti" className="sw-text-link">Guarda i lavori<ArrowDown size={16}/></a></div><div className="sw-hero-notes"><span><Monitor size={15}/> Computer e telefono</span><span><Braces size={16}/> Design e sviluppo su misura</span></div><p className="sw-hero-signature"><span/> UN PO’ DI TE. IN OGNI PIXEL.</p></div>
   <WebDesignPreview style={style} onStyleChange={setStyle} motionEnabled={motionEnabled}/>
  </div><div className="rf-wrap sw-hero-bottom"><span>IDENTITÀ / STRUTTURA / TECNOLOGIA</span><button type="button" onClick={()=>setPaused(value=>!value)} disabled={reduced}>{motionEnabled?<Pause size={13}/>:<Play size={13}/>} {reduced?'Movimento ridotto':paused?'Riattiva animazioni':'Pausa animazioni'}</button></div></section>
  <nav className="rf-wrap sw-page-nav" aria-label="Esplora la pagina siti web"><a href="#progetti"><span>01</span>I progetti</a><a href="#come-lo-costruiamo"><span>02</span>Come lo costruiamo</a><a href="#prezzi-siti"><span>03</span>Prezzi e gestione</a><a href="#lavorare-insieme"><span>04</span>Lavorare insieme</a></nav>
  <WebsitePortfolio motionEnabled={motionEnabled}/>
  <WebsiteEngineering/>
  <WebsitePricing style={style}/>
  <section className="sw-trust" id="lavorare-insieme"><div className="rf-wrap"><div className="sw-section-heading"><div><p className="rf-eyebrow">PUOI CHIEDERE. PUOI VEDERE. PUOI CAPIRE.</p><h2>Le cose chiare.<br/><em>Prima di andare online.</em></h2></div><p>Il progetto è tuo.<br/>Devi sapere dove siamo,<br/>cosa stiamo facendo e cosa succede dopo.</p></div><div className="sw-trust-grid">{websiteTrust.map((item,i)=>{const Icon=item.icon;return <motion.article key={item.title} initial={motionEnabled?{opacity:0,y:24}:false} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.2}} transition={{duration:.45,delay:i*.06}}><span>0{i+1}<Icon size={25} strokeWidth={1.2}/></span><h3>{item.title}</h3><p>{item.text}</p></motion.article>;})}</div><div className="sw-faq">{faqs.map(item=><details key={item.q}><summary>{item.q}<ChevronDown size={19}/></summary><p>{item.a}</p></details>)}</div></div></section>
  <section className="sw-after"><div className="rf-wrap"><div className="sw-section-heading"><div><p className="rf-eyebrow">ONLINE È UN INIZIO.</p><h2>Il sito ti presenta.<br/><em>Il resto lo colleghiamo.</em></h2></div><p>Una presenza da curare,<br/>persone da raggiungere,<br/>lavoro da organizzare.</p></div><div className="sw-after-path">{[{icon:Globe2,title:'Il tuo sito',text:'Il posto in cui riconoscerti.',href:'#prezzi-siti',label:'Partiamo da qui'},{icon:Megaphone,title:'Il marketing',text:'Un motivo per farti scoprire.',href:'/marketing',label:'Diamo voce al progetto'},{icon:Workflow,title:'La gestione',text:'Ogni richiesta, nel flusso giusto.',href:'/software',label:'Organizziamo il lavoro'}].map((item,i)=><div key={item.title}><span>0{i+1}<item.icon size={22}/></span><h3>{item.title}</h3><p>{item.text}</p>{item.href.startsWith('#')?<a href={item.href}>{item.label}<ArrowUpRight size={15}/></a>:<Link to={item.href}>{item.label}<ArrowUpRight size={15}/></Link>}</div>)}</div></div></section>
  <section className="sw-closing"><div className="rf-wrap"><div><p className="rf-eyebrow">PROSSIMA FINESTRA DA APRIRE: LA TUA.</p><h2>Ti va di<br/><em>vederlo online?</em></h2><p>Raccontaci cosa fai e cosa vorresti costruire.<br/>Mettiamo a fuoco il progetto, prima di scrivere la prima riga.</p></div><div><Link className="rf-button rf-button-cream" to="/?service=sites#contatti">Parliamo del tuo sito<ArrowUpRight size={21}/></Link><a href="#prezzi-siti">Prima voglio vedere i prezzi<ArrowDown size={16}/></a><span>Una conversazione per capire da dove iniziare.</span></div></div></section>
 </div>;
}
