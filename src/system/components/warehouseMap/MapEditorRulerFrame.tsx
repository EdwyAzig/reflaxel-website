import React, { useMemo } from 'react';
import type { ViewportState } from '@cms/utils/mapEditor';
import { viewportToViewBox } from '@cms/utils/mapEditor';
import { formatMetersIt, rulerStepMeters, unitsPerMeter } from '@cms/utils/warehouseMapScale';
import { MAP_RULER } from './mapEditorTheme';

interface MapEditorRulerFrameProps {
  viewport: ViewportState;
  viewportW: number;
  viewportH: number;
  metersPerUnit?: number | null;
  children: React.ReactNode;
}

export const MapEditorRulerFrame: React.FC<MapEditorRulerFrameProps> = ({
  viewport,
  viewportW,
  viewportH,
  metersPerUnit,
  children,
}) => {
  const viewBox = useMemo(
    () => viewportToViewBox(viewportW, viewportH, viewport),
    [viewport, viewportW, viewportH],
  );

  const stepM = rulerStepMeters(viewport.zoom, metersPerUnit);
  const ppm = unitsPerMeter(metersPerUnit);
  const stepUnits = stepM * ppm;

  const hTicks = useMemo(() => {
    const ticks: { x: number; major: boolean; label?: string }[] = [];
    const start = Math.floor(viewBox.x / stepUnits) * stepUnits;
    for (let u = start; u <= viewBox.x + viewBox.width + stepUnits; u += stepUnits) {
      const x = ((u - viewBox.x) / viewBox.width) * viewportW;
      if (x < -2 || x > viewportW + 2) continue;
      const m = u / ppm;
      const major = Math.abs(m % (stepM * 5)) < 0.001 || stepM >= 5;
      ticks.push({ x, major, label: major ? formatMetersIt(m) : undefined });
    }
    return ticks;
  }, [viewBox, stepUnits, stepM, ppm, viewportW]);

  const vTicks = useMemo(() => {
    const ticks: { y: number; major: boolean; label?: string }[] = [];
    const start = Math.floor(viewBox.y / stepUnits) * stepUnits;
    for (let u = start; u <= viewBox.y + viewBox.height + stepUnits; u += stepUnits) {
      const y = ((u - viewBox.y) / viewBox.height) * viewportH;
      if (y < -2 || y > viewportH + 2) continue;
      const m = u / ppm;
      const major = Math.abs(m % (stepM * 5)) < 0.001 || stepM >= 5;
      ticks.push({ y, major, label: major ? formatMetersIt(m) : undefined });
    }
    return ticks;
  }, [viewBox, stepUnits, stepM, ppm, viewportH]);

  const rulerSize = MAP_RULER.size;

  return (
    <div className="absolute inset-0 flex flex-col min-h-0 min-w-0">
      <div className="flex shrink-0" style={{ height: rulerSize }}>
        <div
          className="shrink-0 border-b border-r"
          style={{
            width: rulerSize,
            background: MAP_RULER.bgCorner,
            borderColor: MAP_RULER.border,
          }}
        />
        <div
          className="relative flex-1 overflow-hidden border-b"
          style={{ background: MAP_RULER.bg, borderColor: MAP_RULER.border }}
        >
          <svg width={viewportW} height={rulerSize} className="block">
            {hTicks.map((t, i) => (
              <g key={i}>
                <line
                  x1={t.x}
                  y1={rulerSize}
                  x2={t.x}
                  y2={t.major ? 8 : 14}
                  stroke={t.major ? MAP_RULER.tickMajor : MAP_RULER.tick}
                  strokeWidth={1}
                />
                {t.label && (
                  <text
                    x={t.x + 3}
                    y={10}
                    fill={MAP_RULER.labelMajor}
                    fontSize={9}
                    fontFamily="ui-monospace, monospace"
                  >
                    {t.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 min-w-0">
        <div
          className="relative shrink-0 overflow-hidden border-r"
          style={{ width: rulerSize, background: MAP_RULER.bg, borderColor: MAP_RULER.border }}
        >
          <svg width={rulerSize} height={viewportH} className="block">
            {vTicks.map((t, i) => (
              <g key={i}>
                <line
                  x1={rulerSize}
                  y1={t.y}
                  x2={t.major ? 8 : 14}
                  y2={t.y}
                  stroke={t.major ? MAP_RULER.tickMajor : MAP_RULER.tick}
                  strokeWidth={1}
                />
                {t.label && (
                  <text
                    x={2}
                    y={t.y - 2}
                    fill={MAP_RULER.labelMajor}
                    fontSize={8}
                    fontFamily="ui-monospace, monospace"
                    transform={`rotate(-90 2 ${t.y - 2})`}
                  >
                    {t.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>

        <div className="relative flex-1 min-h-0 min-w-0">{children}</div>
      </div>
    </div>
  );
};
