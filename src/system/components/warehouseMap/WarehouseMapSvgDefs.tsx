import React from 'react';
import { MAP_CANVAS } from './mapEditorTheme';

/** Subtle SVG patterns for zone types */
export const WarehouseMapSvgDefs: React.FC = () => (
  <defs>
    <pattern id="wm-stripe-subtle" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width={10} height={10} fill="#f1f3f6" />
      <line x1={0} y1={0} x2={0} y2={10} stroke="#e2e6ec" strokeWidth={4} />
    </pattern>
    <pattern id="wm-outdoor-hatch" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width={14} height={14} fill="#eef1f5" />
      <line x1={0} y1={0} x2={0} y2={14} stroke="#d4dae3" strokeWidth={5} />
    </pattern>
    <pattern id="wm-pick-hatch" width={12} height={12} patternUnits="userSpaceOnUse">
      <rect width={12} height={12} fill="rgba(217, 180, 120, 0.12)" />
      <rect x={1} y={1} width={10} height={10} fill="none" stroke="rgba(168, 132, 72, 0.35)" strokeWidth={0.75} />
    </pattern>
    <filter id="wm-slot-shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx={0} dy={0.5} stdDeviation={0.6} floodColor="#1e293b" floodOpacity={0.12} />
    </filter>
    <filter id="wm-selection-glow" x="-8%" y="-8%" width="116%" height="116%">
      <feDropShadow dx={0} dy={0} stdDeviation={2} floodColor="#2f6fed" floodOpacity={0.45} />
    </filter>
    <filter id="wm-activity-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <pattern id="wm-grid-minor" width={20} height={20} patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke={MAP_CANVAS.grid} strokeWidth={0.35} opacity={MAP_CANVAS.gridOpacity} />
    </pattern>
  </defs>
);
