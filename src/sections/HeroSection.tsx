// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, CirclePlay, Pause, Play } from 'lucide-react';

const sections = [
  { href: '#operazioni', label: 'Le operazioni' },
  { href: '#workflow', label: 'Il flusso' },
  { href: '#prezzi', label: 'I piani' },
  { href: '#faq', label: 'Le risposte' },
];

export function HeroSection({ motionEnabled = true, reduced = false, onToggleMotion }: { motionEnabled?: boolean; reduced?: boolean; onToggleMotion?: () => void }) {
  return (
    <section id="prodotto" className="rf-software-hero" aria-labelledby="sx-showroom-title">
      <div className="rf-wrap sx-editorial-wrap">
        <div className="sx-editorial-hero">
          <div>
            <h1 id="sx-showroom-title">RE: Showroom <em>{tr('Vendite, ordini e magazzino.')}</em></h1>
            <p className="rf-hero-description">{tr('Segui clienti, preventivi e consegne nello stesso gestionale, dal primo contatto all’ordine chiuso.')}</p>
            <div className="rf-hero-actions" data-mobile-cta-trigger>
              <Link className="rf-button rf-button-dark" to="/demo">{tr('Entra nella demo')} <CirclePlay size={19} aria-hidden="true" /></Link>
              <Link className="rf-text-link" to="/pricing">{tr('Esplora i piani')} <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
          </div>
          <figure className="sx-editorial-proof">
            <Link to="/demo" aria-label={tr('Apri la demo interattiva del gestionale RE: Flaxel')}>
              <img src="/images/software/showroom-demo.webp" width={1024} height={592} alt="" fetchPriority="high" />
            </Link>
            <figcaption>{tr('Demo con dati di esempio')}</figcaption>
            <ol className="sx-showroom-flow">
              <li>{tr('Preventivi')}</li>
              <li>{tr('Ordini')}</li>
              <li>{tr('Consegne')}</li>
            </ol>
          </figure>
        </div>
        <div className="sx-editorial-tools">
          <nav className="sx-page-nav" aria-label={tr('Esplora il software')}>
            {sections.map(item => <a href={item.href} key={item.href}>{tr(item.label)}<ArrowDown size={14} aria-hidden="true" /></a>)}
          </nav>
          <button type="button" onClick={onToggleMotion} disabled={reduced}>{motionEnabled ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />} {reduced ? tr('Movimento ridotto') : motionEnabled ? tr('Pausa animazioni') : tr('Riattiva animazioni')}</button>
        </div>
      </div>
    </section>
  );
}

export function SoftwareFamily() {
  return (
    <section className="sx-editorial-family" aria-labelledby="sx-family-title">
      <div className="rf-wrap sx-editorial-wrap">
        <div>
          <h2 id="sx-family-title">{tr('Altri prodotti e software su misura')}</h2>
          <p>{tr('Ogni strumento risponde a un flusso di lavoro diverso. Se il tuo progetto richiede integrazioni o funzioni particolari, possiamo definirle insieme.')}</p>
        </div>
        <ul>
          <li><a href="/rebites"><span><strong>REBITES</strong><small>{tr('Menù e ordini d’asporto.')}</small></span><ArrowUpRight size={18} aria-hidden="true" /></a></li>
          <li><Link to="/fabbriche"><span><strong>RE: Fabbriche</strong><small>{tr('Commesse e avanzamento dei reparti.')}</small></span><ArrowUpRight size={18} aria-hidden="true" /></Link></li>
          <li><Link to="/?service=custom#contatti"><span><strong>{tr('Software su misura')}</strong><small>{tr('Un progetto per i tuoi processi aziendali.')}</small></span><ArrowUpRight size={18} aria-hidden="true" /></Link></li>
        </ul>
      </div>
    </section>
  );
}
