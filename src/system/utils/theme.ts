import type { AccentColor, ThemeMode } from '../types/userPreferences';
import {
  applyThemeTokens,
  attachSystemThemeListener,
  resolveThemeMode,
} from './themePresets';

export { THEME_PRESETS, ACCENT_PALETTE, resolveThemeMode } from './themePresets';

export function applyTheme(theme: ThemeMode, accent: AccentColor) {
  applyThemeTokens(theme, accent);
  try {
    localStorage.setItem('aldem-theme', theme);
    localStorage.setItem('aldem-accent', accent);
  } catch {
    // ignore
  }
}

export function applyThemeFromCache() {
  if (typeof document === 'undefined') return;
  try {
    const theme = (localStorage.getItem('aldem-theme') as ThemeMode) || 'light';
    const accent = (localStorage.getItem('aldem-accent') as AccentColor) || 'blue';
    applyTheme(theme, accent);
  } catch {
    applyTheme('light', 'blue');
  }
}

export function initSystemThemeWatcher(getPrefs: () => { theme: ThemeMode; accent: AccentColor }) {
  attachSystemThemeListener(() => {
    const { theme, accent } = getPrefs();
    if (theme === 'system') applyTheme(theme, accent);
  });
}
