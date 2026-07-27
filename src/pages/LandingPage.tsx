import { lazy, Suspense } from 'react';
import { Seo } from '@/components/Seo';
import { HeroSection } from '@/sections/HeroSection';
import { SocialProofSection } from '@/sections/SocialProofSection';
import { OperationsSection } from '@/sections/OperationsSection';
import { faqItems } from '@/data/faq';

const WorkflowSection = lazy(() =>
  import('@/sections/WorkflowSection').then((m) => ({ default: m.WorkflowSection })),
);
const EcosystemHubSection = lazy(() =>
  import('@/sections/EcosystemHubSection').then((m) => ({ default: m.EcosystemHubSection })),
);
const IntegrationsSection = lazy(() =>
  import('@/sections/IntegrationsSection').then((m) => ({ default: m.IntegrationsSection })),
);
const GuidedDemoSection = lazy(() =>
  import('@/sections/GuidedDemoSection').then((m) => ({ default: m.GuidedDemoSection })),
);
const RolesSection = lazy(() =>
  import('@/sections/RolesSection').then((m) => ({ default: m.RolesSection })),
);
const GetStartedSection = lazy(() =>
  import('@/sections/GetStartedSection').then((m) => ({ default: m.GetStartedSection })),
);
const PricingPreviewSection = lazy(() =>
  import('@/sections/PricingPreviewSection').then((m) => ({ default: m.PricingPreviewSection })),
);
const TrustSection = lazy(() =>
  import('@/sections/TrustSection').then((m) => ({ default: m.TrustSection })),
);
const FaqSection = lazy(() =>
  import('@/sections/FaqSection').then((m) => ({ default: m.FaqSection })),
);
const CtaSection = lazy(() =>
  import('@/sections/CtaSection').then((m) => ({ default: m.CtaSection })),
);
const ContactSection = lazy(() =>
  import('@/sections/ContactSection').then((m) => ({ default: m.ContactSection })),
);

function SectionFallback() {
  return <div className="min-h-[12rem]" aria-hidden />;
}

export function LandingPage() {
  return (
    <>
      <Seo
        title="Flexius Industries — Gestionale per retail e materiali edili"
        description="Ordini, magazzino, consegne e catalogo fornitori per showroom e rivenditori di piastrelle, parquet, sanitari e materiali edili. Demo interattiva senza registrazione."
        path="/"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Flexius',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            offers: { '@type': 'Offer', price: '199', priceCurrency: 'EUR' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Flexius Industries',
            url: 'https://flexius.it',
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqItems.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          },
        ]}
      />
      <HeroSection />
      <SocialProofSection />
      <OperationsSection />
      <Suspense fallback={<SectionFallback />}>
        <WorkflowSection />
        <EcosystemHubSection />
        <IntegrationsSection />
        <GuidedDemoSection />
        <RolesSection />
        <GetStartedSection />
        <PricingPreviewSection />
        <TrustSection />
        <FaqSection />
        <CtaSection />
        <ContactSection />
      </Suspense>
    </>
  );
}
