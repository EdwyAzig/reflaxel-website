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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onItemClick(item)}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border border-slate-100 hover:border-slate-300 transition-all group ${item.bg}`}
            >
              <div
                className={`p-2 rounded-full bg-white shadow-sm mb-2 group-hover:scale-110 transition-transform ${item.color}`}
              >
                <Icon size={20} />
              </div>
              <span className="text-xl font-black text-slate-900">{item.count}</span>
              <span className="text-xs font-semibold text-slate-600 text-center mt-1 leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
