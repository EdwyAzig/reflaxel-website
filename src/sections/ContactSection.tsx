import { parseFactorySelection } from '@/data/factoryPricing';
// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { parseWebsiteSelection } from '@/data/websiteOffers';
import { Link, useSearchParams } from 'react-router-dom';
import { Facebook, Instagram } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { ContactForm } from '@/components/contact/ContactForm';
import { useContent } from '@/hooks/useContent';
import { parseMarketingSelection } from '@/data/marketing';
import { company } from '@/data/company';

export function ContactSection() {
  const t = useContent();
  const [params] = useSearchParams();
  const defaultService = params.get('service') ?? (params.has('plan') ? 'software' : 'undecided');
  const defaultPackage = params.get('plan') ?? 'undecided';

  const leadContext = {
    source: 'website',
    pathname: typeof window !== 'undefined' ? window.location.pathname : undefined,
    referrer: typeof document !== 'undefined' ? document.referrer : undefined,
    utm_source: params.get('utm_source') ?? undefined,
    utm_medium: params.get('utm_medium') ?? undefined,
    utm_campaign: params.get('utm_campaign') ?? undefined,
    utm_term: params.get('utm_term') ?? undefined,
    utm_content: params.get('utm_content') ?? undefined,
  };

  return (
    <section id="contatti" className="landing-section-lazy section-light py-20 lg:py-28">
      <Container>
        <div className="grid lg:grid-cols-5 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-2">
            <ScrollReveal>
              <SectionHeading title={t.contact.title} subtitle={t.contact.subtitle} align="left" dark={false} />
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <div className="mt-8 space-y-4">
                {company.contact.email && (
                  <a
                    href={localizeHref(`mailto:${company.contact.email}`)}
                    className="flex items-center gap-3 rounded-xl border border-[#e5e1d8] bg-white px-4 py-3 text-sm text-[#2c2e33] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#928bc9]/15 text-[#6d5da8]">
                      @
                    </span>
                    <span>
                      <span className="block text-xs text-[#8a8992]">{tr("E-mail")}</span>
                      <span className="font-medium">{company.contact.email}</span>
                    </span>
                  </a>
                )}
                {company.contact.phone && (
                  <a
                    href={localizeHref(`tel:+39${company.contact.phone}`)}
                    className="flex items-center gap-3 rounded-xl border border-[#e5e1d8] bg-white px-4 py-3 text-sm text-[#2c2e33] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#928bc9]/15 text-[#6d5da8] text-xs font-bold">
                       {tr("Tel")} </span>
                    <span>
                      <span className="block text-xs text-[#8a8992]">{tr("Telefono")}</span>
                      <span className="font-medium">{company.contact.phoneDisplay}</span>
                    </span>
                  </a>
                )}
                <Link
                  to="/demo"
                  className="flex items-center gap-3 rounded-xl border border-[#e5e1d8] bg-white px-4 py-3 text-sm text-[#2c2e33] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#928bc9]/15 text-[#6d5da8] text-xs font-bold">
                     {tr("Demo")} </span>
                  <span>
                    <span className="block text-xs text-[#8a8992]">{tr("Senza registrazione")}</span>
                    <span className="font-medium">{t.nav.tryDemo}</span>
                  </span>
                </Link>
                <a
                  href={localizeHref("/idee-realta")}
                  className="flex items-center gap-3 rounded-xl border border-[#e5e1d8] bg-white px-4 py-3 text-sm text-[#2c2e33] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#928bc9]/15 text-[#6d5da8] text-xs font-bold">
                    ↗
                  </span>
                  <span>
                    <span className="block text-xs text-[#8a8992]">{tr("Reparto dedicato")}</span>
                    <span className="font-medium">{tr("Idee → Realtà")}</span>
                  </span>
                </a>
                {(company.social.facebook || company.social.instagram) && (
                  <div className="flex items-center gap-2 pt-1">
                    {company.social.facebook && (
                      <a
                        href={localizeHref(company.social.facebook)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook RE: Flaxel"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e5e1d8] bg-white text-[#6d5da8] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                      >
                        <Facebook size={18} />
                      </a>
                    )}
                    {company.social.instagram && (
                      <a
                        href={localizeHref(company.social.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram RE: Flaxel"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e5e1d8] bg-white text-[#6d5da8] hover:border-[#928bc9]/50 hover:shadow-sm transition-all"
                      >
                        <Instagram size={18} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </ScrollReveal>
          </div>
          <div className="lg:col-span-3">
            <ScrollReveal delay={0.1}>
              <div className="card-premium p-6 sm:p-8">
                <ContactForm factorySelection={parseFactorySelection(params)} websiteSelection={parseWebsiteSelection(params)} marketingSelection={parseMarketingSelection(params)} defaultService={defaultService} defaultPackage={defaultPackage} leadContext={leadContext} />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
