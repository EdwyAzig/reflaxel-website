import { Lightbulb, Globe, Settings2, Megaphone, Handshake, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Container } from '@/components/ui/Container';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const ICONS = [Lightbulb, Globe, Settings2, Megaphone, Handshake];

export function IdeasRealitySection() {
  const t = useContent();
  const reduced = useReducedMotion();
  const section = t.ideasReality;

  const scrollToContact = () => {
    document.getElementById('contatti')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="idee"
      className="landing-section-lazy relative py-24 lg:py-32 overflow-hidden"
      style={{ backgroundColor: 'var(--flexius-charcoal)' }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 10% 20%, rgba(146,139,201,0.22) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 90% 80%, rgba(109,93,168,0.18) 0%, transparent 50%)',
        }}
        aria-hidden
      />
      {!reduced && (
        <motion.div
          className="absolute -top-24 right-[10%] w-72 h-72 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ background: '#928bc9' }}
          animate={{ y: [0, 24, 0], opacity: [0.22, 0.35, 0.22] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        />
      )}

      <Container className="relative">
        <ScrollReveal>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b2abea] mb-3 flex items-center gap-2">
            <span aria-hidden>✦</span>
            {section.eyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#f2f0e6] max-w-2xl leading-tight mb-4">
            {section.title}
          </h2>
          <p className="text-base sm:text-lg text-[#c8c5d4] max-w-2xl leading-relaxed mb-10">
            {section.subtitle}
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.08}>
          <blockquote className="mb-12 max-w-3xl border-l-2 border-[#928bc9] pl-5 py-1">
            <p className="text-[#f2f0e6]/95 text-lg sm:text-xl font-medium leading-relaxed italic">
              “{section.example}”
            </p>
            <p className="mt-3 text-sm text-[#b2abea]/90">{section.exampleFollow}</p>
          </blockquote>
        </ScrollReveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-12">
          {section.steps.map((step, i) => {
            const Icon = ICONS[i] ?? Lightbulb;
            return (
              <ScrollReveal key={step.title} delay={0.05 * i}>
                <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-5 hover:border-[#928bc9]/40 hover:bg-white/[0.07] transition-colors duration-300">
                  <div className="w-9 h-9 rounded-lg bg-flexius-gradient flex items-center justify-center mb-4">
                    <Icon size={18} className="text-white" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest text-[#928bc9] font-semibold mb-1.5">
                    0{i + 1}
                  </p>
                  <h3 className="font-semibold text-[#f2f0e6] mb-2 text-sm">{step.title}</h3>
                  <p className="text-xs text-[#a8a5b5] leading-relaxed">{step.text}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/idee-realta">
              <Button size="lg" className="shadow-glow">
                {section.cta}
                <ArrowRight size={18} />
              </Button>
            </Link>
            <p className="text-sm text-[#8a8992] max-w-md">{section.note}</p>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
