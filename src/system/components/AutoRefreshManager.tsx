import { useEffect } from 'react';
import { usePreferences } from '../contexts/PreferencesContext';

const ORDER_TABS = new Set(['orders', 'mobile-orders']);

/** Silent background refresh interval — was 30s, raised to reduce Supabase egress. */
const AUTO_REFRESH_INTERVAL_MS = 120_000;

interface AutoRefreshManagerProps {
  view: string;
  activeTab: string;
  refreshAllData: (silent?: boolean) => Promise<void>;
}

export function AutoRefreshManager({ view, activeTab, refreshAllData }: AutoRefreshManagerProps) {
  const { preferences } = usePreferences();
  const paused = view === 'NEW_ORDER' && ORDER_TABS.has(activeTab);
  const enabled = preferences.autoRefresh && !paused;

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => refreshAllData(true), AUTO_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [enabled, refreshAllData]);

  return null;
}
