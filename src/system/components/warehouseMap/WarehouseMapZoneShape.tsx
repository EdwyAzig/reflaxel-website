import React from 'react';
import type { WarehouseZone, ZoneVisualStyle } from '@cms/types/warehouseMap';
import { MAP_SELECTION, MAP_ZONE } from '@cms/components/warehouseMap/mapEditorTheme';
import { parseZoneVisualStyle, zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';
import { isObstacleZone, isWallZone, svgTransformRotate } from '@cms/utils/mapEditor';

interface WarehouseMapZoneShapeProps {
  zone: WarehouseZone;
  selected: boolean;
  highlighted?: boolean;
  showLabel: boolean;
  editMode: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
}

export const WarehouseMapZoneShape: React.FC<WarehouseMapZoneShapeProps> = ({
  zone,
  selected,
  highlighted = false,
  showLabel,
  editMode,
  onPointerDown,
}) => {
  const style = parseZoneVisualStyle(zone);
  const label = zoneDisplayName(zone.name);
  const wall = isWallZone(zone) || isObstacleZone(zone);
  const { fill, stroke, strokeWidth, dash, fillOpacity } = zoneStyleProps(style, zone);
  const strokeColor = selected || highlighted ? MAP_SELECTION.stroke : wall ? '#1e293b' : stroke;
  const sw = selected || highlighted ? MAP_SELECTION.strokeWidth + 0.5 : wall ? 2.5 : strokeWidth;
  const rect = { x: zone.x, y: zone.y, width: zone.width, height: zone.height };
  const transform = svgTransformRotate(rect, zone.rotation);

  return (
    <g transform={transform}>
      <rect
        x={zone.x}
        y={zone.y}
        width={zone.width}
        height={zone.height}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={strokeColor}
        strokeWidth={sw}
        strokeDasharray={dash}
        rx={style === 'building-shell' ? 2 : 1}
        onPointerDown={onPointerDown}
        style={{ cursor: editMode ? 'move' : 'default' }}
        filter={highlighted ? 'url(#wm-selection-glow)' : undefined}
      />
      {showLabel && label && zone.width > 48 && zone.height > 28 && (
        <text
          x={zone.x + zone.width / 2}
          y={zone.y + zone.height / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#334155"
          fontSize={Math.min(13, Math.max(9, Math.min(zone.width, zone.height) / 8))}
          fontWeight={600}
          letterSpacing={0.4}
          pointerEvents="none"
          style={{ textTransform: 'uppercase' }}
        >
          {label}
        </text>
      )}
    </g>
  );
};

function zoneStyleProps(style: ZoneVisualStyle, zone: WarehouseZone): {
  fill: string;
  stroke: string;
  strokeWidth: number;
  dash?: string;
  fillOpacity: number;
} {
  const n = zone.name.toLowerCase();
  if (n.includes('showroom')) {
    const z = MAP_ZONE.showroom;
    return { fill: z.fill, stroke: z.stroke, strokeWidth: 1.5, fillOpacity: z.fillOpacity };
  }
  if (n.includes('staging')) {
    const z = MAP_ZONE.staging;
    return { fill: z.fill, stroke: z.stroke, strokeWidth: 1.5, fillOpacity: z.fillOpacity };
  }
  if (n.includes('resi') || n.includes('return')) {
    const z = MAP_ZONE.returns;
    return { fill: z.fill, stroke: z.stroke, strokeWidth: 1.5, fillOpacity: z.fillOpacity };
  }
  if (n.includes('imball') || n.includes('pack')) {
    const z = MAP_ZONE.packaging;
    return { fill: z.fill, stroke: z.stroke, strokeWidth: 1.5, fillOpacity: z.fillOpacity };
  }

  switch (style) {
    case 'striped-outdoor':
      return { fill: 'url(#wm-outdoor-hatch)', stroke: MAP_ZONE.outdoor.stroke, strokeWidth: 1.5, fillOpacity: 1 };
    case 'striped-room':
      return { fill: 'url(#wm-stripe-subtle)', stroke: MAP_ZONE.showroom.stroke, strokeWidth: 1.5, fillOpacity: 1 };
    case 'aisle':
      return { fill: MAP_ZONE.aisle.fill, stroke: MAP_ZONE.aisle.stroke, strokeWidth: 1, fillOpacity: 1 };
    case 'pick-area':
      return { fill: 'url(#wm-pick-hatch)', stroke: MAP_ZONE.pick.stroke, strokeWidth: 1.5, fillOpacity: 1 };
    case 'reserved':
      return { fill: MAP_ZONE.reserved.fill, stroke: MAP_ZONE.reserved.stroke, strokeWidth: 1.5, fillOpacity: 1 };
    case 'building-shell':
      return { fill: MAP_ZONE.shell.fill, stroke: MAP_ZONE.shell.stroke, strokeWidth: 3, fillOpacity: 1 };
    default: {
      const z = MAP_ZONE.plain;
      const color = zone.color;
      return {
        fill: color ? `${color}22` : z.fill,
        stroke: color || z.stroke,
        strokeWidth: 1.5,
        dash: color ? undefined : '5 4',
        fillOpacity: z.fillOpacity,
      };
    }
  }
}
