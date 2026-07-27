import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api } from '../services/api';
import type {
  EffectiveCommercial,
  EffectiveSettings,
  OrganizationFeatures,
  OrganizationIntegrations,
  OrganizationProfile,
  OrganizationProfileUpdate,
  OrganizationSettingsUpdate,
  IntegrationsUpdate,
} from '../types/organizationSettings';
import { DEFAULT_FEATURES } from '../types/organizationSettings';
import { setOrganizationCache } from '../utils/orgSettings';

interface OrganizationContextValue {
  organization: OrganizationProfile | null;
  commercial: EffectiveCommercial;
  features: OrganizationFeatures;
  integrations: OrganizationIntegrations | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  canManageSettings: boolean;
  canViewOrganization: boolean;
  canOverrideCommercial: boolean;
  reloadOrganization: () => Promise<void>;
  updateOrganization: (payload: {
    profile?: OrganizationProfileUpdate;
    settings?: OrganizationSettingsUpdate;
  }) => Promise<OrganizationProfile & { autoDdt?: AutoDdtImportResult }>;
  updateIntegrations: (payload: IntegrationsUpdate) => Promise<void>;
  testIntegrations: () => Promise<{ smtp: boolean; imap: boolean; errors: Record<string, string> }>;
  updateFeatures: (patch: Partial<OrganizationFeatures>) => Promise<void>;
  uploadLogo: (file: File) => Promise<void>;
}

export interface AutoDdtImportResult {
  processed: number;
  created: number;
  linked: number;
  skipped: number;
  errors: Array<{ attachmentId?: string; filename?: string; error?: string } | string>;
}

const DEFAULT_COMMERCIAL: EffectiveCommercial = {
  defaultMarkup: 50,
  defaultVat: 22,
  defaultSqmTolerance: 10,
  defaultMlTolerance: 10,
  allowUserCommercialOverrides: false,
};

const OrganizationContext = createContext<OrganizationContextValue | null>(null);

export const OrganizationProvider: React.FC<{
  userId: string | null;
  userRole: string | null;
  children: React.ReactNode;
}> = ({ userId, userRole, children }) => {
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [commercial, setCommercial] = useState<EffectiveCommercial>(DEFAULT_COMMERCIAL);
  const [features, setFeatures] = useState<OrganizationFeatures>(DEFAULT_FEATURES);
  const [integrations, setIntegrations] = useState<OrganizationIntegrations | null>(null);
  const [canManageSettings, setCanManageSettings] = useState(false);
  const [canViewOrganization, setCanViewOrganization] = useState(false);
  const [canOverrideCommercial, setCanOverrideCommercial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyEffective = useCallback((data: EffectiveSettings) => {
    setOrganization(data.organization);
    setCommercial(data.commercial);
    setFeatures(data.features);
    setCanManageSettings(data.canManageSettings);
    setCanViewOrganization(data.canViewOrganization);
    setCanOverrideCommercial(data.canOverrideCommercial);
    setOrganizationCache(data.organization, data.commercial);
  }, []);

  const reloadOrganization = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getEffectiveSettings();
      applyEffective(data);
    } catch (e: any) {
      setError(e?.message || 'Errore caricamento impostazioni organizzazione');
    } finally {
      setLoading(false);
    }
  }, [userId, applyEffective]);

  const loadIntegrations = useCallback(async () => {
    if (!userId || userRole !== 'ADMIN') return;
    try {
      const data = await api.getIntegrations();
      setIntegrations(data);
    } catch {
      // non-admin or unavailable
    }
  }, [userId, userRole]);

  useEffect(() => {
    if (!userId) {
      setOrganization(null);
      setCommercial(DEFAULT_COMMERCIAL);
      setFeatures(DEFAULT_FEATURES);
      setIntegrations(null);
      setCanManageSettings(false);
      setCanViewOrganization(false);
      setCanOverrideCommercial(false);
      setOrganizationCache(null, null);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getEffectiveSettings();
        if (cancelled) return;
        applyEffective(data);
        if (userRole === 'ADMIN') {
          const integ = await api.getIntegrations().catch(() => null);
          if (!cancelled && integ) setIntegrations(integ);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Errore caricamento impostazioni');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, userRole, applyEffective]);

  const updateOrganization = useCallback(
    async (payload: { profile?: OrganizationProfileUpdate; settings?: OrganizationSettingsUpdate }) => {
      setSaving(true);
      setError(null);
      try {
        const updated = await api.updateOrganization(payload);
        setOrganization(updated);
        if (updated.settings) {
          const nextCommercial: EffectiveCommercial = {
            defaultMarkup: updated.settings.defaultMarkup,
            defaultVat: updated.settings.defaultVat,
            defaultSqmTolerance: updated.settings.defaultSqmTolerance,
            defaultMlTolerance: updated.settings.defaultMlTolerance ?? 10,
            allowUserCommercialOverrides: updated.settings.allowUserCommercialOverrides,
          };
          setCommercial(nextCommercial);
          setFeatures(updated.settings.features);
          setOrganizationCache(updated, nextCommercial);
        } else {
          setOrganizationCache(updated);
        }
        return updated;
      } catch (e: any) {
        setError(e?.message || 'Errore salvataggio');
        throw e;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const updateIntegrations = useCallback(async (payload: IntegrationsUpdate) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateIntegrations(payload);
      setIntegrations(updated);
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio integrazioni');
      throw e;
    } finally {
      setSaving(false);
    }
  }, []);

  const testIntegrations = useCallback(async () => {
    return api.testIntegrations();
  }, []);

  const updateFeatures = useCallback(async (patch: Partial<OrganizationFeatures>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await api.updateFeatures(patch);
      setFeatures(next);
      if (organization?.settings) {
        setOrganization({
          ...organization,
          settings: { ...organization.settings, features: next },
        });
      }
    } catch (e: any) {
      setError(e?.message || 'Errore aggiornamento moduli');
      throw e;
    } finally {
      setSaving(false);
    }
  }, [organization]);

  const uploadLogo = useCallback(async (file: File) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.uploadOrganizationLogo(file);
      setOrganization(updated);
    } catch (e: any) {
      setError(e?.message || 'Errore upload logo');
      throw e;
    } finally {
      setSaving(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      organization,
      commercial,
      features,
      integrations,
      loading,
      saving,
      error,
      canManageSettings,
      canViewOrganization,
      canOverrideCommercial,
      reloadOrganization,
      updateOrganization,
      updateIntegrations,
      testIntegrations,
      updateFeatures,
      uploadLogo,
    }),
    [
      organization,
      commercial,
      features,
      integrations,
      loading,
      saving,
      error,
      canManageSettings,
      canViewOrganization,
      canOverrideCommercial,
      reloadOrganization,
      updateOrganization,
      updateIntegrations,
      testIntegrations,
      updateFeatures,
      uploadLogo,
    ]
  );

  return (
    <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>
  );
};

export function useOrganization(): OrganizationContextValue {
  const ctx = useContext(OrganizationContext);
  if (!ctx) {
    throw new Error('useOrganization must be used within OrganizationProvider');
  }
  return ctx;
}
