import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ArrowRight, LockKeyhole, Mail, FolderOpen, MessagesSquare, Gift, Route, Check, ShieldCheck, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { company } from '@/data/company';
import { portalAuth, portalAvailability, type PortalSession } from './connection';
import './client-access.css';

const features=[
 {id:'project',label:tr("Il tuo progetto"),icon:Route,tag:tr("DAL PRIMO BRIEF AL LAVORO FATTO."),title:tr("Sapere a che punto siamo. È già un bel passo."),text:tr("Lo spazio per seguire le fasi del lavoro, ritrovare gli aggiornamenti condivisi e capire cosa viene dopo."),detail:tr("Brief · Design · Produzione · Revisione · Consegna")},
 {id:'materials',label:tr("I tuoi materiali"),icon:FolderOpen,tag:tr("LE COSE GIUSTE, NEL POSTO GIUSTO."),title:tr("Meno «dove ti ho mandato il logo?». Più ordine."),text:tr("Foto, testi, riferimenti e documenti del progetto, raccolti in uno spazio dedicato alla tua attività."),detail:tr("Logo, immagini, testi e documenti")},
 {id:'conversation',label:tr("Il filo diretto"),icon:MessagesSquare,tag:tr("LE PERSONE, DALL’ALTRA PARTE."),title:tr("Una domanda trova sempre il suo posto."),text:tr("Uno spazio per raccogliere richieste e risposte dello studio, con il contesto del tuo progetto sempre vicino."),detail:tr("Richieste, risposte e prossimi passi")},
 {id:'growth',label:tr("Il tuo Growth Hub"),icon:Gift,tag:tr("LE CONNESSIONI BELLE FANNO STRADA."),title:tr("Le persone giuste aprono nuove possibilità."),text:tr("Il punto da cui seguire le segnalazioni verificate, i crediti commerciali e le condizioni del tuo percorso nella rete."),detail:tr("Referral, crediti e collaborazioni")},
];

function PortalAccount({help}:{help:string}){
 const params=new URLSearchParams(window.location.search);
 const passwordLink=params.get('accesso')==='password';
 const [session,setSession]=useState<PortalSession|null>(null);
 const [checking,setChecking]=useState(portalAvailability.canSignIn);
 const [mode,setMode]=useState<'login'|'recover'>(passwordLink?'recover':'login');
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');

 useEffect(()=>{
  let active=true;
  portalAuth.getSession().then(result=>{
   if(active)setSession(result);
  }).catch(()=>{
   if(active)setError(tr('L’area clienti non è raggiungibile. Riprova tra poco.'));
  }).finally(()=>{
   if(active)setChecking(false);
  });
  return()=>{active=false;};
 },[]);

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  setBusy(true);setError('');setNotice('');
  try{
   if(passwordLink&&session){
    await portalAuth.updatePassword(password);
    window.history.replaceState(null,'',window.location.pathname);
    setMode('login');
    setNotice(tr('Password aggiornata.'));
   }else if(mode==='recover'){
    const callback=new URL(localizeHref('/area-clienti')??'/area-clienti',window.location.origin);
    callback.searchParams.set('accesso','password');
    await portalAuth.requestPasswordReset(email,callback.href);
    setNotice(tr('Se l’account è attivo, riceverai un’email con il collegamento per impostare la password.'));
   }else{
    setSession(await portalAuth.signInWithPassword({email,password}));
   }
  }catch{
   setError(tr(mode==='login'?'Controlla email e password oppure chiedi assistenza allo studio.':'Operazione non riuscita. Riprova tra poco o contatta lo studio.'));
  }finally{setPassword('');setBusy(false);}
 }

 async function exit(){
  setError('');
  try{await portalAuth.signOut();setSession(null);}
  catch{setError(tr('Impossibile chiudere la sessione. Riprova.'));}
 }

 if(checking)return <p className="ca-availability" role="status">{tr('Verifico il tuo accesso…')}</p>;
 if(!portalAvailability.canSignIn)return <div className="ca-availability" role="status"><p>{tr(portalAvailability.message)}</p><a href={help}>{tr('Scrivici, siamo qui')}</a></div>;

 const setPasswordMode=passwordLink&&!!session;
 if(session&&!setPasswordMode)return <div className="ca-session-summary">
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{error}</p>}
  <p>{session.clientName}</p>
  {session.projectName&&<h3>{session.projectName}</h3>}
  <p>{session.projectUpdate||tr('Lo studio pubblicherà qui il prossimo aggiornamento.')}</p>
  <div className="ca-card-contact"><a href={help}>{tr('Contatta lo studio')}</a><button type="button" onClick={()=>void exit()}>{tr('Esci')}</button></div>
 </div>;

 return <>
  {error&&<p className="ca-availability" role="alert">{error}</p>}
  {notice&&<p className="ca-availability" role="status">{notice}</p>}
  <form aria-label={tr('Accesso all’area clienti')} onSubmit={submit}>
   {!setPasswordMode&&<label htmlFor="ca-email">{tr('La tua email')}<div><Mail size={16} aria-hidden="true"/><input id="ca-email" name="email" type="email" value={email} onChange={event=>setEmail(event.target.value)} required disabled={busy} autoComplete="username"/></div></label>}
   {(mode==='login'||setPasswordMode)&&<label htmlFor="ca-password">{tr(setPasswordMode?'Nuova password':'Password')}<div>
    <LockKeyhole size={15} aria-hidden="true"/>
    <input id="ca-password" name="password" type={visible?'text':'password'} value={password} onChange={event=>setPassword(event.target.value)} minLength={setPasswordMode?12:undefined} required disabled={busy} autoComplete={setPasswordMode?'new-password':'current-password'}/>
    <button className="ca-show-password" type="button" aria-label={tr(visible?'Nascondi password':'Mostra password')} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button>
   </div></label>}
   <button type="submit" className="ca-login-button" disabled={busy}>{tr(setPasswordMode?'Imposta la password':mode==='recover'?'Invia il link di recupero':'Accedi al tuo spazio')}<ArrowUpRight size={18} aria-hidden="true"/></button>
  </form>
  {!setPasswordMode&&<button type="button" className="ca-recover-link" onClick={()=>{setMode(mode==='login'?'recover':'login');setNotice('');setError('');setPassword('');}}>{tr(mode==='login'?'Hai dimenticato la password?':'Torna all’accesso')}</button>}
  <p className="ca-form-note">{tr('Riceverai le indicazioni per il primo accesso dallo studio.')} <Link to="/privacy">{tr('Privacy')}</Link></p>
  <div className="ca-card-contact"><a href={help}>{tr('Scrivici, siamo qui')}<ArrowUpRight size={16} aria-hidden="true"/></a></div>
 </>;
}

export default function ClientAccessPage(){
 const [active,setActive]=useState(0),feature=features[active];
 const help='mailto:'+company.contact.email+'?subject='+encodeURIComponent(tr("Accesso alla mia area clienti RE: Flaxel"));
 return <div className="ca-page">
  <Seo title={tr("Il tuo spazio — Area clienti | RE: Flaxel")} description={tr("Uno spazio dedicato al tuo progetto: avanzamento, materiali, comunicazioni e Growth Hub. Scopri l’area clienti RE: Flaxel.")} path="/area-clienti" noIndex/>
  <a className="ca-skip" href={localizeHref("#client-access-main")}>{tr("Vai al contenuto")}</a>
  <header className="ca-header"><Link to="/" aria-label={tr("RE: Flaxel — torna al sito")}><img src="/brand/reflaxel-full-light-web.webp" alt="RE: Flaxel | EDO Industries" width={900} height={246}/></Link><nav aria-label={tr("Navigazione area clienti")}><LanguageSwitcher/><Link to="/" aria-label={tr("Torna al sito")}><ArrowLeft size={14}/><span>{tr("Torna al sito")}</span></Link><a className="ca-area-label" href={localizeHref("#accesso-clienti")} aria-label={tr("Vai al modulo di accesso")}><LockKeyhole size={13}/>{tr("ACCESSO CLIENTI")}</a></nav></header>
  <main id="client-access-main" className="ca-main">
   <section className="ca-introduction" aria-labelledby="ca-title"><p className="ca-eyebrow"><span/>{tr("IL PROGETTO CONTINUA. ANCHE DA QUI.")}</p><h1 id="ca-title">{tr("La tua idea.")}<br/>{tr("Il nostro lavoro.")}<br/><em>{tr("Un posto tutto suo.")}</em></h1><p className="ca-lead">{tr("Ci sono idee che diventano siti. Attività che trovano la propria voce. Progetti che crescono, un passo alla volta.")}</p><p className="ca-description">{tr("L’area clienti nasce per tenere tutto questo vicino: il lavoro che stiamo facendo insieme e le persone che se ne prendono cura.")}</p>
    <div className="ca-intro-footer"><span><ShieldCheck size={17}/>{tr("Uno spazio dedicato alla tua attività.")}</span><a href={localizeHref("#come-funziona")}>{tr("Scopri cosa troverai")}<ArrowRight size={15}/></a></div>
    <div className="ca-thread" aria-hidden="true"><svg viewBox="0 0 500 90" fill="none"><path d="M0 72 C100 100 112 7 222 32 S341 105 500 4"/><circle cx="222" cy="32" r="4"/></svg><span>{tr("LE IDEE PRENDONO FORMA.")}<br/><em>{tr("Le seguiamo, insieme.")}</em></span></div>
   </section>
   <section className="ca-access-card" id="accesso-clienti" aria-labelledby="ca-login-title">
    <div className="ca-card-top"><span className="ca-lock"><LockKeyhole size={23} strokeWidth={1.3}/></span><span className="ca-status"><i/>{tr(portalAvailability.label)}</span></div>
    <p className="ca-eyebrow">{tr("GIÀ PARTE DEL PROGETTO?")}</p><h2 id="ca-login-title">{tr("Il tuo spazio.")}<br/><em>{tr("Ci ritroviamo qui.")}</em></h2><p className="ca-card-description">{tr("L’ingresso riservato ai clienti RE: Flaxel.")}</p>
    <PortalAccount help={help}/>
   </section>
   <section className="ca-discover" id="come-funziona" aria-labelledby="ca-discover-title"><div className="ca-discover-heading"><div><p className="ca-eyebrow">{tr("UNO SPAZIO. TUTTO IL PERCORSO.")}</p><h2 id="ca-discover-title">{tr("Meno cose sparse.")}<br/><em>{tr("Più spazio al progetto.")}</em></h2></div><p>{tr("Stiamo preparando un punto d’incontro semplice, per lavorare bene e ritrovare ciò che conta.")}</p></div>
    <div className="ca-feature-layout"><div className="ca-feature-nav" role="tablist" aria-orientation="vertical" aria-label={tr("Cosa troverai nell’area clienti")}>{features.map((item,i)=><button role="tab" id={'ca-tab-'+item.id} aria-controls="ca-feature-panel" aria-selected={active===i} key={item.id} onClick={()=>setActive(i)} onKeyDown={e=>{if(['ArrowDown','ArrowUp',tr("Home"),'End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?features.length-1:(i+(e.key==='ArrowDown'?1:features.length-1))%features.length;setActive(next);document.getElementById('ca-tab-'+features[next].id)?.focus();}}} tabIndex={active===i?0:-1}><span><item.icon size={21} strokeWidth={1.4}/></span><strong>{item.label}</strong><ChevronRight size={17}/></button>)}</div><div className={'ca-feature-panel ca-feature-'+feature.id} role="tabpanel" id="ca-feature-panel" aria-labelledby={'ca-tab-'+feature.id} tabIndex={0}><span className="ca-feature-index">0{active+1} / 04</span><p className="ca-eyebrow">{feature.tag}</p><h3>{feature.title}</h3><p>{feature.text}</p><span className="ca-feature-detail"><Check size={15}/>{feature.detail}</span></div></div>
   </section>
   <section className="ca-human"><div><p className="ca-eyebrow">{tr("DIETRO LO SCHERMO, CI SIAMO NOI.")}</p><h2>{tr("Le cose belle si fanno")}<br/><em>{tr("restando in contatto.")}</em></h2><p>{tr("Hai una domanda su un lavoro in corso o vuoi capire da dove iniziare? Non serve aspettare l’area clienti.")}</p><a className="ca-contact-button" href={localizeHref(help)}>{tr("Parliamone")}<ArrowUpRight size={17}/></a></div><figure><img src="/images/websites/web-studio-space.webp" alt={tr("Uno spazio luminoso e curato, concept dello studio RE: Flaxel")} loading="lazy" width={800} height={600}/><figcaption>{tr("Ci mettiamo")} <em>{tr("cura.")}</em><span>{tr("DAL PRIMO BRIEF. IN OGNI DETTAGLIO.")}</span></figcaption></figure></section>
  </main>
  <footer className="ca-footer"><span>RE: Flaxel <i>{tr("by EDO Industries")}</i></span><p>{tr("Le idee belle meritano di diventare reali.")}</p><nav aria-label={tr("Informazioni")}><Link to="/privacy">{tr("Privacy")}</Link><a href={localizeHref(help)}>{tr("Contattaci")}<ArrowUpRight size={12}/></a></nav></footer>
 </div>;
}
