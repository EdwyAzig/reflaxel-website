import type { PackageTier } from '@/data/types';
import type { OrganizationFeatures } from '../types/organizationSettings';
import { IS_WEBSITE_DEMO } from './demoConfig';
import { getDemoSelectedPlanId } from './demoPlanSession';

const PLAN_RANK: Record<PackageTier, number> = {
  essential: 0,
  professional: 1,
  innovation: 2,
  enterprise: 3,
};

/** Beta modules always hidden from the public website demo. */
const DEMO_ALWAYS_HIDDEN_TABS = new Set(['catalog-showroom', 'email-tasks']);

/** Minimum plan required to access a tab in the demo sandbox. */
export const DEMO_TAB_MIN_PLAN: Record<string, PackageTier> = {
  inbox: 'professional',
  'supplier-pricing': 'professional',
  suppliers: 'professional',
  supplierinvoices: 'professional',
  warehouse: 'professional',
  pallets: 'professional',
  'qr-creator': 'professional',
  'warehouse-map': 'innovation',
  'catalog-admin': 'innovation',
  'showroom-scan': 'innovation',
};

export function getDemoPlanRank(tier: PackageTier): number {
  return PLAN_RANK[tier] ?? 0;
}

export function featuresForDemoPlan(tier: PackageTier): OrganizationFeatures {
  switch (tier) {
    case 'essential':
      return {
        showroomPublic: false,
        emailInbox: false,
        geminiAi: false,
        purchasing: false,
        supplierInvoices: false,
        mobileWarehouse: false,
      };
    case 'professional':
      return {
        showroomPublic: false,
        emailInbox: true,
        geminiAi: false,
        purchasing: true,
        supplierInvoices: true,
        mobileWarehouse: true,
      };
    case 'innovation':
    case 'enterprise':
      return {
        showroomPublic: false,
        emailInbox: true,
        geminiAi: true,
        purchasing: true,
        supplierInvoices: true,
        mobileWarehouse: true,
      };
    default:
      return featuresForDemoPlan('professional');
  }
}

export function isDemoInventoryDocumentVaultEnabled(planId: PackageTier = getDemoSelectedPlanId()): boolean {
  if (!IS_WEBSITE_DEMO) return true;
  return getDemoPlanRank(planId) >= getDemoPlanRank('professional');
}

export function isDemoXmlInvoicingEnabled(planId: PackageTier = getDemoSelectedPlanId()): boolean {
  if (!IS_WEBSITE_DEMO) return true;
  return getDemoPlanRank(planId) >= getDemoPlanRank('innovation');
}

export function isDemoTabHiddenForPlan(tabId: string, planId: PackageTier): boolean {
  if (!IS_WEBSITE_DEMO) return false;
  const base = tabId.split('?')[0];
  if (DEMO_ALWAYS_HIDDEN_TABS.has(base)) return true;
  const minPlan = DEMO_TAB_MIN_PLAN[base];
  if (!minPlan) return false;
  return getDemoPlanRank(planId) < getDemoPlanRank(minPlan);
}
