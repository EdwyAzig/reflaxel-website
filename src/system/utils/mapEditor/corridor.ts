import type { Point } from './types';
import { snapValue } from './snapping';

export function translatePath(path: Point[], dx: number, dy: number): Point[] {
  return path.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

export function pathToSvgD(points: Point[]): string {
  if (points.length === 0) return '';
  const [first, ...rest] = points;
  return `M ${first.x} ${first.y} ${rest.map((p) => `L ${p.x} ${p.y}`).join(' ')}`;
}

/** Snap segment endpoint to 0/45/90° from previous point. */
export function snapPathPoint(prev: Point, next: Point, grid: number, angleSnap = true): Point {
  let x = snapValue(next.x, grid);
  let y = snapValue(next.y, grid);
  if (!angleSnap || !prev) return { x, y };

  const dx = x - prev.x;
  const dy = y - prev.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < grid) return { x: prev.x, y: prev.y };

  const angle = Math.atan2(dy, dx);
  const snapRad = (Math.PI / 4) * Math.round(angle / (Math.PI / 4));
  return {
    x: snapValue(prev.x + Math.cos(snapRad) * dist, grid),
    y: snapValue(prev.y + Math.sin(snapRad) * dist, grid),
  };
}

export function minCorridorPoints(): number {
  return 2;
}
