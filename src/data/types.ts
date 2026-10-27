export type PackageTier = 'essential' | 'professional' | 'innovation' | 'enterprise';
export type FeatureStatus = 'available' | 'early-access' | 'experimental' | 'in-development';
export type FeatureCategory =
  | 'platform'
  | 'dashboard'
  | 'sales'
  | 'crm'
  | 'catalog'
  | 'inventory'
  | 'suppliers'
  | 'wms'
  | 'logistics'
  | 'qr'
  | 'email'
  | 'settings'
  | 'ai'
  | 'mobile';

export type DemoRole = 'office' | 'worker' | 'customer';

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'READY'
  | 'SCHEDULED'
  | 'DELIVERED'
  | 'CLOSED'
  | 'CANCELLED';

export interface Feature {
  id: string;
  name: string;
  description: string;
  benefit: string;
  category: FeatureCategory;
  package: PackageTier;
  status: FeatureStatus;
  module: string;
  details?: string;
}

export interface PricingPlan {
  id: PackageTier;
  name: string;
  priceMonthly: number | null;
  priceLabel?: string;
  activationFee: number | null;
  activationLabel?: string;
  description: string;
  highlights: string[];
  cta: string;
  badge?: string;
  disabled?: boolean;
  unavailable?: boolean;
  disclaimer?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ProblemItem {
  id: string;
  problem: string;
  solution: string;
  feature: string;
}

export interface WorkflowStep {
  id: number;
  title: string;
  description: string;
}

export interface RoleInfo {
  id: string;
  name: string;
  label: string;
  description: string;
  modules: string[];
}

export type Locale = 'it' | 'en' | 'ro';
