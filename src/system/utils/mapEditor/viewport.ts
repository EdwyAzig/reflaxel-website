import type { Pan, Point, Rect, ViewportState } from './types';
import { MAX_ZOOM, MIN_ZOOM } from './types';

export function clampZoom(zoom: number, min = MIN_ZOOM, max = MAX_ZOOM): number {
  return Math.min(max, Math.max(min, zoom));
}

/** Zoom toward a screen-space focal point (cursor-centered zoom). */
export function zoomAtScreenPoint(
  viewport: ViewportState,
  focalScreenX: number,
  focalScreenY: number,
  viewportRect: DOMRect,
  deltaZoom: number,
  min = MIN_ZOOM,
  max = MAX_ZOOM,
): ViewportState {
  const newZoom = clampZoom(viewport.zoom + deltaZoom, min, max);
  if (newZoom === viewport.zoom) return viewport;

  const relX = focalScreenX - viewportRect.left;
  const relY = focalScreenY - viewportRect.top;
  const worldX = (relX - viewport.pan.x) / viewport.zoom;
  const worldY = (relY - viewport.pan.y) / viewport.zoom;

  return {
    zoom: newZoom,
    pan: {
      x: relX - worldX * newZoom,
      y: relY - worldY * newZoom,
    },
  };
}

export function panBy(viewport: ViewportState, dx: number, dy: number): ViewportState {
  return {
    ...viewport,
    pan: { x: viewport.pan.x + dx, y: viewport.pan.y + dy },
  };
}

export function computeFitViewport(
  bounds: Rect,
  viewportW: number,
  viewportH: number,
  minZoom = MIN_ZOOM,
  maxZoom = MAX_ZOOM,
  margin = 48,
): ViewportState {
  const availW = Math.max(200, viewportW - margin * 2);
  const availH = Math.max(160, viewportH - margin * 2);
  const scaleX = availW / bounds.width;
  const scaleY = availH / bounds.height;
  const zoom = clampZoom(Math.min(scaleX, scaleY), minZoom, maxZoom);
  return {
    zoom,
    pan: {
      x: (viewportW - bounds.width * zoom) / 2 - bounds.x * zoom,
      y: (viewportH - bounds.height * zoom) / 2 - bounds.y * zoom,
    },
  };
}

export function flyToRect(
  rect: Rect,
  viewportW: number,
  viewportH: number,
  targetZoom = 0.85,
): ViewportState {
  const zoom = clampZoom(targetZoom);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return {
    zoom,
    pan: {
      x: viewportW / 2 - cx * zoom,
      y: viewportH / 2 - cy * zoom,
    },
  };
}

export function isRectVisible(
  rect: Rect,
  viewBox: Rect,
  padding = 40,
): boolean {
  return (
    rect.x + rect.width >= viewBox.x - padding
    && rect.x <= viewBox.x + viewBox.width + padding
    && rect.y + rect.height >= viewBox.y - padding
    && rect.y <= viewBox.y + viewBox.height + padding
  );
}

export function worldDeltaFromScreenDelta(dx: number, dy: number, zoom: number): Point {
  return { x: dx / zoom, y: dy / zoom };
}
