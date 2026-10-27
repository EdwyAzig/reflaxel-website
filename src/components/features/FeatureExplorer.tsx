// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { features } from '@/data/features';
import { roles } from '@/data/roles';
import { categoryLabels, statusLabels, packageLabels } from '@/data/pricing';
import type { Feature, FeatureCategory, FeatureStatus, PackageTier } from '@/data/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { FeatureDemoLink } from '@/components/features/FeatureAppGrid';
import { useContent } from '@/hooks/useContent';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const ALL_CATEGORIES = Object.keys(categoryLabels) as FeatureCategory[];
const ALL_STATUSES = Object.keys(statusLabels) as FeatureStatus[];
const ALL_PACKAGES = Object.keys(packageLabels) as PackageTier[];

const SHORTCUTS: Array<{
  id: 'mostUsed' | 'office' | 'warehouse' | 'owner' | 'availableNow';
  featureIds?: string[];
  categories?: FeatureCategory[];
  statuses?: FeatureStatus[];
}> = [
  {
    id: 'mostUsed',
    featureIds: [
      'order-mgmt',
      'inventory-search',
      'pallet-mgmt',
      'delivery-schedule',
      'global-search',
      'qr-labels',
      'doc-archive',
    ],
  },
  {
    id: 'office',
    categories: ['sales', 'crm', 'dashboard', 'email', 'settings'],
  },
  {
    id: 'warehouse',
    categories: ['wms', 'inventory', 'logistics', 'qr'],
  },
  {
    id: 'owner',
    categories: ['dashboard', 'sales', 'settings'],
  },
  {
    id: 'availableNow',
    statuses: ['available'],
  },
];

const ROLE_CATEGORY_MAP: Record<string, FeatureCategory[]> = {
  office: ['sales', 'crm', 'dashboard', 'email', 'settings'],
  worker: ['wms', 'inventory', 'logistics', 'qr'],
  admin: ['platform', 'settings', 'dashboard'],
  customer: ['catalog', 'crm'],
};

export function FeatureExplorer({
  initialCategory = 'all',
  onCategoryChange,
}: {
  initialCategory?: string;
  onCategoryChange?: (cat: string) => void;
}) {
  const t = useContent();
  const reduced = useReducedMotion();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [pkg, setPackage] = useState<string>('all');
  const [status, setStatus] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Feature | null>(null);
  const [shortcut, setShortcut] = useState<(typeof SHORTCUTS)[number]['id'] | 'none'>('none');

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const setCategoryAndNotify = (cat: string) => {
    setCategory(cat);
    onCategoryChange?.(cat);
  };

  const applyShortcut = (id: (typeof SHORTCUTS)[number]['id'] | 'none') => {
    setShortcut(id);
    if (id === 'none') return;
    // Keep user filters, but make it easy to explore quickly.
    setSearch('');
    setPackage('all');
    setCategory('all');
    setStatus('all');
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const activeShortcut = shortcut === 'none' ? null : SHORTCUTS.find((s) => s.id === shortcut) ?? null;
    return features.filter((f) => {
      const matchQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.benefit.toLowerCase().includes(q);
      const matchCat = category === 'all' || f.category === category;
      const matchPkg = pkg === 'all' || f.package === pkg;
      const matchStatus = status === 'all' || f.status === status;

      const matchShortcut =
        !activeShortcut ||
        (activeShortcut.featureIds ? activeShortcut.featureIds.includes(f.id) : true) &&
        (activeShortcut.categories ? activeShortcut.categories.includes(f.category) : true) &&
        (activeShortcut.statuses ? activeShortcut.statuses.includes(f.status) : true);

      const matchRole =
        roleFilter === 'all' ||
        (ROLE_CATEGORY_MAP[roleFilter]?.includes(f.category) ?? false);

      return matchQ && matchCat && matchPkg && matchStatus && matchShortcut && matchRole;
    });
  }, [search, category, pkg, status, shortcut, roleFilter]);

  const filterOptions = {
    category: [
      { value: 'all', label: t.featuresPage.filterAll },
      ...ALL_CATEGORIES.map((c) => ({ value: c, label: categoryLabels[c] })),
    ],
    package: [
      { value: 'all', label: t.featuresPage.filterAllM },
      ...ALL_PACKAGES.map((p) => ({ value: p, label: packageLabels[p] })),
    ],
    status: [
      { value: 'all', label: t.featuresPage.filterAllM },
      ...ALL_STATUSES.map((s) => ({ value: s, label: statusLabels[s] })),
    ],
  };

  return (
    <div>
      <div className="sticky top-[72px] z-30 rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-md py-4 px-4 mb-6 shadow-sm">
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder={t.featuresPage.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 form-input rounded-xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-xs font-medium text-slate-600">{t.featuresPage.shortcutsTitle}:</span>
          <ShortcutButton active={shortcut === 'mostUsed'} onClick={() => applyShortcut('mostUsed')}>
            {t.featuresPage.shortcutMostUsed}
          </ShortcutButton>
          <ShortcutButton active={shortcut === 'office'} onClick={() => applyShortcut('office')}>
            {t.featuresPage.shortcutOffice}
          </ShortcutButton>
          <ShortcutButton active={shortcut === 'warehouse'} onClick={() => applyShortcut('warehouse')}>
            {t.featuresPage.shortcutWarehouse}
          </ShortcutButton>
          <ShortcutButton active={shortcut === 'owner'} onClick={() => applyShortcut('owner')}>
            {t.featuresPage.shortcutOwner}
          </ShortcutButton>
          <ShortcutButton active={shortcut === 'availableNow'} onClick={() => applyShortcut('availableNow')}>
            {t.featuresPage.shortcutAvailableNow}
          </ShortcutButton>
          {shortcut !== 'none' && (
            <button
              type="button"
              onClick={() => applyShortcut('none')}
              className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-2 ml-1"
            >
               {tr("Reset")} </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="text-xs font-medium text-slate-600 w-full sm:w-auto">{t.featuresPage.roleFilter}:</span>
          <ShortcutButton active={roleFilter === 'all'} onClick={() => setRoleFilter('all')}>
             {tr("Tutti")} </ShortcutButton>
          {roles.map((r) => (
            <ShortcutButton key={r.id} active={roleFilter === r.id} onClick={() => setRoleFilter(r.id)}>
              {r.label}
            </ShortcutButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect label={t.featuresPage.category} value={category} onChange={setCategoryAndNotify} options={filterOptions.category} />
          <FilterSelect label={t.featuresPage.package} value={pkg} onChange={setPackage} options={filterOptions.package} />
          <FilterSelect label={t.featuresPage.status} value={status} onChange={setStatus} options={filterOptions.status} />
        </div>
        <p className="text-sm text-slate-500 mt-3">
          <AnimatedCounter value={filtered.length} className="font-semibold text-slate-900" /> {t.featuresPage.results}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center text-slate-500 py-12">{t.featuresPage.noResults}</p>
      ) : (
        <motion.div layout={!reduced} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((f) => (
              <motion.div
                key={f.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  hover
                  className="p-5 h-full cursor-pointer hover:border-cyan-500/30"
                  onClick={() => setSelected(f)}
                >
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <Badge variant="primary" className="bg-blue-50 text-blue-700 border-blue-200">{categoryLabels[f.category]}</Badge>
                    <Badge variant="outline" className="border-slate-200 text-slate-600">{packageLabels[f.package]}</Badge>
                    {f.status !== 'available' && <Badge variant="warning" className="bg-amber-50 text-amber-700 border-amber-200">{statusLabels[f.status]}</Badge>}
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">{f.name}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{f.benefit}</p>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {selected && (
        <FeatureDetailModal feature={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function ShortcutButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
        active
          ? 'bg-slate-900 text-white border-slate-900'
          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
      }`}
    >
      {children}
    </button>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function FeatureDetailModal({ feature, onClose }: { feature: Feature; onClose: () => void }) {
  const t = useContent();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-auto p-6 border border-slate-200">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600" aria-label={tr("Chiudi")}>
          <X size={20} />
        </button>
        <div className="flex flex-wrap gap-2 mb-4">
          <Badge variant="primary">{categoryLabels[feature.category]}</Badge>
          <Badge variant="outline">{packageLabels[feature.package]}</Badge>
          <Badge variant={feature.status === 'available' ? 'success' : 'warning'}>{statusLabels[feature.status]}</Badge>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">{feature.name}</h2>
        <p className="text-slate-600 mb-4">{feature.description}</p>
        <dl className="space-y-3 text-sm">
          <div><dt className="font-medium text-slate-500">{t.featuresPage.benefit}</dt><dd className="text-slate-800">{feature.benefit}</dd></div>
          <div><dt className="font-medium text-slate-500">{t.featuresPage.module}</dt><dd className="text-slate-800">{feature.module}</dd></div>
        </dl>
        <FeatureDemoLink featureId={feature.id} status={feature.status} />
      </div>
    </div>
  );
}
