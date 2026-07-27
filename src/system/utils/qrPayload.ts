import type { QrEntityType, QrPayloadMode } from '@cms/types/qrStudio';

export function buildQrPayload(
  entityType: QrEntityType,
  idOrCode: string,
  mode: QrPayloadMode,
): string {
  const value = String(idOrCode || '').trim();
  if (!value) return '';

  let raw = value;
  switch (entityType) {
    case 'PALLET':
      raw = value.toUpperCase();
      if (/^\d+$/.test(raw)) raw = `PAL-${raw.padStart(3, '0')}`;
      break;
    case 'PRODUCT':
      raw = value.startsWith('PROD-') ? value : `PROD-${value}`;
      break;
    case 'CATALOG':
      raw = value.startsWith('CAT-') ? value : `CAT-${value}`;
      break;
    case 'COLLECTION':
      raw = value.startsWith('COLL-') ? value : `COLL-${value}`;
      break;
    case 'LOCATION':
      raw = value.startsWith('LOC:') ? value : `LOC:${value}`;
      break;
    case 'DDT':
      raw = value.startsWith('DDT:') ? value : `DDT:${value}`;
      break;
  }

  if (mode === 'scanUrl' && entityType !== 'LOCATION' && entityType !== 'DDT') {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}?scan=${encodeURIComponent(raw)}`;
  }

  return raw;
}

/** Estrae UUID prodotto catalogo da scan CAT-{id} */
export function parseCatalogScanId(scan: string): string | null {
  const trimmed = String(scan || '').trim();
  if (!trimmed) return null;
  const fromUrl = trimmed.match(/[?&]scan=(CAT-[^&#]+)/i);
  const code = fromUrl ? fromUrl[1] : trimmed;
  if (code.toUpperCase().startsWith('CAT-')) return code.slice(4) || null;
  return null;
}
