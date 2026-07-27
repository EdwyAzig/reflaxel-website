export function normalizeSupplierKey(name: string): string {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(s\.?r\.?l\.?|srl|s\.?p\.?a\.?|spa|s\.?n\.?c\.?|snc|s\.?a\.?s\.?|sas|ltd|gmbh)\b/gi, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function suppliersEquivalent(a: string, b: string): boolean {
  const ka = normalizeSupplierKey(a);
  const kb = normalizeSupplierKey(b);
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  if (ka.includes(kb) || kb.includes(ka)) return true;

  const ta = ka.split(/\s+/).filter((t) => t.length > 2);
  const tb = kb.split(/\s+/).filter((t) => t.length > 2);
  if (!ta.length || !tb.length) return false;

  const overlap = ta.filter((t) => tb.some((u) => u.includes(t) || t.includes(u)));
  const need = Math.min(2, Math.min(ta.length, tb.length));
  return overlap.length >= need;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface DetectedSupplier {
  supplier: string | null;
  remainingQuery: string;
}

export function detectSupplierInQuery(
  query: string,
  knownSuppliers: string[],
): DetectedSupplier {
  const trimmed = query.trim();
  if (!trimmed || knownSuppliers.length === 0) {
    return { supplier: null, remainingQuery: query };
  }

  const sorted = [...knownSuppliers].sort((a, b) => b.length - a.length);

  for (const supplier of sorted) {
    if (suppliersEquivalent(trimmed, supplier)) {
      const remaining = removeSupplierFromQuery(trimmed, supplier);
      if (!remaining) {
        return { supplier, remainingQuery: '' };
      }
    }
  }

  const qLower = trimmed.toLowerCase();
  for (const supplier of sorted) {
    const supplierLower = supplier.toLowerCase();
    if (qLower.includes(supplierLower)) {
      const remaining = trimmed
        .replace(new RegExp(escapeRegex(supplier), 'i'), '')
        .replace(/\s+/g, ' ')
        .trim();
      return { supplier, remainingQuery: remaining };
    }
  }

  const terms = trimmed.split(/\s+/);
  for (const supplier of sorted) {
    for (let start = 0; start < terms.length; start += 1) {
      for (let end = start; end < terms.length; end += 1) {
        const phrase = terms.slice(start, end + 1).join(' ');
        if (!suppliersEquivalent(phrase, supplier)) continue;

        const before = terms.slice(0, start).join(' ');
        const after = terms.slice(end + 1).join(' ');
        const remaining = [before, after].filter(Boolean).join(' ').trim();
        return { supplier, remainingQuery: remaining };
      }
    }
  }

  return { supplier: null, remainingQuery: query };
}

export function removeSupplierFromQuery(query: string, supplier: string): string {
  const trimmed = query.trim();
  if (!trimmed || !supplier) return query;
  return trimmed
    .replace(new RegExp(escapeRegex(supplier), 'i'), '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSupplierFilter(
  productSupplier: string | null | undefined,
  filterSupplier: string,
): boolean {
  if (!filterSupplier) return true;
  if (!productSupplier) return false;
  return suppliersEquivalent(productSupplier, filterSupplier);
}
