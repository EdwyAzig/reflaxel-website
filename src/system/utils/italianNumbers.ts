/** Interpreta importi italiani: 1.785,12 · 1785,12 · € 1 785,12 · 1785.12 */
function normalizeItalianNumberString(input: string): string | null {
  if (input == null) return null;
  let s = String(input)
    .trim()
    .replace(/€/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s/g, '');

  if (!s || s === '-' || s === ',' || s === '.') return null;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  if (hasComma && hasDot) {
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma > lastDot) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (hasDot) {
    const parts = s.split('.');
    if (parts.length > 2) {
      const last = parts[parts.length - 1];
      if (last.length === 2) {
        s = `${parts.slice(0, -1).join('')}.${last}`;
      } else {
        s = parts.join('');
      }
    } else if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3) {
      s = parts.join('');
    }
  }

  s = s.replace(/[^\d.-]/g, '');
  if (!s || s === '-' || s === '.' || s === '-.') return null;
  return s;
}

export function parseItalianDecimal(input: string, fractionDigits = 4): number | null {
  const s = normalizeItalianNumberString(input);
  if (s === null) return null;
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return null;
  const factor = 10 ** fractionDigits;
  return Math.round(n * factor) / factor;
}

export function formatItalianDecimal(value: number, fractionDigits = 4, emptyZero = true): string {
  if (!Number.isFinite(value)) return '';
  if (emptyZero && value === 0) return '';
  return new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function parseItalianAmount(input: string): number | null {
  const parsed = parseItalianDecimal(input, 2);
  return parsed;
}

export function formatItalianAmount(value: number, emptyZero = true): string {
  if (!Number.isFinite(value)) return '';
  if (emptyZero && value === 0) return '';
  return new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatItalianAmountCompact(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}
