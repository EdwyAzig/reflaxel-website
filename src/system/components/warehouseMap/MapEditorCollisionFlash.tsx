import React from 'react';
import type { Rect } from '@cms/utils/mapEditor';

interface MapEditorCollisionFlashProps {
  rect: Rect | null;
  visible: boolean;
}

/** Red outline when a move/resize is blocked by collision. */
export const MapEditorCollisionFlash: React.FC<MapEditorCollisionFlashProps> = ({ rect, visible }) => {
  if (!visible || !rect) return null;
  return (
    <rect
      x={rect.x}
      y={rect.y}
      width={rect.width}
      height={rect.height}
      fill="rgba(239, 68, 68, 0.2)"
      stroke="#dc2626"
      strokeWidth={2}
      strokeDasharray="6 3"
      pointerEvents="none"
    />
  );
};
