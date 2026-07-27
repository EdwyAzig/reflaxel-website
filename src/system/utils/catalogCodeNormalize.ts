/**
 * Normalizza codici articolo fornitore per confronto dedup (import catalogo).
 * Es. "WS-12.3" e "ws 123" → stesso codice normalizzato.
 */
export function normalizeSupplierCode(code: string | null | undefined): string {
  if (code == null) return '';
  return String(code)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[.\-_/\\]/g, '');
}

export function codesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const na = normalizeSupplierCode(a);
  const nb = normalizeSupplierCode(b);
  return na.length > 0 && na === nb;
}
