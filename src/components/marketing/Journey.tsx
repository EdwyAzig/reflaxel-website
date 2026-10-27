// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { journey } from '@/data/services';
import { useReducedMotion } from '@/hooks/useReducedMotion';
export function Journey({ full = false }: { full?: boolean }) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const step = journey[active]; const Icon = step.icon;
  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setActive(current => (current + 1) % journey.length);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [active, reduced]);
  return <section className={`rf-journey ${full ? 'rf-journey-full' : ''}`} id="percorso"><div className="rf-wrap">
    <div className="rf-section-heading"><div><p className="rf-eyebrow">{tr("IL FILO CHE UNISCE TUTTO")}</p><h2>{tr("Dal primo «e se…»")}<br />{tr("al")} <em>{tr("lavoro fatto.")}</em></h2></div><p>{tr("Ogni pezzo prepara il successivo.")}<br />{tr("Possiamo partire dall’inizio, o dal punto in cui sei.")}</p></div>
    <div className="rf-journey-tabs" role="tablist" aria-label={tr("Le fasi del progetto")}>{journey.map((item, i) => <button type="button" key={item.title} id={`journey-tab-${i}`} role="tab" aria-selected={active === i} aria-controls="journey-panel" tabIndex={active === i ? 0 : -1} onClick={() => setActive(i)} onKeyDown={event => {
      let next = i;
      if (event.key === 'ArrowRight') next = (i + 1) % journey.length;
      else if (event.key === 'ArrowLeft') next = (i + journey.length - 1) % journey.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = journey.length - 1;
      else return;
      event.preventDefault(); setActive(next); document.getElementById(`journey-tab-${next}`)?.focus();
    }}><span>0{i + 1}</span><item.icon size={22} /><strong>{item.title}</strong><ArrowRight className="rf-step-arrow" size={17} /></button>)}</div>
    <div className="rf-journey-panel" id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${active}`} tabIndex={0}><div className="rf-journey-icon"><Icon size={34} strokeWidth={1.3} /></div><div className="rf-journey-copy"><span className="rf-eyebrow">{tr("FASE 0")}{active + 1} / 06</span><h3>{step.title}</h3><p>{step.text}</p></div><div className="rf-journey-output"><span>{tr("COSA PORTI CON TE")}</span><strong>{step.output}</strong><Link to={step.href}>{step.link} <ArrowUpRight size={17} /></Link></div></div>
  </div></section>;
}
