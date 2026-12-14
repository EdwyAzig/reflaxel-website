// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Check, LockKeyhole, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Seo } from '@/components/Seo';
import { GrowthNetwork } from '@/sections/EcosystemHubSection';
import { partnerPrograms, programNames, programApplicationUrl, partnerOnboardingSteps, supplierFlywheel, type PartnerProgramId } from '@/data/partners';
import { AffiliateCalculator } from '@/components/marketing/AffiliateCalculator';
import { ContactForm } from '@/components/contact/ContactForm';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getAppUrl } from '@/config/appUrl';
export function PartnersPage(){
 const reduced=useReducedMotion();
 const [active,setActive]=useState(1);const [params]=useSearchParams();
 const requested=params.get('program');const program=partnerPrograms.some(item=>item.id===requested)?requested as PartnerProgramId:'affiliate';
 const preview=partnerPrograms[active];
 return <div className="rf-site rf-partners-page"><Seo title={tr("Growth Hub — Referral, affiliati, partner e fornitori | RE: Flaxel")} description={tr("Entra nell’ecosistema RE: Flaxel: referral da €250 di credito, affiliati al 15%, solution partner e fornitori. Scopri condizioni e candidatura.")} path="/partners"/>
 <section className="rf-growth-hero rf-wrap" aria-labelledby="growth-page-title">
  <div>
   <h1 id="growth-page-title">Growth Hub <em>{tr('La tua rete, più possibilità.')}</em></h1>
   <p className="rf-hero-description">{tr("Presentaci un cliente, porta la tua competenza o fai entrare il tuo catalogo. Referral, affiliazioni e partnership: ogni contributo ha il suo percorso.")}</p>
   <div className="rf-hero-actions" data-mobile-cta-trigger><a className="rf-button rf-button-dark" href={localizeHref("#programmi")}>{tr("Trova il tuo percorso")} <ArrowDown size={17} aria-hidden="true"/></a><a className="rf-text-link" href={localizeHref("#simulatore")}>{tr("Simula le commissioni")} <ArrowUpRight size={15} aria-hidden="true"/></a></div>
  </div>
  <div className="rf-growth-explorer">
   <GrowthNetwork active={active} onSelect={setActive}/>
   <div className="rf-growth-program-preview" aria-live="polite">
    <div><strong>{programNames[preview.id]}</strong><p>{preview.lead}</p></div>
    <Link to={preview.href}>{tr('Condizioni del programma')} <ArrowUpRight size={17} aria-hidden="true"/></Link>
   </div>
  </div>
 </section>
 <nav className="rf-growth-program-nav" aria-label={tr("Programmi del Growth Hub")}><div className="rf-wrap">{partnerPrograms.map(item=><a key={item.id} href={localizeHref(`#${item.id}`)}><item.icon size={19}/><span>{programNames[item.id]}</span><strong>{item.metric}</strong></a>)}</div></nav>
 <section className="rf-growth-programs rf-wrap" id="programmi"><div className="rf-section-heading"><div><p className="rf-eyebrow">{tr("QUATTRO PERCORSI. OGNUNO CON LE SUE REGOLE.")}</p><h2>{tr("Trova il tuo modo")}<br/><em>{tr("di far parte del progetto.")}</em></h2></div><p>{tr("Prima capisci come funziona.")}<br/>{tr("Poi scegli se partire con noi.")}</p></div>{partnerPrograms.map((item,i)=><article className={`rf-program-detail rf-program-${item.id}`} id={item.id} key={item.id}><div className="rf-program-detail-number">0{i+1}<item.icon size={35} strokeWidth={1.1}/></div><div className="rf-program-detail-copy"><p className="rf-eyebrow">{item.label}</p><h3>{item.title}</h3><p>{item.lead}</p><ul>{item.points.map(point=><li key={point}><Check size={16}/>{point}</li>)}</ul><Link className="rf-button rf-button-dark" to={programApplicationUrl(item.id)}>{item.id==='affiliate'?tr("Richiedi un invito"):item.id==='supplier'?tr("Porta il tuo catalogo"):item.id==='solution'?tr("Diventa partner"):tr("Attiva il tuo percorso referral")}<ArrowUpRight size={18}/></Link></div><div className="rf-program-detail-value"><strong>{item.metric}</strong><span>{item.metricLabel}</span><small>{i===0?tr("CREDITO COMMERCIALE"):i===1?tr("SUI CANONI NETTI INCASSATI"):i===2?tr("PRIMO ANNO / CERTIFIED"):tr("ACCORDO SU PROGETTO")}</small></div></article>)}</section>
 <AffiliateCalculator/>
 <section className="rf-supplier-loop"><div className="rf-wrap"><p className="rf-eyebrow">{tr("PERCHÉ I FORNITORI FANNO PARTE DEL SISTEMA.")}</p><div className="rf-section-heading"><h2>{tr("Un catalogo non è un file.")}<br/><em>{tr("È l’inizio di un ordine.")}</em></h2><p>{tr("Fornitori e showroom si incontrano dentro il lavoro quotidiano.")}</p></div><div className="rf-supplier-flow">{supplierFlywheel.map((node,i)=><motion.div key={node.id} initial={reduced?false:{opacity:0,y:25}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:reduced?0:i*.12,duration:reduced?0:.6}}><span>0{i+1}</span><h3>{node.label}</h3><p>{node.desc}</p>{i<3&&<ArrowRight size={22}/>}</motion.div>)}</div><Link className="rf-text-link" to={programApplicationUrl('supplier')}>{tr("Parliamo del tuo catalogo")} <ArrowUpRight size={16}/></Link></div></section>
 <section className="rf-partner-onboarding rf-wrap"><div className="rf-section-heading"><h2>{tr("Da «ci sono»")}<br/><em>{tr("a «si parte».")}</em></h2><p>{tr("Una collaborazione comincia dalle persone.")}<br/>{tr("E da un accordo chiaro.")}</p></div><div className="rf-three-columns">{partnerOnboardingSteps.map(item=><article key={item.step}><span className="rf-index">/0{item.step}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>
 <section className="rf-growth-application" id="candidatura"><div className="rf-wrap"><div><p className="rf-eyebrow">{tr("COSTRUIAMO LA PROSSIMA CONNESSIONE.")}</p><h2>{tr("Il prossimo passo")}<br/>{tr("può partire")} <em>{tr("da te.")}</em></h2><p>{tr("Seleziona il programma, presentati e raccontaci cosa puoi portare nella rete. Ti ricontattiamo per capire come collaborare.")}</p><div className="rf-existing-partner"><LockKeyhole size={20}/><div><strong>{tr("Fai già parte dell’ecosistema?")}</strong><a href={localizeHref(getAppUrl())}>{tr("Accedi all’area riservata")} <ArrowUpRight size={15}/></a></div></div></div><div className="rf-growth-application-form"><ContactForm defaultService="growth" defaultProgram={program} leadContext={{source:'growth-hub',pathname:'/partners',referrer:typeof document!=='undefined'?document.referrer:undefined}}/></div></div></section>
 </div>;
}
