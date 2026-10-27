// i18n: explicit source copy
import { localizeHref, translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';

export function GetStartedSection() {
  const t = useContent();

  return (
    <section id="come-iniziare" className="landing-section-lazy section-light py-24 lg:py-32">
      <Container>
        <ScrollReveal>
          <SectionHeading
            eyebrow={tr("Onboarding")}
            title={t.getStarted.title}
            subtitle={t.getStarted.subtitle}
          />
        </ScrollReveal>

        <div className="max-w-4xl mx-auto">
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/40 via-slate-200 to-transparent hidden sm:block" aria-hidden="true" />

            <div className="space-y-4">
              {t.getStarted.steps.map((step, i) => (
                <ScrollReveal key={step.title} delay={i * 0.05}>
                  <div className="relative sm:pl-12">
                    <span className="hidden sm:flex absolute left-0 top-6 w-8 h-8 rounded-full bg-white border-2 border-cyan-500/30 items-center justify-center text-xs font-bold text-cyan-700 shadow-sm">
                      {i + 1}
                    </span>
                    <div className="card-premium p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1.5">{step.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{step.text}</p>
                      </div>
                      {step.href.startsWith('/') ? (
                        <Link to={step.href} className="shrink-0">
                          <Button variant={i === 0 ? 'primary' : 'outline'} size="sm">
                            {step.cta}
                            <ArrowRight size={14} />
                          </Button>
                        </Link>
                      ) : (
                        <a href={localizeHref(step.href)} className="shrink-0">
                          <Button variant="outline" size="sm">
                            {step.cta}
                            <ArrowRight size={14} />
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
