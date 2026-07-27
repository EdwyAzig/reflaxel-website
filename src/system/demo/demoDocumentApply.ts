import type {
  ParsedDocumentLine,
  Product,
  Shipment,
  ShipmentItem,
  StockMovement,
  SupplierInvoice,
  SupplierInvoicePayment,
  VaultDocument,
} from '../types';
import type { DemoState } from './demoDataset';
import type { SupplierDocLine, SupplierElectronicDocument } from './supplierDocuments/types';
import { listAllCatalogItems } from './supplierDocuments/catalog';
import { DEMO_EMAIL_ATTACHMENTS } from './buildDemoSeed';
import {
  setDemoVaultOverride,
} from './demoVaultDocuments';

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeDdtNumber(raw: string): string {
  const trimmed = raw.trim();
  if (/^ddt\s/i.test(trimmed)) return trimmed;
  return `DDT ${trimmed}`;
}

function docNumbersMatch(a: string, b: string): boolean {
  const na = a.replace(/^ddt\s*/i, '').replace(/\s+/g, '').toLowerCase();
  const nb = b.replace(/^ddt\s*/i, '').replace(/\s+/g, '').toLowerCase();
  return na === nb;
}

function findCatalogItem(productCode?: string) {
  if (!productCode) return undefined;
  return listAllCatalogItems().find((c) => c.code === productCode);
}

function resolveProduct(state: DemoState, line: ParsedDocumentLine): Product | undefined {
  const catalog = findCatalogItem(line.productCode || line.code);
  if (catalog?.inventoryProductId) {
    return state.products.find((p) => p.id === catalog.inventoryProductId);
  }
  const code = line.productCode || line.code;
  if (code) {
    const byCode = state.products.find((p) => p.code === code);
    if (byCode) return byCode;
  }
  const desc = (line.description || '').toLowerCase();
  if (desc) {
    return state.products.find((p) => p.description.toLowerCase().includes(desc.slice(0, 12)));
  }
  return undefined;
}

function supplierLineForParsed(
  supplierDoc: SupplierElectronicDocument,
  line: ParsedDocumentLine,
): SupplierDocLine | undefined {
  const code = line.productCode || line.code;
  return supplierDoc.lines.find((l) => l.productCode === code || l.description === line.description);
}

function parsedLineToShipmentItem(
  line: ParsedDocumentLine,
  product: Product | undefined,
  supplierLine?: SupplierDocLine,
): ShipmentItem {
  const isSqm = line.unitType === 'SQM';
  const unitPrice = supplierLine?.unitPrice ?? product?.priceNet ?? 0;
  const qty = isSqm ? Number(line.totalSqm) || 0 : Number(line.pieces) || 0;
  const boxes = isSqm ? Number(line.boxes) || 0 : Number(line.pieces) || 0;

  return {
    productCode: product?.code ?? line.productCode ?? line.code ?? 'N/D',
    description: line.description ?? product?.description ?? '',
    format: line.format ?? product?.format ?? '—',
    category: line.category ?? product?.category,
    unitType: isSqm ? 'SQM' : 'PIECES',
    quantityBoxes: boxes,
    quantitySqm: isSqm ? qty : qty,
    quantityPieces: isSqm ? undefined : qty,
    m2PerBox: product?.m2PerBox,
    unitNetPrice: unitPrice,
    lineTotalNet: round2(unitPrice * qty * (1 - (supplierLine?.discountPct ?? 0) / 100)),
  };
}

function shipmentTotals(items: ShipmentItem[]) {
  let totalBoxes = 0;
  let totalSqm = 0;
  for (const item of items) {
    if (item.unitType === 'PIECES') {
      totalBoxes += Number(item.quantityPieces ?? item.quantityBoxes ?? 0);
      totalSqm += Number(item.quantityPieces ?? item.quantitySqm ?? 0);
    } else {
      totalBoxes += Number(item.quantityBoxes ?? 0);
      totalSqm += Number(item.quantitySqm ?? 0);
    }
  }
  return { totalBoxes, totalSqm: round2(totalSqm) };
}

function applyStockDelta(state: DemoState, productId: string, boxDelta: number, sqmDelta: number) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return;
  product.boxesInStock = round2(Math.max(0, product.boxesInStock + boxDelta));
  if (product.unitType === 'PIECE' || product.category === 'sanitari' || product.category === 'profili') {
    product.totalSqm = round2(Math.max(0, product.totalSqm + sqmDelta));
  } else {
    const m2 = product.m2PerBox || 1;
    product.totalSqm = round2(Math.max(0, product.boxesInStock * m2));
  }
  syncDemoCatalogProductStock(state, product);
}

function syncDemoCatalogProductStock(state: DemoState, product: Product) {
  for (const cat of state.catalogProducts) {
    if (cat.inventoryProductId !== product.id) continue;
    cat.inventoryProduct = {
      ...cat.inventoryProduct,
      id: product.id,
      code: product.code,
      description: product.description,
      boxesInStock: product.boxesInStock,
      totalSqm: product.totalSqm,
    };
  }
}

function findProductForShipmentItem(state: DemoState, item: ShipmentItem): Product | undefined {
  const code = item.productCode?.trim();
  if (code) {
    const exact = state.products.find((p) => p.code === code);
    if (exact) return exact;
    const catalog = findCatalogItem(code);
    if (catalog?.inventoryProductId) {
      return state.products.find((p) => p.id === catalog.inventoryProductId);
    }
    const lower = code.toLowerCase();
    const byCode = state.products.find((p) => p.code.toLowerCase() === lower);
    if (byCode) return byCode;
  }
  const desc = (item.description || '').toLowerCase();
  if (desc) {
    return state.products.find((p) => p.description.toLowerCase().includes(desc.slice(0, 12)));
  }
  return undefined;
}

function itemStockDeltas(item: ShipmentItem, product?: Product): { boxDelta: number; sqmDelta: number } {
  const isPieces =
    item.unitType === 'PIECES' ||
    product?.unitType === 'PIECE' ||
    product?.category === 'sanitari' ||
    product?.category === 'profili';
  if (isPieces) {
    const pieces = Number(item.quantityPieces ?? item.quantityBoxes ?? 0);
    return { boxDelta: pieces, sqmDelta: pieces };
  }
  return {
    boxDelta: Number(item.quantityBoxes ?? 0),
    sqmDelta: Number(item.quantitySqm ?? 0),
  };
}

function rebuildShipmentPallets(state: DemoState, shipment: Shipment) {
  state.pallets = state.pallets.filter((p) => p.shipmentId !== shipment.id);

  for (const item of shipment.items) {
    const product = findProductForShipmentItem(state, item);
    if (!product) continue;
    if (item.productCode !== product.code) item.productCode = product.code;
    const { boxDelta, sqmDelta } = itemStockDeltas(item, product);
    if (boxDelta <= 0 && sqmDelta <= 0) continue;

    state.pallets.push({
      id: uid('pal'),
      code: `PLT-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90)}`,
      productId: product.id,
      quantityBoxes: boxDelta,
      quantitySqm: sqmDelta,
      shipmentId: shipment.id,
      location: 'RECEIVING',
      status: shipment.status === 'CONFIRMED' ? 'TO_LABEL' : 'TO_CHECK',
    });
  }
}

function reconcileConfirmedShipmentUpdate(
  state: DemoState,
  shipment: Shipment,
  previousItems: ShipmentItem[],
) {
  for (const item of previousItems) {
    const product = findProductForShipmentItem(state, item);
    if (!product) continue;
    const { boxDelta, sqmDelta } = itemStockDeltas(item, product);
    applyStockDelta(state, product.id, -boxDelta, -sqmDelta);
  }
  for (const item of shipment.items) {
    const product = findProductForShipmentItem(state, item);
    if (!product) continue;
    if (item.productCode !== product.code) item.productCode = product.code;
    const { boxDelta, sqmDelta } = itemStockDeltas(item, product);
    applyStockDelta(state, product.id, boxDelta, sqmDelta);

    const movement: StockMovement = {
      id: uid('sm'),
      type: 'SHIPMENT_IN',
      productId: product.id,
      qtyBoxesDelta: boxDelta,
      qtySqmDelta: sqmDelta,
      refShipmentId: shipment.id,
      createdAt: new Date().toISOString(),
      note: `Conferma ${shipment.documentNumber}`,
      shipment: { id: shipment.id, documentNumber: shipment.documentNumber, status: shipment.status },
    };
    state.stockMovements.unshift(movement);
  }
  rebuildShipmentPallets(state, shipment);
}

function applyStockForNewShipment(state: DemoState, shipment: Shipment) {
  for (const item of shipment.items) {
    const product = findProductForShipmentItem(state, item);
    if (!product) continue;
    if (item.productCode !== product.code) item.productCode = product.code;
    const { boxDelta, sqmDelta } = itemStockDeltas(item, product);
    applyStockDelta(state, product.id, boxDelta, sqmDelta);

    const movement: StockMovement = {
      id: uid('sm'),
      type: 'SHIPMENT_IN',
      productId: product.id,
      qtyBoxesDelta: boxDelta,
      qtySqmDelta: sqmDelta,
      refShipmentId: shipment.id,
      createdAt: new Date().toISOString(),
      note: `Carico ${shipment.documentNumber}`,
      shipment: { id: shipment.id, documentNumber: shipment.documentNumber, status: shipment.status },
    };
    state.stockMovements.unshift(movement);
  }
  rebuildShipmentPallets(state, shipment);
}

function linkedDdtNumber(doc: SupplierElectronicDocument): string | undefined {
  return doc.relatedDocuments?.find((r) => r.type === 'DDT')?.number;
}

/** Fattura con rif. DDT e righe merce → importa scadenze + carico provvisorio. */
export function resolveDemoApplyMode(
  supplierDoc: SupplierElectronicDocument,
  docType?: string | null,
): 'DDT' | 'FATTURA' | 'BOTH' {
  if (docType === 'FATTURA+DDT') return 'BOTH';
  if (supplierDoc.kind === 'DDT' || docType === 'DDT') return 'DDT';
  const ddtRef = linkedDdtNumber(supplierDoc);
  const hasMerchLines = supplierDoc.lines.some((l) => !l.isReference && l.description?.trim());
  if (supplierDoc.kind === 'FATTURA' && ddtRef && hasMerchLines) return 'BOTH';
  if (supplierDoc.kind === 'FATTURA' || docType === 'FATTURA') return 'FATTURA';
  return 'DDT';
}

function findProvisionalShipmentForImport(
  state: DemoState,
  opts: { shipmentId?: string; ddtNumber: string },
): Shipment | undefined {
  const isImportable = (s: Shipment) => s.status !== 'CONFIRMED' && s.status !== 'CANCELLED';

  if (opts.shipmentId) {
    const byId = state.shipments.find((s) => s.id === opts.shipmentId);
    if (byId && isImportable(byId)) return byId;
  }

  const normalized = normalizeDdtNumber(opts.ddtNumber);
  return state.shipments.find(
    (s) => isImportable(s) && docNumbersMatch(s.documentNumber, normalized),
  );
}

function resolveImportableShipmentId(state: DemoState, shipmentId?: string | null): string | undefined {
  if (!shipmentId) return undefined;
  const linked = state.shipments.find((s) => s.id === shipmentId);
  if (!linked || linked.status === 'CONFIRMED' || linked.status === 'CANCELLED') return undefined;
  return shipmentId;
}

export function applyDemoDdtImport(
  state: DemoState,
  supplierDoc: SupplierElectronicDocument,
  lines: ParsedDocumentLine[],
  opts: {
    ddtNumber: string;
    existingShipmentId?: string | null;
    purchaseRequestId?: string;
  },
): { shipmentId: string; created: boolean; shipment?: Shipment } {
  const ddtNumber = normalizeDdtNumber(opts.ddtNumber);
  const validLines = lines.filter((l) => l.description?.trim());
  const items = validLines.map((line) =>
    parsedLineToShipmentItem(line, resolveProduct(state, line), supplierLineForParsed(supplierDoc, line)),
  );
  const totals = shipmentTotals(items);
  const importableShipmentId = resolveImportableShipmentId(state, opts.existingShipmentId);

  let shipment = findProvisionalShipmentForImport(state, {
    shipmentId: importableShipmentId,
    ddtNumber,
  });

  let created = !shipment;

  if (!shipment) {
    shipment = {
      id: uid('ship'),
      date: supplierDoc.documentDate,
      documentNumber: ddtNumber,
      supplier: supplierDoc.supplier.name,
      purchaseRequestId: opts.purchaseRequestId ?? supplierDoc.linkedPurchaseRequestId,
      items,
      totalBoxes: totals.totalBoxes,
      totalSqm: totals.totalSqm,
      status: 'PROVISIONAL',
    };
    state.shipments.unshift(shipment);
    rebuildShipmentPallets(state, shipment);
  } else {
    shipment.items = items;
    shipment.totalBoxes = totals.totalBoxes;
    shipment.totalSqm = totals.totalSqm;
    shipment.documentNumber = ddtNumber;
    shipment.date = supplierDoc.documentDate;
    shipment.status = 'PROVISIONAL';
    rebuildShipmentPallets(state, shipment);
  }

  return { shipmentId: shipment.id, created, shipment };
}

/** Conferma un DDT provvisorio e aggiorna lo stock di magazzino. */
export function confirmDemoShipmentInStock(state: DemoState, shipmentId: string): Shipment | undefined {
  const shipment = state.shipments.find((s) => s.id === shipmentId);
  if (!shipment || shipment.status === 'CONFIRMED') return shipment;

  applyStockForNewShipment(state, shipment);
  shipment.status = 'CONFIRMED';
  rebuildShipmentPallets(state, shipment);
  return shipment;
}

/** Aggiorna righe di un DDT provvisorio senza toccare lo stock. */
export function updateDemoProvisionalShipment(
  state: DemoState,
  shipment: Shipment,
  previousItems: ShipmentItem[],
): Shipment {
  if (shipment.status === 'CONFIRMED') {
    reconcileConfirmedShipmentUpdate(state, shipment, previousItems);
    return shipment;
  }
  rebuildShipmentPallets(state, shipment);
  return shipment;
}

function invoiceNumberFromDoc(doc: SupplierElectronicDocument): string {
  const n = doc.documentNumber.trim();
  if (/^ft\s/i.test(n)) return n;
  return `FT ${n}`;
}

function buildInvoicePayments(
  supplierDoc: SupplierElectronicDocument,
  invoiceId: string,
  amount: number,
): SupplierInvoicePayment[] {
  const terms = supplierDoc.paymentTerms;
  if (terms?.length) {
    return terms.map((term, index) => ({
      id: uid('pay'),
      invoiceId,
      label: term.method || `Rata ${index + 1}`,
      dueDate: term.dueDate,
      amount: term.amount,
      isPaid: false,
      sortOrder: index,
    }));
  }
  return [{
    id: uid('pay'),
    invoiceId,
    label: 'Rata unica',
    dueDate: supplierDoc.documentDate,
    amount,
    isPaid: false,
    sortOrder: 0,
  }];
}

function recalcInvoicePaid(invoice: SupplierInvoice): SupplierInvoice {
  const payments = invoice.payments ?? [];
  const allPaid = payments.length > 0 && payments.every((p) => p.isPaid);
  const earliestDue = payments.reduce(
    (min, p) => (!min || p.dueDate < min ? p.dueDate : min),
    payments[0]?.dueDate ?? invoice.dueDate,
  );
  return {
    ...invoice,
    isPaid: allPaid,
    dueDate: earliestDue,
    amount: round2(payments.reduce((s, p) => s + p.amount, 0) || invoice.amount),
  };
}

export function applyDemoInvoiceImport(
  state: DemoState,
  supplierDoc: SupplierElectronicDocument,
  opts: { existingInvoiceId?: string | null; linkedShipmentId?: string },
): { invoiceId: string; created: boolean } {
  const supplier = state.suppliers.find((s) => s.id === supplierDoc.linkedSupplierId);
  const invoiceNumber = invoiceNumberFromDoc(supplierDoc);
  const amount = supplierDoc.totals?.taxable ?? supplierDoc.totals?.total ?? 0;

  let invoice = opts.existingInvoiceId
    ? state.supplierInvoices.find((i) => i.id === opts.existingInvoiceId)
    : state.supplierInvoices.find(
        (i) =>
          i.invoiceNumber.replace(/\s+/g, '').toLowerCase() === invoiceNumber.replace(/\s+/g, '').toLowerCase(),
      );

  const created = !invoice;
  if (!invoice) {
    const id = uid('inv');
    const payments = buildInvoicePayments(supplierDoc, id, amount);
    invoice = recalcInvoicePaid({
      id,
      supplierId: supplierDoc.linkedSupplierId ?? supplier?.id ?? '',
      supplier,
      invoiceNumber,
      amount,
      invoiceDate: supplierDoc.documentDate,
      dueDate: payments[0]?.dueDate ?? supplierDoc.documentDate,
      isPaid: false,
      notes: opts.linkedShipmentId ? `Collegata a carico ${opts.linkedShipmentId}` : undefined,
      payments,
    });
    state.supplierInvoices.unshift(invoice);
  } else {
    const payments = buildInvoicePayments(supplierDoc, invoice.id, amount);
    invoice = recalcInvoicePaid({
      ...invoice,
      amount,
      invoiceDate: supplierDoc.documentDate,
      supplier: supplier ?? invoice.supplier,
      payments,
    });
    const idx = state.supplierInvoices.findIndex((i) => i.id === invoice!.id);
    if (idx >= 0) state.supplierInvoices[idx] = invoice;
  }

  return { invoiceId: invoice.id, created };
}

function markEmailImported(
  state: DemoState,
  attachmentId: string,
  links?: { shipmentId?: string; invoiceId?: string },
) {
  setDemoVaultOverride(attachmentId, {
    documentStatus: 'IMPORTED',
    vaultStatus: 'APPLIED',
    linkedShipmentId: links?.shipmentId ?? null,
    linkedInvoiceId: links?.invoiceId ?? null,
  });

  for (const [emailId, attachments] of Object.entries(DEMO_EMAIL_ATTACHMENTS)) {
    const att = attachments.find((a) => a.id === attachmentId);
    if (!att) continue;
    att.documentStatus = 'IMPORTED';
    if (links?.shipmentId) att.linkedShipmentId = links.shipmentId;
    if (links?.invoiceId) att.linkedInvoiceId = links.invoiceId;
    const email = state.emails.find((e) => e.id === emailId);
    if (email) {
      if (links?.shipmentId) email.shipmentId = links.shipmentId;
      if (links?.invoiceId) email.invoiceId = links.invoiceId;
      if (email.workflowStatus === 'ACTION_REQUIRED' || email.workflowStatus === 'TO_CLASSIFY') {
        email.workflowStatus = 'IMPORTED';
      }
    }
    break;
  }
}

export interface DemoDocumentApplyResult {
  linkedShipmentId?: string;
  linkedInvoiceId?: string;
  shipmentCreated?: boolean;
  invoiceCreated?: boolean;
  shipment?: Shipment;
}

export function applyDemoDocumentImport(
  state: DemoState,
  vaultDoc: VaultDocument,
  supplierDoc: SupplierElectronicDocument,
  payload: {
    lines: ParsedDocumentLine[];
    applyMode?: 'DDT' | 'FATTURA' | 'BOTH';
    manualDdtNumber?: string;
  },
): DemoDocumentApplyResult {
  if (supplierDoc.kind === 'LISTINO') return {};

  const applyMode = payload.applyMode ?? resolveDemoApplyMode(supplierDoc, vaultDoc.detectedType);
  const validLines = payload.lines.filter((l) => l.description?.trim());
  const ddtNumber =
    payload.manualDdtNumber ||
    (supplierDoc.kind === 'DDT' ? supplierDoc.documentNumber : linkedDdtNumber(supplierDoc)) ||
    supplierDoc.documentNumber;

  const result: DemoDocumentApplyResult = {};

  if (applyMode === 'DDT' || applyMode === 'BOTH') {
    const ddt = applyDemoDdtImport(state, supplierDoc, validLines, {
      ddtNumber,
      existingShipmentId: resolveImportableShipmentId(state, vaultDoc.linkedShipmentId),
      purchaseRequestId: supplierDoc.linkedPurchaseRequestId,
    });
    result.linkedShipmentId = ddt.shipmentId;
    result.shipmentCreated = ddt.created;
    result.shipment = ddt.shipment;
  }

  if (applyMode === 'FATTURA' || applyMode === 'BOTH') {
    const inv = applyDemoInvoiceImport(state, supplierDoc, {
      existingInvoiceId: vaultDoc.linkedInvoiceId,
      linkedShipmentId: result.linkedShipmentId ?? vaultDoc.linkedShipmentId ?? supplierDoc.linkedShipmentId ?? undefined,
    });
    result.linkedInvoiceId = inv.invoiceId;
    result.invoiceCreated = inv.created;
  }

  markEmailImported(state, vaultDoc.id, {
    shipmentId: result.linkedShipmentId,
    invoiceId: result.linkedInvoiceId,
  });
  return result;
}
