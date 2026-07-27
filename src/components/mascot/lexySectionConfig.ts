import type { LexyPalette } from './lexyPalettes';

export type LexyAnchor = 'left' | 'right' | 'center-bottom';
export type LexyBubbleSide = 'left' | 'right' | 'top';
export type LexyMobileCorner = 'bottom-left' | 'bottom-right';

export interface LexySectionEntry {
  anchor: LexyAnchor;
  offsetX: number;
  offsetY: number;
  bubbleSide: LexyBubbleSide;
  palette: LexyPalette;
  size: number;
  mobileCorner: LexyMobileCorner;
  /** Vertical placement within section — avoids covering headings */
  verticalBias: 'upper' | 'mid' | 'lower';
}

export const LANDING_SECTION_IDS = [
  'prodotto',
  'operazioni',
  'workflow',
  'demo-guidata',
  'come-iniziare',
  'prezzi',
  'sicurezza',
  'faq',
  'contatti',
] as const;

export type LandingSectionId = (typeof LANDING_SECTION_IDS)[number];

export const SECTION_CONFIG: Record<string, LexySectionEntry> = {
  prodotto: {
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'brand',
    size: 104,
    mobileCorner: 'bottom-right',
    verticalBias: 'mid',
  },
  operazioni: {
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'brand',
    size: 92,
    mobileCorner: 'bottom-left',
    verticalBias: 'mid',
  },
  workflow: {
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'darkSection',
    size: 92,
    mobileCorner: 'bottom-left',
    verticalBias: 'mid',
  },
  'demo-guidata': {
    anchor: 'left',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'right',
    palette: 'brand',
    size: 92,
    mobileCorner: 'bottom-right',
    verticalBias: 'lower',
  },
  sicurezza: {
    anchor: 'left',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'right',
    palette: 'darkSection',
    size: 92,
    mobileCorner: 'bottom-right',
    verticalBias: 'upper',
  },
  'come-iniziare': {
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'sunset',
    size: 92,
    mobileCorner: 'bottom-left',
    verticalBias: 'mid',
  },
  prezzi: {
    anchor: 'left',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'right',
    palette: 'sunset',
    size: 92,
    mobileCorner: 'bottom-right',
    verticalBias: 'upper',
  },
  faq: {
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'brand',
    size: 92,
    mobileCorner: 'bottom-left',
    verticalBias: 'upper',
  },
  contatti: {
    anchor: 'left',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'right',
    palette: 'ocean',
    size: 92,
    mobileCorner: 'bottom-right',
    verticalBias: 'lower',
  },
};

export interface LexyPageEntry extends LexySectionEntry {
  sectionId: string;
}

export const PAGE_CONFIG: Record<string, LexyPageEntry> = {
  '/features': {
    sectionId: 'page-features',
    anchor: 'right',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'left',
    palette: 'ocean',
    size: 72,
    mobileCorner: 'bottom-left',
    verticalBias: 'upper',
  },
  '/pricing': {
    sectionId: 'page-pricing',
    anchor: 'left',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'right',
    palette: 'sunset',
    size: 72,
    mobileCorner: 'bottom-right',
    verticalBias: 'upper',
  },
  '/privacy': {
    sectionId: 'page-privacy',
    anchor: 'center-bottom',
    offsetX: 0,
    offsetY: 0,
    bubbleSide: 'top',
    palette: 'brand',
    size: 64,
    mobileCorner: 'bottom-right',
    verticalBias: 'mid',
  },
};

export const DEFAULT_SECTION = SECTION_CONFIG.prodotto;

/**
 * Tour desktop: usa l'anchor configurato per sezione (alternanza L/R).
 * Override solo dove il layout lo richiede esplicitamente.
 */
const SECTION_ANCHOR_OVERRIDES: Partial<Record<string, LexyAnchor>> = {
  /** Dashboard preview occupa metà destra — Lexy resta a sinistra */
  'demo-teaser': 'left',
};

/** Sezioni dense: fumetto sopra Lexy per non coprire copy */
const TOP_BUBBLE_SECTIONS = new Set(['prezzi', 'faq', 'contatti', 'come-iniziare']);

export function resolveBubbleLayout(
  anchor: LexyAnchor,
  sectionId: string,
  fallback: LexyBubbleSide,
): { side: LexyBubbleSide; compact: boolean } {
  if (TOP_BUBBLE_SECTIONS.has(sectionId)) {
    return { side: 'top', compact: true };
  }
  if (anchor === 'center-bottom') {
    return { side: fallback, compact: false };
  }
  return { side: bubbleSideForAnchor(anchor, fallback), compact: false };
}

export function resolveCompanionAnchor(
  anchor: LexyAnchor,
  options: { tourMode: boolean; desktopLayout: boolean; sectionId?: string },
): LexyAnchor {
  if (anchor === 'center-bottom') return anchor;
  if (!options.tourMode || !options.desktopLayout) return anchor;

  const override = options.sectionId
    ? SECTION_ANCHOR_OVERRIDES[options.sectionId]
    : undefined;
  if (override) return override;

  return anchor;
}

export function bubbleSideForAnchor(anchor: LexyAnchor, fallback: LexyBubbleSide): LexyBubbleSide {
  if (anchor === 'center-bottom') return fallback;
  if (anchor === 'right') return 'left';
  if (anchor === 'left') return 'right';
  return fallback;
}

export function getSectionConfig(sectionId: string): LexySectionEntry {
  return SECTION_CONFIG[sectionId] ?? DEFAULT_SECTION;
}
