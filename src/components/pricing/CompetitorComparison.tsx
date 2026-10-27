// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { competitorComparison, comparisonLegend } from '@/data/pricingComparison';
import { useContent } from '@/hooks/useContent';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Check, Minus, X } from 'lucide-react';

function CellIcon({ value }: { value: 'yes' | 'partial' | 'no' }) {
  if (value === 'yes') return <Check size={18} className="text-emerald-600 mx-auto" />;
  if (value === 'partial') return <Minus size={18} className="text-amber-500 mx-auto" />;
  return <X size={18} className="text-slate-300 mx-auto" />;
}

export function CompetitorComparison({ className = '' }: { className?: string }) {
  const t = useContent();

  return (
    <ScrollReveal>
      <div className={className}>
        <h3 className="text-xl font-black text-slate-900">{t.pricingPage.competitorTitle}</h3>
        <p className="mt-2 text-sm text-slate-600">{t.pricingPage.competitorSubtitle}</p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left p-4 font-semibold text-slate-700">{tr("Funzionalità")}</th>
                <th className="p-4 font-semibold text-cyan-700">RE: Flaxel</th>
                <th className="p-4 font-semibold text-slate-600">Fatture in Cloud</th>
                <th className="p-4 font-semibold text-slate-600">Danea</th>
              </tr>
            </thead>
            <tbody>
              {competitorComparison.map((row) => (
                <tr key={row.feature} className="border-b border-slate-100 last:border-0">
                  <td className="p-4 text-slate-800">
                    {row.feature}
                    {row.note && (
                      <p className="text-xs text-slate-400 mt-1">{row.note}</p>
                    )}
                  </td>
                  <td className="p-4 text-center bg-cyan-50/30">
                    <CellIcon value={row.flexius} />
                  </td>
                  <td className="p-4 text-center">
                    <CellIcon value={row.fattureInCloud} />
                  </td>
                  <td className="p-4 text-center">
                    <CellIcon value={row.danea} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-500">
           {tr("Legenda:")} {comparisonLegend.yes}  {tr("= pieno supporto ·")} {comparisonLegend.partial}  {tr("= limitato ·")}{' '}
          {comparisonLegend.no}  {tr("= non previsto")} </p>
      </div>
    </ScrollReveal>
  );
}
