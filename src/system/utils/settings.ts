import type { UserPreferences } from '../types/userPreferences';

let preferencesCache: UserPreferences | null = null;

export function setPreferencesCache(prefs: UserPreferences | null) {
  preferencesCache = prefs;
}

export function getPreferencesCache(): UserPreferences | null {
  return preferencesCache;
}
