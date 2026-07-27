import { IS_WEBSITE_DEMO } from './demoConfig';
import { getDemoSelectedPlanId } from './demoPlanSession';
import { isDemoTabHiddenForPlan } from './demoPlanTiers';

export { isDemoTabHiddenForPlan } from './demoPlanTiers';

export const DEMO_ESSENTIAL_NAV_GROUP_TITLE = 'Essential';

export function isDemoEssentialNavLayout(): boolean {
  return IS_WEBSITE_DEMO && getDemoSelectedPlanId() === 'essential';
}

export function isDemoTabHidden(tabId: string): boolean {
  return isDemoTabHiddenForPlan(tabId, getDemoSelectedPlanId());
}

export function filterDemoNavItems<T extends { id: string }>(items: T[]): T[] {
  if (!IS_WEBSITE_DEMO) return items;
  return items.filter((item) => !isDemoTabHidden(item.id));
}

export function filterDemoNavGroups<T extends { title: string; items: { id: string }[] }>(
  groups: T[],
): T[] {
  if (!IS_WEBSITE_DEMO) return groups;
  return groups
    .map((group) => ({ ...group, items: filterDemoNavItems(group.items) }))
    .filter((group) => group.items.length > 0);
}

/** Piano Essential: poche voci → un solo gruppo in sidebar / menu mobile. */
export function collapseDemoNavGroupsIfEssential<T extends { title: string; items: { id: string }[] }>(
  groups: T[],
): T[] {
  if (!isDemoEssentialNavLayout() || groups.length <= 1) return groups;

  const seen = new Set<string>();
  const items = groups.flatMap((group) => group.items).filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  if (items.length === 0) return groups;
  return [{ title: DEMO_ESSENTIAL_NAV_GROUP_TITLE, items } as T];
}
