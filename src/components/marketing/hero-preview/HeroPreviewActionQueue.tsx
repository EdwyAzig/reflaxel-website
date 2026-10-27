// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { AlertTriangle, Layers, Package, Truck } from 'lucide-react';
import type { HERO_PREVIEW_ACTION_ITEMS } from './heroPreviewData';

const ICON_BY_LABEL: Record<string, typeof Truck> = {
  [tr('DDT da confermare')]: Truck,
  [tr('Ordini da preparare')]: Package,
  [tr('Stock basso')]: AlertTriangle,
  [tr('Bancali senza pos.')]: Layers,
};

export function HeroPreviewActionQueue({
  items,
}: {
  items: typeof HERO_PREVIEW_ACTION_ITEMS;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6">
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
        <AlertTriangle size={18} className="text-amber-500" />
         {tr("Richiedono attenzione")} <span className="ml-1 text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
          {items.length}
        </span>
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const Icon = ICON_BY_LABEL[item.label] ?? AlertTriangle;
          return (
            <div
              key={item.label}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border border-slate-100 ${item.bg}`}
            >
              <div
                className={`p-2 rounded-full bg-white shadow-sm mb-2 ${item.color}`}
              >
                <Icon size={20} />
              </div>
              <span className="text-xl font-black text-slate-900">{item.count}</span>
              <span className="text-xs font-semibold text-slate-600 text-center mt-1 leading-tight">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
