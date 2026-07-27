import React from 'react';
import type { WarehouseZone } from '@cms/types/warehouseMap';
import { getZoneMetadata } from '@cms/utils/mapEditor';

interface MapEditorLabelShapeProps {
  zone: WarehouseZone;
  selected: boolean;
  editMode: boolean;
  showLabel: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
}

export const MapEditorLabelShape: React.FC<MapEditorLabelShapeProps> = ({
  zone,
  selected,
  editMode,
  showLabel,
  onPointerDown,
}) => {
  const meta = getZoneMetadata(zone);
  const text = meta.mapLabel || zone.name;
  const fontSize = meta.fontSize ?? 14;

  if (!showLabel && !selected) return null;

  return (
    <g onPointerDown={onPointerDown} style={{ cursor: editMode ? 'move' : 'default' }}>
      {selected && (
        <rect
          x={zone.x - 4}
          y={zone.y - fontSize - 4}
          width={Math.max(40, text.length * fontSize * 0.55) + 8}
          height={fontSize + 12}
          fill="rgba(37,99,235,0.08)"
          stroke="#2563eb"
          strokeWidth={1}
          rx={4}
        />
      )}
      <text
        x={zone.x}
        y={zone.y}
        fill={selected ? '#1e40af' : '#334155'}
        fontSize={fontSize}
        fontWeight={700}
        pointerEvents="none"
      >
        {text}
      </text>
    </g>
  );
};
