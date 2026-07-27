import type { MapLocation } from '@cms/types/warehouseMap';

/** Legacy: PREFIX-R1C2-L1B1 */
const LEGACY_RACK_RE = /^(.+?)-R(\d+)C(\d+)(?:-L(\d+)B(\d+))?$/i;
/** Professional: PREFIX-01, PREFIX-02, A-2x1-03 */
const SEQUENTIAL_RACK_RE = /^(.+)-(\d+)$/;

export interface RackSlotSpec {
  code: string;
  mapLabel: string;
  row: number;
  col: number;
  level: number;
  bin: number;
  x: number;
  y: number;
  width: number;
  height: number;
  aisle: string;
  rack: string;
  slot: string;
}

export interface RackBuildParams {
  prefix: string;
  rows: number;
  cols: number;
  levels: number;
  binsPerLevel: number;
  startX: number;
  startY: number;
  slotWidth: number;
  slotHeight: number;
  gap: number;
}

export function padSlotIndex(index: number): string {
  const n = Math.max(1, index);
  return n < 100 ? String(n).padStart(2, '0') : String(n);
}

export function formatRackSlotCode(prefix: string, slotIndex: number): string {
  const clean = prefix.trim().toUpperCase();
  return `${clean}-${padSlotIndex(slotIndex)}`;
}

export function formatRackDisplayLabel(code: string, mapLabel?: string | null): string {
  if (mapLabel?.trim()) return mapLabel.trim();
  const parsed = parseRackCode(code);
  if (parsed.format === 'sequential' && parsed.slotIndex != null) {
    return padSlotIndex(parsed.slotIndex);
  }
  if (parsed.format === 'legacy' && parsed.row != null && parsed.col != null) {
    return `R${parsed.row}C${parsed.col}`;
  }
  return code.length > 10 ? code.slice(0, 10) : code;
}

export function parseRackCode(code: string): {
  prefix: string | null;
  slotIndex: number | null;
  row: number | null;
  col: number | null;
  level: number | null;
  bin: number | null;
  format: 'sequential' | 'legacy' | null;
} {
  const legacy = code.match(LEGACY_RACK_RE);
  if (legacy) {
    return {
      prefix: legacy[1].toUpperCase(),
      slotIndex: null,
      row: Number(legacy[2]),
      col: Number(legacy[3]),
      level: legacy[4] ? Number(legacy[4]) : 1,
      bin: legacy[5] ? Number(legacy[5]) : 1,
      format: 'legacy',
    };
  }
  const seq = code.match(SEQUENTIAL_RACK_RE);
  if (seq) {
    return {
      prefix: seq[1].toUpperCase(),
      slotIndex: Number(seq[2]),
      row: null,
      col: null,
      level: null,
      bin: null,
      format: 'sequential',
    };
  }
  return {
    prefix: null,
    slotIndex: null,
    row: null,
    col: null,
    level: null,
    bin: null,
    format: null,
  };
}

export function extractRackPrefix(code: string): string | null {
  return parseRackCode(code).prefix;
}

export function buildRackSlotSpecs(params: RackBuildParams): RackSlotSpec[] {
  const {
    prefix,
    rows,
    cols,
    levels,
    binsPerLevel,
    startX,
    startY,
    slotWidth,
    slotHeight,
    gap,
  } = params;
  const clean = prefix.trim().toUpperCase();
  const specs: RackSlotSpec[] = [];
  let slotIndex = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let lv = 1; lv <= levels; lv++) {
        for (let b = 1; b <= binsPerLevel; b++) {
          slotIndex += 1;
          const padded = padSlotIndex(slotIndex);
          const code = `${clean}-${padded}`;
          specs.push({
            code,
            mapLabel: padded,
            row: r + 1,
            col: c + 1,
            level: lv,
            bin: b,
            x: startX + c * (slotWidth + gap),
            y: startY + r * (slotHeight + gap),
            width: slotWidth,
            height: slotHeight,
            aisle: clean,
            rack: String(r + 1),
            slot: padded,
          });
        }
      }
    }
  }
  return specs;
}

export function suggestNextRackPrefix(existingCodes: string[]): string {
  const used = new Set<string>();
  for (const code of existingCodes) {
    const p = extractRackPrefix(code);
    if (p) used.add(p);
  }
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    if (!used.has(letter)) return letter;
  }
  let n = 1;
  while (used.has(`R${n}`)) n += 1;
  return `R${n}`;
}

export function isSlotOccupied(loc: Pick<MapLocation, 'occupancy'> | null | undefined): boolean {
  if (!loc?.occupancy) return false;
  if ((loc.occupancy.palletCount ?? 0) > 0) return true;
  return loc.occupancy.level !== 'empty';
}

export function clusterAxisPositions(values: number[], tolerance: number): number[] {
  if (values.length === 0) return [];
  const sorted = [...values].sort((a, b) => a - b);
  const clusters: number[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - clusters[clusters.length - 1] > tolerance) {
      clusters.push(sorted[i]);
    }
  }
  return clusters;
}

export function inferRackGrid(slots: MapLocation[]): { rows: number; cols: number; levels: number } {
  if (slots.length === 0) return { rows: 0, cols: 0, levels: 1 };

  let maxLevel = 1;
  for (const s of slots) {
    const p = parseRackCode(s.code);
    if (p.format === 'legacy' && p.level) maxLevel = Math.max(maxLevel, p.level);
  }

  const sampleW = slots.find((s) => s.width)?.width ?? 72;
  const sampleH = slots.find((s) => s.height)?.height ?? 44;
  const colXs = clusterAxisPositions(slots.map((s) => s.x ?? 0), sampleW * 0.35);
  const rowYs = clusterAxisPositions(slots.map((s) => s.y ?? 0), sampleH * 0.35);

  return {
    rows: Math.max(1, rowYs.length),
    cols: Math.max(1, colXs.length),
    levels: maxLevel,
  };
}
