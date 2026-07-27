import type { Point, Rect, ResizeHandle } from '@cms/utils/mapEditor';

export type DragKind =
  | 'move'
  | 'resize'
  | 'pan'
  | 'zone-draw'
  | 'rotate'
  | 'corridor-vertex'
  | 'background'
  | null;

export type DragTarget = { kind: 'zone' | 'slot'; id: string } | null;

export interface DragSession {
  kind: 'move' | 'resize' | 'rotate' | 'corridor-vertex' | 'background';
  target: DragTarget;
  startRect: Rect;
  resizeHandle?: ResizeHandle;
  startClient: { x: number; y: number };
  startRotation?: number;
  corridorVertexIndex?: number;
  startPath?: Point[];
  startBackground?: { x: number; y: number };
  startPointerWorld?: Point;
}
