import {
  BarChart3,
  Package,
  ShoppingCart,
  Truck,
  Warehouse,
  Building2,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { features } from '@/data/features';
import { categoryLabels } from '@/data/pricing';
import type { FeatureCategory } from '@/data/types';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

const APP_GRID_CATEGORIES: FeatureCategory[] = [
  'sales',
  'wms',
  'inventory',
  'suppliers',
  'logistics',
  'dashboard',
];

const categoryIcons: Record<string, LucideIcon> = {
  sales: ShoppingCart,
  wms: Warehouse,
  inventory: Package,
  suppliers: Building2,
  logistics: Truck,
  dashboard: BarChart3,
};

interface Props {
  onCategorySelect?: (category: string) => void;
}

export function FeatureAppGrid({ onCategorySelect }: Props) {
  const t = useContent();

  return (
    <div className="mb-10">
      <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 mb-4">
        {t.featuresPage.appGridTitle}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {APP_GRID_CATEGORIES.map((cat, i) => {
          const count = features.filter((f) => f.category === cat).length;
          const available = features.filter((f) => f.category === cat && f.status === 'available').length;
          const Icon = categoryIcons[cat] ?? Package;
          return (
            <ScrollReveal key={cat} delay={i * 0.03}>
              <button
                type="button"
                onClick={() => onCategorySelect?.(cat)}
                className="group w-full h-full text-left rounded-2xl border border-slate-200/90 bg-white p-4 transition-all hover:border-cyan-200 hover:shadow-[0_8px_24px_rgba(6,182,212,0.08)] hover:-translate-y-0.5"
              >
                <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-cyan-700 mb-3 group-hover:bg-cyan-50 group-hover:border-cyan-100 transition-colors">
                  <Icon size={18} strokeWidth={2} />
                </div>
                <p className="font-semibold text-sm text-slate-900 leading-tight">{categoryLabels[cat]}</p>
                <p className="text-[10px] text-slate-500 mt-1.5">
                  {available}/{count} {t.featuresPage.statusCounts}
                </p>
              </button>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}

export function FeatureStatusSummary() {
  const t = useContent();
  const available = features.filter((f) => f.status === 'available').length;
  const inDev = features.filter(
    (f) => f.status === 'in-development' || f.status === 'early-access' || f.status === 'experimental',
  ).length;

  return (
    <div className="flex flex-wrap gap-2 mb-8">
      <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-800 border border-emerald-100 px-3 py-1 text-sm font-medium">
        {available} {t.featuresPage.statusCounts}
      </span>
      <span className="inline-flex items-center rounded-full bg-amber-50 text-amber-800 border border-amber-100 px-3 py-1 text-sm font-medium">
        {inDev} {t.featuresPage.inDevelopment}
      </span>
    </div>
  );
}

export function FeatureDemoLink({ featureId, status }: { featureId: string; status: string }) {
  const t = useContent();
  if (status !== 'available') return null;

  return (
    <Link
      to={`/demo?focus=${featureId}`}
      className="inline-flex items-center text-sm font-semibold text-cyan-700 hover:text-cyan-600 mt-3"
      onClick={(e) => e.stopPropagation()}
    >
      {t.featuresPage.tryInDemo} →
    </Link>
  );
}
