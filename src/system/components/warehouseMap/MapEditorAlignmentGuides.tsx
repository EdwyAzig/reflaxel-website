import React from 'react';
import type { AlignmentGuide } from '@cms/types/mapEditor';

interface MapEditorAlignmentGuidesProps {
  guides: AlignmentGuide[];
}

export const MapEditorAlignmentGuides: React.FC<MapEditorAlignmentGuidesProps> = ({ guides }) => {
  if (guides.length === 0) return null;
  return (
    <g pointerEvents="none">
      {guides.map((g, i) =>
        g.orientation === 'vertical' ? (
          <line
            key={`v-${i}`}
            x1={g.position}
            y1={g.from}
            x2={g.position}
            y2={g.to}
            stroke="#ec4899"
            strokeWidth={1}
            strokeDasharray="4 3"
            opacity={0.9}
          />
        ) : (
          <line
            key={`h-${i}`}
            x1={g.from}
            y1={g.position}
            x2={g.to}
            y2={g.position}
            stroke="#ec4899"
            strokeWidth={1}
            strokeDasharray="4 3"
            opacity={0.9}
          />
        ),
      )}
    </g>
  );
};
