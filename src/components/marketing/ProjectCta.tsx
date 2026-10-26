import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
export function ProjectCta({ service = 'il tuo progetto' }: { service?: string }) {
  return <section className="rf-project-cta"><div className="rf-wrap"><p className="rf-eyebrow">IL PROSSIMO PROGETTO POTREBBE ESSERE IL TUO</p><h2>Facciamo spazio<br />a <em>{service}.</em></h2><Link to="/#contatti" className="rf-button rf-button-cream">Raccontaci da dove partiamo <ArrowUpRight size={20} /></Link><p className="rf-cta-note">Anche se hai solo un’idea. Soprattutto se hai solo un’idea.</p></div></section>;
}
