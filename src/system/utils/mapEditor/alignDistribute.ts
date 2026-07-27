import type { Rect } from './types';

export type AlignMode = 'left' | 'right' | 'top' | 'bottom' | 'centerH' | 'centerV';
export type DistributeMode = 'horizontal' | 'vertical';

export interface AlignableItem {
  id: string;
  rect: Rect;
}

export interface RectDelta {
  dx: number;
  dy: number;
}

/** Compute per-item deltas to align a set of rects. */
export function alignRects(items: AlignableItem[], mode: AlignMode, reference?: Rect): Map<string, RectDelta> {
  if (items.length === 0) return new Map();
  const deltas = new Map<string, RectDelta>();

  let ref: Rect;
  if (reference) {
    ref = reference;
  } else {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const { rect } of items) {
      minX = Math.min(minX, rect.x);
      minY = Math.min(minY, rect.y);
      maxX = Math.max(maxX, rect.x + rect.width);
      maxY = Math.max(maxY, rect.y + rect.height);
    }
    ref = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  for (const { id, rect } of items) {
    let dx = 0;
    let dy = 0;
    switch (mode) {
      case 'left':
        dx = ref.x - rect.x;
        break;
      case 'right':
        dx = ref.x + ref.width - (rect.x + rect.width);
        break;
      case 'top':
        dy = ref.y - rect.y;
        break;
      case 'bottom':
        dy = ref.y + ref.height - (rect.y + rect.height);
        break;
      case 'centerH':
        dx = ref.x + ref.width / 2 - (rect.x + rect.width / 2);
        break;
      case 'centerV':
        dy = ref.y + ref.height / 2 - (rect.y + rect.height / 2);
        break;
    }
    if (dx !== 0 || dy !== 0) deltas.set(id, { dx, dy });
  }
  return deltas;
}

/** Distribute centers evenly along an axis (requires 3+ items). */
export function distributeRects(items: AlignableItem[], mode: DistributeMode): Map<string, RectDelta> {
  const deltas = new Map<string, RectDelta>();
  if (items.length < 3) return deltas;

  const sorted = [...items].sort((a, b) =>
    mode === 'horizontal'
      ? a.rect.x + a.rect.width / 2 - (b.rect.x + b.rect.width / 2)
      : a.rect.y + a.rect.height / 2 - (b.rect.y + b.rect.height / 2),
  );

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const start = mode === 'horizontal'
    ? first.rect.x + first.rect.width / 2
    : first.rect.y + first.rect.height / 2;
  const end = mode === 'horizontal'
    ? last.rect.x + last.rect.width / 2
    : last.rect.y + last.rect.height / 2;
  const step = (end - start) / (sorted.length - 1);

  sorted.forEach((item, i) => {
    const center = mode === 'horizontal'
      ? item.rect.x + item.rect.width / 2
      : item.rect.y + item.rect.height / 2;
    const target = start + step * i;
    const delta = target - center;
    if (Math.abs(delta) > 0.5) {
      deltas.set(item.id, mode === 'horizontal' ? { dx: delta, dy: 0 } : { dx: 0, dy: delta });
    }
  });

  return deltas;
}

export function alignToFloor(rect: Rect, floorW: number, floorH: number, mode: AlignMode): RectDelta {
  const items: AlignableItem[] = [{ id: 'single', rect }];
  const ref: Rect = { x: 0, y: 0, width: floorW, height: floorH };
  return alignRects(items, mode, ref).get('single') ?? { dx: 0, dy: 0 };
}

export function applyDelta(rect: Rect, delta: RectDelta): Rect {
  return { ...rect, x: rect.x + delta.dx, y: rect.y + delta.dy };
}
