import React from 'react';
import { Layers, TrendingUp } from 'lucide-react';
import { CATEGORY_GRADIENTS } from '@cms/utils/materialCategories';
import type { DashboardStats } from '@cms/types/dashboard';

const CAT_COLORS: Record<string, string> = {
  GRES: 'from-blue-500 to-indigo-500',
  MOBILE: 'from-violet-500 to-purple-500',
  PIATTO: 'from-teal-500 to-cyan-500',
  BOX: 'from-amber-500 to-orange-500',
};

interface Props {
  inventory: DashboardStats['inventory'];
  onNavigate: (tab: string) => void;
}

export function DashboardWarehousePanel({ inventory, onNavigate }: Props) {
  const maxBoxes = Math.max(...inventory.stockByCategory.map((c) => c.boxes), 1);

  return (
    <div className="card p-5 md:p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Layers size={18} className="text-teal-500" />
        <h3 className="font-bold text-slate-800 text-base">Stato magazzino</h3>
      </div>

      <div className="space-y-4">
        {inventory.stockByCategory.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">Nessuno stock registrato</p>
        ) : (
          inventory.stockByCategory.map((cat, idx) => {
            const percentage = Math.min(100, (cat.boxes / maxBoxes) * 100);
            const gradient = CAT_COLORS[cat.slug] || CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length];
            return (
              <div key={cat.slug} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700">{cat.label}</span>
                  <span className="text-slate-400 tabular-nums">
                    {cat.boxes} colli · {cat.sqm.toLocaleString('it-IT')} m²
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full overflow-hidden h-1.5">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {inventory.lowStockCount > 0 && (
        <p className="text-xs font-semibold text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
          {inventory.lowStockCount} prodotti sotto scorta minima
        </p>
      )}

      <button
        type="button"
        onClick={() => onNavigate('inventory')}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors"
      >
        <TrendingUp size={15} /> Vedi inventario
      </button>
    </div>
  );
}
