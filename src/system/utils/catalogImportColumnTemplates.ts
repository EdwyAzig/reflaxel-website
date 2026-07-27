export interface CatalogColumnMapping {
  supplierCode: string;
  name: string;
  listPrice: string;
  collection?: string;
  unit?: string;
  ean?: string;
}

export interface CatalogImportTemplate {
  id: string;
  supplierId: string;
  name: string;
  mapping: CatalogColumnMapping;
  headerRow: number;
  updatedAt: string;
}

const STORAGE_KEY = 'aldem-catalog-import-templates';

function loadAll(): CatalogImportTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(templates: CatalogImportTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function getTemplatesForSupplier(supplierId: string): CatalogImportTemplate[] {
  return loadAll().filter((t) => t.supplierId === supplierId);
}

export function saveTemplate(template: Omit<CatalogImportTemplate, 'id' | 'updatedAt'> & { id?: string }): CatalogImportTemplate {
  const all = loadAll();
  const now = new Date().toISOString();
  const entry: CatalogImportTemplate = {
    id: template.id || `tpl-${Date.now()}`,
    supplierId: template.supplierId,
    name: template.name,
    mapping: template.mapping,
    headerRow: template.headerRow ?? 0,
    updatedAt: now,
  };
  const idx = all.findIndex((t) => t.id === entry.id);
  if (idx >= 0) all[idx] = entry;
  else all.push(entry);
  saveAll(all);
  return entry;
}

export function deleteTemplate(id: string) {
  saveAll(loadAll().filter((t) => t.id !== id));
}

/** Map spreadsheet rows using saved column letters (A, B, C...) or header names. */
export function applyColumnMapping(
  sheetRows: Record<string, unknown>[],
  mapping: CatalogColumnMapping,
): Array<{
  supplierCode: string;
  name: string;
  listPrice: number | null;
  collection?: string;
  unit?: string;
  ean?: string | null;
}> {
  const colKeys = sheetRows.length ? Object.keys(sheetRows[0]) : [];
  const resolve = (field: string | undefined): string | undefined => {
    if (!field) return undefined;
    if (colKeys.includes(field)) return field;
    const lower = field.toLowerCase();
    return colKeys.find((k) => k.toLowerCase() === lower);
  };

  const codeKey = resolve(mapping.supplierCode);
  const nameKey = resolve(mapping.name);
  const priceKey = resolve(mapping.listPrice);
  const collKey = resolve(mapping.collection);
  const unitKey = resolve(mapping.unit);
  const eanKey = resolve(mapping.ean);

  if (!codeKey || !nameKey) return [];

  return sheetRows
    .map((row) => {
      const supplierCode = String(row[codeKey] ?? '').trim();
      const name = String(row[nameKey] ?? '').trim();
      if (!supplierCode || !name) return null;
      const rawPrice = row[priceKey!];
      const listPrice =
        rawPrice != null && String(rawPrice).trim() !== ''
          ? Number(String(rawPrice).replace(',', '.'))
          : null;
      return {
        supplierCode,
        name,
        listPrice: listPrice != null && Number.isFinite(listPrice) ? listPrice : null,
        collection: collKey ? String(row[collKey] ?? '').trim() || undefined : undefined,
        unit: unitKey ? String(row[unitKey] ?? 'pz').trim() || 'pz' : 'pz',
        ean: eanKey ? String(row[eanKey] ?? '').replace(/\D/g, '') || null : null,
      };
    })
    .filter(Boolean) as Array<{
    supplierCode: string;
    name: string;
    listPrice: number | null;
    collection?: string;
    unit?: string;
    ean?: string | null;
  }>;
}

export function guessMappingFromHeaders(headers: string[]): CatalogColumnMapping {
  const find = (...candidates: string[]) =>
    headers.find((h) => candidates.some((c) => h.toLowerCase().includes(c.toLowerCase()))) || '';

  return {
    supplierCode: find('codice', 'code', 'articolo', 'sku', 'ref'),
    name: find('descrizione', 'description', 'nome', 'name'),
    listPrice: find('prezzo', 'price', 'listino', 'netto', 'lordo'),
    collection: find('collezione', 'collection', 'famiglia', 'categoria'),
    unit: find('unità', 'unita', 'unit', 'um'),
    ean: find('ean', 'barcode', 'gtin'),
  };
}
