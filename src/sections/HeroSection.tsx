import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useContent } from '@/hooks/useContent';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { HeroMascotScene } from '@/components/mascot/HeroMascotScene';
import { LexyCharacter } from '@/components/mascot/LexyCharacter';
import { LexySpeechBubble } from '@/components/mascot/LexySpeechBubble';
import { HeroDashboardPreview } from '@/components/marketing/HeroDashboardPreview';
import { useLexyOptional } from '@/components/mascot/LexyProvider';

const stagger: any = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const fadeUp: any = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export function HeroSection() {
  const t = useContent();
  const reduced = useReducedMotion();
  const lexy = useLexyOptional();

  const scrollToContact = () => {
    lexy?.triggerHandoff();
    document.getElementById('contatti')?.scrollIntoView({ behavior: 'smooth' });
  };

  const motionProps = reduced
    ? {}
    : { initial: 'hidden', animate: 'show', variants: stagger };

  const titleWords = t.hero.title.split(' ');
  const titleLead = titleWords.slice(0, -2).join(' ');
  const titleAccent = titleWords.slice(-2).join(' ');

  return (
    <section
      id="prodotto"
      className="relative pt-20 pb-14 sm:pb-16 md:pt-24 md:pb-16 lg:pt-28 lg:pb-20 overflow-x-hidden bg-white"
    >
      <div className="absolute inset-0 grid-pattern-light opacity-60" aria-hidden="true" />
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 30%, rgba(34, 197, 94, 0.06) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(99, 102, 241, 0.05) 0%, transparent 50%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute top-0 right-0 w-[600px] h-[600px] xl:w-[720px] xl:h-[720px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'linear-gradient(135deg, #22c55e, #06b6d4, #7c3aed)' }}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-0 w-[420px] h-[420px] xl:w-[520px] xl:h-[520px] rounded-full opacity-[0.12] blur-3xl pointer-events-none hidden lg:block"
        style={{ background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}
        aria-hidden="true"
      />

      <Container className="relative !max-w-[84rem] xl:!max-w-[90rem] px-5 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-[2fr_3.5fr] lg:grid-cols-[2fr_3.6fr] xl:grid-cols-[2fr_3.75fr] gap-8 md:gap-8 lg:gap-10 xl:gap-12 items-start md:items-start lg:items-center">
          <motion.div {...motionProps} className="md:max-w-none lg:pr-2 xl:pr-4">
            <motion.p
              variants={fadeUp}
              className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 mb-4 bg-slate-100/80 border border-slate-200/80"
            >
              {t.hero.eyebrow}
            </motion.p>
            <motion.h1
              variants={fadeUp}
              className="text-3xl sm:text-4xl md:text-[2.35rem] md:leading-[1.08] lg:text-[2.65rem] lg:leading-[1.06] xl:text-[2.85rem] font-black tracking-tight mb-4 md:mb-5 text-slate-900"
            >
              {titleLead}{' '}
              <span className="flexius-shimmer-text">{titleAccent}</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="text-base sm:text-lg text-slate-600 leading-relaxed mb-5 md:mb-6"
            >
              {t.hero.subtitle}
            </motion.p>

            <motion.ul variants={fadeUp} className="space-y-2 mb-5 md:mb-6">
              {t.hero.bullets.map((b) => (
                <li key={b} className="flex items-center gap-2 text-sm text-slate-700">
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                  {b}
                </li>
              ))}
            </motion.ul>

            <motion.div
              variants={fadeUp}
              className="hidden md:flex flex-wrap gap-2 mb-5 md:mb-6"
            >
              {t.hero.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-slate-200/80 bg-white/90 backdrop-blur-sm px-3 py-2 shadow-sm"
                >
                  <p className="text-lg font-black text-slate-900 leading-none">{stat.value}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-medium">{stat.label}</p>
                </div>
              ))}
            </motion.div>

            <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
              <Link to="/demo">
                <Button size="lg" className="md:px-6 md:py-3" data-lexy-watch="hero-demo">
                  {t.hero.ctaDemo}
                  <ArrowRight size={18} />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                className="md:px-6 md:py-3"
                onClick={scrollToContact}
                data-lexy-watch="hero-contact"
              >
                {t.hero.ctaConsult}
              </Button>
            </motion.div>

            <motion.p variants={fadeUp} className="hidden md:block mt-4 text-xs text-slate-400">
              {t.hero.trustNote}
            </motion.p>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-visible w-full min-w-0 md:pl-0 lg:pl-2 xl:pl-4 md:max-w-none"
          >
            <div className="hidden sm:block w-full">
              <HeroMascotScene>
                <HeroDashboardPreview variant="hero" />
              </HeroMascotScene>
            </div>
            <div className="sm:hidden relative pb-14">
              <HeroDashboardPreview />
              {!lexy?.heroHidden && (
                <div className="absolute -bottom-1 right-0 z-30" id="lexy-hero-anchor-mobile">
                  <div className="relative inline-block">
                    <LexyCharacter
                      size={72}
                      mood={lexy?.mood === 'idle' || !lexy?.mood ? (reduced ? 'idle' : 'wave') : lexy.mood}
                      palette="brand"
                      facing={lexy?.facing ?? -1}
                      lookTilt={lexy?.lookTilt ?? 0}
                      lookY={lexy?.lookY ?? 0}
                      lookAt={lexy?.lookAt}
                      interactive
                      onPointerDown={() => lexy?.handleLexyPointerDown()}
                      onPointerUp={() => lexy?.handleLexyPointerUp()}
                      onClick={() => lexy?.handleLexyClick()}
                    />
                    {(lexy ? lexy.showHint : true) && (
                      <LexySpeechBubble
                        key={lexy?.hintStableKey ?? 'hero-greeting-mobile'}
                        text={lexy?.activeHint ?? t.mascot.heroGreeting}
                        side="top"
                        onDark={false}
                        compact
                        onDismiss={lexy?.dismissHint}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
