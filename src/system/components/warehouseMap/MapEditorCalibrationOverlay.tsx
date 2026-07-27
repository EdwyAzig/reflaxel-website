import React from 'react';
import type { Point } from '@cms/utils/mapEditor';
import { pathToSvgD } from '@cms/utils/mapEditor';

interface MapEditorCalibrationOverlayProps {
  points: Point[];
  previewPoint?: Point | null;
  metersPerUnit?: number | null;
}

export const MapEditorCalibrationOverlay: React.FC<MapEditorCalibrationOverlayProps> = ({
  points,
  previewPoint,
  metersPerUnit,
}) => {
  const all = previewPoint && points.length === 1 ? [...points, previewPoint] : points;
  if (all.length === 0) return null;

  const d = all.length >= 2 ? pathToSvgD(all) : null;
  const dist =
    all.length >= 2
      ? Math.hypot(all[1].x - all[0].x, all[1].y - all[0].y)
      : null;

  return (
    <g pointerEvents="none">
      {d && (
        <path
          d={d}
          fill="none"
          stroke="#0ea5e9"
          strokeWidth={2.5}
          strokeDasharray="6 4"
          opacity={0.95}
        />
      )}
      {all.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={7} fill="#0ea5e9" stroke="#fff" strokeWidth={2} />
          <text x={p.x + 10} y={p.y - 8} fill="#0369a1" fontSize={11} fontWeight={800}>
            {i + 1}
          </text>
        </g>
      ))}
      {dist != null && all.length >= 2 && (
        <text
          x={(all[0].x + all[1].x) / 2}
          y={(all[0].y + all[1].y) / 2 - 10}
          textAnchor="middle"
          fill="#0c4a6e"
          fontSize={12}
          fontWeight={800}
        >
          {metersPerUnit != null
            ? `${(dist * metersPerUnit).toFixed(2)} m`
            : `${Math.round(dist)} u`}
        </text>
      )}
    </g>
  );
};
