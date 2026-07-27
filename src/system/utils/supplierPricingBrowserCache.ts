import { get, set } from 'idb-keyval';
import type { CatalogProduct } from '@cms/types/catalog';
import type {
  SupplierPricingBreakdown,
  SupplierPricingSummaryRow,
  VaultCatalogIngestDocument,
} from '@cms/types/supplierPricing';

const PREFIX = 'sp:';

/** Allineato a server/src/vaultCatalogIngest.js — bump quando cambia il parser prezzi. */
export const VAULT_PRICE_CACHE_VERSION = 3;

/** Listino catalogo: 24h. Liste documenti: 6h. Dettaglio singolo doc: senza scadenza. */
export const SP_CACHE_TTL = {
  catalog: 24 * 60 * 60 * 1000,
  vaultList: 6 * 60 * 60 * 1000,
  docSummary: 6 * 60 * 60 * 1000,
  vaultDoc: Number.POSITIVE_INFINITY,
  breakdown: 12 * 60 * 60 * 1000,
} as const;

type Timed<T> = { savedAt: number; data: T };

function fullKey(key: string) {
  return `${PREFIX}${key}`;
}

export async function spCacheRead<T>(key: string, ttlMs: number): Promise<T | null> {
  try {
    const entry = await get<Timed<T>>(fullKey(key));
    if (!entry?.data) return null;
    if (Number.isFinite(ttlMs) && Date.now() - entry.savedAt > ttlMs) return null;
    return entry.data;
  } catch {
    return null;
  }
}

export async function spCacheWrite<T>(key: string, data: T): Promise<void> {
  try {
    await set(fullKey(key), { savedAt: Date.now(), data } satisfies Timed<T>);
  } catch {
    /* quota / private mode */
  }
}

export const SP_CACHE_KEYS = {
  catalogProducts: 'catalog-products',
} as const;

export function vaultListCacheKey(
  source: string,
  search: string,
  supplierIds: string[],
): string {
  return `vault-list:v${VAULT_PRICE_CACHE_VERSION}:${source}:${search.trim().toLowerCase()}:${[...supplierIds].sort().join(',')}`;
}

export function vaultDocCacheKey(source: string, id: string): string {
  return `vault-doc:${source}:${id}`;
}

export function docSummaryCacheKey(
  docType: string,
  search: string,
  supplierId: string | null,
): string {
  return `doc-summary:${docType}:${search.trim().toLowerCase()}:${supplierId || 'all'}`;
}

export function breakdownCacheKey(
  docType: string,
  id: string,
): string {
  return `breakdown:${docType}:${id}`;
}

export async function readCatalogProductsCache(): Promise<CatalogProduct[] | null> {
  return spCacheRead<CatalogProduct[]>(SP_CACHE_KEYS.catalogProducts, SP_CACHE_TTL.catalog);
}

export async function writeCatalogProductsCache(products: CatalogProduct[]): Promise<void> {
  await spCacheWrite(SP_CACHE_KEYS.catalogProducts, products);
}

export async function readVaultListCache(key: string): Promise<{
  documents: VaultCatalogIngestDocument[];
  summary: {
    total: number;
    ready: number;
    possibleDuplicates: number;
    needsSupplier: number;
    vaultTotal: number;
  };
} | null> {
  return spCacheRead(key, SP_CACHE_TTL.vaultList);
}

export async function writeVaultListCache(
  key: string,
  payload: {
    documents: VaultCatalogIngestDocument[];
    summary: {
      total: number;
      ready: number;
      possibleDuplicates: number;
      needsSupplier: number;
      vaultTotal: number;
    };
  },
): Promise<void> {
  await spCacheWrite(key, payload);
}

export async function cacheVaultDocument(doc: VaultCatalogIngestDocument): Promise<void> {
  if (!doc.id || !doc.source) return;
  await spCacheWrite(vaultDocCacheKey(doc.source, doc.id), {
    ...doc,
    priceCacheVersion: doc.priceCacheVersion ?? VAULT_PRICE_CACHE_VERSION,
  });
}

export async function readCachedVaultDocument(
  source: string,
  id: string,
): Promise<VaultCatalogIngestDocument | null> {
  return spCacheRead<VaultCatalogIngestDocument>(
    vaultDocCacheKey(source, id),
    SP_CACHE_TTL.vaultDoc,
  );
}

/** Unisce prezzi già letti (cache locale) sulla lista leggera dal server. */
export async function mergeVaultDocsWithCachedPrices(
  docs: VaultCatalogIngestDocument[],
): Promise<VaultCatalogIngestDocument[]> {
  return Promise.all(
    docs.map(async (doc) => {
      const cached = await readCachedVaultDocument(doc.source, doc.id);
      if (!cached?.priceRows?.length) return doc;
      if ((cached.priceCacheVersion ?? 0) < VAULT_PRICE_CACHE_VERSION) return doc;
      if (
        doc.priceParsedAt &&
        cached.priceParsedAt &&
        doc.priceParsedAt > cached.priceParsedAt
      ) {
        return doc;
      }
      return {
        ...doc,
        priceRows: cached.priceRows,
        reviewRows: cached.reviewRows ?? doc.reviewRows,
        pricedCount: cached.pricedCount ?? doc.pricedCount,
        parseMethod: cached.parseMethod ?? doc.parseMethod,
        divideByQuantity: cached.divideByQuantity ?? doc.divideByQuantity,
        priceParsedAt: cached.priceParsedAt ?? doc.priceParsedAt,
        priceCacheVersion: cached.priceCacheVersion ?? VAULT_PRICE_CACHE_VERSION,
        lineCount: cached.lineCount ?? doc.lineCount,
        newCount: cached.newCount ?? doc.newCount,
        updateCount: cached.updateCount ?? doc.updateCount,
        skipCount: cached.skipCount ?? doc.skipCount,
        noPriceCount: cached.noPriceCount ?? doc.noPriceCount,
        status:
          cached.status && cached.status !== 'no_lines' ? cached.status : doc.status,
        selected: cached.selected ?? doc.selected,
        error: cached.error ?? doc.error,
        usedAi: cached.usedAi ?? doc.usedAi,
      };
    }),
  );
}

export async function readDocSummaryCache(
  key: string,
): Promise<SupplierPricingSummaryRow[] | null> {
  return spCacheRead<SupplierPricingSummaryRow[]>(key, SP_CACHE_TTL.docSummary);
}

export async function writeDocSummaryCache(
  key: string,
  rows: SupplierPricingSummaryRow[],
): Promise<void> {
  await spCacheWrite(key, rows);
}

export async function readBreakdownCache(
  docType: string,
  id: string,
): Promise<SupplierPricingBreakdown | null> {
  return spCacheRead<SupplierPricingBreakdown>(
    breakdownCacheKey(docType, id),
    SP_CACHE_TTL.breakdown,
  );
}

export async function writeBreakdownCache(
  docType: string,
  id: string,
  breakdown: SupplierPricingBreakdown,
): Promise<void> {
  await spCacheWrite(breakdownCacheKey(docType, id), breakdown);
}
