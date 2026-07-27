import { MaterialCategory } from '@cms/types';

export function categoryUsesSqm(
  slug: string | undefined | null,
  categories: MaterialCategory[] = FALLBACK_MATERIAL_CATEGORIES,
): boolean {
  if (!slug) return false;
  const match = (categories ?? FALLBACK_MATERIAL_CATEGORIES).find((c) => c.slug === slug);
  return match?.usesSqm === true || slug === 'GRES';
}

export function defaultPriceTypeForCategory(
  slug: string | undefined | null,
  categories: MaterialCategory[],
): 'MQ' | 'PZ' {
  return categoryUsesSqm(slug, categories) ? 'MQ' : 'PZ';
}

export const CATEGORY_GRADIENTS = [
  'from-blue-500 to-indigo-500',
  'from-violet-500 to-purple-500',
  'from-teal-500 to-cyan-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
  'from-emerald-500 to-green-500',
  'from-slate-500 to-slate-600',
];

export function getCategoryLabel(
  slug: string | undefined | null,
  categories: MaterialCategory[],
): string {
  if (!slug) return '—';
  return categories.find((c) => c.slug === slug)?.label || slug;
}

export function getCategoryShortLabel(
  slug: string | undefined | null,
  categories: MaterialCategory[],
): string {
  if (!slug) return '—';
  const cat = categories.find((c) => c.slug === slug);
  return cat?.shortLabel || cat?.label || slug;
}

export const FALLBACK_MATERIAL_CATEGORIES: MaterialCategory[] = [
  { id: 'gres', slug: 'GRES', label: 'Gres', shortLabel: 'GRES', sortOrder: 1, usesSqm: true, isSystem: true },
  { id: 'mobile', slug: 'MOBILE', label: 'Mobili bagno', shortLabel: 'MOB', sortOrder: 2, usesSqm: false, isSystem: true },
  { id: 'piatto', slug: 'PIATTO', label: 'Piatti doccia', shortLabel: 'PIAT', sortOrder: 3, usesSqm: false, isSystem: true },
  { id: 'box', slug: 'BOX', label: 'Box doccia', shortLabel: 'BOX', sortOrder: 4, usesSqm: false, isSystem: true },
  { id: 'sanitari', slug: 'SANITARI', label: 'Sanitari', shortLabel: 'SAN', sortOrder: 5, usesSqm: false, isSystem: false },
  { id: 'colle', slug: 'COLLE', label: 'Colle e adesivi', shortLabel: 'COLL', sortOrder: 6, usesSqm: false, isSystem: false },
  { id: 'materiale', slug: 'MATERIALE', label: 'Materiali vari', shortLabel: 'MAT', sortOrder: 7, usesSqm: false, isSystem: true },
];
