// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { features } from '@/data/features';
import { pricingPlans } from '@/data/pricing';
import { Badge } from '@/components/ui/Badge';
import { Check, X } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

type MatrixCellState = 'not_included' | 'included_available' | 'included_early_access' | 'included_roadmap';

const tierOrder = ['essential', 'professional', 'innovation', 'enterprise'] as const;

function getCellState(feature: (typeof features)[number], planId: (typeof pricingPlans)[number]['id']): MatrixCellState {
  const planIdx = tierOrder.indexOf(planId);
  const featureIdx = tierOrder.indexOf(feature.package);
  const includedByPlan = featureIdx !== -1 && planIdx !== -1 && featureIdx <= planIdx;
  if (!includedByPlan) return 'not_included';

  if (feature.status === 'available') return 'included_available';
  if (feature.status === 'early-access') return 'included_early_access';

  // Conservative: anything not fully available is shown as roadmap (includes experimental + in-development)
  return 'included_roadmap';
}

export function PricingComparison() {
  const t = useContent();
  const tiers = pricingPlans.filter((p) => !p.unavailable);

  const comparisonFeatures = features.slice(0, 20);

  return (
    <ScrollReveal>
      <h2 className="text-2xl font-bold text-slate-900 mb-4">{t.pricingPage.compare}</h2>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-3">
        <span className="inline-flex items-center gap-2">
          <Check size={14} className="text-emerald-600" />  {tr("Inclusa e disponibile")} </span>
        <span className="inline-flex items-center gap-2">
          <Badge variant="warning">{tr("Early Access")}</Badge>
        </span>
        <span className="inline-flex items-center gap-2">
          <Badge variant="outline">{tr("Roadmap")}</Badge>
        </span>
      </div>
      <div className="overflow-x-auto card-light rounded-xl">
        <table className="w-full text-sm border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="text-left py-3 px-4 font-medium text-slate-500">{t.pricingPage.featureColumn}</th>
              {tiers.map((p) => (
                <th key={p.id} className="text-center py-3 px-2 font-semibold text-slate-900">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparisonFeatures.map((f, i) => (
              <tr key={f.id} className={`border-b border-slate-100 ${i % 2 === 1 ? 'bg-slate-50/50' : ''}`}>
                <td className="py-2.5 px-4 text-slate-700">{f.name}</td>
                {tiers.map((p) => {
                  const state = getCellState(f, p.id);
                  return (
                    <td key={p.id} className="text-center py-2.5 px-2">
                      {state === 'included_available' ? (
                        <Check size={16} className="inline text-emerald-600" aria-label={t.pricingPage.included} />
                      ) : state === 'included_early_access' ? (
                        <Badge variant="warning" className="justify-center">{tr("Early Access")}</Badge>
                      ) : state === 'included_roadmap' ? (
                        <Badge variant="outline" className="justify-center">{tr("Roadmap")}</Badge>
                      ) : (
                        <X size={16} className="inline text-slate-300" aria-label={t.pricingPage.notIncluded} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-4">
        {t.pricingPage.compareNote}{' '}
        <a href={localizeHref("/features")} className="text-cyan-700 hover:underline">{t.pricingPage.compareLink}</a>{' '}
        ({features.length} {t.featuresPage.results}).
      </p>
    </ScrollReveal>
  );
}
