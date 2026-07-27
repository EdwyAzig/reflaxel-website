import type { LexyMood } from './LexyCharacter';

/** Reference aspect ratio from the default idle sprite */
export const LEXY_BASE_ASPECT = 355.5278 / 289.18439;

export interface LexySprite {
  src: string;
  /** viewBox width / height */
  aspect: number;
  /** Scale width relative to the `size` prop (1 = same as idle) */
  widthScale?: number;
  /** Horizontal mask alignment for cropped sprites */
  alignX?: 'left' | 'center' | 'right';
  /** Disable subtle body sway for this pose */
  noSway?: boolean;
}

const SPRITES: Record<string, LexySprite> = {
  default: {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
  idle: {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
  walk: {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
  wave: {
    src: '/assets/wave.svg',
    aspect: 79.901192 / 94.067001,
    widthScale: 1.04,
    alignX: 'center',
  },
  excited: {
    src: '/assets/excited.svg',
    aspect: 75.377052 / 94.072067,
    widthScale: 1.02,
    alignX: 'center',
  },
  celebrate: {
    src: '/assets/excited.svg',
    aspect: 75.377052 / 94.072067,
    widthScale: 1.06,
    alignX: 'center',
  },
  curious: {
    src: '/assets/curious.svg',
    aspect: 67.779449 / 94.067017,
    widthScale: 1,
    alignX: 'center',
  },
  point: {
    src: '/assets/point.svg',
    aspect: 81.91748 / 94.066582,
    widthScale: 1.08,
    alignX: 'center',
  },
  talk: {
    src: '/assets/talk.svg',
    aspect: 76.206848 / 95.323723,
    widthScale: 1.02,
    alignX: 'center',
  },
  reading: {
    src: '/assets/reading.svg',
    aspect: 75.375885 / 68.389511,
    widthScale: 1.05,
    alignX: 'center',
  },
  omg: {
    src: '/assets/omg.svg',
    aspect: 68.877708 / 94.067001,
    widthScale: 1,
    alignX: 'center',
  },
  sleepy: {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 0.98,
    alignX: 'center',
  },
  peek: {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
  'side-peek': {
    src: '/assets/side-peek.svg',
    aspect: 66.210815 / 94.067001,
    widthScale: 0.92,
    alignX: 'left',
    noSway: true,
  },
  'wander-left': {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
  'wander-right': {
    src: '/assets/lexy.svg',
    aspect: 289.18439 / 355.5278,
    widthScale: 1,
    alignX: 'center',
  },
};

export function getLexySprite(mood: LexyMood): LexySprite {
  return SPRITES[mood] ?? SPRITES.default;
}

const PREFETCHED_SPRITES = new Set<string>();

/** Prefetch mood sprites during idle time so swaps stay instant. */
export function prefetchLexySprites(currentSrc?: string) {
  if (typeof window === 'undefined') return;

  const urls = [...new Set(Object.values(SPRITES).map((sprite) => sprite.src))].filter(
    (src) => src !== currentSrc,
  );

  const run = () => {
    for (const src of urls) {
      if (PREFETCHED_SPRITES.has(src)) continue;
      PREFETCHED_SPRITES.add(src);
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 4000 });
  } else {
    window.setTimeout(run, 1500);
  }
}

/** Normalize sprite dimensions so every pose shares the same visual height */
export function getLexySpriteDimensions(mood: LexyMood, size: number) {
  const sprite = getLexySprite(mood);
  const height = size * LEXY_BASE_ASPECT;
  const width = height * sprite.aspect * (sprite.widthScale ?? 1);
  return { sprite, width, height };
}
