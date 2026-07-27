import type { Point, Rect } from './types';
import { rectCenter } from './coordinates';

export function rotatePoint(point: Point, center: Point, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/** Angle in degrees from center to point (0 = east, 90 = south in SVG coords). */
export function angleFromCenter(center: Point, point: Point): number {
  return (Math.atan2(point.y - center.y, point.x - center.x) * 180) / Math.PI;
}

export function snapAngle(angleDeg: number, step = 15): number {
  return Math.round(angleDeg / step) * step;
}

/** Rotation while dragging: applies pointer delta to the starting angle. */
export function rotationDuringDrag(
  startRotation: number,
  center: Point,
  startPointer: Point,
  currentPointer: Point,
  snapStep = 15,
): number {
  const startAngle = angleFromCenter(center, startPointer);
  const currentAngle = angleFromCenter(center, currentPointer);
  return snapAngle(startRotation + (currentAngle - startAngle), snapStep);
}

export function rotateHandlePosition(rect: Rect, distance = 28): Point {
  const c = rectCenter(rect);
  return { x: c.x, y: c.y - distance - rect.height / 2 };
}

export function svgTransformRotate(rect: Rect, rotationDeg?: number | null): string | undefined {
  if (rotationDeg == null || Math.abs(rotationDeg) < 0.001) return undefined;
  const c = rectCenter(rect);
  return `rotate(${rotationDeg} ${c.x} ${c.y})`;
}
