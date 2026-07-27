import type { Point, Rect } from './types';

export function snapValue(value: number, grid: number): number {
  if (!grid || grid <= 1) return Math.round(value);
  return Math.round(value / grid) * grid;
}

export function snapPoint(point: Point, grid: number): Point {
  return { x: snapValue(point.x, grid), y: snapValue(point.y, grid) };
}

export function snapRect(rect: Rect, grid: number): Rect {
  return {
    x: snapValue(rect.x, grid),
    y: snapValue(rect.y, grid),
    width: Math.max(snapValue(rect.width, grid), grid),
    height: Math.max(snapValue(rect.height, grid), grid),
  };
}

export function snapAngleDegrees(dx: number, dy: number, snapDeg = 45): number {
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return Math.round(angle / snapDeg) * snapDeg;
}
