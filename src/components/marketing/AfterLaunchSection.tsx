// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
export function AfterLaunchSection(){
 const ref=useRef<HTMLElement>(null);const reduced=useReducedMotion();
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','end start']});
 const rotate=useTransform(scrollYProgress,[0,1],[-5,3]);const y=useTransform(scrollYProgress,[0,1],[25,-25]);
 return <section ref={ref} className="rf-afterlaunch"><div className="rf-wrap"><div><p className="rf-eyebrow">{tr("ONLINE È UN INIZIO. NON UN TRAGUARDO.")}</p><h2>{tr("Il lancio è solo")}<br/><em>{tr("il primo giorno.")}</em></h2><p>{tr("Una piattaforma vive di aggiornamenti, contenuti e persone che la trovano. Il lavoro continua anche dopo la pubblicazione.")}</p><div className="rf-afterlaunch-steps"><span>01 <strong>{tr("La costruiamo.")}</strong>  {tr("Sito e funzioni su misura.")}</span><span>02 <strong>{tr("La seguiamo.")}</strong>  {tr("Gestione tecnica e aggiornamenti.")}</span><span>03 <strong>{tr("La facciamo conoscere.")}</strong>  {tr("Marketing e comunicazione.")}</span></div><Link to="/marketing" className="rf-button rf-button-dark">{tr("Dopo il lancio, si continua")} <ArrowUpRight size={18}/></Link></div><motion.div className="rf-afterlaunch-project" style={reduced?{}:{rotate,y}}><Link to="/marketing" data-cursor="SCOPRI ↗"><img src="/images/marketing/marketing-atelier.webp" alt={tr("Un set creativo con megafono lilla e nastro corallo, realizzato per il nostro studio")} width={1536} height={1024} loading="lazy"/><div><span>{tr("IL NOSTRO STUDIO / RE: FLAXEL")}</span><strong>{tr("La tua storia.")}<br/>{tr("Il prossimo capitolo.")}</strong><ArrowUpRight size={26}/></div></Link><p>{tr("Contenuti, campagne e gestione tecnica: troviamo il ritmo giusto per la tua attività.")}</p></motion.div></div></section>;
}
