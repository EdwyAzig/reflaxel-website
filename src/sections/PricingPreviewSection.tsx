// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { PricingCards } from '@/components/pricing/PricingCards';
import { Section } from '@/components/ui/Section';
import { useContent } from '@/hooks/useContent';

export function PricingPreviewSection() {
  const t = useContent();

  return (
    <Section id="prezzi" tone="muted" size="lg" className="sx-pricing">
      <ScrollReveal>
        <SectionHeading title={t.pricing.title} subtitle={t.pricing.subtitle} align="center" />
      </ScrollReveal>
      <ScrollReveal delay={0.08}>
        <div className="max-w-6xl mx-auto">
          <PricingCards compact />
        </div>
      </ScrollReveal>
      <ScrollReveal delay={0.12}>
        <div className="mt-10 max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 sm:px-6 text-center sm:text-left">
          <p className="text-sm text-slate-600">
             {tr("Confronto funzionalità completo, FAQ sui pacchetti e dettagli di attivazione nella pagina dedicata.")} </p>
          <Link to="/pricing" className="shrink-0">
            <Button variant="outline" size="lg">
              {t.pricing.cta}
            </Button>
          </Link>
        </div>
      </ScrollReveal>
    </Section>
  );
}
