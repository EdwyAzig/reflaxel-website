import { useCallback, useEffect, useRef, useState } from 'react';
import type { Rect, ViewportState } from '@cms/utils/mapEditor';
import {
  clampZoom,
  computeFitViewport,
  flyToRect,
  panBy,
  zoomAtScreenPoint,
  ZOOM_WHEEL_STEP,
} from '@cms/utils/mapEditor';

export interface UseMapEditorViewportOptions {
  initialZoom?: number;
  initialPan?: { x: number; y: number };
  onViewportChange?: (viewport: ViewportState) => void;
}

export function useMapEditorViewport(options: UseMapEditorViewportOptions = {}) {
  const { initialZoom = 0.55, initialPan = { x: 40, y: 40 } } = options;
  const [viewport, setViewport] = useState<ViewportState>({ zoom: initialZoom, pan: initialPan });
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const setViewportSafe = useCallback((next: ViewportState | ((prev: ViewportState) => ViewportState)) => {
    setViewport((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      viewportRef.current = resolved;
      options.onViewportChange?.(resolved);
      return resolved;
    });
  }, [options.onViewportChange]);

  const fitToBounds = useCallback((bounds: Rect, viewportW: number, viewportH: number) => {
    setViewportSafe(computeFitViewport(bounds, viewportW, viewportH));
  }, [setViewportSafe]);

  const flyTo = useCallback((bounds: Rect, viewportW: number, viewportH: number, targetZoom?: number) => {
    setViewportSafe(flyToRect(bounds, viewportW, viewportH, targetZoom));
  }, [setViewportSafe]);

  const handleWheel = useCallback((e: WheelEvent, containerEl: HTMLElement) => {
    e.preventDefault();
    const rect = containerEl.getBoundingClientRect();
    const delta = e.deltaY > 0 ? -ZOOM_WHEEL_STEP : ZOOM_WHEEL_STEP;
    setViewportSafe((prev) => zoomAtScreenPoint(prev, e.clientX, e.clientY, rect, delta));
  }, [setViewportSafe]);

  const zoomIn = useCallback(() => {
    setViewportSafe((prev) => ({ ...prev, zoom: clampZoom(prev.zoom + 0.15) }));
  }, [setViewportSafe]);

  const zoomOut = useCallback(() => {
    setViewportSafe((prev) => ({ ...prev, zoom: clampZoom(prev.zoom - 0.15) }));
  }, [setViewportSafe]);

  return {
    viewport,
    viewportRef,
    setViewport: setViewportSafe,
    fitToBounds,
    flyTo,
    handleWheel,
    zoomIn,
    zoomOut,
    panBy: useCallback((dx: number, dy: number) => {
      setViewportSafe((prev) => panBy(prev, dx, dy));
    }, [setViewportSafe]),
  };
}

/** Attach non-passive wheel listener for smooth zoom. */
export function useMapEditorWheel(
  containerRef: React.RefObject<HTMLElement | null>,
  handleWheel: (e: WheelEvent, el: HTMLElement) => void,
) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => handleWheel(e, el);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef, handleWheel]);
}
