/** Shared box ↔ sqm math used by orders and showroom calculator. */

export function normalizeM2PerBox(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(4));
}

export function boxesFromSqm(sqm: number, m2PerBox: number): number {
  const m2 = Number(m2PerBox);
  if (!sqm || sqm <= 0 || !m2 || m2 <= 0) return 0;
  return Math.ceil(sqm / m2);
}

export function sqmFromBoxes(boxes: number, m2PerBox: number): number {
  const m2 = Number(m2PerBox);
  if (!boxes || boxes <= 0 || !m2 || m2 <= 0) return 0;
  return Number((boxes * m2).toFixed(2));
}

export function billingSqmFromInput(
  inputMode: 'SQM' | 'BOXES',
  inputValue: number,
  m2PerBox: number,
): number {
  if (inputMode === 'SQM') {
    return inputValue > 0 ? Number(inputValue.toFixed(2)) : 0;
  }
  return sqmFromBoxes(Math.ceil(inputValue), m2PerBox);
}
