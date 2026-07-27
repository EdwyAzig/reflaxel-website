import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw, Sparkles, Search, Trash2, CheckSquare, Layers, PanelRightClose, PanelRightOpen,
} from 'lucide-react';
import type { Product, Shipment, VaultDocument } from '@cms/types';
import { api } from '@cms/services/api';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import { DocumentVaultLayout } from './DocumentVaultLayout';
import { DocumentVaultList } from './DocumentVaultList';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { DocumentInlinePreview } from './DocumentInlinePreview';
import { DocumentToast, createToast, type DocumentToastItem } from './DocumentToast';
import { DocumentVaultSettingsModal } from './DocumentVaultSettings';
import { docKey, loadDocumentVaultSettings, saveDocumentVaultSettings, mergeVaultSettings, resolveVaultDisplayStatus, type DocumentVaultSettings, type DocumentVaultSourceFilter } from '@cms/utils/documentVaultSettings';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';

const SOURCE_FILTERS: Array<{ id: DocumentVaultSourceFilter; label: string }> = [
  { id: 'UPLOAD', label: 'Caricati' },
  { id: 'EMAIL', label: 'Da email' },
  { id: 'ALL', label: 'Tutte le origini' },
];

const STATUS_FILTERS = [
  { id: 'ALL', label: 'Tutti gli stati' },
  { id: 'PENDING', label: 'Da elaborare' },
  { id: 'NEEDS_REVIEW', label: 'Da controllare' },
  { id: 'VERIFIED', label: 'Controllati' },
  { id: 'ERROR', label: 'Errori' },
] as const;

const MORE_FILTERS = [
  { id: 'DDT', label: 'Solo DDT' },
  { id: 'FATTURA', label: 'Solo fatture' },
  { id: 'DUPLICATE', label: 'File identici' },
] as const;

interface DocumentCloudPanelProps {
  onShipmentLinked?: (result?: {
    linkedShipmentId?: string | null;
    linkedInvoiceId?: string | null;
    shipment?: Shipment;
    products?: Product[];
  }) => void | Promise<void>;
  onNavigateToDdt?: (shipmentId: string) => void | Promise<void>;
  onNavigateToInvoice?: (invoiceId: string) => void;
  onOpenOrgSettings?: () => void;
}

function buildProcessOptions(settings: DocumentVaultSettings) {
  return {
    supplierId: settings.defaultSupplierId || undefined,
    paymentTerms: settings.defaultPaymentTerms,
    includeEmail: settings.includeEmailInBulk,
    includeUpload: settings.includeUploadInBulk,
  };
}

function buildDocumentQuery(
  sourceFilter: DocumentVaultSourceFilter,
  statusFilter: string,
  search: string,
) {
  const filter = statusFilter !== 'ALL' ? statusFilter : undefined;
  const source = sourceFilter !== 'ALL' ? sourceFilter : undefined;
  return {
    filter,
    source,
    search: search.trim() || undefined,
    limit: 200,
  };
}

export const DocumentCloudPanel: React.FC<DocumentCloudPanelProps> = ({
  onShipmentLinked,
  onNavigateToDdt,
  onNavigateToInvoice,
  onOpenOrgSettings,
}) => {
  const { organization } = useOrganization();
  const orgVault = organization?.settings?.documentVaultSettings;

  const initialLocal = loadDocumentVaultSettings();
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [kpis, setKpis] = useState({
    pending: 0, applied: 0, duplicate: 0, dual: 0, errors: 0, fromEmail: 0, uploaded: 0,
  });
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<DocumentVaultSourceFilter>(
    initialLocal.defaultSourceFilter || (IS_WEBSITE_DEMO ? 'EMAIL' : 'UPLOAD'),
  );
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [moreFilterOpen, setMoreFilterOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [sidePreviewOpen, setSidePreviewOpen] = useState(initialLocal.sidePreviewOpen === true);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [localOverrides, setLocalOverrides] = useState(initialLocal);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([]);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [bulkClassifyOpen, setBulkClassifyOpen] = useState(false);
  const [toasts, setToasts] = useState<DocumentToastItem[]>([]);

  const settings = useMemo(
    () => mergeVaultSettings(orgVault, localOverrides),
    [orgVault, localOverrides],
  );

  const effectiveStatusFilter = statusFilter;
  const isTypeFilterActive = MORE_FILTERS.some((m) => m.id === statusFilter);

  const visibleDocuments = useMemo(() => {
    if (sourceFilter === 'ALL') return documents;
    return documents.filter((d) => d.source === sourceFilter);
  }, [documents, sourceFilter]);

  const persistUiPrefs = useCallback((patch: Partial<DocumentVaultSettings>) => {
    setLocalOverrides((prev) => {
      const next = { ...prev, ...patch };
      saveDocumentVaultSettings(next);
      return next;
    });
  }, []);

  const toggleSidePreview = () => {
    setSidePreviewOpen((open) => {
      const next = !open;
      persistUiPrefs({ sidePreviewOpen: next });
      if (next) {
        const key = expandedId || (documents[0] ? docKey(documents[0]) : null);
        if (key) {
          const doc = documents.find((d) => docKey(d) === key);
          if (doc) setPreviewDoc(doc);
        }
      }
      return next;
    });
  };

  const handlePreview = useCallback((doc: VaultDocument) => {
    setPreviewDoc(doc);
    const key = docKey(doc);
    setExpandedId(key);
    if (!sidePreviewOpen) return;
  }, [sidePreviewOpen]);

  const handleToggleExpanded = useCallback((id: string) => {
    setExpandedId((prev) => {
      const next = prev === id ? null : id;
      if (sidePreviewOpen && next) {
        const doc = documents.find((d) => docKey(d) === next);
        if (doc) setPreviewDoc(doc);
      }
      return next;
    });
  }, [documents, sidePreviewOpen]);

  const pushToast = useCallback((message: string, type: DocumentToastItem['type'] = 'info') => {
    const toast = createToast(message, type);
    setToasts((prev) => [...prev.slice(-4), toast]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toast.id)), 5000);
  }, []);

  const patchDocument = useCallback((fresh: VaultDocument) => {
    const key = docKey(fresh);
    setDocuments((prev) => prev.map((d) => (docKey(d) === key ? { ...d, ...fresh } : d)));
    setPreviewDoc((prev) => (prev && docKey(prev) === key ? { ...prev, ...fresh } : prev));
    requestAnimationFrame(() => {
      document.querySelector(`[data-doc-key="${key}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }, []);

  const softRefreshList = useCallback(async (keepKey?: string) => {
    try {
      const data = await api.getInventoryDocuments(
        buildDocumentQuery(sourceFilter, effectiveStatusFilter, search),
      );
      setDocuments(data.items);
      setTotal(data.total);
      setKpis({
        pending: data.kpis.pending,
        applied: data.kpis.applied,
        duplicate: data.kpis.duplicate,
        dual: data.kpis.dual ?? 0,
        errors: data.kpis.errors ?? 0,
        fromEmail: data.kpis.fromEmail,
        uploaded: data.kpis.uploaded,
      });
      if (keepKey) {
        setExpandedId(keepKey);
        requestAnimationFrame(() => {
          document.querySelector(`[data-doc-key="${keepKey}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      }
    } catch (e) {
      console.error(e);
    }
  }, [sourceFilter, effectiveStatusFilter, search]);

  const handleDocUpdated = useCallback((fresh: VaultDocument) => {
    const key = docKey(fresh);
    patchDocument(fresh);
    setExpandedId(key);
    void softRefreshList(key);
    if (fresh.linkedShipmentId || fresh.linkedInvoiceId || fresh.vaultStatus === 'APPLIED') {
      onShipmentLinked?.();
    }
  }, [patchDocument, softRefreshList, onShipmentLinked]);

  useEffect(() => {
    api.getSuppliers().then(setSuppliers).catch(console.error);
  }, []);

  const updateSettings = (patch: Partial<DocumentVaultSettings>) => {
    setLocalOverrides((prev) => {
      const next = { ...prev, ...patch };
      saveDocumentVaultSettings(next);
      return next;
    });
  };

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getInventoryDocuments(
        buildDocumentQuery(sourceFilter, effectiveStatusFilter, search),
      );
      setDocuments(data.items);
      setTotal(data.total);
      setKpis({
        pending: data.kpis.pending,
        applied: data.kpis.applied,
        duplicate: data.kpis.duplicate,
        dual: data.kpis.dual ?? 0,
        errors: data.kpis.errors ?? 0,
        fromEmail: data.kpis.fromEmail,
        uploaded: data.kpis.uploaded,
      });
    } catch (e) {
      console.error(e);
      pushToast('Errore caricamento archivio', 'error');
    } finally {
      setLoading(false);
    }
  }, [sourceFilter, effectiveStatusFilter, search, pushToast]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    if (!sidePreviewOpen || previewDoc || !documents.length) return;
    const key = expandedId || docKey(documents[0]);
    const doc = documents.find((d) => docKey(d) === key);
    if (doc) setPreviewDoc(doc);
  }, [documents, expandedId, previewDoc, sidePreviewOpen]);

  const selectedDocs = useMemo(
    () => visibleDocuments.filter((d) => selectedKeys.has(docKey(d))),
    [visibleDocuments, selectedKeys],
  );

  const runBatchProcess = async (docs: Array<{ id: string; source: 'EMAIL' | 'UPLOAD'; filename?: string }>) => {
    if (!docs.length) return;
    setBatchProcessing(true);
    const opts = buildProcessOptions(settings);
    let totalSucceeded = 0;
    let totalFailed = 0;
    let offset = 0;

    try {
      while (offset < docs.length) {
        const chunk = docs.slice(offset, offset + settings.batchSize);
        setBulkProgress(`${offset + chunk.length} / ${docs.length}`);
        const result = await api.batchProcessInventoryDocuments({
          limit: settings.batchSize,
          documents: chunk.map((d) => ({ id: d.id, source: d.source })),
          ...opts,
        });
        totalSucceeded += result.succeeded;
        totalFailed += result.failed;
        offset += chunk.length;
      }
      await loadDocuments();
      setSelectedKeys(new Set());
      onShipmentLinked?.();
      pushToast(
        totalFailed > 0
          ? `Bulk: ${totalSucceeded} ok, ${totalFailed} errori`
          : `${totalSucceeded} documenti elaborati`,
        totalFailed > 0 ? 'info' : 'success',
      );
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore batch', 'error');
    } finally {
      setBatchProcessing(false);
      setBulkProgress(null);
    }
  };

  const handleUpload = async (files: File[]) => {
    try {
      const uploaded = await api.uploadInventoryDocuments(files);
      if (sourceFilter !== 'UPLOAD') {
        setSourceFilter('UPLOAD');
        persistUiPrefs({ defaultSourceFilter: 'UPLOAD' });
      }
      const data = await api.getInventoryDocuments(
        buildDocumentQuery('UPLOAD', effectiveStatusFilter, search),
      );
      setDocuments(data.items);
      setTotal(data.total);
      setKpis({
        pending: data.kpis.pending,
        applied: data.kpis.applied,
        duplicate: data.kpis.duplicate,
        dual: data.kpis.dual ?? 0,
        errors: data.kpis.errors ?? 0,
        fromEmail: data.kpis.fromEmail,
        uploaded: data.kpis.uploaded,
      });
      if (uploaded.items[0]) {
        const key = docKey({ id: uploaded.items[0].id, source: uploaded.items[0].source || 'UPLOAD' });
        const fresh = data.items.find((d) => docKey(d) === key);
        if (fresh) {
          setExpandedId(docKey(fresh));
          if (sidePreviewOpen) setPreviewDoc(fresh);
        }
      }
      pushToast(`${uploaded.count} file caricati con successo`, 'success');
      if (settings.autoAnalyzeAfterUpload && uploaded.items.length) {
        await runBatchProcess(uploaded.items.map((d) => ({
          id: d.id,
          source: d.source as 'UPLOAD',
          filename: d.filename,
        })));
      }
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Upload fallito', 'error');
      throw e;
    }
  };

  const handleProcess = async (doc: VaultDocument, options?: { force?: boolean; forceAi?: boolean }) => {
    const key = docKey(doc);
    const isReprocess = resolveVaultDisplayStatus(doc) === 'APPLIED';
    if (isReprocess && !options?.force) {
      const ok = confirm(
        'Rianalizzare questo documento?\n\nVerranno aggiornati o ricollegati DDT e fatture esistenti in base ai dati estratti.',
      );
      if (!ok) return;
      options = { ...options, force: true };
    }

    setProcessingId(key);
    try {
      const opts = buildProcessOptions(settings);
      const result = await api.processInventoryDocument(doc.id, doc.source, {
        supplierId: doc.linkedSupplierId || opts.supplierId,
        paymentTerms: opts.paymentTerms,
        forceAi: options?.forceAi === true,
        reprocess: options?.force === true || isReprocess,
      });
      if (!result.ok && result.needsSupplier) {
        pushToast('Fornitore non riconosciuto — imposta fornitore predefinito', 'error');
        return;
      }
      if (!result.ok) {
        pushToast(result.error || 'Elaborazione fallita', 'error');
        return;
      }
      const key = docKey(doc);
      setExpandedId(key);
      if (result.processingLog) {
        patchDocument({
          ...doc,
          vaultStatus: (result.vaultStatus as VaultDocument['vaultStatus']) || doc.vaultStatus,
          processingLog: result.processingLog,
          linkedShipmentId: result.linkedShipmentId ?? null,
          linkedInvoiceId: result.linkedInvoiceId ?? doc.linkedInvoiceId,
        });
      }
      softRefreshList(key);
      if (result.linkedShipmentId || result.linkedInvoiceId) {
        await onShipmentLinked?.({
          linkedShipmentId: result.linkedShipmentId ?? null,
          linkedInvoiceId: result.linkedInvoiceId ?? null,
          shipment: result.shipment as Shipment | undefined,
          products: result.products as Product[] | undefined,
        });
      }
      pushToast(result.processingLog?.summary || 'Documento elaborato', 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore elaborazione', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleBatchProcessAll = async () => {
    setBatchProcessing(true);
    const opts = buildProcessOptions(settings);
    let totalSucceeded = 0;
    let totalFailed = 0;
    let remaining = kpis.pending + kpis.errors;

    try {
      while (remaining > 0) {
        setBulkProgress(`~${Math.min(remaining, settings.batchSize)} in elaborazione...`);
        const result = await api.batchProcessInventoryDocuments({
          limit: settings.batchSize,
          ...opts,
        });
        totalSucceeded += result.succeeded;
        totalFailed += result.failed;
        if (result.processed === 0) break;
        remaining -= result.succeeded + result.failed;
        await loadDocuments();
      }
      setSelectedKeys(new Set());
      onShipmentLinked?.();
      pushToast(`Bulk completato: ${totalSucceeded} ok${totalFailed ? `, ${totalFailed} errori` : ''}`, totalFailed ? 'info' : 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore batch', 'error');
    } finally {
      setBatchProcessing(false);
      setBulkProgress(null);
      await loadDocuments();
    }
  };

  const bulkBar = (selectedKeys.size > 0 || kpis.pending > 0 || kpis.errors > 0) && (
    <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 justify-between sticky bottom-2 z-10 shadow-lg">
      <div className="flex items-center gap-2 text-sm font-bold">
        <CheckSquare size={16} />
        {selectedKeys.size > 0 ? `${selectedKeys.size} selezionati` : `${kpis.pending + kpis.errors} da elaborare`}
        {bulkProgress && <span className="text-slate-400 font-normal text-xs">· {bulkProgress}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {selectedKeys.size > 0 ? (
          <>
            <button
              onClick={() => runBatchProcess(selectedDocs)}
              disabled={batchProcessing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-bold disabled:opacity-50"
            >
              <Sparkles size={14} /> Elabora
            </button>
            <div className="relative">
              <button
                onClick={() => setBulkClassifyOpen((v) => !v)}
                disabled={batchProcessing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold"
              >
                <Layers size={14} /> Tipo ▾
              </button>
              {bulkClassifyOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-10" onClick={() => setBulkClassifyOpen(false)} />
                  <div className="absolute bottom-full mb-1 right-0 z-20 bg-white text-slate-800 rounded-lg shadow-lg border py-1 min-w-[140px]">
                    {(['DDT', 'FATTURA', 'FATTURA+DDT'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setBulkClassifyOpen(false); handleBatchSetType(t); }}
                        className="w-full px-3 py-2 text-left text-xs font-bold hover:bg-slate-50"
                      >
                        {t === 'FATTURA+DDT' ? 'Fattura + DDT' : t === 'FATTURA' ? 'Fattura' : 'DDT'}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button
              onClick={handleBatchArchive}
              disabled={batchProcessing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600/80 hover:bg-red-600 rounded-lg text-xs font-bold"
            >
              <Trash2 size={14} /> Rimuovi
            </button>
          </>
        ) : (
          <button
            onClick={handleBatchProcessAll}
            disabled={batchProcessing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-bold disabled:opacity-50"
          >
            <Sparkles size={14} />
            {batchProcessing ? 'Elaborazione…' : `Elabora tutti (${kpis.pending + kpis.errors})`}
          </button>
        )}
      </div>
    </div>
  );

  async function handleBatchArchive() {
    if (!selectedDocs.length) return;
    if (!confirm(`Rimuovere ${selectedDocs.length} documenti dall'archivio?`)) return;
    setBatchProcessing(true);
    try {
      const result = await api.batchArchiveInventoryDocuments(
        selectedDocs.map((d) => ({ id: d.id, source: d.source })),
      );
      await loadDocuments();
      setSelectedKeys(new Set());
      pushToast(`${result.archived} documenti rimossi`, 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    } finally {
      setBatchProcessing(false);
    }
  }

  async function handleBatchSetType(type: string) {
    if (!selectedDocs.length) return;
    setBatchProcessing(true);
    try {
      await api.batchSetInventoryDocumentType(
        selectedDocs.map((d) => ({ id: d.id, source: d.source })),
        type,
      );
      await loadDocuments();
      pushToast(`Classificati come ${type === 'FATTURA+DDT' ? 'Fattura + DDT' : type}`, 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    } finally {
      setBatchProcessing(false);
    }
  }

  const handleArchive = async (doc: VaultDocument) => {
    if (!confirm(`Rimuovere "${doc.filename}" dall'archivio?`)) return;
    try {
      await api.archiveInventoryDocument(doc.id, doc.source);
      await loadDocuments();
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        next.delete(docKey(doc));
        return next;
      });
      if (expandedId === docKey(doc)) setExpandedId(null);
      if (previewDoc && docKey(previewDoc) === docKey(doc)) setPreviewDoc(null);
      pushToast('Documento rimosso', 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    }
  };

  const handleSetSupplier = async (doc: VaultDocument, supplierId: string) => {
    try {
      await api.setInventoryDocumentSupplier(doc.id, doc.source, supplierId);
      patchDocument({ ...doc, linkedSupplierId: supplierId });
      pushToast('Fornitore collegato', 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    }
  };

  const handleSetType = async (doc: VaultDocument, type: string) => {
    try {
      await api.setInventoryDocumentType(doc.id, doc.source, type);
      patchDocument({ ...doc, detectedType: type });
      setExpandedId(docKey(doc));
      pushToast(
        type === 'FATTURA+DDT'
          ? 'Tipo Fattura + DDT — rileggi le righe nel pannello'
          : `Classificato come ${type === 'FATTURA' ? 'Fattura' : type}`,
        'success',
      );
      softRefreshList(docKey(doc));
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    }
  };

  const handleMarkVerified = async (doc: VaultDocument) => {
    try {
      const result = await api.markInventoryDocumentVerified(doc.id, doc.source);
      const fresh: VaultDocument = {
        ...doc,
        vaultStatus: (result.vaultStatus as VaultDocument['vaultStatus']) || doc.vaultStatus,
        processingLog: {
          ...(doc.processingLog || { actions: [], warnings: [] }),
          ...(result.processingLog || {}),
          userVerified: true,
          summary: result.processingLog?.summary || 'Controllato — tutto corretto',
          actions: result.processingLog?.actions || [
            ...(doc.processingLog?.actions || []),
            { type: 'USER_VERIFIED', label: 'Controllato dall\'utente' },
          ],
          warnings: result.processingLog?.warnings || doc.processingLog?.warnings || [],
        },
      };
      patchDocument(fresh);
      pushToast('Documento segnato come controllato', 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'Errore', 'error');
    }
  };

  return (
    <>
      <DocumentVaultLayout
        kpis={kpis}
        total={total}
        onUpload={handleUpload}
        uploadDisabled={batchProcessing}
        onUploadError={(msg) => pushToast(msg, 'error')}
        onOpenSettings={() => setSettingsModalOpen(true)}
        sidebarExtra={
          <p className="text-xs text-slate-500">
            Carica PDF e immagini qui — per default vedi solo i file caricati manualmente.
            L&apos;import DDT automatico da Inbox resta separato
            {organization?.settings?.autoDdtImportFromEmail ? ' (attivo)' : ' (disattivo)'}.
          </p>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca documento, fornitore, oggetto email..."
              className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSidePreview}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                sidePreviewOpen
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Mostra il PDF affiancato mentre modifichi le righe"
            >
              {sidePreviewOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
              {sidePreviewOpen ? 'Nascondi anteprima' : 'Anteprima affiancata'}
            </button>
            <button
              onClick={loadDocuments}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Aggiorna
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Origine</span>
            {SOURCE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  if (f.id === sourceFilter) return;
                  setSourceFilter(f.id);
                  persistUiPrefs({ defaultSourceFilter: f.id });
                  setSelectedKeys(new Set());
                  setExpandedId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  sourceFilter === f.id
                    ? f.id === 'UPLOAD'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Stato</span>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setStatusFilter(f.id); setMoreFilterOpen(false); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  statusFilter === f.id && !isTypeFilterActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreFilterOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  MORE_FILTERS.some((f) => f.id === statusFilter)
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tipo documento ▾
              </button>
              {moreFilterOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-10" onClick={() => setMoreFilterOpen(false)} />
                  <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-xl shadow-lg py-1 min-w-[140px]">
                    {MORE_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => { setStatusFilter(f.id); setMoreFilterOpen(false); }}
                        className={`w-full px-3 py-2 text-left text-xs font-bold hover:bg-slate-50 ${
                          statusFilter === f.id ? 'text-blue-700 bg-blue-50' : 'text-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {sourceFilter !== 'ALL' && (
            <p className="text-[11px] text-slate-500">
              {sourceFilter === 'UPLOAD'
                ? `Solo file caricati manualmente · ${total} documenti`
                : `Solo allegati da email · ${total} documenti`}
            </p>
          )}
        </div>

        <div
          className={
            sidePreviewOpen
              ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(320px,42%)] gap-4 items-start min-h-[min(72vh,720px)]'
              : 'space-y-4'
          }
        >
          <div className="min-w-0 space-y-4">
            <DocumentVaultList
              documents={visibleDocuments}
              loading={loading}
              expandedId={expandedId}
              processingId={processingId}
              selectedKeys={selectedKeys}
              activePreviewKey={sidePreviewOpen && previewDoc ? docKey(previewDoc) : null}
              onSelectDoc={(doc, checked) => {
                setSelectedKeys((prev) => {
                  const next = new Set(prev);
                  const key = docKey(doc);
                  if (checked) next.add(key);
                  else next.delete(key);
                  return next;
                });
              }}
              onSelectAll={(checked) => {
                if (checked) setSelectedKeys(new Set(visibleDocuments.map(docKey)));
                else setSelectedKeys(new Set());
              }}
              onToggle={handleToggleExpanded}
              onProcess={handleProcess}
              onPreview={handlePreview}
              onArchive={handleArchive}
              onSetType={handleSetType}
              onOpenDdt={onNavigateToDdt}
              onOpenInvoice={onNavigateToInvoice}
              suppliers={suppliers}
              onSetSupplier={handleSetSupplier}
              onRefresh={handleDocUpdated}
              onProcessWithAi={(doc) => handleProcess(doc, { forceAi: true, force: true })}
              onMarkVerified={handleMarkVerified}
            />

            {bulkBar}
          </div>

          {sidePreviewOpen && (
            <div className="sticky top-4 min-h-[min(72vh,720px)] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900">
              <DocumentInlinePreview
                documents={visibleDocuments}
                activeDoc={previewDoc}
                onActiveDocChange={(doc) => {
                  setPreviewDoc(doc);
                  setExpandedId(docKey(doc));
                }}
              />
            </div>
          )}
        </div>
      </DocumentVaultLayout>

      {!sidePreviewOpen && (
        <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
      )}
      <DocumentVaultSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={settings}
        onChange={updateSettings}
        suppliers={suppliers}
        onOpenOrgSettings={() => {
          setSettingsModalOpen(false);
          onOpenOrgSettings?.();
        }}
      />
      <DocumentToast toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
    </>
  );
};
