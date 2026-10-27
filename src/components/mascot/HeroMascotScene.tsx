// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, ShoppingCart } from 'lucide-react';
import { LexyCharacter } from './LexyCharacter';
import { LexySpeechBubble } from './LexySpeechBubble';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useContent } from '@/hooks/useContent';
import { useLexyOptional } from './LexyProvider';
import type { LexyMood } from './LexyCharacter';

interface HeroMascotSceneProps {
  children: ReactNode;
}

function heroDisplayMood(mood: LexyMood | undefined, reduced: boolean): LexyMood {
  if (reduced) return 'idle';
  if (!mood || mood === 'idle') return 'wave';
  if (mood === 'walk') return 'wave';
  return mood;
}

function heroLexySize(): number {
  if (typeof window === 'undefined') return 96;
  const w = window.innerWidth;
  if (w >= 1280) return 108;
  if (w >= 1024) return 100;
  if (w >= 768) return 92;
  return 80;
}

export function HeroMascotScene({ children }: HeroMascotSceneProps) {
  const reduced = useReducedMotion();
  const t = useContent();
  const lexy = useLexyOptional();
  const heroAnchorRef = useRef<HTMLDivElement>(null);
  const [lexySize, setLexySize] = useState(heroLexySize);

  useEffect(() => {
    const onResize = () => setLexySize(heroLexySize());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (lexy && heroAnchorRef.current) {
      lexy.setHeroRef({ current: heroAnchorRef.current });
    }
  }, [lexy]);

  const showHeroLexy = !lexy || !lexy.heroHidden;
  const bubbleText = lexy?.activeHint ?? t.mascot.heroGreeting;
  const showBubble = lexy ? lexy.showHint : true;

  return (
    <div className="hero-desktop-stage relative overflow-visible pb-2 sm:pb-3 md:pb-4 lg:pb-3 w-full">
      <div className="hero-desktop-glow hidden md:block" aria-hidden="true" />
      <div
        className="absolute -inset-6 md:-inset-8 rounded-3xl opacity-40 pointer-events-none mascot-orbit-ring hidden md:block"
        aria-hidden="true"
      />

      <div className="hero-desktop-float relative z-[1] w-full">
        <div className="hero-desktop-tilt w-full">
          <div className="gradient-border rounded-2xl md:rounded-[1.15rem] lg:rounded-[1.25rem] relative">{children}</div>
        </div>
      </div>

      <AnimatePresence>
        {showHeroLexy && (
          <motion.div
            ref={heroAnchorRef}
            id="lexy-hero-anchor"
            initial={reduced ? false : { opacity: 0, x: 16, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -24, transition: { duration: 0.7, ease: 'easeOut' } }}
            transition={{ duration: 0.65, delay: reduced ? 0 : 0.15, ease: 'easeOut' }}
            className="absolute bottom-0 right-0 sm:bottom-1 sm:right-0 md:bottom-2 md:right-1 lg:bottom-3 lg:right-2 z-30 hidden sm:block"
          >
            <div className="relative z-30 inline-block">
              <div
                className="absolute -inset-3 md:-inset-4 rounded-full bg-gradient-to-br from-cyan-400/20 via-emerald-400/15 to-violet-400/10 blur-xl pointer-events-none"
                aria-hidden="true"
              />
              <LexyCharacter
                size={lexySize}
                mood={heroDisplayMood(lexy?.mood, reduced)}
                palette="brand"
                facing={lexy?.facing ?? -1}
                lookTilt={lexy?.lookTilt ?? 0}
                lookY={lexy?.lookY ?? 0}
                lookAt={lexy?.lookAt}
                interactive
                onPointerDown={() => lexy?.handleLexyPointerDown()}
                onPointerUp={() => lexy?.handleLexyPointerUp()}
                onClick={() => lexy?.handleLexyClick()}
                className="origin-bottom-right"
              />
              <AnimatePresence>
                {showBubble && (
                  <LexySpeechBubble
                    key={lexy?.hintStableKey ?? 'hero-greeting'}
                    text={bubbleText}
                    side="left"
                    anchor="face"
                    onDark={false}
                    onDismiss={lexy?.dismissHint}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.7 }}
        className="absolute -top-2 -right-2 md:-top-3 md:-right-3 lg:-top-4 lg:-right-4 hidden md:block animate-float z-20"
        style={{ animationDelay: '1s' }}
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-sm px-2.5 py-2 shadow-lg">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ShoppingCart size={15} />
          </div>
          <div className="min-w-0 pr-0.5">
            <p className="text-[10px] font-bold text-slate-900 leading-tight">{tr("Nuovo ordine")}</p>
            <p className="text-[9px] text-slate-500 leading-tight">Rossi — € 2.340</p>
          </div>
        </div>
      </motion.div>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.85 }}
        className="absolute top-[16%] -left-3 md:-left-5 lg:-left-7 hidden lg:block animate-float z-20"
        style={{ animationDelay: '2s' }}
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-sm px-2.5 py-2 shadow-lg">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Package size={15} />
          </div>
          <div className="min-w-0 pr-0.5">
            <p className="text-[10px] font-bold text-slate-900 leading-tight">{tr("Scorta bassa")}</p>
            <p className="text-[9px] text-slate-500 leading-tight">{tr("3 prodotti da riordino")}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
