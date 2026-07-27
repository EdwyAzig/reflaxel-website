import React from 'react';
import type { MapLocation } from '@cms/types/warehouseMap';
import { activityColor, activityStrokeColor } from '@cms/types/warehouseMap';
import type { Rect } from '@cms/utils/mapEditor';
import { svgTransformRotate } from '@cms/utils/mapEditor';

interface MapEditorActivityOverlayProps {
  locations: MapLocation[];
  getSlotRect: (loc: MapLocation) => Rect;
  minIntensity?: number;
}

export const MapEditorActivityOverlay: React.FC<MapEditorActivityOverlayProps> = ({
  locations,
  getSlotRect,
  minIntensity = 0.08,
}) => (
  <g pointerEvents="none">
    {locations.map((loc) => {
      const intensity = loc.activityIntensity ?? 0;
      if (intensity < minIntensity) return null;
      const rect = getSlotRect(loc);
      const rot = loc.rotation ?? 0;
      const transform = svgTransformRotate(rect, rot);
      const fill = activityColor(intensity);
      const stroke = activityStrokeColor(intensity);
      const glow = intensity >= 0.55;

      return (
        <g key={`activity-${loc.id}`} transform={transform}>
          <rect
            x={rect.x}
            y={rect.y}
            width={rect.width}
            height={rect.height}
            fill={fill}
            stroke={stroke}
            strokeWidth={intensity >= 0.75 ? 1.5 : 0.75}
            rx={1}
            filter={glow ? 'url(#wm-activity-glow)' : undefined}
          />
          {intensity >= 0.85 && (
            <text
              x={rect.x + rect.width / 2}
              y={rect.y - 3}
              textAnchor="middle"
              fill={stroke}
              fontSize={7}
              fontWeight={800}
              opacity={0.9}
            >
              ●
            </text>
          )}
        </g>
      );
    })}
  </g>
);
