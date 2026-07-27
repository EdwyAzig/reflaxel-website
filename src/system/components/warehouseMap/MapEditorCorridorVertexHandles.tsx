import React from 'react';
import type { Point } from '@cms/utils/mapEditor';

interface MapEditorCorridorVertexHandlesProps {
  points: Point[];
  selectedIndex: number | null;
  onVertexPointerDown: (index: number, e: React.PointerEvent) => void;
  onVertexSelect: (index: number) => void;
}

export const MapEditorCorridorVertexHandles: React.FC<MapEditorCorridorVertexHandlesProps> = ({
  points,
  selectedIndex,
  onVertexPointerDown,
  onVertexSelect,
}) => (
  <g>
    {points.map((p, i) => (
      <circle
        key={i}
        cx={p.x}
        cy={p.y}
        r={selectedIndex === i ? 7 : 5}
        fill={selectedIndex === i ? '#2563eb' : '#fff'}
        stroke="#2563eb"
        strokeWidth={2}
        style={{ cursor: 'grab' }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onVertexSelect(i);
          onVertexPointerDown(i, e);
        }}
      />
    ))}
  </g>
);
