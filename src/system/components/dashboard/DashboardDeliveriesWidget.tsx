import React from 'react';
import { Calendar, ChevronRight, Truck } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';

interface Props {
  deliveries: DashboardStats['deliveries'];
  onNavigate: (tab: string) => void;
}

export function DashboardDeliveriesWidget({ deliveries, onNavigate }: Props) {
  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-violet-500" />
          <h3 className="font-bold text-slate-800 text-base">Consegne</h3>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('logistics')}
          className="flex items-center gap-1 text-violet-600 hover:text-violet-700 text-xs font-bold transition-colors"
        >
          Logistica <ChevronRight size={13} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-violet-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-black text-violet-700">{deliveries.today}</p>
          <p className="text-[10px] text-violet-500 font-semibold uppercase tracking-wider mt-0.5">Oggi</p>
        </div>
        <div className="bg-slate-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-black text-slate-900">{deliveries.thisWeek}</p>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">7 giorni</p>
        </div>
      </div>

      <div className="space-y-2">
        {deliveries.upcoming.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">Nessuna consegna programmata</p>
        ) : (
          deliveries.upcoming.slice(0, 5).map((d) => (
            <div
              key={d.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div className="p-1.5 bg-white rounded-lg text-violet-500 shrink-0">
                <Truck size={14} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{d.clientName}</p>
                <p className="text-[10px] text-slate-400 truncate">
                  {d.orderNumber} · {d.city || '—'}
                </p>
              </div>
              <p className="text-[10px] font-bold text-slate-500 shrink-0 tabular-nums">
                {new Date(d.scheduledAt).toLocaleDateString('it-IT', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
