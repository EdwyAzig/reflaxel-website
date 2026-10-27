// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { memo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { LEXY_PALETTES, type LexyPalette } from './lexyPalettes';
import { getLexySpriteDimensions } from './lexySprites';

export type LexyMood =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'excited'
  | 'wander-left'
  | 'wander-right'
  | 'peek'
  | 'side-peek'
  | 'curious'
  | 'point'
  | 'celebrate'
  | 'sleepy'
  | 'talk'
  | 'reading'
  | 'omg';

interface LexyCharacterProps {
  className?: string;
  size?: number;
  mood?: LexyMood;
  facing?: number;
  lookTilt?: number;
  lookY?: number;
  palette?: LexyPalette;
  interactive?: boolean;
  draggable?: boolean;
  layoutId?: string;
  lookAt?: { x: number; y: number } | null;
  /** Which viewport edge Lexy peeks from — fixes mirror/mask on the right side */
  peekEdgeSide?: 'left' | 'right' | 'center-bottom' | null;
  onClick?: () => void;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const moodAnimations: Record<LexyMood, { animate: Record<string, unknown>; transition: Record<string, unknown> }> = {
  idle: {
    animate: { y: [0, -2, -1, -3, 0], rotate: [0, -0.5, 0.2, -0.3, 0] },
    transition: { duration: 7.5, repeat: Infinity, ease: 'easeInOut' },
  },
  walk: {
    animate: { y: [0, -4, 0], rotate: [0, -1, 0, 1, 0] },
    transition: { duration: 0.85, repeat: Infinity, ease: 'easeInOut' },
  },
  wave: {
    animate: { y: [0, -2, 0] },
    transition: { duration: 1.8, ease: EASE },
  },
  excited: {
    animate: { y: [0, -5, -2, -4, 0], scale: [1, 1.03, 1.01, 1.02, 1], rotate: [0, -1.5, 1.5, -0.5, 0] },
    transition: { duration: 1.8, ease: EASE },
  },
  'wander-left': {
    animate: { x: [0, -8, -5, -10, -4, 0], y: [0, -2, -4, -2, -3, 0], rotate: [0, -0.8, 0, -0.4, 0] },
    transition: { duration: 5.5, ease: EASE },
  },
  'wander-right': {
    animate: { x: [0, 8, 5, 10, 4, 0], y: [0, -2, -4, -2, -3, 0], rotate: [0, 0.8, 0, 0.4, 0] },
    transition: { duration: 5.5, ease: EASE },
  },
  peek: {
    animate: { y: [0, 2, 0] },
    transition: { duration: 0.9, ease: EASE },
  },
  'side-peek': {
    animate: { y: [0, -1.5, 0, -0.8, 0] },
    transition: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
  },
  curious: {
    animate: { rotate: [0, -2.5, 2.5, -1.5, 1.5, 0], y: [0, -1, -2, -1.5, -2, 0] },
    transition: { duration: 4.5, ease: EASE },
  },
  point: {
    animate: { y: [0, -2, -1, 0] },
    transition: { duration: 2.2, ease: EASE },
  },
  celebrate: {
    animate: { y: [0, -8, -3, -6, -2, 0], scale: [1, 1.05, 1.02, 1.04, 1.01, 1], rotate: [0, -3, 3, -2, 2, 0] },
    transition: { duration: 3.2, ease: EASE },
  },
  sleepy: {
    animate: { y: [0, 2, 1, 3, 0], rotate: [0, 1.5, 0.4, 2, 0] },
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
  },
  talk: {
    animate: { y: [0, -1.5, 0, -0.8, 0] },
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
  },
  reading: {
    animate: { y: [0, 1, 0, 1, 0], rotate: [0, 0.8, 0, -0.4, 0] },
    transition: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
  },
  omg: {
    animate: { y: [0, -5, -2, -4, 0], scale: [1, 1.04, 1.02, 1.03, 1] },
    transition: { duration: 1.6, ease: EASE },
  },
};

function computeLookTilt(
  lookAt: { x: number; y: number } | null | undefined,
  el: HTMLElement | null,
  facing: number,
): number {
  if (!lookAt || !el) return 0;
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const dx = lookAt.x - cx;
  const tilt = Math.max(-8, Math.min(8, dx / 55));
  return facing === -1 ? -tilt : tilt;
}

function maskPosition(alignX: 'left' | 'center' | 'right', facing: number): string {
  if (alignX === 'left') return facing === 1 ? 'left center' : 'right center';
  if (alignX === 'right') return facing === 1 ? 'right center' : 'left center';
  return 'center center';
}

export const LexyCharacter = memo(function LexyCharacter({
  className = '',
  size = 120,
  mood = 'idle',
  facing = 1,
  lookTilt: lookTiltProp = 0,
  lookY: lookYProp = 0,
  palette = 'brand',
  interactive = false,
  draggable = false,
  layoutId,
  lookAt = null,
  peekEdgeSide = null,
  onClick,
  onPointerDown,
  onPointerUp,
}: LexyCharacterProps) {
  const reduced = useReducedMotion();
  const { sprite, width, height } = getLexySpriteDimensions(mood, size);
  const colors = LEXY_PALETTES[palette];
  const wrapperRef = useRef<HTMLElement>(null);
  const computedTilt = lookAt ? computeLookTilt(lookAt, wrapperRef.current, facing) : lookTiltProp;
  const tilt = lookTiltProp !== 0 ? lookTiltProp : computedTilt;
  const isSidePeek = mood === 'side-peek';
  const lookAmount = isSidePeek ? tilt * 0.35 : tilt;

  const bodyScaleX = isSidePeek ? 1 : facing;
  const bodyOrigin = 'center center';
  /** Face in side-peek.svg sits on the right of the artboard — align it toward the page interior */
  const sidePeekMask = 'right center';
  const sidePeekFlip = isSidePeek && peekEdgeSide === 'right';

  const wrapperProps = interactive
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick,
        onPointerDown,
        onPointerUp,
        'aria-label': tr("Lexy, mascotte RE: Flaxel — trascina o clicca"),
      }
    : {};

  return (
    <motion.div
      {...wrapperProps}
      ref={wrapperRef as unknown as React.RefObject<HTMLDivElement>}
      layoutId={layoutId}
      className={`relative inline-block select-none bg-transparent border-0 p-0 touch-none ${
        interactive
          ? `${draggable ? 'cursor-grabbing' : 'cursor-grab'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 rounded-2xl`
          : ''
      } ${className}`}
      style={{ width, height, WebkitTouchCallout: 'none' }}
      whileHover={reduced || !interactive || draggable ? undefined : { scale: 1.04 }}
      whileTap={reduced || !interactive ? undefined : { scale: 0.96 }}
    >
      <motion.div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{ background: colors.aura }}
        animate={reduced ? undefined : { scale: [1.05, 1.16, 1.05], opacity: [0.65, 0.95, 0.65] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />

      <motion.div
        className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full blur-md pointer-events-none"
        style={{
          width: width * 0.55,
          height: width * 0.08,
          backgroundColor: colors.shadow,
        }}
        animate={
          reduced
            ? undefined
            : mood === 'walk'
              ? { scaleX: [1, 0.75, 1], opacity: [0.35, 0.15, 0.35] }
              : { scaleX: [1, 0.9, 1], opacity: [0.25, 0.15, 0.25] }
        }
        transition={
          mood === 'walk'
            ? { duration: 0.42, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 3, repeat: Infinity, ease: 'easeInOut' }
        }
        aria-hidden="true"
      />

      <motion.div
        className="relative z-10 w-full h-full"
        style={{
          scaleX: bodyScaleX,
          rotate: lookAmount,
          y: lookYProp,
          transformOrigin: bodyOrigin,
        }}
        animate={reduced ? undefined : (moodAnimations[mood].animate as any)}
        transition={reduced ? undefined : (moodAnimations[mood].transition as any)}
      >
        <div
          className={`w-full h-full lexy-body ${!reduced && !sprite.noSway ? 'lexy-tail-sway' : ''}`}
          style={{
            background: colors.fill,
            WebkitMaskImage: `url(${sprite.src})`,
            maskImage: `url(${sprite.src})`,
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: isSidePeek ? sidePeekMask : maskPosition(sprite.alignX ?? 'center', facing),
            maskPosition: isSidePeek ? sidePeekMask : maskPosition(sprite.alignX ?? 'center', facing),
            transform: sidePeekFlip ? 'scaleX(-1)' : undefined,
            transformOrigin: 'center center',
            filter: `drop-shadow(0 3px 10px ${colors.shadow})`,
            transition: 'background 0.8s ease, filter 0.8s ease, -webkit-mask-image 0.25s ease, mask-image 0.25s ease',
          }}
          aria-hidden="true"
        />
      </motion.div>

      {(mood === 'excited' || mood === 'omg') && !reduced && (
        <>
          <motion.span
            className="absolute -top-1 right-0 text-cyan-500 pointer-events-none"
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], rotate: [0, 25, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.2 }}
          >
            <Sparkles size={16} />
          </motion.span>
          <motion.span
            className="absolute top-5 -left-1 text-emerald-500 pointer-events-none"
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, delay: 0.15, repeat: Infinity, repeatDelay: 0.4 }}
          >
            <Sparkles size={12} />
          </motion.span>
        </>
      )}

      {mood === 'celebrate' && !reduced && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className="absolute text-yellow-400 pointer-events-none"
              style={{ top: (tr("") + (10 + i * 8) + tr("%")), left: (tr("") + (20 + i * 15) + tr("%")) }}
              animate={{ opacity: [0, 1, 0], y: [0, -20, -40], scale: [0.5, 1, 0.3] }}
              transition={{ duration: 1.2, delay: i * 0.1, repeat: 2 }}
            >
              ✨
            </motion.span>
          ))}
        </>
      )}
    </motion.div>
  );
});
