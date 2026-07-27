/**
 * Gestionale URL.
 * - Local/dev: http://localhost:3001
 * - Production: https://app.flexius.it
 * Override anytime with VITE_APP_URL.
 */
export function getAppUrl(): string {
  const raw = import.meta.env.VITE_APP_URL?.trim();
  if (raw) return raw.replace(/\/$/, '');
  if (import.meta.env.DEV) return 'http://localhost:3001';
  return 'https://app.flexius.it';
}
