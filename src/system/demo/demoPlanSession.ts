import type { PackageTier } from '@/data/types';

export const DEMO_DEFAULT_PLAN_ID: PackageTier = 'professional';
export const DEMO_PLAN_CHANGED_EVENT = 'flexius-demo-plan-changed';

const STORAGE_KEY = 'flexius-demo-plan';

let selectedPlanId: PackageTier = DEMO_DEFAULT_PLAN_ID;

export function getDemoSelectedPlanId(): PackageTier {
  return selectedPlanId;
}

export function initDemoPlanFromStorage(): void {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw === 'essential' || raw === 'professional' || raw === 'innovation') {
      selectedPlanId = raw;
    }
  } catch {
    // ignore
  }
}

export function setDemoSelectedPlanId(planId: PackageTier): boolean {
  if (planId === 'enterprise' || planId === selectedPlanId) return false;
  selectedPlanId = planId;
  try {
    sessionStorage.setItem(STORAGE_KEY, planId);
  } catch {
    // ignore
  }
  window.dispatchEvent(
    new CustomEvent(DEMO_PLAN_CHANGED_EVENT, { detail: { planId } }),
  );
  return true;
}

export function resetDemoPlanSelection(): void {
  selectedPlanId = DEMO_DEFAULT_PLAN_ID;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
