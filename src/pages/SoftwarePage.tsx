import { Seo } from '@/components/Seo';
import { HeroSection } from '@/sections/HeroSection';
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
  return <div className={"rf-site rf-software-page "+(!motionEnabled?"sx-motion-off":"")}><Seo title="Software gestionale — RE: Flaxel | EDO Industries" description="Clienti, ordini, magazzino e logistica in un unico flusso. Esplora il gestionale RE: Flaxel e prova la demo interattiva." path="/software" /><HeroSection motionEnabled={motionEnabled} reduced={reduced} onToggleMotion={()=>setPaused(value=>!value)} /><OperationsSection /><WorkflowSection motionEnabled={motionEnabled} /><PricingPreviewSection /><FaqSection motionEnabled={motionEnabled} /><ServiceLinks current="software" /><section className="sx-closing"><div className="rf-wrap"><div><p className="rf-eyebrow">IL PROSSIMO PASSO È UNA PROVA.</p><h2>Meno cose sparse.<br/><em>Più lavoro che scorre.</em></h2><p>Esplora il gestionale con dati di esempio.<br/>Poi parliamo di come lavori tu.</p></div><div><Link className="rf-button rf-button-cream" to="/demo">Prova il gestionale<CirclePlay size={20}/></Link><Link className="sx-closing-contact" to="/?service=software#contatti">Raccontaci il tuo lavoro<ArrowUpRight size={17}/></Link><span>Demo libera, senza registrazione.</span></div></div></section></div>;
}
