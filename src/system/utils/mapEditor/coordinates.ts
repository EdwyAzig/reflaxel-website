import type { Pan, Point, Rect, ViewportState } from './types';

export function screenToWorld(
  clientX: number,
  clientY: number,
  viewportRect: DOMRect,
  viewport: ViewportState,
): Point {
  return {
    x: (clientX - viewportRect.left - viewport.pan.x) / viewport.zoom,
    y: (clientY - viewportRect.top - viewport.pan.y) / viewport.zoom,
  };
}

export function worldToScreen(
  worldX: number,
  worldY: number,
  viewportRect: DOMRect,
  viewport: ViewportState,
): Point {
  return {
    x: worldX * viewport.zoom + viewport.pan.x + viewportRect.left,
    y: worldY * viewport.zoom + viewport.pan.y + viewportRect.top,
  };
}

/** ViewBox for crisp SVG rendering (no CSS scale blur). */
export function viewportToViewBox(
  viewportW: number,
  viewportH: number,
  viewport: ViewportState,
): Rect {
  return {
    x: -viewport.pan.x / viewport.zoom,
    y: -viewport.pan.y / viewport.zoom,
    width: viewportW / viewport.zoom,
    height: viewportH / viewport.zoom,
  };
}

export function viewBoxString(vb: Rect): string {
  return `${vb.x} ${vb.y} ${vb.width} ${vb.height}`;
}

export function rectCenter(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

export function rectsEqual(a: Rect, b: Rect, epsilon = 0.5): boolean {
  return (
    Math.abs(a.x - b.x) < epsilon
    && Math.abs(a.y - b.y) < epsilon
    && Math.abs(a.width - b.width) < epsilon
    && Math.abs(a.height - b.height) < epsilon
  );
}

export function distanceBetween(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}
