// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { LexyAnchor } from './lexySectionConfig';
import { getSectionConfig } from './lexySectionConfig';
import { LEXY_BASE_ASPECT, getLexySpriteDimensions } from './lexySprites';
import type { LexyMood } from './LexyCharacter';

/** side-peek.svg viewBox aspect × widthScale from lexySprites */
const SIDE_PEEK_ASPECT = 66.210815 / 94.067001;
const SIDE_PEEK_WIDTH_SCALE = 0.92;
const SIDE_PEEK_VISIBLE_RATIO = 0.96;
const SIDE_PEEK_EDGE_MARGIN = 12;

const GUTTER_INSET_MIN = 24;
const GUTTER_INSET_VW = 2.8;
const GUTTER_INSET_MAX = 52;

/** Soft spring for Lexy position — languida e fluida */
export const LEXY_SPRING = {
  type: 'spring' as const,
  stiffness: 34,
  damping: 24,
  mass: 1.35,
};

export const LEXY_SPRING_SLOW = {
  type: 'spring' as const,
  stiffness: 28,
  damping: 26,
  mass: 1.45,
};

export const LEXY_EASE = [0.25, 0.1, 0.25, 1] as const;

/** Max idle drift in px — movimento casuale nel gutter */
export const LEXY_MAX_DRIFT = 22;
export const LEXY_MAX_DRIFT_Y = 18;

/** Lerp factor for smooth Y tracking on scroll (0–1) */
export const LEXY_Y_LERP = 0.055;

export function lerp(current: number, target: number, factor: number): number {
  return current + (target - current) * factor;
}

function gutterZoneBounds(anchor: LexyAnchor, vw: number, vh: number) {
  const gutterW = Math.min(vw * 0.2, 180);
  const lexyW = 110;
  if (anchor === 'left') {
    return { left: 0, right: gutterW + lexyW, top: 0, bottom: vh };
  }
  if (anchor === 'right') {
    return { left: vw - gutterW - lexyW, right: vw, top: 0, bottom: vh };
  }
  return { left: 0, right: vw, top: 0, bottom: vh };
}

/** Nudge vertical position away from headings/buttons in the gutter band */
function nudgeAwayFromObstacles(
  targetVh: number,
  sectionEl: HTMLElement,
  anchor: LexyAnchor,
  vh: number,
): { topVh: number; penalty: number } {
  if (anchor === 'center-bottom' || typeof window === 'undefined') {
    return { topVh: targetVh, penalty: 0 };
  }

  const vw = window.innerWidth;
  const zone = gutterZoneBounds(anchor, vw, vh);
  const lexyHalfH = (vh * 0.12) / 2;
  const targetPx = (targetVh / 100) * vh;

  const nodes = sectionEl.querySelectorAll('h1, h2, h3, h4, button, a[href], [data-lexy-watch]');
  let bestVh = targetVh;
  let bestPenalty = Infinity;

  for (const delta of [0, -8, 8, -14, 14, -20, 20, -26, 26]) {
    const candidatePx = targetPx + (delta / 100) * vh;
    const lexyTop = candidatePx - lexyHalfH;
    const lexyBottom = candidatePx + lexyHalfH;
    let penalty = Math.abs(delta) * 2;

    nodes.forEach((node) => {
      const r = node.getBoundingClientRect();
      if (r.bottom < 72 || r.top > vh - 40) return;

      const cx = (r.left + r.right) / 2;
      if (cx < zone.left || cx > zone.right) return;

      const overlap = Math.min(lexyBottom, r.bottom) - Math.max(lexyTop, r.top);
      if (overlap > 0) penalty += overlap * 3 + 40;
    });

    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestVh = (candidatePx / vh) * 100;
    }
  }

  return { topVh: bestVh, penalty: bestPenalty };
}

export interface LexyPlacement {
  topVh: number;
  /** Slightly shrink when gutter is crowded */
  presentationScale: number;
  preferBubbleTop: boolean;
}

/**
 * Place Lexy in the viewport margin, vertically in a safe band that avoids
 * overlapping headings and CTAs in the gutter.
 */
export function computeLexyPlacement(sectionId: string, anchor: LexyAnchor): LexyPlacement {
  if (typeof window === 'undefined') {
    return { topVh: 38, presentationScale: 1, preferBubbleTop: false };
  }

  const el = document.getElementById(sectionId);
  if (!el) {
    return { topVh: 38, presentationScale: 1, preferBubbleTop: false };
  }

  const sectionRect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const config = getSectionConfig(sectionId);
  const bias = config.verticalBias;

  const sectionTopVh = (sectionRect.top / vh) * 100;
  const sectionHeightVh = (sectionRect.height / vh) * 100;

  let ratio: number;
  if (bias === 'upper') ratio = 0.24;
  else if (bias === 'lower') ratio = 0.66;
  else ratio = 0.4;

  let targetVh = sectionTopVh + sectionHeightVh * ratio;

  const minVh = Math.max(22, sectionTopVh + 4);
  const maxVh = Math.min(66, sectionTopVh + sectionHeightVh - 14);

  targetVh = Math.min(maxVh, Math.max(minVh, targetVh));
  const { topVh: nudgedVh, penalty } = nudgeAwayFromObstacles(targetVh, el, anchor, vh);
  const topVh = Math.min(64, Math.max(24, nudgedVh));

  return {
    topVh,
    presentationScale: penalty > 75 ? 0.88 : 1,
    preferBubbleTop: penalty > 110,
  };
}

/** @deprecated use computeLexyPlacement */
export function computeSafeTopVh(sectionId: string, anchor: LexyAnchor): number {
  return computeLexyPlacement(sectionId, anchor).topVh;
}

export function marginInsetPercent(anchor: LexyAnchor): number {
  if (anchor === 'center-bottom') return 0;
  return 1.5;
}

export function gutterInsetCss(): string {
  return `clamp(${GUTTER_INSET_MIN}px, ${GUTTER_INSET_VW}vw, ${GUTTER_INSET_MAX}px)`;
}

export function gutterRightCss(tourGuide: boolean): string {
  if (tourGuide) return gutterInsetCss();
  return (tr("") + (marginInsetPercent('right')) + tr("%"));
}

export function gutterLeftCss(tourGuide: boolean): string {
  if (tourGuide) return gutterInsetCss();
  return (tr("") + (marginInsetPercent('left')) + tr("%"));
}

/** Always position from the left edge — avoids Framer stretching when switching L/R gutters */
export function companionAnchorLeftCss(
  anchor: LexyAnchor,
  size: number,
  options: {
    tourGuide: boolean;
    insetPercent: number;
    edgePeek: boolean;
    edgeSide: 'left' | 'right' | null;
  },
): string {
  if (options.edgePeek) {
    return options.edgeSide === 'left'
      ? sidePeekLeftCss(size)
      : sidePeekRightLeftCss(size);
  }
  if (anchor === 'center-bottom') return '50%';
  if (anchor === 'left') {
    return options.tourGuide ? gutterInsetCss() : (tr("") + (options.insetPercent) + tr("%"));
  }
  const { width } = getLexySpriteDimensions('idle' as LexyMood, size);
  const w = Math.round(width);
  if (options.tourGuide) {
    return `calc(100vw - ${w}px - clamp(${GUTTER_INSET_MIN}px, ${GUTTER_INSET_VW}vw, ${GUTTER_INSET_MAX}px))`;
  }
  return `calc(100vw - ${w}px - ${options.insetPercent}vw)`;
}

export function computeSidePeekWidth(size: number): number {
  const height = size * LEXY_BASE_ASPECT;
  return height * SIDE_PEEK_ASPECT * SIDE_PEEK_WIDTH_SCALE;
}

export function sidePeekRevealOffset(anchor: 'left' | 'right', size: number): number {
  const width = computeSidePeekWidth(size);
  if (anchor === 'right') return -(SIDE_PEEK_EDGE_MARGIN * 0.5);
  return width * (1 - SIDE_PEEK_VISIBLE_RATIO);
}

export function sidePeekHideOffset(anchor: 'left' | 'right', size: number): number {
  const width = computeSidePeekWidth(size);
  const dir = anchor === 'left' ? -1 : 1;
  return dir * (width + 36);
}

export function sidePeekRightLeftCss(size: number): string {
  const width = computeSidePeekWidth(size);
  return `calc(100vw - ${Math.round(width + SIDE_PEEK_EDGE_MARGIN)}px)`;
}

export function sidePeekLeftCss(size: number): string {
  return `${SIDE_PEEK_EDGE_MARGIN}px`;
}

/** Drift/wander bounds — stay in gutter without leaving viewport */
export function clampGutterDrift(
  anchor: LexyAnchor,
  x: number,
): number {
  if (anchor === 'center-bottom') return x;
  return Math.min(LEXY_MAX_DRIFT, Math.max(-LEXY_MAX_DRIFT, x));
}

/** Drag bounds — slightly asymmetric so Lexy never exits the screen */
export function clampGutterDrag(
  anchor: LexyAnchor,
  x: number,
): number {
  if (anchor === 'right') return Math.min(10, Math.max(-LEXY_MAX_DRIFT, x));
  if (anchor === 'left') return Math.max(-10, Math.min(LEXY_MAX_DRIFT, x));
  return x;
}
