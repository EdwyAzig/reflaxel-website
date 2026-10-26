import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ArrowRight, LockKeyhole, Mail, FolderOpen, MessagesSquare, Gift, Route, Check, ShieldCheck, ChevronRight } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { company } from '@/data/company';
import { portalAvailability } from './connection';
import './client-access.css';

const features=[
 {id:'project',label:'Il tuo progetto',icon:Route,tag:'DAL PRIMO BRIEF AL LAVORO FATTO.',title:'Sapere a che punto siamo. È già un bel passo.',text:'Lo spazio per seguire le fasi del lavoro, ritrovare gli aggiornamenti condivisi e capire cosa viene dopo.',detail:'Brief · Design · Produzione · Revisione · Consegna'},
 {id:'materials',label:'I tuoi materiali',icon:FolderOpen,tag:'LE COSE GIUSTE, NEL POSTO GIUSTO.',title:'Meno «dove ti ho mandato il logo?». Più ordine.',text:'Foto, testi, riferimenti e documenti del progetto, raccolti in uno spazio dedicato alla tua attività.',detail:'Logo, immagini, testi e documenti'},
 {id:'conversation',label:'Il filo diretto',icon:MessagesSquare,tag:'LE PERSONE, DALL’ALTRA PARTE.',title:'Una domanda trova sempre il suo posto.',text:'Uno spazio per raccogliere richieste e risposte dello studio, con il contesto del tuo progetto sempre vicino.',detail:'Richieste, risposte e prossimi passi'},
 {id:'growth',label:'Il tuo Growth Hub',icon:Gift,tag:'LE CONNESSIONI BELLE FANNO STRADA.',title:'Le persone giuste aprono nuove possibilità.',text:'Il punto da cui seguire le segnalazioni verificate, i crediti commerciali e le condizioni del tuo percorso nella rete.',detail:'Referral, crediti e collaborazioni'},
];

export default function ClientAccessPage(){
 const [active,setActive]=useState(0),feature=features[active];
 const help='mailto:'+company.contact.email+'?subject='+encodeURIComponent('Accesso alla mia area clienti RE: Flaxel');
 return <div className="ca-page">
  <Seo title="Il tuo spazio — Area clienti | RE: Flaxel" description="Uno spazio dedicato al tuo progetto: avanzamento, materiali, comunicazioni e Growth Hub. Scopri l’area clienti RE: Flaxel." path="/area-clienti" noIndex/>
  <a className="ca-skip" href="#client-access-main">Vai al contenuto</a>
  <header className="ca-header"><Link to="/" aria-label="RE: Flaxel — torna al sito"><img src="/brand/reflaxel-full-light-web.webp" alt="RE: Flaxel | EDO Industries" width={900} height={246}/></Link><nav aria-label="Navigazione area clienti"><Link to="/" aria-label="Torna al sito"><ArrowLeft size={14}/><span>Torna al sito</span></Link><a className="ca-area-label" href="#accesso-clienti" aria-label="Vai al modulo di accesso"><LockKeyhole size={13}/>ACCESSO CLIENTI</a></nav></header>
  <main id="client-access-main" className="ca-main">
   <section className="ca-introduction" aria-labelledby="ca-title"><p className="ca-eyebrow"><span/>IL PROGETTO CONTINUA. ANCHE DA QUI.</p><h1 id="ca-title">La tua idea.<br/>Il nostro lavoro.<br/><em>Un posto tutto suo.</em></h1><p className="ca-lead">Ci sono idee che diventano siti. Attività che trovano la propria voce. Progetti che crescono, un passo alla volta.</p><p className="ca-description">L’area clienti nasce per tenere tutto questo vicino: il lavoro che stiamo facendo insieme e le persone che se ne prendono cura.</p>
    <div className="ca-intro-footer"><span><ShieldCheck size={17}/>Uno spazio dedicato alla tua attività.</span><a href="#come-funziona">Scopri cosa troverai<ArrowRight size={15}/></a></div>
    <div className="ca-thread" aria-hidden="true"><svg viewBox="0 0 500 90" fill="none"><path d="M0 72 C100 100 112 7 222 32 S341 105 500 4"/><circle cx="222" cy="32" r="4"/></svg><span>LE IDEE PRENDONO FORMA.<br/><em>Le seguiamo, insieme.</em></span></div>
   </section>
   <section className="ca-access-card" id="accesso-clienti" aria-labelledby="ca-login-title">
    <div className="ca-card-top"><span className="ca-lock"><LockKeyhole size={23} strokeWidth={1.3}/></span><span className="ca-status"><i/>{portalAvailability.label}</span></div>
    <p className="ca-eyebrow">GIÀ PARTE DEL PROGETTO?</p><h2 id="ca-login-title">Il tuo spazio.<br/><em>Ci ritroviamo qui.</em></h2><p className="ca-card-description">L’ingresso riservato ai clienti RE: Flaxel.</p>
    <div className="ca-availability" id="ca-access-status" role="status"><span>Un piccolo momento, stiamo preparando tutto.</span><p>{portalAvailability.message}</p></div>
    <form aria-label="Accesso all’area clienti" aria-describedby="ca-access-status" onSubmit={e=>e.preventDefault()}>
     <fieldset disabled><legend className="sr-only">Accesso disponibile dopo l’attivazione dell’area clienti</legend><label htmlFor="ca-email">La tua email<div><Mail size={16}/><input id="ca-email" name="email" type="email" placeholder="La tua email di lavoro" autoComplete="off"/></div></label><label htmlFor="ca-password">Password<div><LockKeyhole size={15}/><input id="ca-password" name="password" type="password" placeholder="La tua password personale" autoComplete="off"/></div></label><button type="submit" className="ca-login-button" aria-describedby="ca-access-status">Accedi al tuo spazio<ArrowUpRight size={18}/></button></fieldset>
    </form>
    <p className="ca-form-note">Riceverai le indicazioni per il primo accesso dallo studio.</p><div className="ca-card-contact"><span>Ti serve qualcosa nel frattempo?</span><a href={help}>Scrivici, siamo qui<ArrowUpRight size={16}/></a></div>
   </section>
   <section className="ca-discover" id="come-funziona" aria-labelledby="ca-discover-title"><div className="ca-discover-heading"><div><p className="ca-eyebrow">UNO SPAZIO. TUTTO IL PERCORSO.</p><h2 id="ca-discover-title">Meno cose sparse.<br/><em>Più spazio al progetto.</em></h2></div><p>Stiamo preparando un punto d’incontro semplice, per lavorare bene e ritrovare ciò che conta.</p></div>
    <div className="ca-feature-layout"><div className="ca-feature-nav" role="tablist" aria-orientation="vertical" aria-label="Cosa troverai nell’area clienti">{features.map((item,i)=><button role="tab" id={'ca-tab-'+item.id} aria-controls="ca-feature-panel" aria-selected={active===i} key={item.id} onClick={()=>setActive(i)} onKeyDown={e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?features.length-1:(i+(e.key==='ArrowDown'?1:features.length-1))%features.length;setActive(next);document.getElementById('ca-tab-'+features[next].id)?.focus();}}} tabIndex={active===i?0:-1}><span><item.icon size={21} strokeWidth={1.4}/></span><strong>{item.label}</strong><ChevronRight size={17}/></button>)}</div><div className={'ca-feature-panel ca-feature-'+feature.id} role="tabpanel" id="ca-feature-panel" aria-labelledby={'ca-tab-'+feature.id} tabIndex={0}><span className="ca-feature-index">0{active+1} / 04</span><p className="ca-eyebrow">{feature.tag}</p><h3>{feature.title}</h3><p>{feature.text}</p><span className="ca-feature-detail"><Check size={15}/>{feature.detail}</span></div></div>
   </section>
   <section className="ca-human"><div><p className="ca-eyebrow">DIETRO LO SCHERMO, CI SIAMO NOI.</p><h2>Le cose belle si fanno<br/><em>restando in contatto.</em></h2><p>Hai una domanda su un lavoro in corso o vuoi capire da dove iniziare? Non serve aspettare l’area clienti.</p><a className="ca-contact-button" href={help}>Parliamone<ArrowUpRight size={17}/></a></div><figure><img src="/images/websites/web-studio-space.webp" alt="Uno spazio luminoso e curato, concept dello studio RE: Flaxel" loading="lazy" width={800} height={600}/><figcaption>Ci mettiamo <em>cura.</em><span>DAL PRIMO BRIEF. IN OGNI DETTAGLIO.</span></figcaption></figure></section>
  </main>
  <footer className="ca-footer"><span>RE: Flaxel <i>by EDO Industries</i></span><p>Le idee belle meritano di diventare reali.</p><nav aria-label="Informazioni"><Link to="/privacy">Privacy</Link><a href={help}>Contattaci<ArrowUpRight size={12}/></a></nav></footer>
 </div>;
}
