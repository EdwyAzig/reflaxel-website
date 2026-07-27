import type { Client, Order, Pallet, Product, Shipment } from '@cms/types';

const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  DRAFT: 'bozza preventivo',
  PENDING: 'in attesa',
  CONFIRMED: 'confermato',
  READY: 'pronto',
  SCHEDULED: 'programmato',
  DELIVERED: 'consegnato',
  CLOSED: 'chiuso',
  CANCELLED: 'annullato',
};

export interface CatalogProductSearchable {
  name?: string | null;
  supplierCode?: string | null;
  description?: string | null;
  collection?: string | null;
  color?: string | null;
  format?: string | null;
  supplier?: { name?: string | null } | null;
  collectionRef?: { name?: string | null } | null;
}

export function normalizeSearchQuery(raw: string): string {
  return raw.trim().toLowerCase();
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function collectHaystack(fields: Iterable<string | null | undefined>): string {
  return [...fields].filter(Boolean).join(' ').toLowerCase();
}

function collectDigitHaystack(fields: Iterable<string | null | undefined>): string {
  return [...fields].filter(Boolean).map((f) => digitsOnly(String(f))).join('');
}

export function matchesEntitySearch(
  fields: Iterable<string | null | undefined>,
  query: string,
): boolean {
  const q = normalizeSearchQuery(query);
  if (!q) return true;

  const terms = q.split(/\s+/).filter(Boolean);
  const hay = collectHaystack(fields);
  const digitHay = collectDigitHaystack(fields);

  return terms.every((term) => {
    if (hay.includes(term)) return true;
    const termDigits = digitsOnly(term);
    if (termDigits.length >= 3 && digitHay.includes(termDigits)) return true;
    return false;
  });
}

export function getClientSearchFields(client: Client): string[] {
  return [
    client.name,
    client.surname,
    client.email,
    client.phone,
    client.taxId,
    client.vatNumber,
    client.address,
    client.city,
    client.zip,
    client.province,
    client.birthPlace,
    client.type === 'COMPANY' ? 'azienda' : 'privato',
  ];
}

export function getOrderSearchFields(order: Order): string[] {
  const statusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;
  const fields: string[] = [
    order.orderNumber,
    order.date,
    order.status,
    statusLabel,
    order.clientName,
    order.clientAddress,
    order.clientCity,
    order.clientZip,
    order.clientProvince,
    order.clientTaxId,
    order.clientPhone,
    order.clientEmail,
    order.delivery?.address,
    order.delivery?.city,
    order.delivery?.zip,
    order.delivery?.province,
    order.delivery?.notes,
    order.delivery?.method === 'DELIVERY' ? 'consegna' : 'ritiro',
    order.payment?.notes,
  ];

  for (const item of order.items ?? []) {
    fields.push(item.productCode, item.description, item.format);
  }

  return fields;
}

export function getProductSearchFields(product: Product): string[] {
  return [
    product.code,
    product.description,
    product.format,
    product.category,
    product.supplier,
    product.tone,
    product.caliber,
    product.location,
  ];
}

export function getPalletSearchFields(pallet: Pallet, product?: Product | null): string[] {
  return [
    pallet.code,
    pallet.location,
    pallet.note,
    pallet.tone,
    pallet.caliber,
    product?.code,
    product?.description,
    product?.format,
    product?.supplier,
    pallet.shipment?.documentNumber,
    pallet.shipment?.supplier,
    pallet.shipment?.date,
  ];
}

export function getShipmentSearchFields(shipment: Shipment): string[] {
  const fields: string[] = [
    shipment.documentNumber,
    shipment.supplier,
    shipment.date,
    shipment.status,
  ];

  for (const item of shipment.items ?? []) {
    fields.push(item.productCode, item.description, item.format, item.category);
  }

  return fields;
}

export function getCatalogProductSearchFields(product: CatalogProductSearchable): string[] {
  return [
    product.name,
    product.supplierCode,
    product.description,
    product.collection,
    product.collectionRef?.name,
    product.color,
    product.format,
    product.supplier?.name,
  ];
}

export function matchesClientSearch(client: Client, query: string): boolean {
  return matchesEntitySearch(getClientSearchFields(client), query);
}

export function matchesOrderSearch(order: Order, query: string): boolean {
  return matchesEntitySearch(getOrderSearchFields(order), query);
}

export function matchesProductSearch(product: Product, query: string): boolean {
  return matchesEntitySearch(getProductSearchFields(product), query);
}

export function matchesPalletSearch(
  pallet: Pallet,
  query: string,
  product?: Product | null,
): boolean {
  return matchesEntitySearch(getPalletSearchFields(pallet, product), query);
}

export function matchesShipmentSearch(shipment: Shipment, query: string): boolean {
  return matchesEntitySearch(getShipmentSearchFields(shipment), query);
}

export function matchesCatalogProductSearch(
  product: CatalogProductSearchable,
  query: string,
): boolean {
  return matchesEntitySearch(getCatalogProductSearchFields(product), query);
}

/** Sottotitolo utile per risultati cliente in ricerca globale. */
export function clientSearchSubtitle(client: Client): string {
  const parts = [client.city, client.province].filter(Boolean);
  if (parts.length > 0) return parts.join(' · ');
  return client.email || client.phone || 'Cliente';
}

/** Sottotitolo utile per risultati ordine in ricerca globale. */
export function orderSearchSubtitle(order: Order): string {
  const location = order.clientCity || order.delivery?.city;
  const base = `${order.clientName} — ${ORDER_STATUS_LABELS[order.status] ?? order.status}`;
  return location ? `${base} · ${location}` : base;
}
