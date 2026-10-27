// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Mail, Boxes, ShoppingCart, QrCode, PackageCheck, Truck, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { marketingWorkflowSteps } from '@/data/workflow';
import { useReducedMotion } from '@/hooks/useReducedMotion';
const icons=[Mail,Boxes,ShoppingCart,QrCode,PackageCheck,Truck];
const context=[tr("DAL FORNITORE AL SISTEMA"),tr("LA MERCE, AL POSTO GIUSTO"),tr("DALLA RICHIESTA ALL’ORDINE"),tr("UN CODICE, UN RIFERIMENTO"),tr("DALL’UFFICIO AL MAGAZZINO"),tr("IL CERCHIO SI CHIUDE")];
export function WorkflowSection({motionEnabled=true}:{motionEnabled?:boolean}){
 const reduced=useReducedMotion();const [active,setActive]=useState(0);const [playing,setPlaying]=useState(true);
 const section=useRef<HTMLElement>(null);const visible=useInView(section,{amount:.2});
 const moving=motionEnabled&&!reduced;const auto=moving&&playing;
 useEffect(()=>{if(!auto||!visible)return;const timer=setInterval(()=>{if(!document.hidden)setActive(value=>(value+1)%marketingWorkflowSteps.length);},4500);return()=>clearInterval(timer);},[auto,visible]);
 const current=marketingWorkflowSteps[active];const Icon=icons[active];
 return <section className="sx-workflow" id="workflow" ref={section} aria-labelledby="software-workflow-title"><div className="rf-wrap">
  <div className="sx-section-heading"><div><p className="rf-eyebrow">{tr("02 / IL FILO CHE UNISCE IL LAVORO")}</p><h2 id="software-workflow-title">{tr("Ogni passaggio.")}<br/><em>{tr("Nello stesso flusso.")}</em></h2></div><div><p>{tr("Dalla merce che arriva al materiale consegnato.")}<br/>{tr("Scegli una fase e segui il percorso.")}</p><button className="sx-flow-play" type="button" aria-pressed={auto} disabled={!moving} onClick={()=>setPlaying(value=>!value)}>{auto?<Pause size={13}/>:<Play size={13}/>} {auto?tr("Pausa percorso"):tr("Avvia percorso")}</button></div></div>
  <div className="sx-flow-steps" role="group" aria-label={tr("Le fasi del lavoro")}>{marketingWorkflowSteps.map((step,i)=>{const StepIcon=icons[i];return <button type="button" key={step.id} aria-pressed={active===i} onClick={()=>{setActive(i);setPlaying(false);}}><span className="sx-flow-step-icon"><StepIcon size={22} strokeWidth={1.3}/><small>0{step.id}</small></span><strong>{step.title}</strong><span className="sx-flow-connector" aria-hidden="true"><i/></span></button>;})}</div>
  <div className="sx-flow-detail" aria-live={auto?'off':'polite'}><AnimatePresence mode="wait" initial={false}><motion.div key={current.id} initial={moving?{opacity:0,y:7}:false} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:moving?.2:0}} className="sx-flow-detail-inner"><div className="sx-flow-document" aria-hidden="true"><span>{tr("RE: FLAXEL / WORKFLOW")}</span><Icon size={48} strokeWidth={1}/><div><i/><i/><i/></div><small>{tr("FASE 0")}{current.id} / 06<ArrowRight size={14}/></small></div><div><p className="rf-eyebrow">{context[active]}</p><h3>{current.title}</h3><p>{current.description}</p><Link to="/demo">{tr("Esplora il gestionale")}<ArrowUpRight size={17}/></Link></div><span className="sx-flow-big-number" aria-hidden="true">0{current.id}</span></motion.div></AnimatePresence></div>
  <p className="sx-flow-note">{tr("Percorso illustrativo. Funzioni disponibili e moduli in sviluppo sono distinti nella demo e nei piani.")}</p>
 </div></section>;
}
