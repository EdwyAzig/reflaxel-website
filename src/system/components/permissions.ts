/** Redirect legacy catalog / purchasing tabs after catalog module removal. */
import { parseCatalogScanId } from '../utils/qrPayload';
import { IS_WEBSITE_DEMO } from '../demo/demoConfig';
import { isDemoTabHidden } from '../demo/demoNavFilter';

export { parseCatalogScanId };

export function redirectLegacyCatalogTab(tab: string, role?: string | null): string {
  const base = tab.split('?')[0];
  const query = tab.includes('?') ? tab.slice(tab.indexOf('?')) : '';
  if (base === 'catalog-supplier-directory') return 'suppliers';
  if (base === 'catalog-showroom' || base === 'showroom-scan') {
    if (role === 'CUSTOMER' && base === 'showroom-scan') return `catalog-showroom${query}`;
    return tab;
  }
  if (base === 'purchasing' || (base.startsWith('catalog-') && base !== 'catalog-showroom' && base !== 'catalog-admin')) return `inventory${query}`;
  return tab;
}

/** Tab IDs consentiti al ruolo WORKER (magazziniere/venditore). */
export const WORKER_ALLOWED_TABS = new Set([
  'worker-dashboard',
  'orders',
  'mobile-orders',
  'clients',
  'inventory',
  'catalog-admin',
  'catalog-showroom',
  'warehouse',
  'warehouse-map',
  'pallets',
  'logistics',
  'showroom-scan',
]);

export const CUSTOMER_ALLOWED_TABS = new Set(['catalog-showroom']);

export function isWorkerRole(role: string | undefined | null): boolean {
  return role === 'WORKER';
}

export function isCustomerRole(role: string | undefined | null): boolean {
  return role === 'CUSTOMER';
}

export function getDefaultTabForRole(role: string, isMobile: boolean): string {
  if (isCustomerRole(role)) {
    if (IS_WEBSITE_DEMO) return isMobile ? 'mobile-orders' : 'dashboard';
    return 'catalog-showroom';
  }
  if (isWorkerRole(role)) return 'worker-dashboard';
  return isMobile ? 'mobile-orders' : 'dashboard';
}

export function isTabAllowedForRole(tab: string, role: string): boolean {
  const tabBase = tab.split('?')[0];
  if (IS_WEBSITE_DEMO && isDemoTabHidden(tabBase)) return false;
  if (isCustomerRole(role)) {
    return CUSTOMER_ALLOWED_TABS.has(tabBase);
  }
  if (!isWorkerRole(role)) return true;
  if (tabBase.startsWith('catalog-') && tabBase !== 'catalog-showroom' && tabBase !== 'catalog-admin') return false;
  return WORKER_ALLOWED_TABS.has(tabBase);
}

/** Normalizza tab vietati e alias ordini/dashboard per ruolo. */
export function resolveTabForRole(tab: string, role: string, isMobile: boolean): string {
  let redirected = redirectLegacyCatalogTab(tab, role);
  const tabBase = redirected.split('?')[0];
  const query = redirected.includes('?') ? redirected.slice(redirected.indexOf('?')) : '';

  if (IS_WEBSITE_DEMO && isDemoTabHidden(tabBase)) {
    return getDefaultTabForRole(role, isMobile);
  }

  if (isCustomerRole(role)) {
    if (tabBase === 'showroom-scan') return `catalog-showroom${query}`;
    if (!isTabAllowedForRole(redirected, role)) return getDefaultTabForRole(role, isMobile);
    return redirected;
  }

  if (tabBase === 'order-pricing') redirected = `supplier-pricing${query}`;

  if (isWorkerRole(role)) {
    const base = redirected.split('?')[0];
    if (base === 'supplier-pricing') return getDefaultTabForRole(role, isMobile);
    if (base === 'dashboard') return 'worker-dashboard';
    if (isMobile && base === 'orders') return 'mobile-orders';
    if (!isMobile && base === 'mobile-orders') return 'orders';
    if (!isTabAllowedForRole(redirected, role)) return getDefaultTabForRole(role, isMobile);
    return redirected;
  }
  if (isMobile && redirected.split('?')[0] === 'orders') return 'mobile-orders';
  if (!isMobile && redirected.split('?')[0] === 'mobile-orders') return 'orders';
  return redirected;
}
