export interface ParsedTileFormat {
  widthCm: number;
  heightCm: number;
}

/** Parse formats like "60x60", "60×60", "600x600" (mm) → cm. */
export function parseFormat(format: string): ParsedTileFormat | null {
  const normalized = format.trim().replace(/×/gi, 'x').replace(/\s+/g, '');
  const match = normalized.match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i);
  if (!match) return null;

  let width = parseFloat(match[1]);
  let height = parseFloat(match[2]);
  if (!width || !height) return null;

  // Normalize mm-style dimensions (e.g. 600x600 → 60x60 cm)
  if (width >= 100 && height >= 100) {
    width /= 10;
    height /= 10;
  }

  return { widthCm: width, heightCm: height };
}

export function deriveSqmPerBox(format: string, piecesPerBox: number): number | null {
  const parsed = parseFormat(format);
  if (!parsed || !piecesPerBox || piecesPerBox <= 0) return null;
  const sqm = (parsed.widthCm * parsed.heightCm * piecesPerBox) / 10000;
  return sqm > 0 ? Number(sqm.toFixed(4)) : null;
}

export function formatTileLabel(format: string): string {
  const parsed = parseFormat(format);
  if (!parsed) return format;
  const w = Number.isInteger(parsed.widthCm) ? parsed.widthCm : parsed.widthCm.toFixed(1);
  const h = Number.isInteger(parsed.heightCm) ? parsed.heightCm : parsed.heightCm.toFixed(1);
  return `${w}×${h}`;
}
