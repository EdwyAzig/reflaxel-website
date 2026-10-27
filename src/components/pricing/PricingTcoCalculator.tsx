// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { useMemo, useState } from 'react';
import { pricingPlans } from '@/data/pricing';
import { useContent } from '@/hooks/useContent';

const PLAN_IDS = ['essential', 'professional', 'innovation'] as const;

export function PricingTcoCalculator() {
  const t = useContent();
  const [users, setUsers] = useState(3);
  const [months, setMonths] = useState(12);
  const [planId, setPlanId] = useState<(typeof PLAN_IDS)[number]>('professional');
  const [yearly, setYearly] = useState(false);

  const plan = pricingPlans.find((p) => p.id === planId)!;
  const monthlyPrice = plan.priceMonthly ?? 0;
  const activation = plan.activationFee ?? 0;

  const total = useMemo(() => {
    const monthsFactor = yearly ? 12 : months;
    const pricePerMonth = yearly ? monthlyPrice * 0.85 : monthlyPrice;
    return Math.round(pricePerMonth * users * monthsFactor + activation);
  }, [users, months, monthlyPrice, activation, yearly]);

  return (
    <div className="card-premium p-6 sm:p-8">
      <h3 className="text-xl font-bold text-slate-900">{t.pricingPage.tcoTitle}</h3>
      <p className="text-sm text-slate-600 mt-2">{t.pricingPage.tcoSubtitle}</p>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block min-w-0">
          <span className="text-xs font-medium text-slate-600">{t.pricingPage.tcoPlan}</span>
          <select
            value={planId}
            onChange={(e) => setPlanId(e.target.value as (typeof PLAN_IDS)[number])}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          >
            {PLAN_IDS.map((id) => {
              const p = pricingPlans.find((x) => x.id === id)!;
              return (
                <option key={id} value={id}>
                  {p.name} — €{p.priceMonthly}{tr("/mese")} </option>
              );
            })}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{t.pricingPage.tcoUsers}</span>
          <input
            type="number"
            min={1}
            max={50}
            value={users}
            onChange={(e) => setUsers(Number(e.target.value) || 1)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </label>
        {!yearly && (
          <label className="block">
            <span className="text-xs font-medium text-slate-600">{t.pricingPage.tcoMonths}</span>
            <input
              type="number"
              min={1}
              max={36}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value) || 1)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </label>
        )}
        <label className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            checked={yearly}
            onChange={(e) => setYearly(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">
            {t.pricingPage.billingYearly} ({t.pricingPage.yearlyDiscount})
          </span>
        </label>
      </div>

      <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">{t.pricingPage.tcoActivation}</p>
          <p className="text-sm font-medium text-slate-700">€{activation.toLocaleString(getIntlLocale())}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">{t.pricingPage.tcoTotal}</p>
          <p className="text-3xl font-black text-slate-900">€{total.toLocaleString(getIntlLocale())}</p>
        </div>
      </div>
      <p className="text-[11px] text-slate-400 mt-4">{t.pricingPage.tcoDisclaimer}</p>
    </div>
  );
}
