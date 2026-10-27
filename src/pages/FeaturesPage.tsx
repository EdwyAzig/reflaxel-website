// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
﻿import { useState } from 'react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FeatureExplorer } from '@/components/features/FeatureExplorer';
import { FeatureAppGrid, FeatureStatusSummary } from '@/components/features/FeatureAppGrid';
import { useContent } from '@/hooks/useContent';
import { Seo } from '@/components/Seo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

export function FeaturesPage() {
  const t = useContent();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  return (
    <div className="pt-28 pb-16 min-h-screen bg-slate-50" id="page-features">
      <Seo
        title={tr("Funzionalità — RE: Flaxel")}
        description={tr("Esplora ogni funzionalità con stato reale: disponibile oggi, Early Access o in sviluppo. Gestionale per retail e materiali edili.")}
        path="/features"
      />
      <div className="border-b border-slate-200/80 bg-white">
        <Container className="py-12 lg:py-14">
          <ScrollReveal>
            <SectionHeading
              title={t.featuresPage.heroTitle}
              as="h1"
              subtitle={t.featuresPage.heroSubtitle}
              align="left"
              size="hero"
              className="!mb-0"
            />
          </ScrollReveal>
        </Container>
      </div>
      <Container className="py-10 lg:py-12">
        <FeatureStatusSummary />
        <FeatureAppGrid onCategorySelect={setCategoryFilter} />
        <SectionHeading
          title={t.featuresPage.title}
          subtitle={t.featuresPage.subtitle}
          align="left"
          size="compact"
          className="!mb-6"
        />
        <FeatureExplorer initialCategory={categoryFilter} onCategoryChange={setCategoryFilter} />
      </Container>
    </div>
  );
}
