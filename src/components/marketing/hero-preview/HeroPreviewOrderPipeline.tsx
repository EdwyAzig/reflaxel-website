// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { GitBranch } from 'lucide-react';
import type { HERO_PREVIEW_STATS } from './heroPreviewData';
import { ORDER_STATUS_LABELS, PIPELINE_COLORS, PIPELINE_STATUSES } from './heroPreviewUtils';

type PreviewStats = typeof HERO_PREVIEW_STATS;

export function HeroPreviewOrderPipeline({
  pipeline,
}: {
  pipeline: PreviewStats['orders']['pipeline'];
}) {
  const items = PIPELINE_STATUSES.map((status) => ({
    status,
    count: pipeline[status as keyof typeof pipeline] || 0,
    label: ORDER_STATUS_LABELS[status] || status,
    color: PIPELINE_COLORS[status] || '#94a3b8',
  })).filter((i) => i.count > 0);

  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-5">
        <GitBranch size={18} className="text-indigo-500" />
        <h3 className="font-bold text-slate-800 text-base">{tr("Pipeline ordini")}</h3>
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
                className="h-full rounded-full"
                style={{
                  width: (tr("") + (Math.max(8, (item.count / max) * 100)) + tr("%")),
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
