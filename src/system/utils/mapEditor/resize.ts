import type { Point, Rect, ResizeHandle } from './types';
import { MIN_ELEMENT_HEIGHT, MIN_ELEMENT_WIDTH } from './types';
import { snapValue } from './snapping';

const HANDLE_SIZE = 8;

export function getResizeHandlePositions(rect: Rect, handleSize = HANDLE_SIZE): Array<{
  handle: ResizeHandle;
  x: number;
  y: number;
  cursor: string;
}> {
  const { x, y, width, height } = rect;
  const hs = handleSize / 2;
  return [
    { handle: 'nw', x: x - hs, y: y - hs, cursor: 'nwse-resize' },
    { handle: 'n', x: x + width / 2 - hs, y: y - hs, cursor: 'ns-resize' },
    { handle: 'ne', x: x + width - hs, y: y - hs, cursor: 'nesw-resize' },
    { handle: 'e', x: x + width - hs, y: y + height / 2 - hs, cursor: 'ew-resize' },
    { handle: 'se', x: x + width - hs, y: y + height - hs, cursor: 'nwse-resize' },
    { handle: 's', x: x + width / 2 - hs, y: y + height - hs, cursor: 'ns-resize' },
    { handle: 'sw', x: x - hs, y: y + height - hs, cursor: 'nesw-resize' },
    { handle: 'w', x: x - hs, y: y + height / 2 - hs, cursor: 'ew-resize' },
  ];
}

export function resizeRectWithHandle(
  startRect: Rect,
  handle: ResizeHandle,
  worldDelta: Point,
  grid: number,
  minW = MIN_ELEMENT_WIDTH,
  minH = MIN_ELEMENT_HEIGHT,
): Rect {
  let { x, y, width, height } = startRect;

  if (handle.includes('e')) {
    width = Math.max(minW, snapValue(width + worldDelta.x, grid));
  }
  if (handle.includes('w')) {
    const newWidth = Math.max(minW, snapValue(width - worldDelta.x, grid));
    x = x + width - newWidth;
    width = newWidth;
  }
  if (handle.includes('s')) {
    height = Math.max(minH, snapValue(height + worldDelta.y, grid));
  }
  if (handle.includes('n')) {
    const newHeight = Math.max(minH, snapValue(height - worldDelta.y, grid));
    y = y + height - newHeight;
    height = newHeight;
  }

  return { x, y, width, height };
}

export function moveRect(
  startRect: Rect,
  worldDelta: Point,
  grid: number,
  floorW?: number,
  floorH?: number,
): Rect {
  let x = snapValue(startRect.x + worldDelta.x, grid);
  let y = snapValue(startRect.y + worldDelta.y, grid);

  if (floorW != null && floorH != null) {
    x = Math.max(0, Math.min(x, floorW - startRect.width));
    y = Math.max(0, Math.min(y, floorH - startRect.height));
  }

  return { ...startRect, x, y };
}

export { HANDLE_SIZE };
