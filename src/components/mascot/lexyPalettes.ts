export type LexyPalette = 'brand' | 'darkSection' | 'light' | 'sunset' | 'ocean';

export const LEXY_PALETTES: Record<
  LexyPalette,
  { fill: string; aura: string; shadow: string }
> = {
  brand: {
    fill: 'linear-gradient(145deg, #16a34a 0%, #0891b2 45%, #6366f1 75%, #7c3aed 100%)',
    aura: 'radial-gradient(circle, rgba(34,197,94,0.22) 0%, rgba(6,182,212,0.12) 50%, transparent 72%)',
    shadow: 'rgba(6, 182, 212, 0.35)',
  },
  darkSection: {
    fill: 'linear-gradient(145deg, #ffffff 0%, #a5f3fc 35%, #c4b5fd 70%, #f0abfc 100%)',
    aura: 'radial-gradient(circle, rgba(255,255,255,0.25) 0%, rgba(165,243,252,0.15) 45%, transparent 70%)',
    shadow: 'rgba(255, 255, 255, 0.25)',
  },
  light: {
    fill: 'linear-gradient(145deg, #ffffff 0%, #e2e8f0 100%)',
    aura: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 70%)',
    shadow: 'rgba(255, 255, 255, 0.35)',
  },
  sunset: {
    fill: 'linear-gradient(145deg, #f59e0b 0%, #ec4899 50%, #8b5cf6 100%)',
    aura: 'radial-gradient(circle, rgba(245,158,11,0.2) 0%, transparent 70%)',
    shadow: 'rgba(236, 72, 153, 0.3)',
  },
  ocean: {
    fill: 'linear-gradient(145deg, #06b6d4 0%, #3b82f6 50%, #1d4ed8 100%)',
    aura: 'radial-gradient(circle, rgba(59,130,246,0.2) 0%, transparent 70%)',
    shadow: 'rgba(59, 130, 246, 0.35)',
  },
};

/** Map landing section ids → Lexy color palette */
export const SECTION_PALETTE: Record<string, LexyPalette> = {
  prodotto: 'brand',
  'cosa-facciamo': 'brand',
  soluzioni: 'darkSection',
  workflow: 'darkSection',
  trust: 'darkSection',
  sicurezza: 'darkSection',
  'come-funziona': 'ocean',
  'come-iniziare': 'sunset',
  prezzi: 'sunset',
  faq: 'brand',
  contatti: 'ocean',
  'demo-teaser': 'brand',
};

export const DARK_SECTIONS = new Set(['workflow', 'sicurezza']);
