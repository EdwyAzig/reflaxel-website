import React from 'react';
import type { Rect } from '@cms/utils/mapEditor';
import { MAP_SELECTION } from '@cms/components/warehouseMap/mapEditorTheme';
import { getResizeHandlePositions, HANDLE_SIZE, rectCenter, rotateHandlePosition } from '@cms/utils/mapEditor';

interface MapEditorSelectionHandlesProps {
  rect: Rect;
  color?: string;
  rotation?: number | null;
  onResizeStart: (handle: import('@cms/utils/mapEditor').ResizeHandle, e: React.PointerEvent) => void;
  onRotateStart?: (e: React.PointerEvent) => void;
}

export const MapEditorSelectionHandles: React.FC<MapEditorSelectionHandlesProps> = ({
  rect,
  color = MAP_SELECTION.stroke,
  rotation,
  onResizeStart,
  onRotateStart,
}) => {
  const handles = getResizeHandlePositions(rect, HANDLE_SIZE);
  const rotatePos = rotateHandlePosition(rect);
  const center = rectCenter(rect);
  const groupTransform =
    rotation != null && Math.abs(rotation) > 0.001
      ? `rotate(${rotation} ${center.x} ${center.y})`
      : undefined;

  return (
    <g transform={groupTransform}>
      <rect
        x={rect.x}
        y={rect.y}
        width={rect.width}
        height={rect.height}
        fill="none"
        stroke={color}
        strokeWidth={MAP_SELECTION.strokeWidth}
        pointerEvents="none"
      />
      {onRotateStart && (
        <g pointerEvents="all">
          <line
            x1={center.x}
            y1={rect.y}
            x2={rotatePos.x + HANDLE_SIZE / 2}
            y2={rotatePos.y + HANDLE_SIZE / 2}
            stroke={color}
            strokeWidth={1}
            pointerEvents="none"
          />
          <circle
            cx={rotatePos.x + HANDLE_SIZE / 2}
            cy={rotatePos.y + HANDLE_SIZE / 2}
            r={HANDLE_SIZE / 2 + 1}
            fill={MAP_SELECTION.handleFill}
            stroke={color}
            strokeWidth={1.5}
            style={{ cursor: 'grab', pointerEvents: 'all' }}
            onPointerDown={(e) => {
              e.stopPropagation();
              onRotateStart(e);
            }}
          />
        </g>
      )}
      {handles.map(({ handle, x, y, cursor }) => (
        <rect
          key={handle}
          x={x}
          y={y}
          width={HANDLE_SIZE}
          height={HANDLE_SIZE}
          fill={MAP_SELECTION.handleFill}
          stroke={color}
          strokeWidth={1.5}
          rx={1}
          style={{ cursor, pointerEvents: 'all' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onResizeStart(handle, e);
          }}
        />
      ))}
    </g>
  );
};
