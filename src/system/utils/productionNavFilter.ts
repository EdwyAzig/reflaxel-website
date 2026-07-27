import { IS_WEBSITE_DEMO } from '../demo/demoConfig';

/** Production essential mode: show only core CRM modules. */
const ESSENTIAL_TABS = new Set(['dashboard', 'leads', 'clients', 'orders', 'settings']);

export function isEssentialMode(): boolean {
  if (IS_WEBSITE_DEMO) return false;
  return import.meta.env.VITE_ESSENTIAL_MODE === 'true';
}

export function isTabHiddenInProduction(tabId: string): boolean {
  if (!isEssentialMode()) return false;
  const base = tabId.split('?')[0];
  return !ESSENTIAL_TABS.has(base);
}

export function filterProductionNavItems<T extends { id: string }>(items: T[]): T[] {
  if (!isEssentialMode()) return items;
  return items.filter((item) => !isTabHiddenInProduction(item.id));
}

export function filterProductionNavGroups<T extends { title: string; items: { id: string }[] }>(
  groups: T[],
): T[] {
  if (!isEssentialMode()) return groups;
  return groups
    .map((group) => ({ ...group, items: filterProductionNavItems(group.items) }))
    .filter((group) => group.items.length > 0);
}
