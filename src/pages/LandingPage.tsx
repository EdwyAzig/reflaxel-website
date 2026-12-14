// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Globe2, Lightbulb, Megaphone, PanelsTopLeft } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { WorkShowcase } from '@/components/marketing/WorkShowcase';
import { SoftwareSpotlight } from '@/components/marketing/SoftwareSpotlight';
import { PortfolioSection } from '@/components/marketing/PortfolioSection';
import { ContactSection } from '@/sections/ContactSection';
import './landing-editorial.css';

const services = [
  { href: '/idee-realta', icon: Lightbulb, title: 'Strategia e identità', description: 'Mettiamo a fuoco l’idea, il pubblico e l’offerta prima di investire nello sviluppo.' },
  { href: '/siti-web', icon: Globe2, title: 'Siti web ed e-commerce', description: 'Progettiamo siti, cataloghi e negozi online intorno a ciò che i tuoi clienti cercano.' },
  { href: '/marketing', icon: Megaphone, title: 'Marketing e comunicazione', description: 'Curiamo contenuti e campagne, con obiettivi e risultati da rivedere insieme.' },
  { href: '/?service=software#contatti', icon: PanelsTopLeft, title: 'Software su misura', description: 'Sviluppiamo strumenti per i flussi di lavoro della tua azienda.' },
];

export function LandingPage() {
  return (
    <div className="rf-site rf-editorial">
      <Seo title={tr("RE: Flaxel | EDO Industries — Dall’idea a un sistema che cresce")} description={tr("Strategia, siti web, marketing, software e Growth Hub in un unico percorso. RE: Flaxel trasforma idee e attività in sistemi pronti a crescere.")} path="/" />
      <section className="rf-home-hero rf-editorial-hero" aria-labelledby="rf-home-title">
        <div className="rf-wrap rf-editorial-hero-grid">
          <div className="rf-editorial-intro">
            <h1 id="rf-home-title">
              {tr('Un’idea è solo l’inizio.')}{' '}
              <em>{tr('Costruiamo il resto.')}</em>
            </h1>
            <p className="rf-editorial-offer">{tr('Siti web, marketing e software su misura.')}</p>
            <p>{tr('Dalla prima idea al lancio e al lavoro di ogni giorno.')}</p>
            <div className="rf-editorial-actions">
              <Link className="rf-button rf-button-dark" to="/#contatti">{tr('Raccontaci il tuo progetto')} <ArrowUpRight size={18} aria-hidden="true" /></Link>
              <a className="rf-editorial-text-link" href="#progetti">{tr('Guarda i progetti')} <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <WorkShowcase />
        </div>
      </section>
      <SoftwareSpotlight />
      <PortfolioSection />
      <section id="servizi" className="rf-editorial-services" aria-labelledby="rf-services-title">
        <div className="rf-wrap rf-editorial-services-grid" id="percorso">
          <div>
            <h2 id="rf-services-title">{tr('I nostri servizi.')} <em>{tr('Dall’idea al lavoro di ogni giorno.')}</em></h2>
            <p>{tr('Puoi partire da un’idea da mettere a fuoco o da un’attività già avviata. Ti seguiamo anche dopo il lancio, con aggiornamenti, supporto e marketing.')}</p>
          </div>
          <ul className="rf-editorial-service-list">
            {services.map(service => (
              <li key={service.href}>
                <Link to={service.href}>
                  <service.icon className="rf-editorial-service-icon" size={23} strokeWidth={1.6} aria-hidden="true" />
                  <span><strong>{tr(service.title)}</strong><small>{tr(service.description)}</small></span>
                  <ArrowUpRight size={22} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="rf-editorial-network" id="ecosistema" aria-labelledby="rf-network-title">
        <div className="rf-wrap">
          <div>
            <h2 id="rf-network-title">Growth Hub</h2>
            <p>{tr('Presenta un cliente, proponi una collaborazione o porta il tuo catalogo nella rete Reflaxel.')}</p>
          </div>
          <Link className="rf-editorial-text-link" to="/partners">{tr('Entra nel Growth Hub')} <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
      <ContactSection />
    </div>
  );
}
