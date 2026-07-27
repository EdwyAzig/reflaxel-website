import React from 'react';
import { GitBranch } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';
import { ORDER_STATUS_MAP, PIPELINE_COLORS, PIPELINE_STATUSES } from './dashboardUtils';

interface Props {
  pipeline: DashboardStats['orders']['pipeline'];
}

export function DashboardOrderPipeline({ pipeline }: Props) {
  const items = PIPELINE_STATUSES.map((status) => ({
    status,
    count: pipeline[status] || 0,
    label: ORDER_STATUS_MAP[status]?.label || status,
    color: PIPELINE_COLORS[status] || '#94a3b8',
  })).filter((i) => i.count > 0);

  const max = Math.max(...items.map((i) => i.count), 1);

  if (items.length === 0) {
    return (
      <div className="card p-5 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <GitBranch size={18} className="text-indigo-500" />
          <h3 className="font-bold text-slate-800 text-base">Pipeline ordini</h3>
        </div>
        <p className="text-sm text-slate-400 text-center py-8">Nessun ordine attivo</p>
      </div>
    );
  }

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-5">
        <GitBranch size={18} className="text-indigo-500" />
        <h3 className="font-bold text-slate-800 text-base">Pipeline ordini</h3>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.status} className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700">{item.label}</span>
              <span className="text-slate-500 tabular-nums font-semibold">{item.count}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full overflow-hidden h-2">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(8, (item.count / max) * 100)}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
