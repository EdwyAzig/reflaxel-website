import type { PackageTier } from '@/data/types';
import { pricingPlans } from '@/data/pricing';
import type { OrganizationFeatures } from '../types/organizationSettings';
import {
  featuresForDemoPlan,
  getDemoPlanRank,
  isDemoTabHiddenForPlan,
} from './demoPlanTiers';
import { getDemoSelectedPlanId, DEMO_DEFAULT_PLAN_ID } from './demoPlanSession';

export interface DemoPlanModule {
  id: string;
  label: string;
  active: boolean;
  hint?: string;
}

/** @deprecated Use getDemoSelectedPlanId() — kept for legacy imports. */
export const DEMO_ACTIVE_PLAN_ID: PackageTier = DEMO_DEFAULT_PLAN_ID;

export { featuresForDemoPlan, getDemoPlanRank, isDemoTabHiddenForPlan, isDemoXmlInvoicingEnabled } from './demoPlanTiers';

export function getDemoActivePlan() {
  const id = getDemoSelectedPlanId();
  return pricingPlans.find((p) => p.id === id) ?? pricingPlans[1];
}

export function getDemoPricingPlans() {
  return pricingPlans;
}

export function applyDemoPlanToSettings(
  tier: PackageTier,
  settings: {
    features: OrganizationFeatures;
    organization?: { settings?: { features?: OrganizationFeatures } | null };
  },
): OrganizationFeatures {
  const next = featuresForDemoPlan(tier);
  Object.assign(settings.features, next);
  if (settings.organization?.settings?.features) {
    Object.assign(settings.organization.settings.features, next);
  }
  return next;
}

export function buildDemoPlanModules(tier: PackageTier = getDemoSelectedPlanId()): DemoPlanModule[] {
  const features = featuresForDemoPlan(tier);
  const rank = getDemoPlanRank(tier);

  return [
    { id: 'dashboard', label: 'Dashboard e KPI', active: true },
    { id: 'orders', label: 'Ordini e vendite', active: true },
    { id: 'clients', label: 'Clienti', active: true },
    { id: 'inventory', label: 'Inventario e DDT', active: true },
    { id: 'logistics', label: 'Logistica e consegne', active: true },
    {
      id: 'doc-vault',
      label: 'Archivio documenti',
      active: rank >= getDemoPlanRank('professional'),
      hint: 'Piano Professional',
    },
    {
      id: 'doc-parser',
      label: 'Parser documenti (deterministico)',
      active: rank >= getDemoPlanRank('professional'),
      hint: 'Piano Professional',
    },
    {
      id: 'doc-ai',
      label: 'Estrazione AI / Gemini',
      active: features.geminiAi === true,
      hint: 'Piano Innovation',
    },
    {
      id: 'email',
      label: 'Casella email',
      active: features.emailInbox === true,
      hint: 'Piano Professional',
    },
    {
      id: 'suppliers',
      label: 'Fornitori e listini',
      active: features.purchasing === true,
      hint: 'Piano Professional',
    },
    {
      id: 'payables',
      label: 'Scadenziario fornitori',
      active: features.supplierInvoices === true,
      hint: 'Piano Professional',
    },
    {
      id: 'pallets',
      label: 'Pallet, QR e magazzino',
      active: features.mobileWarehouse === true,
      hint: 'Piano Professional',
    },
    {
      id: 'pricing',
      label: 'Margini e prezzi',
      active: features.purchasing === true,
      hint: 'Piano Professional',
    },
    {
      id: 'e-invoice-xml',
      label: 'Fatturazione elettronica XML',
      active: rank >= getDemoPlanRank('innovation'),
      hint: 'Piano Innovation',
    },
    {
      id: 'warehouse-map',
      label: 'Mappa magazzino',
      active: !isDemoTabHiddenForPlan('warehouse-map', tier),
      hint: 'Piano Innovation',
    },
    {
      id: 'catalog-admin',
      label: 'Catalog curator',
      active: !isDemoTabHiddenForPlan('catalog-admin', tier),
      hint: 'Early access / Innovation',
    },
    {
      id: 'showroom-scan',
      label: 'Scan showroom',
      active: !isDemoTabHiddenForPlan('showroom-scan', tier),
      hint: 'Beta / Innovation',
    },
    {
      id: 'showroom-public',
      label: 'Showroom clienti',
      active: features.showroomPublic === true,
      hint: 'Non attivo in demo',
    },
  ];
}
