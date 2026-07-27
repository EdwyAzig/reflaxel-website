import React from 'react';
import { OCCUPANCY_COLORS, activityColor, activityStrokeColor } from '@cms/types/warehouseMap';
import { mapFloatingPanel } from './warehouseMapStyles';

interface WarehouseMapLegendProps {
  showActivity?: boolean;
}

export const WarehouseMapLegend: React.FC<WarehouseMapLegendProps> = ({ showActivity }) => (
  <div className={`absolute top-3 right-3 z-10 flex flex-wrap gap-2 px-2.5 py-1.5 text-[10px] max-w-[240px] ${mapFloatingPanel()}`}>
    <span className="font-bold text-[#5c6478] w-full mb-0.5 uppercase tracking-wide text-[9px]">Legenda</span>
    {(['empty', 'partial', 'full'] as const).map((level) => (
      <span key={level} className="inline-flex items-center gap-1 text-[#8b93a7]">
        <span className="w-2.5 h-2.5 rounded-sm border border-black/10" style={{ background: OCCUPANCY_COLORS[level] }} />
        {level === 'empty' ? 'Vuoto' : level === 'partial' ? 'Parziale' : 'Pieno'}
      </span>
    ))}
    {showActivity && (
      <div className="w-full mt-1 pt-1 border-t border-[#2d3548] space-y-1">
        <span className="text-[#5c6478] font-semibold text-[9px] uppercase">Attività 30gg</span>
        <span className="inline-flex items-center gap-1 text-[#8b93a7]">
          <span className="w-2.5 h-2.5 rounded-sm border" style={{ background: activityColor(0.85), borderColor: activityStrokeColor(0.85) }} />
          Alta rotazione
        </span>
      </div>
    )}
  </div>
);
