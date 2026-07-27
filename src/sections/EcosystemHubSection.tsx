import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { BentoGrid } from '@/components/ui/BentoGrid';
import { ProgramCard } from '@/components/ui/ProgramCard';
import { Section } from '@/components/ui/Section';
import { useContent } from '@/hooks/useContent';
import { partnerPrograms } from '@/data/partners';

export function EcosystemHubSection() {
  const t = useContent();

  return (
    <Section id="ecosistema" tone="white" size="md">
      <ScrollReveal>
        <SectionHeading
          eyebrow={t.ecosystem.eyebrow}
          title={t.ecosystem.title}
          subtitle={t.ecosystem.subtitle}
          align="center"
        />
      </ScrollReveal>

      <ScrollReveal delay={0.06}>
        <BentoGrid cols={2} className="max-w-5xl mx-auto">
          {partnerPrograms.map((program) => (
            <ProgramCard key={program.id} program={program} compact />
          ))}
        </BentoGrid>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="mt-10 max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 px-5 py-4 sm:px-6">
          <p className="text-sm text-slate-600 text-center sm:text-left">{t.ecosystem.noLogin}</p>
          <Link to="/partners" className="shrink-0">
            <Button size="md">
              {t.ecosystem.cta}
              <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </ScrollReveal>
    </Section>
  );
}
