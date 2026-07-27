import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api } from '../services/api';
import {
  DEFAULT_PREFERENCES,
  UserPreferences,
  UserPreferencesUpdate,
} from '../types/userPreferences';
import { applyTheme, initSystemThemeWatcher } from '../utils/theme';
import { setPreferencesCache } from '../utils/settings';
import {
  clearLegacyPreferenceKeys,
  collectLocalPreferences,
  hasMigratedPreferences,
  markPreferencesMigrated,
} from '../utils/preferencesMigration';

interface PreferencesContextValue {
  preferences: UserPreferences;
  loading: boolean;
  saving: boolean;
  error: string | null;
  updatePreferences: (patch: UserPreferencesUpdate) => Promise<void>;
  reloadPreferences: () => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function mergePreferences(base: UserPreferences, patch: UserPreferencesUpdate): UserPreferences {
  return { ...base, ...patch };
}

export const PreferencesProvider: React.FC<{
  userId: string | null;
  children: React.ReactNode;
}> = ({ userId, children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<UserPreferencesUpdate>({});
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const syncCache = useCallback((prefs: UserPreferences) => {
    setPreferencesCache(prefs);
    applyTheme(prefs.theme, prefs.accent);
  }, []);

  const reloadPreferences = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const prefs = await api.getPreferences();
      setPreferences(prefs);
      syncCache(prefs);
    } catch (e: any) {
      setError(e?.message || 'Errore caricamento preferenze');
    } finally {
      setLoading(false);
    }
  }, [userId, syncCache]);

  const flushPendingSave = useCallback(async () => {
    if (!userId) return;
    const patch = pendingPatchRef.current;
    if (Object.keys(patch).length === 0) return;

    pendingPatchRef.current = {};
    setSaving(true);
    setError(null);
    try {
      const saved = await api.updatePreferences(patch);
      setPreferences(saved);
      syncCache(saved);
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio preferenze');
    } finally {
      setSaving(false);
    }
  }, [userId, syncCache]);

  const updatePreferences = useCallback(
    async (patch: UserPreferencesUpdate) => {
      if (!userId) return;

      setPreferences((prev) => {
        const next = mergePreferences(prev, patch);
        syncCache(next);
        return next;
      });

      pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        flushPendingSave();
      }, 300);
    },
    [userId, syncCache, flushPendingSave]
  );

  useEffect(() => {
    initSystemThemeWatcher(() => preferencesRef.current);
  }, []);

  useEffect(() => {
    if (!userId) {
      setPreferences(DEFAULT_PREFERENCES);
      setPreferencesCache(null);
      applyTheme(DEFAULT_PREFERENCES.theme, DEFAULT_PREFERENCES.accent);
      return;
    }

    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        if (!hasMigratedPreferences()) {
          const localPatch = collectLocalPreferences();
          if (localPatch) {
            await api.updatePreferences(localPatch);
            clearLegacyPreferenceKeys();
          }
          markPreferencesMigrated();
        }

        const prefs = await api.getPreferences();
        if (cancelled) return;
        setPreferences(prefs);
        syncCache(prefs);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Errore caricamento preferenze');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [userId, syncCache]);

  const value = useMemo(
    () => ({
      preferences,
      loading,
      saving,
      error,
      updatePreferences,
      reloadPreferences,
    }),
    [preferences, loading, saving, error, updatePreferences, reloadPreferences]
  );

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
};

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}

/** Alias for plan compatibility */
export const useUserPreferences = usePreferences;
