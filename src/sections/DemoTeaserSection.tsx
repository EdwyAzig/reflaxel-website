import { Link } from 'react-router-dom';
import { Play, CheckCircle2, Sparkles } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { HeroDashboardPreview } from '@/components/marketing/HeroDashboardPreview';
import { useContent } from '@/hooks/useContent';

export function DemoTeaserSection() {
  const t = useContent();

  return (
    <section id="demo-teaser" className="section-light py-24 lg:py-32 relative overflow-hidden">
      <div
        className="absolute top-1/2 right-0 w-[520px] h-[520px] -translate-y-1/2 translate-x-1/4 rounded-full opacity-[0.14] blur-3xl pointer-events-none hidden lg:block"
        style={{ background: 'linear-gradient(135deg, #06b6d4, #6366f1, #7c3aed)' }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 grid-pattern-light opacity-40 pointer-events-none" aria-hidden="true" />

      <Container className="relative">
        <div className="grid lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.44fr)] xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.55fr)] gap-10 lg:gap-12 xl:gap-16 items-center">
          <ScrollReveal className="order-2 lg:order-1 lg:max-w-lg xl:max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4 px-3 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-sm">
              <Sparkles size={14} className="text-cyan-600" />
              {t.demoTeaser.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] lg:leading-tight font-bold text-slate-900 mb-4">
              {t.demoTeaser.title}
            </h2>
            <p className="text-lg lg:text-xl text-slate-600 leading-relaxed mb-6 lg:mb-8">
              {t.demoTeaser.subtitle}
            </p>
            <ul className="space-y-3 mb-8 lg:mb-10">
              {t.demoTeaser.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm lg:text-base text-slate-700">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  {p}
                </li>
              ))}
            </ul>
            <Link to="/demo">
              <Button size="lg" className="lg:px-8" data-lexy-watch="demo-cta">
                <Play size={18} />
                {t.demoTeaser.cta}
              </Button>
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="order-1 lg:order-2 w-full min-w-0">
            <div className="demo-teaser-preview-stage relative w-full lg:-mr-2 xl:-mr-4">
              <div className="hero-desktop-glow hidden lg:block opacity-90" aria-hidden="true" />
              <span className="absolute -top-3 left-5 sm:left-6 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-[10px] sm:text-xs font-semibold px-3 py-1 shadow-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {t.demoTeaser.previewBadge}
              </span>
              <div className="hero-desktop-float relative z-[1] w-full">
                <div className="gradient-border rounded-2xl lg:rounded-[1.25rem]">
                  <HeroDashboardPreview variant="teaser" />
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 text-center lg:text-left mt-4 px-1">
              {t.demoTeaser.caption}
            </p>
          </ScrollReveal>
        </div>
      </Container>
    </section>
  );
}
