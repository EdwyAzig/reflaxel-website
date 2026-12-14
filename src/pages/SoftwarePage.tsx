// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Seo } from '@/components/Seo';
import { HeroSection, SoftwareFamily } from '@/sections/HeroSection';
import { OperationsSection } from '@/sections/OperationsSection';
import { WorkflowSection } from '@/sections/WorkflowSection';
import { PricingPreviewSection } from '@/sections/PricingPreviewSection';
import { FaqSection } from '@/sections/FaqSection';
import { ServiceLinks } from '@/components/marketing/ServiceLinks';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CirclePlay } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import '@/styles/software.css';
export function SoftwarePage() {
  const reduced=useReducedMotion();
  const [paused,setPaused]=useState(false);
  const motionEnabled=!reduced&&!paused;
  return <div className={"rf-site rf-software-page "+(!motionEnabled?"sx-motion-off":"")}><Seo title={tr("Software gestionale — RE: Flaxel | EDO Industries")} description={tr("Clienti, ordini, magazzino e logistica in un unico flusso. Esplora il gestionale RE: Flaxel e prova la demo interattiva.")} path="/software" /><HeroSection motionEnabled={motionEnabled} reduced={reduced} onToggleMotion={()=>setPaused(value=>!value)} /><OperationsSection /><WorkflowSection motionEnabled={motionEnabled} /><PricingPreviewSection /><SoftwareFamily /><FaqSection motionEnabled={motionEnabled} /><ServiceLinks current="software" /><section className="sx-closing"><div className="rf-wrap"><div><p className="rf-eyebrow">{tr("IL PROSSIMO PASSO È UNA PROVA.")}</p><h2>{tr("Meno cose sparse.")}<br/><em>{tr("Più lavoro che scorre.")}</em></h2><p>{tr("Esplora il gestionale con dati di esempio.")}<br/>{tr("Poi parliamo di come lavori tu.")}</p></div><div><Link className="rf-button rf-button-cream" to="/demo">{tr("Prova il gestionale")}<CirclePlay size={20}/></Link><Link className="sx-closing-contact" to="/?service=software#contatti">{tr("Raccontaci il tuo lavoro")}<ArrowUpRight size={17}/></Link><span>{tr("Demo libera, senza registrazione.")}</span></div></div></section></div>;
}
