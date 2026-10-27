// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { BarChart2 } from 'lucide-react';
import type { HERO_PREVIEW_STATS } from './heroPreviewData';

type PreviewStats = typeof HERO_PREVIEW_STATS;

export function HeroPreviewSalesChart({ sales }: { sales: PreviewStats['sales'] }) {
  const maxRevenue = Math.max(...sales.revenueByMonth.map((m) => m.revenue), 1);

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-5">
        <BarChart2 size={18} className="text-blue-500" />
        <h3 className="font-bold text-slate-800 text-base">{tr("Fatturato — ultimi 6 mesi")}</h3>
      </div>
      <div className="h-56 md:h-64 min-w-0 w-full flex items-end gap-2 px-1 pb-6 pt-2">
        {sales.revenueByMonth.map((month) => {
          const heightPct = Math.max(8, (month.revenue / maxRevenue) * 100);
          return (
            <div key={month.month} className="flex flex-1 flex-col items-center justify-end gap-2 min-w-0 h-full">
              <div className="relative w-full max-w-[48px] flex-1 flex items-end justify-center">
                <div
                  className="w-full rounded-t-md bg-blue-500"
                  style={{ height: (tr("") + (heightPct) + tr("%")) }}
                  title={`${month.month}: € ${month.revenue.toLocaleString(getIntlLocale())}`}
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 truncate w-full text-center">
                {month.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
