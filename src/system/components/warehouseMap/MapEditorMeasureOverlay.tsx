import React from 'react';
import type { Point } from '@cms/utils/mapEditor';
import { distanceBetween } from '@cms/utils/mapEditor';
import { formatMetersIt, unitsToMeters } from '@cms/utils/warehouseMapScale';
import { MAP_CHROME, MAP_SELECTION } from './mapEditorTheme';

interface MapEditorMeasureOverlayProps {
  points: Point[];
  metersPerUnit?: number | null;
  previewPoint?: Point | null;
}

export const MapEditorMeasureOverlay: React.FC<MapEditorMeasureOverlayProps> = ({
  points,
  metersPerUnit,
  previewPoint,
}) => {
  const all = previewPoint && points.length === 1 ? [...points, previewPoint] : points;
  if (all.length === 0) return null;

  const dist =
    all.length >= 2
      ? distanceBetween(all[0], all[all.length - 1])
      : 0;
  const meters = unitsToMeters(dist, metersPerUnit);
  const mid =
    all.length >= 2
      ? { x: (all[0].x + all[all.length - 1].x) / 2, y: (all[0].y + all[all.length - 1].y) / 2 }
      : all[0];

  const label = formatMetersIt(meters);

  return (
    <g pointerEvents="none">
      {all.length >= 2 && (
        <>
          <line
            x1={all[0].x}
            y1={all[0].y}
            x2={all[all.length - 1].x}
            y2={all[all.length - 1].y}
            stroke={MAP_SELECTION.stroke}
            strokeWidth={2}
            strokeDasharray="6 4"
            opacity={0.9}
          />
          <circle cx={all[0].x} cy={all[0].y} r={5} fill={MAP_CHROME.accent} stroke="#fff" strokeWidth={1.5} />
          <circle
            cx={all[all.length - 1].x}
            cy={all[all.length - 1].y}
            r={5}
            fill={MAP_CHROME.accent}
            stroke="#fff"
            strokeWidth={1.5}
          />
          <g transform={`translate(${mid.x}, ${mid.y - 14})`}>
            <rect
              x={-40}
              y={-15}
              width={80}
              height={22}
              rx={6}
              fill="rgba(26, 31, 43, 0.92)"
              stroke={MAP_CHROME.border}
              strokeWidth={1}
            />
            <text textAnchor="middle" fill="#e8ebf2" fontSize={11} fontWeight={700} fontFamily="ui-monospace, monospace" y={0}>
              {label}
            </text>
          </g>
        </>
      )}
      {all.length === 1 && (
        <circle cx={all[0].x} cy={all[0].y} r={5} fill={MAP_CHROME.accent} stroke="#fff" strokeWidth={1.5} />
      )}
    </g>
  );
};
