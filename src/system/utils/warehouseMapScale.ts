/** 1 unità mappa = 1 cm → 100 unità per metro (default senza calibrazione) */
export const DEFAULT_UNITS_PER_METER = 100;

export function unitsPerMeter(metersPerUnit?: number | null): number {
  if (metersPerUnit != null && metersPerUnit > 0) return 1 / metersPerUnit;
  return DEFAULT_UNITS_PER_METER;
}

export function metersToUnits(meters: number, metersPerUnit?: number | null): number {
  return Math.max(8, Math.round(meters * unitsPerMeter(metersPerUnit)));
}

export function unitsToMeters(units: number, metersPerUnit?: number | null): number {
  const ppm = unitsPerMeter(metersPerUnit);
  return Math.round((units / ppm) * 100) / 100;
}

export function formatMeters(m: number): string {
  if (m >= 10) return `${m.toFixed(0)} m`;
  if (m >= 1) return `${m.toFixed(1)} m`;
  return `${Math.round(m * 100)} cm`;
}

/** Italian locale ruler labels — e.g. 3,5 m */
export function formatMetersIt(m: number): string {
  if (m >= 10) return `${m.toFixed(0).replace('.', ',')} m`;
  if (m >= 1) return `${m.toFixed(1).replace('.', ',')} m`;
  return `${Math.round(m * 100)} cm`;
}

/** Pick a readable ruler step (meters) for the current zoom level. */
export function rulerStepMeters(zoom: number, metersPerUnit?: number | null, targetPx = 72): number {
  const ppm = unitsPerMeter(metersPerUnit);
  const pxPerMeter = zoom * ppm;
  if (pxPerMeter <= 0) return 1;
  const raw = targetPx / pxPerMeter;
  const steps = [0.5, 1, 2, 5, 10, 20, 50, 100];
  return steps.find((s) => s >= raw) ?? steps[steps.length - 1];
}

export function formatDimensions(widthM: number, depthM: number, heightM?: number): string {
  const base = `${formatMeters(widthM)} × ${formatMeters(depthM)}`;
  return heightM ? `${base} × ${formatMeters(heightM)} h` : base;
}
