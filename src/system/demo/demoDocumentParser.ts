import type {
  DocumentParseMeta,
  DocumentProcessingLog,
  ParsedDocumentLine,
  ParserLearnSummary,
  VaultDocument,
} from '../types';
import type { SupplierDocLine, SupplierElectronicDocument } from './supplierDocuments/types';
import { getDemoSupplierDocument } from './supplierDocuments/buildDocuments';
import { listAllCatalogItems } from './supplierDocuments/catalog';
import {
  getDemoVaultOverride,
  setDemoVaultOverride,
  isDemoVaultDocumentAlreadyApplied,
  type DemoVaultOverride,
} from './demoVaultDocuments';
import type { DemoState } from './demoDataset';
import { applyDemoDocumentImport, resolveDemoApplyMode } from './demoDocumentApply';

const PARSER_CONFIDENCE = 0.92;
const AI_CONFIDENCE = 0.78;

function findCatalogItem(productCode?: string) {
  if (!productCode) return undefined;
  return listAllCatalogItems().find((c) => c.code === productCode);
}

function inventoryCategory(doc: SupplierElectronicDocument): string {
  switch (doc.category) {
    case 'profili':
      return 'profili';
    case 'ceramiche':
      return 'gres';
    case 'rubinetteria':
    case 'mobiletti':
      return 'sanitari';
    default:
      return 'gres';
  }
}

function linkedDdtNumber(doc: SupplierElectronicDocument): string | undefined {
  const ref = doc.relatedDocuments?.find((r) => r.type === 'DDT');
  return ref?.number;
}

function mapLineToParsed(
  line: SupplierDocLine,
  doc: SupplierElectronicDocument,
  identity: 'parser' | 'ai',
): ParsedDocumentLine {
  const catalog = findCatalogItem(line.productCode);
  const category = catalog?.category === 'profili'
    ? 'profili'
    : catalog?.category === 'ceramiche'
      ? 'gres'
      : inventoryCategory(doc);
  const confidence = identity === 'ai' ? AI_CONFIDENCE : PARSER_CONFIDENCE;

  if (line.unit === 'MQ' || catalog?.unit === 'MQ') {
    const m2PerBox = catalog?.m2PerBox ?? 1.44;
    const totalSqm = line.quantity;
    const boxes = m2PerBox > 0 ? Math.max(1, Math.ceil(totalSqm / m2PerBox)) : 0;
    return {
      code: line.productCode,
      productCode: line.productCode,
      description: line.description,
      originalDescription: line.description,
      sourceDescription: line.description,
      category,
      unitType: 'SQM',
      format: catalog?.format,
      boxes,
      totalSqm,
      pieces: 0,
      lineConfidence: confidence,
      parseIdentity: identity,
      memoryMatch: identity === 'parser' && !!catalog?.inventoryProductId,
    };
  }

  const pieces = Math.round(line.quantity);
  return {
    code: line.productCode,
    productCode: line.productCode,
    description: line.description,
    originalDescription: line.description,
    sourceDescription: line.description,
    category,
    unitType: 'PIECES',
    format: catalog?.format,
    boxes: 0,
    totalSqm: 0,
    pieces,
    lineConfidence: confidence,
    parseIdentity: identity,
    memoryMatch: identity === 'parser' && !!catalog?.inventoryProductId,
  };
}

function contentLines(doc: SupplierElectronicDocument): SupplierDocLine[] {
  return doc.lines.filter((l) => !l.isReference);
}

export function buildParsedLinesFromDocument(
  doc: SupplierElectronicDocument,
  identity: 'parser' | 'ai' = 'parser',
): ParsedDocumentLine[] {
  return contentLines(doc).map((line) => mapLineToParsed(line, doc, identity));
}

function effectiveDocType(
  vaultDoc: VaultDocument,
  supplierDoc: SupplierElectronicDocument,
  override?: string,
): string {
  return override || vaultDoc.detectedType || supplierDoc.kind || 'DDT';
}

function buildDdtParsed(doc: SupplierElectronicDocument, items: ParsedDocumentLine[]) {
  return {
    documentNumber: doc.documentNumber,
    documentDate: doc.documentDate,
    supplier: doc.supplier.name,
    items,
    orderReference: doc.metadata?.orderReference ?? doc.orderReference,
  };
}

function buildInvParsed(doc: SupplierElectronicDocument, items: ParsedDocumentLine[]) {
  return {
    documentNumber: doc.documentNumber,
    documentDate: doc.documentDate,
    supplier: doc.supplier.name,
    linkedDdtNumber: linkedDdtNumber(doc),
    items,
    orderReference: doc.metadata?.orderReference ?? doc.orderReference,
  };
}

function buildParseMeta(
  doc: SupplierElectronicDocument,
  docType: string,
  lineCount: number,
  options?: { forceAi?: boolean },
): DocumentParseMeta {
  const isListino = docType === 'LISTINO' || doc.kind === 'LISTINO';
  const combined = docType === 'FATTURA+DDT' || (!!linkedDdtNumber(doc) && doc.kind === 'FATTURA');

  if (options?.forceAi) {
    return {
      parserMode: 'ai-assisted',
      usedDeterministic: true,
      usedAi: true,
      aiAvailable: true,
      activeSource: 'ai',
      overallConfidence: AI_CONFIDENCE,
      needsReview: lineCount === 0,
      combinedInvoiceDdt: combined,
      supplierTrust: 0.88,
      parserTrusted: true,
      classificationReason: isListino
        ? 'Listino prezzi — estrazione AI di verifica'
        : `Template ${doc.supplier.name} — anteprima AI demo`,
    };
  }

  return {
    parserMode: 'deterministic',
    usedDeterministic: true,
    usedAi: false,
    aiAvailable: false,
    activeSource: 'parser',
    overallConfidence: isListino ? 0.72 : PARSER_CONFIDENCE,
    needsReview: isListino,
    combinedInvoiceDdt: combined,
    supplierTrust: 0.92,
    parserTrusted: true,
    aiSkippedReason: 'Gemini non configurato — parser deterministico demo',
    classificationReason: isListino
      ? 'Riconosciuto listino prezzi fornitore'
      : `Template fornitore demo (${doc.category})`,
  };
}

export interface DemoParsePreviewResult {
  ok: boolean;
  ddtParsed?: Record<string, unknown>;
  invParsed?: Record<string, unknown>;
  parser?: {
    ddtParsed?: Record<string, unknown>;
    invParsed?: Record<string, unknown>;
    itemDetails?: ParsedDocumentLine[];
    available?: boolean;
  };
  ai?: {
    ddtParsed?: Record<string, unknown>;
    invParsed?: Record<string, unknown>;
    itemDetails?: ParsedDocumentLine[];
    available?: boolean;
  };
  parseMeta?: DocumentParseMeta;
  itemDetails?: ParsedDocumentLine[];
}

export function previewDemoVaultDocumentParse(
  vaultDoc: VaultDocument,
  options?: { supplierId?: string; forceAi?: boolean; detectedType?: string },
): DemoParsePreviewResult {
  const demoDocumentId = (vaultDoc.processingLog as { demoDocumentId?: string } | null)?.demoDocumentId;
  const supplierDoc = demoDocumentId ? getDemoSupplierDocument(demoDocumentId) : undefined;

  if (!supplierDoc) {
    return { ok: false };
  }

  const docType = effectiveDocType(vaultDoc, supplierDoc, options?.detectedType);
  const parserLines = buildParsedLinesFromDocument(supplierDoc, 'parser');
  const aiLines = options?.forceAi ? buildParsedLinesFromDocument(supplierDoc, 'ai') : [];

  const isDdt = docType === 'DDT' || (docType !== 'FATTURA' && docType !== 'LISTINO' && supplierDoc.kind === 'DDT');
  const isInv = docType === 'FATTURA' || docType === 'FATTURA+DDT' || supplierDoc.kind === 'FATTURA';
  const isCombined = docType === 'FATTURA+DDT';

  const ddtParsed = isDdt || isCombined
    ? buildDdtParsed(
        isCombined && linkedDdtNumber(supplierDoc)
          ? { ...supplierDoc, documentNumber: linkedDdtNumber(supplierDoc)!, kind: 'DDT' }
          : supplierDoc,
        isCombined ? parserLines : parserLines,
      )
    : undefined;

  const invParsed = isInv || isCombined ? buildInvParsed(supplierDoc, parserLines) : undefined;

  const parser = {
    available: true,
    itemDetails: parserLines,
    ddtParsed: ddtParsed ?? (isCombined ? buildDdtParsed(supplierDoc, parserLines) : undefined),
    invParsed,
  };

  const ai = options?.forceAi
    ? {
        available: true,
        itemDetails: aiLines,
        ddtParsed: ddtParsed
          ? { ...ddtParsed, items: aiLines }
          : undefined,
        invParsed: invParsed ? { ...invParsed, items: aiLines } : undefined,
      }
    : { available: false, itemDetails: [] as ParsedDocumentLine[] };

  return {
    ok: true,
    ddtParsed,
    invParsed,
    parser,
    ai,
    parseMeta: buildParseMeta(supplierDoc, docType, parserLines.length, options),
    itemDetails: parserLines,
  };
}

function buildProcessingLog(
  vaultDoc: VaultDocument,
  supplierDoc: SupplierElectronicDocument,
  opts?: { reprocess?: boolean; forceAi?: boolean; applied?: boolean },
): DocumentProcessingLog {
  const lines = buildParsedLinesFromDocument(supplierDoc, opts?.forceAi ? 'ai' : 'parser');
  const docType = vaultDoc.detectedType || supplierDoc.kind;
  const ddtNum = supplierDoc.kind === 'DDT' ? supplierDoc.documentNumber : linkedDdtNumber(supplierDoc);
  const alreadyApplied = vaultDoc.vaultStatus === 'APPLIED' && !opts?.reprocess;

  const actions: DocumentProcessingLog['actions'] = [];
  const warnings: string[] = [];

  if (supplierDoc.kind === 'LISTINO' || docType === 'LISTINO') {
    return {
      summary: `Listino ${supplierDoc.documentNumber} — ${lines.length} articoli estratti (solo consultazione)`,
      documentType: 'LISTINO',
      confidence: 0.72,
      demoDocumentId: supplierDoc.id,
      actions: [{ type: 'ALREADY_IN_SYSTEM', label: 'Righe listino estratte dal template demo' }],
      warnings: ['I listini non generano carichi — usa Aggiorna listino fornitore se necessario.'],
      processedAt: new Date().toISOString(),
      parserMeta: buildParseMeta(supplierDoc, 'LISTINO', lines.length, opts),
    };
  }

  if (alreadyApplied) {
    if (vaultDoc.linkedShipmentId) {
      actions.push({
        type: 'ALREADY_IN_SYSTEM',
        label: `DDT n. ${ddtNum ?? supplierDoc.documentNumber} già collegato al carico`,
      });
    }
    if (vaultDoc.linkedInvoiceId) {
      actions.push({
        type: 'INVOICE_MATCHED',
        label: `Fattura collegata (${vaultDoc.linkedInvoiceId})`,
      });
    }
    return {
      summary: `Documento già elaborato — ${lines.length} righe confermate in precedenza`,
      documentType: docType ?? undefined,
      confidence: PARSER_CONFIDENCE,
      demoDocumentId: supplierDoc.id,
      ddt: vaultDoc.linkedShipmentId ? { applied: true, confidence: PARSER_CONFIDENCE } : undefined,
      invoice: vaultDoc.linkedInvoiceId ? { applied: true, confidence: PARSER_CONFIDENCE } : undefined,
      actions,
      warnings,
      processedAt: new Date().toISOString(),
      parserMeta: buildParseMeta(supplierDoc, docType ?? 'DDT', lines.length, opts),
    };
  }

  if (supplierDoc.kind === 'DDT' || docType === 'DDT') {
    actions.push({
      type: 'DDT_ITEMS_UPDATED',
      label: `DDT n. ${supplierDoc.documentNumber} — ${lines.length} righe pronte per revisione`,
    });
    if (vaultDoc.linkedShipmentId) {
      actions.push({
        type: 'DDT_LINKED',
        label: `Carico provvisorio ${vaultDoc.linkedShipmentId} in attesa di conferma righe`,
      });
    }
  } else if (supplierDoc.kind === 'FATTURA') {
    actions.push({
      type: 'INVOICE_UPDATED',
      label: `Fattura n. ${supplierDoc.documentNumber} — ${lines.length} righe estratte`,
    });
    if (linkedDdtNumber(supplierDoc)) {
      actions.push({
        type: 'DDT_LINKED',
        label: `Riferimento DDT n. ${linkedDdtNumber(supplierDoc)}`,
      });
    }
  }

  const engine = opts?.forceAi ? 'AI demo' : 'parser deterministico';
  return {
    summary: `${docType} n. ${supplierDoc.documentNumber} — ${lines.length} righe (${engine})`,
    documentType: docType ?? undefined,
    confidence: opts?.forceAi ? AI_CONFIDENCE : PARSER_CONFIDENCE,
    demoDocumentId: supplierDoc.id,
    actions,
    warnings,
    processedAt: new Date().toISOString(),
    parserMeta: buildParseMeta(supplierDoc, docType ?? 'DDT', lines.length, opts),
  };
}

export function processDemoVaultDocument(
  state: DemoState,
  vaultDoc: VaultDocument,
  options?: { reprocess?: boolean; forceAi?: boolean },
): {
  ok: boolean;
  vaultStatus?: VaultDocument['vaultStatus'];
  processingLog?: DocumentProcessingLog;
  linkedShipmentId?: string;
  linkedInvoiceId?: string;
  shipment?: import('../types').Shipment;
  products?: import('../types').Product[];
} {
  const demoDocumentId = (vaultDoc.processingLog as { demoDocumentId?: string } | null)?.demoDocumentId;
  const supplierDoc = demoDocumentId ? getDemoSupplierDocument(demoDocumentId) : undefined;
  if (!supplierDoc) {
    return { ok: false, vaultStatus: vaultDoc.vaultStatus };
  }

  const docType = vaultDoc.detectedType || supplierDoc.kind;
  const alreadyApplied = isDemoVaultDocumentAlreadyApplied(vaultDoc.id, options);

  if (supplierDoc.kind === 'LISTINO' || docType === 'LISTINO') {
    const processingLog = buildProcessingLog(vaultDoc, supplierDoc, options);
    setDemoVaultOverride(vaultDoc.id, {
      processingLog,
      processedAt: processingLog.processedAt ?? new Date().toISOString(),
      vaultStatus: 'APPLIED',
    });
    return {
      ok: true,
      vaultStatus: 'APPLIED',
      processingLog,
    };
  }

  if (alreadyApplied) {
    const processingLog = buildProcessingLog(vaultDoc, supplierDoc, options);
    setDemoVaultOverride(vaultDoc.id, {
      processingLog,
      processedAt: processingLog.processedAt ?? new Date().toISOString(),
    });
    return {
      ok: true,
      vaultStatus: vaultDoc.vaultStatus,
      processingLog,
      linkedShipmentId: vaultDoc.linkedShipmentId ?? undefined,
      linkedInvoiceId: vaultDoc.linkedInvoiceId ?? undefined,
    };
  }

  const lines = buildParsedLinesFromDocument(supplierDoc, options?.forceAi ? 'ai' : 'parser');
  const applyMode = resolveDemoApplyMode(supplierDoc, docType);
  const applied = applyDemoDocumentImport(state, vaultDoc, supplierDoc, {
    lines,
    applyMode,
  });

  const ddtNumber =
    supplierDoc.kind === 'DDT'
      ? supplierDoc.documentNumber
      : linkedDdtNumber(supplierDoc) || supplierDoc.documentNumber;
  const effectiveDocType = applyMode === 'BOTH' ? 'FATTURA+DDT' : docType ?? undefined;

  const actions: DocumentProcessingLog['actions'] = [];
  if ((applyMode === 'DDT' || applyMode === 'BOTH') && applied.linkedShipmentId) {
    actions.push({
      type: applied.shipmentCreated ? 'DDT_CREATED' : 'DDT_LINKED',
      label: applied.shipmentCreated
        ? `Creato DDT provvisorio n. ${ddtNumber} — ${lines.length} righe collegate all'inventario`
        : `DDT provvisorio n. ${ddtNumber} aggiornato — ${lines.length} righe`,
    });
  }
  if ((applyMode === 'FATTURA' || applyMode === 'BOTH') && applied.linkedInvoiceId) {
    actions.push({
      type: applied.invoiceCreated ? 'INVOICE_CREATED' : 'INVOICE_MATCHED',
      label: applied.invoiceCreated
        ? `Fattura n. ${supplierDoc.documentNumber} registrata in scadenziario (${supplierDoc.documentDate})`
        : `Scadenziario aggiornato — fattura ${applied.linkedInvoiceId}`,
    });
  }

  const engine = options?.forceAi ? 'AI demo' : 'parser deterministico';
  const processingLog: DocumentProcessingLog = {
    summary:
      applyMode === 'BOTH'
        ? `Fattura n. ${supplierDoc.documentNumber} + DDT n. ${ddtNumber} — ${lines.length} righe, scadenze e carico provvisorio (${engine})`
        : applyMode === 'FATTURA'
          ? `Fattura n. ${supplierDoc.documentNumber} — scadenze calcolate (${engine})`
          : `DDT n. ${ddtNumber} — ${lines.length} righe lette, carico provvisorio creato (${engine})`,
    documentType: effectiveDocType,
    confidence: options?.forceAi ? AI_CONFIDENCE : PARSER_CONFIDENCE,
    demoDocumentId: supplierDoc.id,
    ddt:
      applied.linkedShipmentId
        ? { applied: true, confidence: PARSER_CONFIDENCE, vaultStatus: 'APPLIED' }
        : undefined,
    invoice:
      applied.linkedInvoiceId
        ? { applied: true, confidence: PARSER_CONFIDENCE, vaultStatus: 'APPLIED' }
        : undefined,
    actions,
    warnings:
      applyMode === 'DDT' || applyMode === 'BOTH'
        ? ['Controlla il DDT provvisorio in Inventario → DDT e confermalo per caricare lo stock.']
        : [],
    processedAt: new Date().toISOString(),
    parserMeta: buildParseMeta(supplierDoc, effectiveDocType ?? 'DDT', lines.length, options),
  };

  setDemoVaultOverride(vaultDoc.id, {
    vaultStatus: 'APPLIED',
    documentStatus: 'IMPORTED',
    detectedType: effectiveDocType ?? vaultDoc.detectedType,
    processingLog,
    linkedShipmentId: applied.linkedShipmentId ?? null,
    linkedInvoiceId: applied.linkedInvoiceId ?? null,
    processedAt: processingLog.processedAt ?? new Date().toISOString(),
  });

  return {
    ok: true,
    vaultStatus: 'APPLIED',
    processingLog,
    linkedShipmentId: applied.linkedShipmentId,
    linkedInvoiceId: applied.linkedInvoiceId,
    shipment: applied.shipment,
    products: [...state.products],
  };
}

export function confirmDemoVaultDocumentLines(
  state: DemoState,
  vaultDoc: VaultDocument,
  payload: {
    lines: ParsedDocumentLine[];
    applyDocument?: boolean;
    applyMode?: 'DDT' | 'FATTURA' | 'BOTH';
    manualDdtNumber?: string;
    chosenSource?: 'parser' | 'ai' | 'human' | 'manual';
    learnOnly?: boolean;
  },
): {
  ok: boolean;
  memoryItems: number;
  learnSummary?: ParserLearnSummary;
  processResult?: {
    ok?: boolean;
    vaultStatus?: string;
    processingLog?: DocumentProcessingLog;
    linkedShipmentId?: string;
    linkedInvoiceId?: string;
    error?: string;
  };
} {
  const demoDocumentId = (vaultDoc.processingLog as { demoDocumentId?: string } | null)?.demoDocumentId;
  const supplierDoc = demoDocumentId ? getDemoSupplierDocument(demoDocumentId) : undefined;
  if (!supplierDoc) {
    return { ok: false, memoryItems: 0 };
  }

  const lineCount = payload.lines.filter((l) => l.description?.trim()).length;
  const applyMode = payload.applyMode ?? resolveDemoApplyMode(supplierDoc, vaultDoc.detectedType);
  const learnSummary: ParserLearnSummary = {
    lineMemories: Math.min(lineCount, 3),
    layoutUpdated: false,
    combinedFatturaDdt: applyMode === 'BOTH',
    ddtPatternsLearned: payload.manualDdtNumber ? 1 : 0,
    diffCount: 0,
    parserAccuracy: 0.94,
    deterministicTrust: 0.92,
  };

  if (!payload.applyDocument) {
    return { ok: true, memoryItems: learnSummary.lineMemories, learnSummary };
  }

  const ddtNumber =
    payload.manualDdtNumber ||
    (supplierDoc.kind === 'DDT' ? supplierDoc.documentNumber : linkedDdtNumber(supplierDoc)) ||
    supplierDoc.documentNumber;

  let linkedShipmentId = vaultDoc.linkedShipmentId ?? supplierDoc.linkedShipmentId ?? undefined;
  let linkedInvoiceId = vaultDoc.linkedInvoiceId ?? undefined;

  if (payload.applyDocument) {
    const applied = applyDemoDocumentImport(state, vaultDoc, supplierDoc, {
      lines: payload.lines,
      applyMode,
      manualDdtNumber: payload.manualDdtNumber,
    });
    linkedShipmentId = applied.linkedShipmentId ?? linkedShipmentId;
    linkedInvoiceId = applied.linkedInvoiceId ?? linkedInvoiceId;
  }

  const actions: DocumentProcessingLog['actions'] = [];
  if (applyMode === 'DDT' || applyMode === 'BOTH') {
    actions.push({
      type: linkedShipmentId ? 'DDT_LINKED' : 'DDT_CREATED',
      label: linkedShipmentId
        ? `DDT n. ${ddtNumber} confermato — carico ${linkedShipmentId} aggiornato`
        : `Creato carico provvisorio da DDT n. ${ddtNumber}`,
    });
  }
  if (applyMode === 'FATTURA' || applyMode === 'BOTH') {
    actions.push({
      type: linkedInvoiceId ? 'INVOICE_MATCHED' : 'INVOICE_CREATED',
      label: linkedInvoiceId
        ? `Scadenziario aggiornato — fattura ${linkedInvoiceId}`
        : `Fattura n. ${supplierDoc.documentNumber} registrata in scadenziario`,
    });
  }

  const processingLog: DocumentProcessingLog = {
    summary: `Import completato — ${lineCount} righe (${payload.chosenSource ?? 'parser'})`,
    documentType: vaultDoc.detectedType ?? supplierDoc.kind,
    confidence: payload.chosenSource === 'ai' ? AI_CONFIDENCE : PARSER_CONFIDENCE,
    demoDocumentId: supplierDoc.id,
    ddt:
      applyMode === 'DDT' || applyMode === 'BOTH'
        ? { applied: true, confidence: PARSER_CONFIDENCE, vaultStatus: 'APPLIED' }
        : undefined,
    invoice:
      applyMode === 'FATTURA' || applyMode === 'BOTH'
        ? { applied: true, confidence: PARSER_CONFIDENCE, vaultStatus: 'APPLIED' }
        : undefined,
    actions,
    warnings: [],
    processedAt: new Date().toISOString(),
    parserMeta: buildParseMeta(supplierDoc, vaultDoc.detectedType ?? supplierDoc.kind, lineCount),
  };

  const patch: DemoVaultOverride = {
    vaultStatus: 'APPLIED',
    documentStatus: 'IMPORTED',
    processingLog,
    linkedShipmentId: linkedShipmentId ?? null,
    linkedInvoiceId: linkedInvoiceId ?? null,
    processedAt: processingLog.processedAt ?? new Date().toISOString(),
  };
  setDemoVaultOverride(vaultDoc.id, patch);

  return {
    ok: true,
    memoryItems: learnSummary.lineMemories,
    learnSummary,
    processResult: {
      ok: true,
      vaultStatus: 'APPLIED',
      processingLog,
      linkedShipmentId,
      linkedInvoiceId,
    },
  };
}
