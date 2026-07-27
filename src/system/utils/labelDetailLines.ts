import type { PalletLabelData } from '@cms/types';

function truncate(text: string, max: number) {
  const t = String(text || '').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

export function collectDetailLines(label: PalletLabelData): string[] {
  const details: string[] = [];
  if (label.productCode) details.push(`Cod: ${truncate(label.productCode, 18)}`);
  if (label.format) details.push(`Fmt: ${truncate(label.format, 16)}`);
  if (label.supplier) details.push(`Forn: ${truncate(label.supplier, 16)}`);
  if (label.quantity) details.push(truncate(label.quantity, 22));
  if (label.location && label.location !== '—') details.push(`Pos: ${truncate(label.location, 14)}`);
  if (label.ddt) details.push(`DDT: ${truncate(label.ddt, 20)}`);
  if (label.toneCaliber) details.push(truncate(label.toneCaliber, 22));
  if (label.price) details.push(label.price);
  if (label.notes) details.push(truncate(label.notes, 30));
  return details;
}
