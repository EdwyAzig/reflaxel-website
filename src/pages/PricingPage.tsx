// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { PricingCards } from '@/components/pricing/PricingCards';
import { PricingComparison } from '@/components/pricing/PricingComparison';
import { PricingFaq } from '@/components/pricing/PricingFaq';
import { PricingTcoCalculator } from '@/components/pricing/PricingTcoCalculator';
import { CompetitorComparison } from '@/components/pricing/CompetitorComparison';
import { ContactSection } from '@/sections/ContactSection';
import { useContent } from '@/hooks/useContent';
import { Seo } from '@/components/Seo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

export function PricingPage() {
  const t = useContent();

  return (
    <>
      <Seo
        title={tr("Prezzi e pacchetti — RE: Flaxel")}
        description={tr("Da €199/mese. Confronta Essential, Professional e Innovation per showroom e rivenditori di materiali edili. TCO trasparente.")}
        path="/pricing"
      />
      <div className="pt-28 pb-16 min-h-screen bg-slate-50" id="page-pricing">
        <div className="border-b border-slate-200/80 bg-white">
          <Container className="py-12 lg:py-14">
            <ScrollReveal>
              <SectionHeading
                title={t.pricingPage.title}
                as="h1"
                subtitle={t.pricingPage.subtitle}
                align="center"
                size="hero"
                className="!mb-3"
              />
              <p className="text-center text-sm text-slate-500 max-w-xl mx-auto">{t.pricingPage.heroNote}</p>
            </ScrollReveal>
          </Container>
        </div>
        <Container className="py-10 lg:py-12 max-w-6xl">
          <PricingCards showBillingToggle />
          <div className="mt-14 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <ScrollReveal className="min-w-0">
              <PricingTcoCalculator />
            </ScrollReveal>
            <ScrollReveal delay={0.06} className="min-w-0">
              <div className="lg:sticky lg:top-24">
                <CompetitorComparison />
              </div>
            </ScrollReveal>
          </div>
          <div className="mt-16">
            <PricingComparison />
          </div>
          <div className="mt-12">
            <PricingFaq />
          </div>
        </Container>
      </div>
      <ContactSection />
    </>
  );
}
