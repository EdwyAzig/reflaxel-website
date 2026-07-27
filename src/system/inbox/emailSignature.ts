import { getPreferencesCache } from '../utils/settings';

const STORAGE_KEY = 'email_signature';

export function loadEmailSignature(): string {
  const cache = getPreferencesCache();
  if (cache) return cache.emailSignature || '';

  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

/** @deprecated Use preferences context updatePreferences({ emailSignature }) */
export function saveEmailSignature(signature: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, signature);
  } catch {
    // ignore quota errors
  }
}

export function appendEmailSignature(body: string, signature?: string): string {
  const sig = (signature ?? loadEmailSignature()).trim();
  if (!sig) return body.trim();
  const trimmed = body.trim();
  if (!trimmed) return sig;
  return `${trimmed}\n\n--\n${sig}`;
}
