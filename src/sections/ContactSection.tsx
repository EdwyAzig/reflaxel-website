import { Link, useSearchParams } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { ContactForm } from '@/components/contact/ContactForm';
import { useContent } from '@/hooks/useContent';
import { company } from '@/data/company';

export function ContactSection() {
  const t = useContent();
  const [params] = useSearchParams();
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
                    href={`mailto:${company.contact.email}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 hover:border-cyan-200 hover:shadow-sm transition-all"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600">
                      @
                    </span>
                    <span>
                      <span className="block text-xs text-slate-500">E-mail</span>
                      <span className="font-medium">{company.contact.email}</span>
                    </span>
                  </a>
                )}
                <Link
                  to="/demo"
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 hover:border-cyan-200 hover:shadow-sm transition-all"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 text-xs font-bold">
                    Demo
                  </span>
                  <span>
                    <span className="block text-xs text-slate-500">Senza registrazione</span>
                    <span className="font-medium">{t.nav.tryDemo}</span>
                  </span>
                </Link>
                <Link
                  to="/pricing"
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 hover:border-cyan-200 hover:shadow-sm transition-all"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600 text-xs font-bold">
                    €
                  </span>
                  <span>
                    <span className="block text-xs text-slate-500">Confronto completo</span>
                    <span className="font-medium">{t.pricing.cta}</span>
                  </span>
                </Link>
              </div>
            </ScrollReveal>
          </div>
          <div className="lg:col-span-3">
            <ScrollReveal delay={0.1}>
              <div className="card-premium p-6 sm:p-8">
                <ContactForm defaultPackage={defaultPackage} leadContext={leadContext} />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
