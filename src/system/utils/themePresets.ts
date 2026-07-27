import type { AccentColor, ThemeMode } from '../types/userPreferences';

export interface ThemeTokens {
  surfaceBg: string;
  cardBg: string;
  elevatedBg: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
  inputBg: string;
  mutedBg: string;
  shadowSm: string;
  shadowMd: string;
  isDark: boolean;
}

export interface ThemePresetMeta {
  id: ThemeMode;
  label: string;
  description: string;
  preview: { bg: string; card: string; accent: string; text: string };
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'light',
    label: 'Chiaro',
    description: 'Pulito e luminoso, ideale in ufficio.',
    preview: { bg: '#f1f5f9', card: '#ffffff', accent: '#3b82f6', text: '#0f172a' },
  },
  {
    id: 'dark',
    label: 'Scuro',
    description: 'Riduce l\'affaticamento visivo in ambienti poco illuminati.',
    preview: { bg: '#0f172a', card: '#1e293b', accent: '#3b82f6', text: '#f1f5f9' },
  },
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Nero profondo con contrasto elevato.',
    preview: { bg: '#030712', card: '#111827', accent: '#6366f1', text: '#f9fafb' },
  },
  {
    id: 'warm',
    label: 'Warm',
    description: 'Toni caldi tipo carta, più riposante.',
    preview: { bg: '#f5f0e8', card: '#fffdf8', accent: '#d97706', text: '#292524' },
  },
  {
    id: 'system',
    label: 'Sistema',
    description: 'Segue le preferenze del dispositivo.',
    preview: { bg: '#e2e8f0', card: '#ffffff', accent: '#3b82f6', text: '#0f172a' },
  },
];

export const ACCENT_PALETTE: Record<
  AccentColor,
  { primary: string; dark: string; soft: string; ring: string; shadow: string; label: string }
> = {
  blue: {
    label: 'Blu',
    primary: '#3b82f6',
    dark: '#2563eb',
    soft: 'rgba(59, 130, 246, 0.12)',
    ring: 'rgba(59, 130, 246, 0.28)',
    shadow: 'rgba(59, 130, 246, 0.35)',
  },
  indigo: {
    label: 'Indigo',
    primary: '#6366f1',
    dark: '#4f46e5',
    soft: 'rgba(99, 102, 241, 0.12)',
    ring: 'rgba(99, 102, 241, 0.28)',
    shadow: 'rgba(99, 102, 241, 0.35)',
  },
  teal: {
    label: 'Teal',
    primary: '#14b8a6',
    dark: '#0d9488',
    soft: 'rgba(20, 184, 166, 0.12)',
    ring: 'rgba(20, 184, 166, 0.28)',
    shadow: 'rgba(20, 184, 166, 0.35)',
  },
  emerald: {
    label: 'Smeraldo',
    primary: '#10b981',
    dark: '#059669',
    soft: 'rgba(16, 185, 129, 0.12)',
    ring: 'rgba(16, 185, 129, 0.28)',
    shadow: 'rgba(16, 185, 129, 0.35)',
  },
  amber: {
    label: 'Ambra',
    primary: '#f59e0b',
    dark: '#d97706',
    soft: 'rgba(245, 158, 11, 0.14)',
    ring: 'rgba(245, 158, 11, 0.28)',
    shadow: 'rgba(245, 158, 11, 0.35)',
  },
};

const BASE_TOKENS: Record<Exclude<ThemeMode, 'system'>, ThemeTokens> = {
  light: {
    surfaceBg: '#f1f5f9',
    cardBg: '#ffffff',
    elevatedBg: '#ffffff',
    textPrimary: '#0f172a',
    textSecondary: '#64748b',
    borderColor: '#e2e8f0',
    inputBg: '#ffffff',
    mutedBg: '#f8fafc',
    shadowSm: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    shadowMd: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.05)',
    isDark: false,
  },
  dark: {
    surfaceBg: '#0f172a',
    cardBg: '#1e293b',
    elevatedBg: '#273449',
    textPrimary: '#f1f5f9',
    textSecondary: '#94a3b8',
    borderColor: '#334155',
    inputBg: '#0f172a',
    mutedBg: '#1e293b',
    shadowSm: '0 1px 3px rgba(0,0,0,0.25)',
    shadowMd: '0 4px 16px rgba(0,0,0,0.35)',
    isDark: true,
  },
  midnight: {
    surfaceBg: '#030712',
    cardBg: '#111827',
    elevatedBg: '#1f2937',
    textPrimary: '#f9fafb',
    textSecondary: '#9ca3af',
    borderColor: '#374151',
    inputBg: '#0b1120',
    mutedBg: '#111827',
    shadowSm: '0 1px 3px rgba(0,0,0,0.45)',
    shadowMd: '0 8px 24px rgba(0,0,0,0.5)',
    isDark: true,
  },
  warm: {
    surfaceBg: '#f5f0e8',
    cardBg: '#fffdf8',
    elevatedBg: '#ffffff',
    textPrimary: '#292524',
    textSecondary: '#78716c',
    borderColor: '#e7e0d5',
    inputBg: '#fffdf8',
    mutedBg: '#faf6ef',
    shadowSm: '0 1px 3px rgba(41,37,36,0.06)',
    shadowMd: '0 4px 16px rgba(41,37,36,0.08)',
    isDark: false,
  },
};

export function resolveSystemTheme(): Exclude<ThemeMode, 'system'> {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveThemeMode(theme: ThemeMode): Exclude<ThemeMode, 'system'> {
  if (theme === 'system') return resolveSystemTheme();
  return theme;
}

export function getThemeTokens(theme: ThemeMode): ThemeTokens {
  return BASE_TOKENS[resolveThemeMode(theme)];
}

export function applyThemeTokens(theme: ThemeMode, accent: AccentColor) {
  if (typeof document === 'undefined') return;
  const resolved = resolveThemeMode(theme);
  const tokens = BASE_TOKENS[resolved];
  const palette = ACCENT_PALETTE[accent] || ACCENT_PALETTE.blue;
  const root = document.documentElement;

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-theme-resolved', resolved);
  root.setAttribute('data-accent', accent);

  root.style.setProperty('--surface-bg', tokens.surfaceBg);
  root.style.setProperty('--card-bg', tokens.cardBg);
  root.style.setProperty('--elevated-bg', tokens.elevatedBg);
  root.style.setProperty('--text-primary', tokens.textPrimary);
  root.style.setProperty('--text-secondary', tokens.textSecondary);
  root.style.setProperty('--border-color', tokens.borderColor);
  root.style.setProperty('--input-bg', tokens.inputBg);
  root.style.setProperty('--muted-bg', tokens.mutedBg);
  root.style.setProperty('--shadow-sm', tokens.shadowSm);
  root.style.setProperty('--shadow-md', tokens.shadowMd);

  root.style.setProperty('--brand-primary', palette.primary);
  root.style.setProperty('--brand-primary-dark', palette.dark);
  root.style.setProperty('--brand-primary-soft', palette.soft);
  root.style.setProperty('--brand-primary-ring', palette.ring);
  root.style.setProperty('--brand-primary-shadow', palette.shadow);

  root.classList.toggle('theme-dark', tokens.isDark);
}

let systemListenerAttached = false;

export function attachSystemThemeListener(onChange: () => void) {
  if (typeof window === 'undefined' || systemListenerAttached) return;
  systemListenerAttached = true;
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', onChange);
}
