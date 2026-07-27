import { parseFormat, type ParsedTileFormat } from './tileFormat';

const FORMAT_PATTERN = /(\d{2,3}(?:\.\d+)?)\s*[xX×*]\s*(\d{2,3}(?:\.\d+)?)/;

export interface ExtractedFormat extends ParsedTileFormat {
  raw: string;
  start: number;
  end: number;
}

export function extractFormatFromQuery(query: string): ExtractedFormat | null {
  const match = query.match(FORMAT_PATTERN);
  if (!match || match.index == null) return null;

  const raw = match[0];
  const parsed = parseFormat(raw);
  if (!parsed) return null;

  return {
    ...parsed,
    raw,
    start: match.index,
    end: match.index + raw.length,
  };
}

export function stripFormatFromQuery(query: string): string {
  const extracted = extractFormatFromQuery(query);
  if (!extracted) return query;
  return `${query.slice(0, extracted.start)}${query.slice(extracted.end)}`
    .replace(/\s+/g, ' ')
    .trim();
}

function dimensionsWithinTolerance(
  a: ParsedTileFormat,
  b: ParsedTileFormat,
  toleranceCm: number,
): boolean {
  const check = (w1: number, h1: number, w2: number, h2: number) =>
    Math.abs(w1 - w2) <= toleranceCm && Math.abs(h1 - h2) <= toleranceCm;

  return (
    check(a.widthCm, a.heightCm, b.widthCm, b.heightCm) ||
    check(a.widthCm, a.heightCm, b.heightCm, b.widthCm)
  );
}

export function formatsAreSimilar(
  formatA: string,
  formatB: string,
  toleranceCm = 1,
): boolean {
  const a = parseFormat(formatA);
  const b = parseFormat(formatB);
  if (!a || !b) return false;
  return dimensionsWithinTolerance(a, b, toleranceCm);
}

export function formatsAreExact(formatA: string, formatB: string): boolean {
  const a = parseFormat(formatA);
  const b = parseFormat(formatB);
  if (!a || !b) return false;
  return (
    (a.widthCm === b.widthCm && a.heightCm === b.heightCm) ||
    (a.widthCm === b.heightCm && a.heightCm === b.widthCm)
  );
}

export function formatMatchesQuery(
  productFormat: string,
  queryFormat: string | ExtractedFormat,
  similar: boolean,
  toleranceCm = 1,
): boolean {
  const qStr = typeof queryFormat === 'string' ? queryFormat : queryFormat.raw;
  if (!productFormat?.trim() || !qStr?.trim()) return false;
  if (similar) {
    return formatsAreSimilar(productFormat, qStr, toleranceCm);
  }
  return formatsAreExact(productFormat, qStr);
}
