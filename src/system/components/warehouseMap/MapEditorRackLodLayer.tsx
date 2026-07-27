import React from 'react';
import { OCCUPANCY_COLORS } from '@cms/types/warehouseMap';
import { activityColor } from '@cms/types/warehouseMap';
import { MAP_SELECTION } from '@cms/components/warehouseMap/mapEditorTheme';
import type { RackLodGroup } from '@cms/utils/mapEditor';

interface MapEditorRackLodLayerProps {
  groups: RackLodGroup[];
  showOccupancy: boolean;
  showActivity: boolean;
  showLabels: boolean;
  selectedPrefix?: string | null;
  onSelectGroup: (prefix: string) => void;
}

function occupancyFill(group: RackLodGroup, showOccupancy: boolean): string {
  if (!showOccupancy) return '#5a6170';
  const util = group.slotIds.length ? group.occupiedCount / group.slotIds.length : 0;
  if (util >= 0.85) return OCCUPANCY_COLORS.full;
  if (util >= 0.2) return OCCUPANCY_COLORS.partial;
  return OCCUPANCY_COLORS.empty;
}

function rackGridLines(group: RackLodGroup, visible: boolean): React.ReactNode {
  if (!visible) return null;
  const { bounds, rows, cols } = group;
  if (rows < 2 && cols < 2) return null;
  const lines: React.ReactNode[] = [];
  const cellW = bounds.width / Math.max(1, cols);
  const cellH = bounds.height / Math.max(1, rows);
  for (let c = 1; c < cols; c++) {
    const x = bounds.x + c * cellW;
    lines.push(
      <line
        key={`v-${group.prefix}-${c}`}
        x1={x}
        y1={bounds.y}
        x2={x}
        y2={bounds.y + bounds.height}
        stroke="#1e293b"
        strokeWidth={0.5}
        opacity={0.2}
        pointerEvents="none"
      />,
    );
  }
  for (let r = 1; r < rows; r++) {
    const y = bounds.y + r * cellH;
    lines.push(
      <line
        key={`h-${group.prefix}-${r}`}
        x1={bounds.x}
        y1={y}
        x2={bounds.x + bounds.width}
        y2={y}
        stroke="#1e293b"
        strokeWidth={0.5}
        opacity={0.2}
        pointerEvents="none"
      />,
    );
  }
  return <g>{lines}</g>;
}

export const MapEditorRackLodLayer: React.FC<MapEditorRackLodLayerProps> = ({
  groups,
  showOccupancy,
  showActivity,
  showLabels,
  selectedPrefix,
  onSelectGroup,
}) => (
  <g>
    {groups.map((g) => {
      const fill = occupancyFill(g, showOccupancy);
      const activityOverlay = showActivity && g.avgActivity > 0.08 ? activityColor(g.avgActivity) : null;
      const selected = selectedPrefix === g.prefix;
      const fontSize = Math.min(13, Math.max(10, g.bounds.width / 5));
      return (
        <g key={g.prefix}>
          <rect
            x={g.bounds.x}
            y={g.bounds.y}
            width={g.bounds.width}
            height={g.bounds.height}
            fill={fill}
            fillOpacity={showOccupancy ? 0.92 : 0.88}
            stroke={selected ? MAP_SELECTION.stroke : '#3d4450'}
            strokeWidth={selected ? MAP_SELECTION.strokeWidth : 1}
            rx={2}
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelectGroup(g.prefix);
            }}
            style={{ cursor: 'pointer' }}
          />
          {rackGridLines(g, showLabels)}
          {activityOverlay && (
            <rect
              x={g.bounds.x}
              y={g.bounds.y}
              width={g.bounds.width}
              height={g.bounds.height}
              fill={activityOverlay}
              rx={2}
              pointerEvents="none"
              filter={g.avgActivity >= 0.55 ? 'url(#wm-activity-glow)' : undefined}
            />
          )}
          {showLabels && g.bounds.width > 36 && (
            <text
              x={g.bounds.x + g.bounds.width / 2}
              y={g.bounds.y + g.bounds.height / 2 + 4}
              textAnchor="middle"
              fill="#f8fafc"
              fontSize={fontSize}
              fontWeight={700}
              pointerEvents="none"
            >
              {g.prefix}
            </text>
          )}
        </g>
      );
    })}
  </g>
);
