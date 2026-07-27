import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';

export function HowItWorksSection() {
  const t = useContent();

  return (
    <section id="come-funziona" className="section-muted py-24 lg:py-32">
      <Container>
        <ScrollReveal>
          <SectionHeading title={t.howItWorks.title} subtitle={t.howItWorks.subtitle} dark={false} />
        </ScrollReveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {t.howItWorks.steps.map((step, i) => (
            <ScrollReveal key={step.num} delay={i * 0.06}>
              <div className="card-light-hover p-5 h-full relative">
                <span className="text-3xl font-black flexius-gradient-text">{step.num}</span>
                <h3 className="font-bold text-slate-900 mt-2 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.text}</p>
                {i < t.howItWorks.steps.length - 1 && (
                  <ArrowRight size={16} className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 text-slate-300" />
                )}
              </div>
            </ScrollReveal>
          ))}
        </div>
        <div className="text-center">
          <Link to="/demo">
            <Button size="lg">
              {t.howItWorks.cta}
              <ArrowRight size={18} />
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
}
