import React, { useCallback, useRef } from 'react';
import type { MapLocation, WarehouseFloor } from '@cms/types/warehouseMap';
import { OCCUPANCY_COLORS } from '@cms/types/warehouseMap';
import type { ViewportState } from '@cms/utils/mapEditor';
import { viewportToViewBox } from '@cms/utils/mapEditor';
import { MAP_CHROME } from './mapEditorTheme';

interface MapEditorMinimapProps {
  floor: WarehouseFloor;
  locations: MapLocation[];
  viewport: ViewportState;
  viewportW: number;
  viewportH: number;
  onViewportChange: (viewport: ViewportState) => void;
}

export const MapEditorMinimap: React.FC<MapEditorMinimapProps> = ({
  floor,
  locations,
  viewport,
  viewportW,
  viewportH,
  onViewportChange,
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const placed = locations.filter((l) => l.x != null && l.y != null && l.width != null && l.height != null);
  const viewBox = viewportToViewBox(viewportW, viewportH, viewport);

  const jumpTo = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const svg = ref.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const worldX = nx * floor.widthUnits;
      const worldY = ny * floor.heightUnits;
      onViewportChange({
        zoom: viewport.zoom,
        pan: {
          x: viewportW / 2 - worldX * viewport.zoom,
          y: viewportH / 2 - worldY * viewport.zoom,
        },
      });
    },
    [floor.widthUnits, floor.heightUnits, onViewportChange, viewport.zoom, viewportW, viewportH],
  );

  return (
    <div className="absolute bottom-5 left-5 w-44 h-28 rounded-xl border border-[#2d3548] bg-[#1a1f2b]/95 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-sm z-20">
      <div className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#5c6478] border-b border-[#252b3a]">
        Minimappa
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${floor.widthUnits} ${floor.heightUnits}`}
        className="w-full h-[calc(100%-22px)] cursor-crosshair"
        onClick={jumpTo}
      >
        <rect width={floor.widthUnits} height={floor.heightUnits} fill="#f8fafc" stroke="#c8cdd6" strokeWidth={2} />
        {placed.map((loc) => (
          <rect
            key={loc.id}
            x={loc.x!}
            y={loc.y!}
            width={loc.width!}
            height={loc.height!}
            fill={OCCUPANCY_COLORS[loc.occupancy?.level || 'empty']}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
        ))}
        <rect
          x={viewBox.x}
          y={viewBox.y}
          width={viewBox.width}
          height={viewBox.height}
          fill="rgba(59, 111, 217, 0.12)"
          stroke={MAP_CHROME.accent}
          strokeWidth={Math.max(2, floor.widthUnits / 250)}
          pointerEvents="none"
        />
      </svg>
    </div>
  );
};
