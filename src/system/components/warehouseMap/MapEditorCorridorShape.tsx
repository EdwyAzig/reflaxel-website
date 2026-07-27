import React from 'react';
import type { WarehouseZone } from '@cms/types/warehouseMap';
import { MAP_CORRIDOR, MAP_SELECTION } from '@cms/components/warehouseMap/mapEditorTheme';
import { corridorPath, corridorWidth, pathToSvgD } from '@cms/utils/mapEditor';

interface MapEditorCorridorShapeProps {
  zone: WarehouseZone;
  selected: boolean;
  editMode: boolean;
  pathOverride?: { x: number; y: number }[];
  onPointerDown?: (e: React.PointerEvent) => void;
}

export const MapEditorCorridorShape: React.FC<MapEditorCorridorShapeProps> = ({
  zone,
  selected,
  editMode,
  pathOverride,
  onPointerDown,
}) => {
  const points = pathOverride ?? corridorPath(zone);
  if (points.length < 2) return null;
  const width = corridorWidth(zone);
  const d = pathToSvgD(points);

  return (
    <g onPointerDown={onPointerDown} style={{ cursor: editMode ? 'move' : 'default' }}>
      <path
        d={d}
        fill="none"
        stroke={MAP_CORRIDOR.guide}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.35}
        pointerEvents="none"
      />
      <path
        d={d}
        fill="none"
        stroke={MAP_CORRIDOR.fill}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.5}
      />
      <path
        d={d}
        fill="none"
        stroke={selected ? MAP_CORRIDOR.selectedStroke : MAP_CORRIDOR.stroke}
        strokeWidth={selected ? 2 : 1}
        strokeLinecap="round"
        strokeLinejoin="round"
        pointerEvents="stroke"
      />
      {selected && points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={3.5}
          fill={MAP_SELECTION.stroke}
          stroke="#fff"
          strokeWidth={1}
          pointerEvents="none"
        />
      ))}
    </g>
  );
};
