import type { UserPreferencesUpdate } from '../types/userPreferences';

const MIGRATION_KEY = 'aldem-preferences-migrated';

export function hasMigratedPreferences(): boolean {
  try {
    return localStorage.getItem(MIGRATION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPreferencesMigrated(): void {
  try {
    localStorage.setItem(MIGRATION_KEY, '1');
  } catch {
    // ignore
  }
}

export function collectLocalPreferences(): UserPreferencesUpdate | null {
  try {
    const patch: UserPreferencesUpdate = {};
    let found = false;

    const grouping = localStorage.getItem('aldem-product-grouping');
    if (grouping !== null) {
      patch.productGrouping = grouping === 'true';
      found = true;
    }

    const signature = localStorage.getItem('email_signature');
    if (signature) {
      patch.emailSignature = signature;
      found = true;
    }

    return found ? patch : null;
  } catch {
    return null;
  }
}

export function clearLegacyPreferenceKeys(): void {
  try {
    localStorage.removeItem('aldem-product-grouping');
    localStorage.removeItem('setting_defaultMarkup');
    localStorage.removeItem('setting_defaultVat');
    localStorage.removeItem('setting_defaultSqmTolerance');
    localStorage.removeItem('email_signature');
  } catch {
    // ignore
  }
}
