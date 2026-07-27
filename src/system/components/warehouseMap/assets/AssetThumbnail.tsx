import React from 'react';
import type { WarehouseMapAsset } from '@cms/types/warehouseAssets';

interface AssetThumbnailProps {
  asset: WarehouseMapAsset;
  size?: number;
  className?: string;
}

/** Anteprime SVG stilizzate per la libreria asset */
export const AssetThumbnail: React.FC<AssetThumbnailProps> = ({ asset, size = 56, className = '' }) => {
  const w = size;
  const h = Math.round(size * (asset.depthM / asset.widthM));
  const viewW = 80;
  const viewH = Math.max(40, Math.round(80 * (asset.depthM / asset.widthM)));

  return (
    <svg
      width={w}
      height={Math.max(32, h)}
      viewBox={`0 0 ${viewW} ${viewH}`}
      className={`rounded-md shrink-0 ${className}`}
      aria-hidden
    >
      <ThumbnailContent asset={asset} viewW={viewW} viewH={viewH} />
    </svg>
  );
};

function ThumbnailContent({
  asset,
  viewW,
  viewH,
}: {
  asset: WarehouseMapAsset;
  viewW: number;
  viewH: number;
}) {
  const pad = 4;
  const innerW = viewW - pad * 2;
  const innerH = viewH - pad * 2;
  const color = asset.color ?? '#6366f1';

  if (asset.kind === 'rack') {
    const rack = asset.rack!;
    const cols = rack.cols;
    const rows = rack.rows;
    const cellW = innerW / cols;
    const cellH = innerH / rows;
    const levels = Math.min(rack.levels, 4);

    return (
      <g>
        <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill="#1e293b" stroke="#475569" strokeWidth={1} />
        {Array.from({ length: rows * cols }).map((_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const x = pad + c * cellW + 1;
          const y = pad + r * cellH + 1;
          const cw = cellW - 2;
          const ch = cellH - 2;
          return (
            <g key={i}>
              {Array.from({ length: levels }).map((__, lv) => (
                <rect
                  key={lv}
                  x={x}
                  y={y + ch - (ch / levels) * (lv + 1)}
                  width={cw}
                  height={ch / levels - 1}
                  fill={lv === 0 ? '#4ade80' : lv === 1 ? '#86efac' : '#bbf7d0'}
                  fillOpacity={0.7 - lv * 0.12}
                  rx={1}
                />
              ))}
              <rect x={x} y={y} width={cw} height={ch} fill="none" stroke="#94a3b8" strokeWidth={0.5} />
            </g>
          );
        })}
      </g>
    );
  }

  // Zone thumbnails by environment / type
  if (asset.environment === 'outdoor') {
    if (asset.id.includes('container')) {
      return (
        <g>
          <rect x={pad} y={pad + 8} width={innerW} height={innerH - 8} rx={2} fill="#0c4a6e" stroke="#38bdf8" strokeWidth={1.5} />
          <rect x={pad + 4} y={pad + 12} width={innerW - 8} height={innerH - 20} fill="#075985" opacity={0.6} />
          <line x1={pad + innerW * 0.7} y1={pad + 8} x2={pad + innerW * 0.7} y2={pad + innerH} stroke="#38bdf8" strokeWidth={1} />
          <text x={viewW / 2} y={pad + 6} textAnchor="middle" fill="#7dd3fc" fontSize={7} fontWeight={700}>
            {asset.id.includes('40ft') ? '40′' : '20′'}
          </text>
        </g>
      );
    }
    if (asset.id.includes('telo') || asset.id.includes('yard')) {
      return (
        <g>
          <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill="#fef3c7" stroke="#d97706" strokeWidth={1.5} />
          {Array.from({ length: 6 }).map((_, i) => (
            <rect
              key={i}
              x={pad + 6 + (i % 3) * (innerW / 3.5)}
              y={pad + 8 + Math.floor(i / 3) * (innerH / 2.5)}
              width={innerW / 4.5}
              height={innerH / 4}
              fill="#fbbf24"
              fillOpacity={0.5}
              rx={1}
            />
          ))}
          <path d={`M ${pad} ${pad + 4} Q ${viewW / 2} ${pad - 2} ${pad + innerW} ${pad + 4}`} fill="none" stroke="#b45309" strokeWidth={1} strokeDasharray="2 2" />
        </g>
      );
    }
    return (
      <g>
        <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill="#fff7ed" stroke={color} strokeWidth={1.5} strokeDasharray="4 2" />
        <text x={viewW / 2} y={viewH / 2 + 2} textAnchor="middle" fill={color} fontSize={8} fontWeight={700}>EXT</text>
      </g>
    );
  }

  if (asset.zoneType === 'DOCK') {
    return (
      <g>
        <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill="#fef2f2" stroke={color} strokeWidth={1.5} />
        <rect x={pad + 4} y={pad + innerH - 10} width={innerW - 8} height={8} fill={color} opacity={0.4} rx={1} />
        <path d={`M ${pad + 8} ${pad + 6} h ${innerW - 16}`} stroke={color} strokeWidth={2} />
        <circle cx={viewW / 2} cy={pad + innerH / 2} r={4} fill={color} opacity={0.6} />
      </g>
    );
  }

  if (asset.zoneType === 'STAGING') {
    return (
      <g>
        <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill="#faf5ff" stroke={color} strokeWidth={1.5} />
        {Array.from({ length: 4 }).map((_, i) => (
          <rect
            key={i}
            x={pad + 6 + (i % 2) * (innerW / 2.2)}
            y={pad + 8 + Math.floor(i / 2) * (innerH / 2.2)}
            width={innerW / 3}
            height={innerH / 3.5}
            fill={color}
            fillOpacity={0.25}
            rx={2}
          />
        ))}
      </g>
    );
  }

  if (asset.zoneType === 'AISLE') {
    return (
      <g>
        <rect x={pad} y={pad} width={innerW} height={innerH} rx={2} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1} />
        <line x1={viewW / 2} y1={pad + 4} x2={viewW / 2} y2={pad + innerH - 4} stroke="#64748b" strokeWidth={2} strokeDasharray="4 3" />
        <polygon points={`${viewW / 2 - 4},${pad + 10} ${viewW / 2 + 4},${pad + 10} ${viewW / 2},${pad + 4}`} fill="#64748b" />
      </g>
    );
  }

  // Default zone / single pallet
  return (
    <g>
      <rect x={pad} y={pad} width={innerW} height={innerH} rx={3} fill={`${color}22`} stroke={color} strokeWidth={1.5} />
      {asset.palletCapacity === 1 && (
        <rect x={pad + innerW * 0.15} y={pad + innerH * 0.2} width={innerW * 0.7} height={innerH * 0.6} fill="#22c55e" fillOpacity={0.5} rx={2} />
      )}
    </g>
  );
}
