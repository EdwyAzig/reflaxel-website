// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';

export function CtaSection() {
  const t = useContent();

  const scrollToContact = () => {
    document.getElementById('contatti')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="landing-section-lazy section-cta-gradient py-20 lg:py-28 overflow-hidden relative">
      <div className="absolute inset-0 grid-pattern opacity-20" aria-hidden="true" />
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 100%, rgba(146,139,201,0.35) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />
      <Container className="relative text-center max-w-3xl">
        <ScrollReveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b2abea] mb-4">{tr("Prossimo passo")}</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 text-balance">{t.cta.title}</h2>
          <p className="text-lg text-white/80 mb-8 leading-relaxed">{t.cta.subtitle}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              size="lg"
              onClick={scrollToContact}
              className="bg-white text-slate-900 hover:bg-white/90 shadow-lg"
            >
              {t.cta.ctaDemo}
            </Button>
            <Link to="/demo">
              <Button
                variant="outline"
                size="lg"
                className="border-white/40 text-white hover:bg-white/10 hover:border-white/60 bg-transparent"
                data-lexy-watch="demo-cta"
              >
                {t.cta.ctaExplore}
              </Button>
            </Link>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
