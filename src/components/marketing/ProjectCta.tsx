// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
export function ProjectCta({ service = tr("il tuo progetto") }: { service?: string }) {
  return <section className="rf-project-cta"><div className="rf-wrap"><p className="rf-eyebrow">{tr("IL PROSSIMO PROGETTO POTREBBE ESSERE IL TUO")}</p><h2>{tr("Facciamo spazio")}<br />{tr("a")} <em>{service}.</em></h2><Link to="/#contatti" className="rf-button rf-button-cream">{tr("Raccontaci da dove partiamo")} <ArrowUpRight size={20} /></Link><p className="rf-cta-note">{tr("Anche se hai solo un’idea. Soprattutto se hai solo un’idea.")}</p></div></section>;
}
