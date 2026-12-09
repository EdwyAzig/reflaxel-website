// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { Journey } from '@/components/marketing/Journey';
import { WorkShowcase } from '@/components/marketing/WorkShowcase';
import { ClientMarquee } from '@/components/marketing/ClientMarquee';
import {SoftwareSpotlight} from '@/components/marketing/SoftwareSpotlight';
import { ServicesIndex } from '@/components/marketing/ServicesIndex';
import { EcosystemHubSection } from '@/sections/EcosystemHubSection';
import { ContactSection } from '@/sections/ContactSection';
import { PortfolioSection } from '@/components/marketing/PortfolioSection';
import { AfterLaunchSection } from '@/components/marketing/AfterLaunchSection';
import { company } from '@/data/company';
export function LandingPage() {
  return <div className="rf-site">
    <Seo title={tr("RE: Flaxel | EDO Industries — Dall’idea a un sistema che cresce")} description={tr("Strategia, siti web, marketing, software e Growth Hub in un unico percorso. RE: Flaxel trasforma idee e attività in sistemi pronti a crescere.")} path="/" jsonLd={{ '@context': 'https://schema.org', '@type': 'Organization', name: company.name, alternateName: company.legalName, url: company.contact.website, email: company.contact.email, sameAs: Object.values(company.social) }} />
    <section className="rf-home-hero"><div className="rf-wrap rf-home-hero-grid"><div className="rf-home-hero-copy"><p className="rf-eyebrow"><span className="rf-status-dot" />  {tr("DALL’IDEA ALL’IMPRESA / EDO INDUSTRIES")}</p><h1>{tr("Un’idea è solo")}<br />{tr("l’inizio. Noi costruiamo")}<br /><em>{tr("tutto il resto.")}</em></h1><p className="rf-hero-description">{tr("Strategia, identità, sito, marketing e software: colleghiamo ciò che serve per partire, lavorare meglio e continuare a crescere.")}</p><div className="rf-hero-actions"><Link className="rf-button rf-button-dark" to="/#contatti">{tr("Raccontaci cosa vuoi costruire")} <ArrowUpRight size={19} /></Link><a className="rf-text-link" href={localizeHref("#servizi")}>{tr("Guarda come lo facciamo")} <ArrowDown size={16} /></a></div><div className="rf-hero-footnote"><p>{tr("Non cinque fornitori diversi.")}<br /><strong>{tr("Un solo filo, dall’intuizione al lavoro di ogni giorno.")}</strong></p></div></div><WorkShowcase /></div><div className="rf-wrap rf-hero-bottom"><span>{tr("STRATEGIA. DESIGN. MARKETING. TECNOLOGIA.")}</span><span>{tr("PROGETTIAMO IL PRIMA, IL DURANTE E IL DOPO")} <ArrowDown size={13} /></span></div></section>
    <SoftwareSpotlight />
    <ClientMarquee />
    <ServicesIndex />
    <Journey />
    <PortfolioSection compact />
    <AfterLaunchSection />
    <EcosystemHubSection />
    <ContactSection />
  </div>;
}
