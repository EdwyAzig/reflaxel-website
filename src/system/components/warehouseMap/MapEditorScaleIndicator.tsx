import React, { useMemo } from 'react';
import type { ViewportState } from '@cms/utils/mapEditor';
import { formatMetersIt, rulerStepMeters } from '@cms/utils/warehouseMapScale';
import { mapFloatingPanel } from './warehouseMapStyles';

interface MapEditorScaleIndicatorProps {
  viewport: ViewportState;
  metersPerUnit?: number | null;
}

export const MapEditorScaleIndicator: React.FC<MapEditorScaleIndicatorProps> = ({
  viewport,
  metersPerUnit,
}) => {
  const stepM = rulerStepMeters(viewport.zoom, metersPerUnit);
  const barPx = useMemo(() => {
    const ppm = metersPerUnit != null && metersPerUnit > 0 ? 1 / metersPerUnit : 100;
    return Math.round(stepM * ppm * viewport.zoom);
  }, [stepM, metersPerUnit, viewport.zoom]);

  return (
    <div
      className={`absolute bottom-5 right-5 z-20 px-3 py-2 text-[10px] font-semibold ${mapFloatingPanel()}`}
    >
      <div className="flex items-center gap-2 text-[#8b93a7]">
        <div className="flex flex-col items-center gap-0.5">
          <div
            className="h-0.5 bg-[#c5cad6] rounded-full"
            style={{ width: Math.max(40, Math.min(160, barPx)) }}
          />
          <span className="font-mono text-[#e8ebf2]">{formatMetersIt(stepM)}</span>
        </div>
      </div>
    </div>
  );
};
