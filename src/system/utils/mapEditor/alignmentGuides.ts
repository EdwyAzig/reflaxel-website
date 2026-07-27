import type { AlignmentGuide } from '@cms/types/mapEditor';
import type { Point, Rect } from './types';

const GUIDE_THRESHOLD = 8;

export interface AlignmentSnapResult {
  rect: Rect;
  guides: AlignmentGuide[];
}

function rectEdges(rect: Rect) {
  return {
    left: rect.x,
    right: rect.x + rect.width,
    top: rect.y,
    bottom: rect.y + rect.height,
    centerX: rect.x + rect.width / 2,
    centerY: rect.y + rect.height / 2,
  };
}

export function applyAlignmentSnap(
  moving: Rect,
  others: Rect[],
  threshold = GUIDE_THRESHOLD,
): AlignmentSnapResult {
  const guides: AlignmentGuide[] = [];
  let { x, y, width, height } = moving;
  const edges = rectEdges({ x, y, width, height });

  for (const other of others) {
    const o = rectEdges(other);

    const xCandidates = [
      { delta: o.left - edges.left, guide: o.left, edge: 'left' as const },
      { delta: o.right - edges.right, guide: o.right, edge: 'right' as const },
      { delta: o.centerX - edges.centerX, guide: o.centerX, edge: 'centerX' as const },
      { delta: o.left - edges.right, guide: o.left, edge: 'right' as const },
      { delta: o.right - edges.left, guide: o.right, edge: 'left' as const },
    ];

    for (const c of xCandidates) {
      if (Math.abs(c.delta) <= threshold) {
        x += c.delta;
        guides.push({
          orientation: 'vertical',
          position: c.guide,
          from: Math.min(y, other.y) - 20,
          to: Math.max(y + height, other.y + other.height) + 20,
        });
        break;
      }
    }

    const yCandidates = [
      { delta: o.top - edges.top, guide: o.top },
      { delta: o.bottom - edges.bottom, guide: o.bottom },
      { delta: o.centerY - edges.centerY, guide: o.centerY },
      { delta: o.top - edges.bottom, guide: o.top },
      { delta: o.bottom - edges.top, guide: o.bottom },
    ];

    const refreshed = rectEdges({ x, y, width, height });
    for (const c of yCandidates) {
      const delta = c.guide - (c.guide === o.top && Math.abs(o.top - refreshed.bottom) < threshold
        ? refreshed.bottom
        : c.guide === o.bottom && Math.abs(o.bottom - refreshed.top) < threshold
          ? refreshed.top
          : c.guide === o.centerY
            ? refreshed.centerY
            : c.guide === o.top
              ? refreshed.top
              : refreshed.bottom);
      if (Math.abs(delta) <= threshold) {
        y += delta;
        guides.push({
          orientation: 'horizontal',
          position: c.guide,
          from: Math.min(x, other.x) - 20,
          to: Math.max(x + width, other.x + other.width) + 20,
        });
        break;
      }
    }
  }

  return { rect: { x, y, width, height }, guides };
}

export function collectSnapTargets(
  zones: Array<{ x: number; y: number; width: number; height: number; id: string }>,
  locations: Array<{ x?: number | null; y?: number | null; width?: number | null; height?: number | null; id: string }>,
  excludeId?: string,
): Rect[] {
  const rects: Rect[] = [];
  for (const z of zones) {
    if (z.id === excludeId) continue;
    rects.push({ x: z.x, y: z.y, width: z.width, height: z.height });
  }
  for (const l of locations) {
    if (l.id === excludeId || l.x == null || l.y == null || l.width == null || l.height == null) continue;
    rects.push({ x: l.x, y: l.y, width: l.width, height: l.height });
  }
  return rects;
}

export function snapPointToTargets(point: Point, targets: Rect[], grid: number, threshold = GUIDE_THRESHOLD): Point {
  let { x, y } = point;
  for (const t of targets) {
    const xs = [t.x, t.x + t.width, t.x + t.width / 2];
    const ys = [t.y, t.y + t.height, t.y + t.height / 2];
    for (const tx of xs) {
      if (Math.abs(x - tx) <= threshold) x = tx;
    }
    for (const ty of ys) {
      if (Math.abs(y - ty) <= threshold) y = ty;
    }
  }
  return { x: Math.round(x / grid) * grid, y: Math.round(y / grid) * grid };
}
