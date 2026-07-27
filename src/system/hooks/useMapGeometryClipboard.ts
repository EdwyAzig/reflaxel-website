import { useCallback, useRef, useState } from 'react';
import type { Point } from '@cms/utils/mapEditor';

export interface GeometryClipboardPayload {
  kind: 'zone' | 'slot';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number | null;
  metadata?: Record<string, unknown>;
  /** Corridor path copied with zone */
  path?: Point[];
}

const PASTE_OFFSET = 24;

export function useMapGeometryClipboard() {
  const clipboard = useRef<GeometryClipboardPayload | null>(null);
  const [hasClipboard, setHasClipboard] = useState(false);

  const copy = useCallback((payload: GeometryClipboardPayload) => {
    clipboard.current = { ...payload };
    setHasClipboard(true);
  }, []);

  const clear = useCallback(() => {
    clipboard.current = null;
    setHasClipboard(false);
  }, []);

  const pasteOffset = useCallback((): GeometryClipboardPayload | null => {
    const src = clipboard.current;
    if (!src) return null;
    const path = src.path?.map((p) => ({ x: p.x + PASTE_OFFSET, y: p.y + PASTE_OFFSET }));
    return {
      ...src,
      x: src.x + PASTE_OFFSET,
      y: src.y + PASTE_OFFSET,
      path,
    };
  }, []);

  return { copy, clear, pasteOffset, hasClipboard };
}
