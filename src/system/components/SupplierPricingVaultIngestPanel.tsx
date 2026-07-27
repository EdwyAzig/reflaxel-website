import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Eye,
  FileText,
  Link2,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { api } from '@cms/services/api';
import type {
  SupplierPricingSupplierConfig,
  VaultCatalogIngestDocument,
  VaultListinoPriceRow,
} from '@cms/types/supplierPricing';
import type { CatalogImportReviewRow } from '@cms/types/catalog';
import {
  cacheVaultDocument,
  mergeVaultDocsWithCachedPrices,
  readVaultListCache,
  vaultListCacheKey,
  VAULT_PRICE_CACHE_VERSION,
  writeVaultListCache,
} from '@cms/utils/supplierPricingBrowserCache';
import { useConfirmDialog } from '@cms/hooks/useConfirmDialog';
import { MapEditorConfirmDialog } from '@cms/components/warehouseMap/MapEditorConfirmDialog';

const VAULT_DIVIDE_BY_QTY_KEY = 'supplierVaultIngestDivideByQty';

interface SupplierPricingVaultIngestPanelProps {
  vaultSupplierIds: string[];
  pricingSuppliers?: SupplierPricingSupplierConfig[];
  onIngestComplete?: () => void;
  onSupplierActivated?: () => void;
}

const STATUS_LABELS: Record<VaultCatalogIngestDocument['status'], string> = {
  ready: 'Pronto',
  possible_duplicate: 'Possibile duplicato',
  already_ingested: 'Già importato',
  no_lines: 'Senza righe',
  all_in_catalog: 'Tutto in catalogo',
  needs_supplier: 'Fornitore da collegare',
};

const STATUS_STYLES: Record<VaultCatalogIngestDocument['status'], string> = {
  ready: 'bg-emerald-100 text-emerald-800',
  possible_duplicate: 'bg-amber-100 text-amber-800',
  already_ingested: 'bg-slate-100 text-slate-600',
  no_lines: 'bg-red-50 text-red-700',
  all_in_catalog: 'bg-blue-50 text-blue-700',
  needs_supplier: 'bg-violet-50 text-violet-800',
};

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function canSelectDoc(doc: VaultCatalogIngestDocument) {
  return Boolean(doc.supplierId) && doc.status !== 'needs_supplier';
}

function SimplePricePreview({
  rows,
  pricedCount,
  parseMethod,
  divideByQuantity,
}: {
  rows: VaultListinoPriceRow[];
  pricedCount?: number;
  parseMethod?: string | null;
  divideByQuantity?: boolean;
}) {
  const sample = rows.slice(0, 20);
  const priced = pricedCount ?? rows.filter((r) => r.listPrice != null && r.listPrice > 0).length;
  return (
    <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden text-xs">
      <div className="px-3 py-2 bg-emerald-50 text-emerald-800 border-b border-emerald-100 flex flex-wrap gap-x-3 gap-y-1">
        <span>
          <strong>{priced}</strong> prezzi su <strong>{rows.length}</strong> articoli
        </span>
        {parseMethod && <span className="text-emerald-600">· {parseMethod}</span>}
        {divideByQuantity != null && (
          <span className="text-emerald-600">
            · {divideByQuantity ? 'importo ÷ quantità' : 'prezzo unitario'}
          </span>
        )}
      </div>
      <table className="w-full">
        <thead className="bg-slate-50 text-slate-500 uppercase">
          <tr>
            <th className="p-2 text-left">Codice</th>
            <th className="p-2 text-left">Descrizione</th>
            <th className="p-2 text-right">Prezzo</th>
          </tr>
        </thead>
        <tbody>
          {sample.map((r) => (
            <tr key={r.supplierCode} className="border-t border-slate-100">
              <td className="p-2 font-mono">{r.supplierCode}</td>
              <td className="p-2">{r.name}</td>
              <td className="p-2 text-right">
                {r.listPrice != null && r.listPrice > 0 ? (
                  <span className="text-emerald-700 font-semibold">€ {Number(r.listPrice).toFixed(2)}</span>
                ) : (
                  <span className="text-red-500">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > sample.length && (
        <div className="px-2 py-1 text-slate-400 bg-slate-50">
          + altre {rows.length - sample.length} righe
        </div>
      )}
    </div>
  );
}

function LinePreview({ rows }: { rows: CatalogImportReviewRow[] }) {
  const sample = rows.slice(0, 12);
  return (
    <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden text-xs">
      <table className="w-full">
        <thead className="bg-slate-50 text-slate-500 uppercase">
          <tr>
            <th className="p-2 text-left">Codice</th>
            <th className="p-2 text-left">Descrizione</th>
            <th className="p-2 text-right">Prezzo</th>
            <th className="p-2 text-left">Stato</th>
          </tr>
        </thead>
        <tbody>
          {sample.map((r) => (
            <tr key={`${r.supplierCode}-${r.normalizedCode}`} className="border-t border-slate-100">
              <td className="p-2 font-mono">{r.supplierCode}</td>
              <td className="p-2">{r.name}</td>
              <td className="p-2 text-right">
                {r.listPrice != null && r.listPrice > 0 ? (
                  <span className="text-emerald-700 font-medium">€ {Number(r.listPrice).toFixed(2)}</span>
                ) : (
                  <span className="text-red-500">—</span>
                )}
              </td>
              <td className="p-2 text-slate-500">
                {r.status}
                {r.changes?.includes('price') && r.listPrice != null ? ' · prezzo agg.' : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > sample.length && (
        <div className="px-2 py-1 text-slate-400 bg-slate-50">
          + altre {rows.length - sample.length} righe
        </div>
      )}
    </div>
  );
}

export const SupplierPricingVaultIngestPanel: React.FC<SupplierPricingVaultIngestPanelProps> = ({
  vaultSupplierIds,
  pricingSuppliers = [],
  onIngestComplete,
  onSupplierActivated,
}) => {
  const [source, setSource] = useState<'UPLOAD' | 'EMAIL' | 'ALL'>('UPLOAD');
  const [search, setSearch] = useState('');
  const [documents, setDocuments] = useState<VaultCatalogIngestDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [hasCachedList, setHasCachedList] = useState(false);
  const { confirm, pending, confirmPending, cancelPending } = useConfirmDialog();
  const [summary, setSummary] = useState({
    total: 0,
    ready: 0,
    possibleDuplicates: 0,
    needsSupplier: 0,
    vaultTotal: 0,
  });

  const listCacheKey = useMemo(
    () => vaultListCacheKey(source, search, vaultSupplierIds),
    [source, search, vaultSupplierIds],
  );

  const applyVaultPreview = useCallback(
    (
      docs: VaultCatalogIngestDocument[],
      nextSummary: {
        total: number;
        ready: number;
        possibleDuplicates: number;
        needsSupplier: number;
        vaultTotal: number;
      },
    ) => {
      setDocuments(docs);
      setSummary(nextSummary);
    },
    [],
  );

  const loadPreview = useCallback(
    async (opts?: { force?: boolean }) => {
      if (!vaultSupplierIds.length) {
        setDocuments([]);
        setSummary({ total: 0, ready: 0, possibleDuplicates: 0, needsSupplier: 0, vaultTotal: 0 });
        setLoading(false);
        setHasCachedList(false);
        return;
      }

      const cacheKey = listCacheKey;
      let showedCache = false;
      if (!opts?.force) {
        const cached = await readVaultListCache(cacheKey);
        if (cached?.documents?.length) {
          applyVaultPreview(cached.documents, cached.summary);
          setHasCachedList(true);
          setLoading(false);
          showedCache = true;
        } else {
          setLoading(true);
          setHasCachedList(false);
        }
      } else {
        setRefreshing(true);
      }

      setError(null);
      try {
        const params: Record<string, string> = {
          source,
          limit: '50',
          supplierIds: vaultSupplierIds.join(','),
          metadataOnly: '1',
        };
        if (search.trim()) params.search = search.trim();
        const data = await api.getSupplierPricingVaultIngestPreview(params);
        const merged = await mergeVaultDocsWithCachedPrices(data.documents);
        const nextSummary = {
          total: data.total,
          ready: data.ready,
          possibleDuplicates: data.possibleDuplicates,
          needsSupplier: data.needsSupplier ?? 0,
          vaultTotal: data.vaultTotal ?? data.total,
        };
        applyVaultPreview(merged, nextSummary);
        await writeVaultListCache(cacheKey, { documents: merged, summary: nextSummary });
        setHasCachedList(true);
      } catch (e: any) {
        if (!showedCache) {
          setError(e?.message || 'Errore caricamento documenti vault');
          setDocuments([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [source, search, vaultSupplierIds, listCacheKey, applyVaultPreview],
  );

  useEffect(() => {
    const t = window.setTimeout(loadPreview, 300);
    return () => window.clearTimeout(t);
  }, [loadPreview]);

  const selectedCount = useMemo(() => documents.filter((d) => d.selected).length, [documents]);
  const selectableCount = useMemo(() => documents.filter(canSelectDoc).length, [documents]);

  const toggleDoc = (id: string, sourceKey: string, value: boolean) => {
    setDocuments((docs) =>
      docs.map((d) => (d.id === id && d.source === sourceKey ? { ...d, selected: value } : d)),
    );
  };

  const selectAllReady = () => {
    setDocuments((docs) =>
      docs.map((d) => ({
        ...d,
        selected: canSelectDoc(d),
      })),
    );
  };

  const askDivideByQuantity = async () => {
    const lastChoice = localStorage.getItem(VAULT_DIVIDE_BY_QTY_KEY);
    const hint =
      lastChoice === '1'
        ? '\n\nUltima scelta: importo ÷ quantità.'
        : lastChoice === '0'
          ? '\n\nUltima scelta: prezzo unitario.'
          : '';
    return confirm({
      title: 'Come leggere i prezzi?',
      message:
        'Fatture elettroniche (Gaboli, ecc.): scegli come interpretare la tabella.\n\n' +
        '• Prezzo unitario — colonna PREZZO del documento (es. K72C05 → 238,82 €)\n' +
        '• Importo ÷ quantità — totale riga diviso pezzi (es. K72C05 → 501,53 ÷ 5 = 100,31 €)\n\n' +
        'Per listini Excel senza colonna prezzo unitario, usa importo ÷ quantità.' +
        hint,
      confirmLabel: 'Importo ÷ quantità',
      cancelLabel: 'Prezzo unitario (colonna PREZZO)',
    });
  };

  const handlePrepare = async (doc: VaultCatalogIngestDocument, reprocess = false) => {
    if (!doc.supplierId) {
      alert('Collega prima un fornitore al documento.');
      return;
    }
    const divideByQuantity = await askDivideByQuantity();
    localStorage.setItem(VAULT_DIVIDE_BY_QTY_KEY, divideByQuantity ? '1' : '0');
    setAnalyzingId(doc.id);
    setError(null);
    try {
      const { document: refreshed } = await api.prepareSupplierPricingVaultIngest({
        id: doc.id,
        source: doc.source,
        supplierId: doc.supplierId,
        supplierIds: vaultSupplierIds,
        forceAi: true,
        reprocess,
        divideByQuantity,
      });
      const refreshedDoc = {
        ...refreshed,
        selected: refreshed.status === 'ready' || doc.selected,
        priceCacheVersion: VAULT_PRICE_CACHE_VERSION,
      };
      await cacheVaultDocument(refreshedDoc);
      const cacheKey = vaultListCacheKey(source, search, vaultSupplierIds);
      setDocuments((docs) => {
        const next = docs.map((d) =>
          d.id === doc.id && d.source === doc.source ? refreshedDoc : d,
        );
        writeVaultListCache(cacheKey, {
          documents: next,
          summary: {
            total: summary.total,
            ready: summary.ready,
            possibleDuplicates: summary.possibleDuplicates,
            needsSupplier: summary.needsSupplier,
            vaultTotal: summary.vaultTotal,
          },
        }).catch(() => {});
        return next;
      });
      setExpandedKey(`${doc.source}-${doc.id}`);
      if (refreshed.status === 'no_lines') {
        setError(refreshed.error || 'Nessuna riga estratta dal listino.');
      }
    } catch (e: any) {
      setError(e?.message || 'Errore analisi listino');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handlePreview = async (doc: VaultCatalogIngestDocument) => {
    setPreviewingId(doc.id);
    try {
      const blob = await api.fetchInventoryDocumentBlob(doc.id, doc.source);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      alert(e?.message || 'Impossibile aprire il documento');
    } finally {
      setPreviewingId(null);
    }
  };

  const handleAssignSupplier = async (doc: VaultCatalogIngestDocument, supplierId: string) => {
    if (!supplierId) return;
    setAssigningId(doc.id);
    try {
      await api.setInventoryDocumentSupplier(doc.id, doc.source, supplierId);
      onSupplierActivated?.();
      await loadPreview();
    } catch (e: any) {
      alert(e?.message || 'Errore collegamento fornitore');
    } finally {
      setAssigningId(null);
    }
  };

  const handleConfirm = async () => {
    const selected = documents.filter((d) => d.selected);
    if (!selected.length) {
      alert('Seleziona almeno un documento con fornitore collegato.');
      return;
    }

    const dupCount = selected.filter((d) => d.status === 'possible_duplicate').length;
    if (dupCount > 0) {
      const ok = window.confirm(
        `${dupCount} documento/i sembrano duplicati di un altro file. Vuoi saltarli e collegarli per verifica?`,
      );
      if (!ok) return;
    }

    setConfirming(true);
    setError(null);
    try {
      const result = await api.confirmSupplierPricingVaultIngest({
        documents: selected,
        linkDuplicates: true,
        skipDuplicateDocs: true,
      });
      alert(
        `Catalogo aggiornato: ${result.inserted} nuovi, ${result.updated} aggiornati, ${result.skipped} saltati (${result.documentsProcessed} documenti).`,
      );
      onIngestComplete?.();
      await loadPreview();
    } catch (e: any) {
      setError(e?.message || 'Errore import da vault');
    } finally {
      setConfirming(false);
    }
  };

  const handleForceIngest = async (doc: VaultCatalogIngestDocument) => {
    if (!window.confirm(`Importare comunque "${doc.filename}" nel catalogo?`)) return;
    setConfirming(true);
    try {
      const result = await api.forceSupplierPricingVaultIngest({ ...doc, selected: true });
      alert(`Importati ${result.inserted} nuovi, ${result.updated} aggiornati.`);
      onIngestComplete?.();
      await loadPreview();
    } catch (e: any) {
      alert(e?.message || 'Errore');
    } finally {
      setConfirming(false);
    }
  };

  const handleLinkDuplicate = async (doc: VaultCatalogIngestDocument) => {
    if (!doc.possibleDuplicateOf) return;
    try {
      await api.linkSupplierPricingVaultDuplicate({
        sourceId: doc.id,
        source: doc.source,
        duplicateOfId: doc.possibleDuplicateOf.id,
        duplicateOfSource: doc.possibleDuplicateOf.source,
      });
      await loadPreview();
    } catch (e: any) {
      alert(e?.message || 'Errore collegamento');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700 space-y-2">
        <p>
          I file caricati in <strong>Magazzino → Documenti</strong> vengono analizzati qui. Usa il
          pannello <strong>Fornitori vault</strong> a sinistra per scegliere quali fornitori
          includere — il filtro vale solo in questa scheda.
        </p>
        <p className="text-xs text-slate-500">
          {!vaultSupplierIds.length
            ? 'Seleziona almeno un fornitore a sinistra e clicca Applica filtro.'
            : 'Lista e prezzi già letti restano salvati nel browser. Leggi prezzi → Importa nel catalogo.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={source}
          onChange={(e) => setSource(e.target.value as typeof source)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="UPLOAD">Vault: caricati</option>
          <option value="EMAIL">Vault: da email</option>
          <option value="ALL">Tutti i documenti vault</option>
        </select>
        <input
          type="search"
          placeholder="Cerca nome file o fornitore…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] border border-slate-200 rounded-lg px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => loadPreview({ force: true })}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm hover:bg-slate-50"
        >
          {loading || refreshing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Aggiorna
        </button>
        {refreshing && hasCachedList && (
          <span className="text-xs text-slate-400">Sincronizzazione…</span>
        )}
        {selectableCount > 0 && (
          <button
            type="button"
            onClick={selectAllReady}
            className="text-sm text-emerald-700 hover:underline"
          >
            Seleziona tutti con fornitore ({selectableCount})
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xl font-bold text-slate-800">{summary.total}</div>
          <div className="text-xs text-slate-500">In questa lista</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3">
          <div className="text-xl font-bold text-emerald-700">{summary.ready}</div>
          <div className="text-xs text-emerald-600">Pronti da importare</div>
        </div>
        <div className="bg-violet-50 border border-violet-100 rounded-lg p-3">
          <div className="text-xl font-bold text-violet-700">{summary.needsSupplier}</div>
          <div className="text-xs text-violet-600">Senza fornitore</div>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
          <div className="text-xl font-bold text-amber-700">{summary.possibleDuplicates}</div>
          <div className="text-xs text-amber-600">Poss. duplicati</div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!vaultSupplierIds.length ? (
        <div className="text-center py-16 px-4 bg-white border border-dashed border-slate-200 rounded-2xl">
          <FileText className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="font-medium text-slate-700">Seleziona i fornitori da analizzare</p>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Nel pannello a sinistra spunta i fornitori e clicca <strong>Applica filtro</strong>.
          </p>
        </div>
      ) : loading && !hasCachedList ? (
        <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          Caricamento documenti…
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white border border-dashed border-slate-200 rounded-2xl">
          <FileText className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="font-medium text-slate-700">Nessun documento trovato</p>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Carica PDF o listini in <strong>Magazzino → Documenti</strong>, poi torna qui. Assicurati di
            aver salvato almeno un fornitore nel pannello a sinistra.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => {
            const key = `${doc.source}-${doc.id}`;
            const expanded = expandedKey === key;
            const supplierLabel =
              doc.supplierName ||
              pricingSuppliers.find((s) => s.id === doc.supplierId)?.name ||
              '—';

            return (
              <div
                key={key}
                className={`bg-white border rounded-xl overflow-hidden ${
                  doc.selected ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start gap-3 p-4">
                  <div className="pt-1">
                    <input
                      type="checkbox"
                      checked={doc.selected}
                      disabled={!canSelectDoc(doc)}
                      title={
                        canSelectDoc(doc)
                          ? 'Seleziona per analisi e import nel catalogo'
                          : doc.status === 'needs_supplier'
                            ? 'Collega un fornitore prima di selezionare'
                            : 'Documento non selezionabile'
                      }
                      onChange={(e) => toggleDoc(doc.id, doc.source, e.target.checked)}
                      className="rounded border-slate-300"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedKey(expanded ? null : key)}
                    className="p-1 text-slate-400 hover:text-slate-600"
                    aria-label={expanded ? 'Chiudi dettaglio' : 'Mostra righe'}
                  >
                    {expanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-900 break-all">{doc.filename}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[doc.status]}`}>
                        {STATUS_LABELS[doc.status]}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>{formatDate(doc.createdAt)}</span>
                      <span>{doc.detectedType || 'Tipo non rilevato'}</span>
                      <span>{doc.source === 'UPLOAD' ? 'Caricato' : 'Email'}</span>
                      {doc.lineCount > 0 && (
                        <span>
                          {doc.lineCount} righe · <strong className="text-emerald-700">{doc.newCount} nuovi</strong>
                          {doc.updateCount > 0 && (
                            <span className="text-blue-600"> · {doc.updateCount} aggiornamenti prezzo</span>
                          )}
                          {doc.noPriceCount > 0 && (
                            <span className="text-red-600"> · {doc.noPriceCount} senza prezzo</span>
                          )}
                        </span>
                      )}
                    </div>

                    {doc.status === 'needs_supplier' && pricingSuppliers.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-violet-700 font-medium">Fornitore:</span>
                        <select
                          className="text-sm border border-violet-200 rounded-lg px-2 py-1 bg-white"
                          defaultValue=""
                          disabled={assigningId === doc.id}
                          onChange={(e) => handleAssignSupplier(doc, e.target.value)}
                        >
                          <option value="">— Seleziona fornitore —</option>
                          {pricingSuppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        {assigningId === doc.id && <Loader2 className="w-4 h-4 animate-spin text-violet-600" />}
                      </div>
                    )}

                    {doc.status !== 'needs_supplier' && (
                      <div className="mt-1 text-sm text-slate-600">
                        Fornitore: <strong>{supplierLabel}</strong>
                      </div>
                    )}

                    {doc.possibleDuplicateOf && (
                      <div className="mt-2 text-xs text-amber-700 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Stesse righe di &quot;{doc.possibleDuplicateOf.filename}&quot;
                      </div>
                    )}
                    {doc.error && <div className="mt-1 text-xs text-red-600">{doc.error}</div>}
                    {doc.catalogIngest?.appliedAt && (
                      <div className="mt-1 text-xs text-slate-400">
                        Importato in catalogo il {formatDate(doc.catalogIngest.appliedAt)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1 shrink-0">
                    <button
                      type="button"
                      title="Apri PDF / anteprima file"
                      disabled={previewingId === doc.id}
                      onClick={() => handlePreview(doc)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 text-xs hover:bg-slate-50"
                    >
                      {previewingId === doc.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      Anteprima
                    </button>
                    {doc.supplierId && (
                        <button
                          type="button"
                          disabled={analyzingId === doc.id}
                          onClick={() =>
                            handlePrepare(doc, doc.status === 'already_ingested')
                          }
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-100 hover:bg-emerald-100"
                        >
                          {analyzingId === doc.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          Leggi prezzi
                        </button>
                      )}
                    {doc.possibleDuplicateOf && (
                      <>
                        <button
                          type="button"
                          title="Collega come duplicato"
                          onClick={() => handleLinkDuplicate(doc)}
                          className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 border border-amber-100"
                        >
                          <Link2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleForceIngest(doc)}
                          className="px-2 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-100 hover:bg-emerald-100"
                        >
                          Importa comunque
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {expanded && doc.priceRows && doc.priceRows.length > 0 && (
                  <div className="px-4 pb-4 border-t border-slate-100 bg-slate-50/50">
                    <p className="text-xs font-medium text-slate-500 uppercase pt-3 mb-1">
                      Prezzi letti dal documento
                    </p>
                    <SimplePricePreview
                      rows={doc.priceRows}
                      pricedCount={doc.pricedCount}
                      parseMethod={doc.parseMethod}
                      divideByQuantity={doc.divideByQuantity}
                    />
                    {doc.reviewRows && doc.reviewRows.length > 0 && (
                      <details className="mt-3">
                        <summary className="text-xs text-slate-500 cursor-pointer">
                          Dettaglio import catalogo ({doc.newCount} nuovi, {doc.updateCount} aggiornamenti)
                        </summary>
                        <LinePreview rows={doc.reviewRows} />
                      </details>
                    )}
                  </div>
                )}
                {expanded && (!doc.priceRows || doc.priceRows.length === 0) && (
                  <div className="px-4 pb-4 border-t border-slate-100 text-sm text-slate-500">
                    Nessun prezzo ancora. Clicca <strong>Leggi prezzi</strong> — il sistema chiederà se
                    dividere l&apos;importo riga per la quantità (es. listini Gaboli) o usare il prezzo
                    unitario.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        disabled={confirming || selectedCount === 0}
        onClick={handleConfirm}
        className="w-full py-3 bg-emerald-700 text-white rounded-xl font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        {confirming ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Upload className="w-4 h-4" />
        )}
        Importa nel catalogo ({selectedCount} selezionati)
      </button>

      {pending && (
        <MapEditorConfirmDialog
          open
          title={pending.title}
          message={pending.message}
          confirmLabel={pending.confirmLabel}
          cancelLabel={pending.cancelLabel}
          danger={pending.danger}
          onConfirm={confirmPending}
          onCancel={cancelPending}
        />
      )}
    </div>
  );
};
