/** World-space 2D point (map units). */
export interface Point {
  x: number;
  y: number;
}

/** Axis-aligned rectangle in world space. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Screen-space viewport pan offset (pixels). */
export interface Pan {
  x: number;
  y: number;
}

export interface ViewportState {
  pan: Pan;
  zoom: number;
}

export type ResizeHandle =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w';

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 4;
export const DEFAULT_ZOOM = 0.55;
export const ZOOM_WHEEL_STEP = 0.1;

export const MIN_ELEMENT_WIDTH = 24;
export const MIN_ELEMENT_HEIGHT = 16;
