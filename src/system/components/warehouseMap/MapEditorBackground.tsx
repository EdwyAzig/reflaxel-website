import React, { useEffect, useMemo, useState } from 'react';
import type { WarehouseFloor } from '@cms/types/warehouseMap';
import { resolveWarehouseMediaUrl } from '@cms/utils/warehouseMediaUrl';
import { resolveBackgroundDrawRect } from '@cms/utils/mapEditor';

interface MapEditorBackgroundProps {
  floor: WarehouseFloor;
  opacity?: number;
  locked?: boolean;
  onBackgroundPointerDown?: (e: React.PointerEvent) => void;
}

/**
 * Renders floor planimetry in world units (SVG image, no CSS scale blur).
 * Position/size come from floor.backgroundMeta when set.
 */
export const MapEditorBackground: React.FC<MapEditorBackgroundProps> = ({
  floor,
  opacity = 0.65,
  locked = true,
  onBackgroundPointerDown,
}) => {
  const bgUrl = resolveWarehouseMediaUrl(floor.backgroundUrl);
  const [state, setState] = useState<'idle' | 'ok' | 'error'>('idle');

  useEffect(() => {
    if (!bgUrl) {
      setState('idle');
      return;
    }
    setState('idle');
    const img = new Image();
    img.onload = () => setState('ok');
    img.onerror = () => setState('error');
    img.src = bgUrl;
  }, [bgUrl]);

  const drawRect = useMemo(() => resolveBackgroundDrawRect(floor), [floor]);

  if (!bgUrl || state !== 'ok') return null;

  const canDrag = !locked && !!onBackgroundPointerDown;

  return (
    <g aria-label="Planimetria" data-map-background="true">
      <image
        href={bgUrl}
        x={drawRect.x}
        y={drawRect.y}
        width={drawRect.width}
        height={drawRect.height}
        opacity={opacity}
        preserveAspectRatio={drawRect.fit === 'fill' ? 'none' : 'xMidYMid meet'}
        style={{
          imageRendering: '-webkit-optimize-contrast',
          cursor: canDrag ? 'move' : 'default',
          pointerEvents: canDrag ? 'all' : 'none',
        }}
        onPointerDown={canDrag ? onBackgroundPointerDown : undefined}
      />
      {!locked && (
        <rect
          x={drawRect.x}
          y={drawRect.y}
          width={drawRect.width}
          height={drawRect.height}
          fill="none"
          stroke="#6366f1"
          strokeWidth={1.5}
          strokeDasharray="8 4"
          pointerEvents="none"
          opacity={0.85}
        />
      )}
    </g>
  );
};

export function useBackgroundImageState(floor: WarehouseFloor) {
  const bgUrl = resolveWarehouseMediaUrl(floor.backgroundUrl);
  const [state, setState] = useState<'idle' | 'ok' | 'error'>('idle');

  useEffect(() => {
    if (!bgUrl) {
      setState('idle');
      return;
    }
    setState('idle');
    const img = new Image();
    img.onload = () => setState('ok');
    img.onerror = () => setState('error');
    img.src = bgUrl;
  }, [bgUrl]);

  return { bgUrl, state, hasBackground: !!bgUrl && state === 'ok', backgroundError: !!bgUrl && state === 'error' };
}
