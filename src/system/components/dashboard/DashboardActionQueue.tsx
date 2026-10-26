import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ActionItem } from './dashboardUtils';

interface Props {
  items: ActionItem[];
  onItemClick: (item: ActionItem) => void;
}

export function DashboardActionQueue({ items, onItemClick }: Props) {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex items-center gap-3">
        <CheckCircle2 size={22} className="text-green-500 shrink-0" />
        <div>
          <p className="font-bold text-slate-800">Nessuna azione urgente</p>
          <p className="text-sm text-slate-500">Tutto sotto controllo — ottimo lavoro!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6">
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
        <AlertTriangle size={18} className="text-amber-500" />
        Richiedono attenzione
        <span className="ml-1 text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
          {items.length}
        </span>
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onItemClick(item)}
              className={`flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-slate-300 transition-all group ${item.bg}`}
            >
              <div
                className={`order-1 shrink-0 p-2 rounded-lg bg-white shadow-sm group-hover:scale-110 transition-transform ${item.color}`}
              >
                <Icon size={20} />
              </div>
              <span className="order-3 shrink-0 text-lg font-semibold text-slate-900">{item.count}</span>
              <span className="order-2 flex-1 text-xs font-medium text-slate-600 text-left leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
