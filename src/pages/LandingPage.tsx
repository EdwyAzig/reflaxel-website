import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { Journey } from '@/components/marketing/Journey';
import { WorkShowcase } from '@/components/marketing/WorkShowcase';
import { ClientMarquee } from '@/components/marketing/ClientMarquee';
import { ServicesIndex } from '@/components/marketing/ServicesIndex';
import { EcosystemHubSection } from '@/sections/EcosystemHubSection';
import { ContactSection } from '@/sections/ContactSection';
import { PortfolioSection } from '@/components/marketing/PortfolioSection';
import { AfterLaunchSection } from '@/components/marketing/AfterLaunchSection';
import { company } from '@/data/company';
export function LandingPage() {
  return <div className="rf-site">
    <Seo title="RE: Flaxel | EDO Industries — Dall’idea a un sistema che cresce" description="Strategia, siti web, marketing, software e Growth Hub in un unico percorso. RE: Flaxel trasforma idee e attività in sistemi pronti a crescere." path="/" jsonLd={{ '@context': 'https://schema.org', '@type': 'Organization', name: company.name, alternateName: company.legalName, url: company.contact.website, email: company.contact.email, sameAs: Object.values(company.social) }} />
    <section className="rf-home-hero"><div className="rf-wrap rf-home-hero-grid"><div className="rf-home-hero-copy"><p className="rf-eyebrow"><span className="rf-status-dot" /> DALL’IDEA ALL’IMPRESA / EDO INDUSTRIES</p><h1>Un’idea è solo<br />l’inizio. Noi costruiamo<br /><em>tutto il resto.</em></h1><p className="rf-hero-description">Strategia, identità, sito, marketing e software: colleghiamo ciò che serve per partire, lavorare meglio e continuare a crescere.</p><div className="rf-hero-actions"><Link className="rf-button rf-button-dark" to="/#contatti">Raccontaci cosa vuoi costruire <ArrowUpRight size={19} /></Link><a className="rf-text-link" href="#servizi">Guarda come lo facciamo <ArrowDown size={16} /></a></div><div className="rf-hero-footnote"><p>Non cinque fornitori diversi.<br /><strong>Un solo filo, dall’intuizione al lavoro di ogni giorno.</strong></p></div></div><WorkShowcase /></div><div className="rf-wrap rf-hero-bottom"><span>STRATEGIA. DESIGN. MARKETING. TECNOLOGIA.</span><span>PROGETTIAMO IL PRIMA, IL DURANTE E IL DOPO <ArrowDown size={13} /></span></div></section>
    <ClientMarquee />
    <ServicesIndex />
    <Journey />
    <PortfolioSection compact />
    <AfterLaunchSection />
    <EcosystemHubSection />
    <ContactSection />
  </div>;
}
