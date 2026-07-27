import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Upload, X } from 'lucide-react';
import { api } from '@cms/services/api';
import type { CatalogImportPreview, CatalogImportReviewRow } from '@cms/types/catalog';
import { CATALOG_IMPORT_TEMPLATES, resolveImportSource } from '@cms/utils/catalogImportTemplates';
import {
  applyColumnMapping,
  deleteTemplate,
  getTemplatesForSupplier,
  guessMappingFromHeaders,
  saveTemplate,
  type CatalogColumnMapping,
  type CatalogImportTemplate,
} from '@cms/utils/catalogImportColumnTemplates';
import { isLikelyMetelFile } from '@cms/utils/metelParser';

export interface CatalogIngestResult {
  inserted: number;
  updated: number;
  skipped: number;
  supplierCatalogId?: string;
}

export interface CatalogIngestWizardProps {
  defaultSupplierId?: string;
  /** Limita i fornitori nel picker (es. whitelist prezzi fornitori) */
  supplierIdsFilter?: string[];
  catalogNameDefault?: string;
  onComplete?: (result: CatalogIngestResult) => void;
  onCancel?: () => void;
  /** Nasconde header interno quando usato in modal */
  compact?: boolean;
}

const STATUS_LABELS: Record<CatalogImportReviewRow['status'], string> = {
  new: 'Nuovo',
  update: 'Aggiorna',
  duplicate: 'Duplicato',
  noPrice: 'Senza prezzo',
  fileDuplicate: 'Dup. file',
  possible_match: 'Da revisionare',
};

const STATUS_STYLES: Record<CatalogImportReviewRow['status'], string> = {
  new: 'bg-emerald-100 text-emerald-700',
  update: 'bg-blue-100 text-blue-700',
  duplicate: 'bg-amber-100 text-amber-700',
  noPrice: 'bg-red-100 text-red-700',
  fileDuplicate: 'bg-slate-100 text-slate-600',
  possible_match: 'bg-orange-100 text-orange-800',
};

export const CatalogIngestWizard: React.FC<CatalogIngestWizardProps> = ({
  defaultSupplierId,
  supplierIdsFilter,
  catalogNameDefault = 'Listino 2026',
  onComplete,
  onCancel,
  compact = false,
}) => {
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [supplierId, setSupplierId] = useState(defaultSupplierId || '');
  const [catalogName, setCatalogName] = useState(catalogNameDefault);
  const [templateId, setTemplateId] = useState('excel-generic');
  const [preview, setPreview] = useState<CatalogImportPreview | null>(null);
  const [reviewRows, setReviewRows] = useState<CatalogImportReviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<CatalogImportTemplate[]>([]);
  const [selectedColumnTemplateId, setSelectedColumnTemplateId] = useState('');
  const [useSavedMapping, setUseSavedMapping] = useState(false);
  const [lastSheetHeaders, setLastSheetHeaders] = useState<string[]>([]);
  const [lastColumnMapping, setLastColumnMapping] = useState<CatalogColumnMapping | null>(null);
  const [importSource, setImportSource] = useState<string>('excel');
  const [lastFileName, setLastFileName] = useState('');

  useEffect(() => {
    if (supplierId) {
      setSavedTemplates(getTemplatesForSupplier(supplierId));
      setSelectedColumnTemplateId('');
    }
  }, [supplierId]);

  useEffect(() => {
    api.getSuppliers().then((all) => {
      const filtered = supplierIdsFilter?.length
        ? all.filter((s) => supplierIdsFilter.includes(s.id))
        : all;
      setSuppliers(filtered);
      if (defaultSupplierId && filtered.some((s) => s.id === defaultSupplierId)) {
        setSupplierId(defaultSupplierId);
      } else if (filtered[0]) {
        setSupplierId(filtered[0].id);
      }
    });
  }, [defaultSupplierId, supplierIdsFilter]);

  const runPreview = async (rows: CatalogImportReviewRow[] | null, source: string, extra?: { metelContent?: string }) => {
    if (!supplierId) {
      alert('Seleziona fornitore');
      return;
    }
    setImportSource(source);
    setLoading(true);
    try {
      const result = await api.previewCatalogImport({
        supplierId,
        rows: rows || undefined,
        source,
        metelContent: extra?.metelContent,
      });
      setPreview(result.preview);
      setReviewRows(result.rows || []);
      setTotal(result.total);
    } catch (e: any) {
      alert('Errore import: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExcel = async (file: File) => {
    setLoading(true);
    setLastFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      const XLSX = await import('xlsx');
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(sheet) as Record<string, unknown>[];
      const headers = jsonData.length ? Object.keys(jsonData[0]) : [];
      setLastSheetHeaders(headers);

      const columnTpl = savedTemplates.find((t) => t.id === selectedColumnTemplateId);
      let rows: Array<Record<string, unknown>>;

      if (useSavedMapping && columnTpl) {
        rows = applyColumnMapping(jsonData, columnTpl.mapping);
        setLastColumnMapping(columnTpl.mapping);
      } else {
        const extracted = await api.parseExcelCatalogWithAI(jsonData);
        const guessed = guessMappingFromHeaders(headers);
        setLastColumnMapping(guessed);
        rows = (extracted?.products || extracted || []).map((r: any) => ({
          supplierCode: r.supplierCode || r.code,
          name: r.name,
          collection: r.collection,
          listPrice: r.listPrice,
          unit: r.unit || 'pz',
          typeHint: r.category,
          format: r.format,
          ean: r.ean,
        }));
      }

      await runPreview(rows as unknown as CatalogImportReviewRow[], resolveImportSource(templateId, 'excel'));
    } catch (e: any) {
      alert('Errore import: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMetel = async (file: File) => {
    setLoading(true);
    setLastFileName(file.name);
    try {
      const content = await file.text();
      if (!isLikelyMetelFile(content, file.name)) {
        alert('Il file non sembra un listino METEL (tracciato 177 caratteri).');
        return;
      }
      const parsed = await api.parseMetelCatalog(content);
      await runPreview(parsed.rows as unknown as CatalogImportReviewRow[], 'metel');
    } catch (e: any) {
      alert('Errore METEL: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (file: File) => {
    const fn = file.name.toLowerCase();
    if (templateId === 'metel' || /\.(txt|lsg|lsp)$/.test(fn)) {
      handleMetel(file);
    } else {
      handleExcel(file);
    }
  };

  const handleSaveColumnTemplate = () => {
    if (!supplierId || !lastColumnMapping || !lastSheetHeaders.length) {
      alert('Carica prima un file Excel per rilevare le colonne.');
      return;
    }
    const name = window.prompt('Nome template mappatura (es. Listino Grohe 2026):');
    if (!name?.trim()) return;
    const saved = saveTemplate({
      supplierId,
      name: name.trim(),
      mapping: lastColumnMapping,
      headerRow: 0,
    });
    setSavedTemplates(getTemplatesForSupplier(supplierId));
    setSelectedColumnTemplateId(saved.id);
    setUseSavedMapping(true);
  };

  const handleDeleteColumnTemplate = () => {
    if (!selectedColumnTemplateId) return;
    if (!window.confirm('Eliminare questo template di mappatura?')) return;
    deleteTemplate(selectedColumnTemplateId);
    setSavedTemplates(getTemplatesForSupplier(supplierId));
    setSelectedColumnTemplateId('');
    setUseSavedMapping(false);
  };

  const handleTemplatePreview = async () => {
    if (templateId === 'weiss-stern-json') {
      await runPreview(null, 'weiss-stern-json');
    } else {
      alert('Carica un file Excel/CSV con il pulsante sopra per questo modello.');
    }
  };

  const toggleRow = (code: string, field: 'selected' | 'markToVerify', value: boolean) => {
    setReviewRows((rows) => rows.map((r) => (r.supplierCode === code ? { ...r, [field]: value } : r)));
  };

  const updateRow = (code: string, patch: Partial<CatalogImportReviewRow>) => {
    setReviewRows((rows) => rows.map((r) => (r.supplierCode === code ? { ...r, ...patch } : r)));
  };

  const selectedCount = useMemo(() => reviewRows.filter((r) => r.selected).length, [reviewRows]);

  const filteredRows = useMemo(() => {
    if (!filterStatus) return reviewRows;
    return reviewRows.filter((r) => r.status === filterStatus);
  }, [reviewRows, filterStatus]);

  const handleConfirm = async () => {
    if (!supplierId) {
      alert('Seleziona fornitore');
      return;
    }
    const toImport = reviewRows.filter((r) => r.selected);
    if (!toImport.length) {
      alert('Seleziona almeno una riga da importare');
      return;
    }
    setLoading(true);
    try {
      const source =
        templateId === 'weiss-stern-json'
          ? 'weiss-stern-json'
          : importSource || resolveImportSource(templateId, 'excel');
      const result = await api.confirmCatalogImport({
        supplierId,
        catalogName,
        rows: toImport,
        source,
        priceSourceRef: lastFileName || catalogName,
      });
      onComplete?.({
        inserted: result.inserted,
        updated: result.updated,
        skipped: result.skipped ?? 0,
        supplierCatalogId: result.supplierCatalogId,
      });
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const selectNewAndUpdates = () => {
    setReviewRows((rows) =>
      rows.map((r) => ({
        ...r,
        selected:
          r.status === 'new' ||
          r.status === 'update' ||
          r.status === 'noPrice' ||
          (r.status === 'possible_match' && (r.confidence ?? 0) >= 0.88),
      })),
    );
  };

  const reviewQueueCount = preview?.possibleMatches?.length ?? 0;

  return (
    <div className={compact ? 'space-y-4' : 'max-w-5xl space-y-6'}>
      {!compact && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
          Carica il listino fornitore: i codici già presenti nel catalogo vengono ignorati; se cambiano
          prezzo o nome, puoi aggiornarli dall&apos;anteprima.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 space-y-4">
        {onCancel && (
          <div className="flex justify-end">
            <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs uppercase font-bold text-slate-400">Fornitore</label>
            <select
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase font-bold text-slate-400">Nome listino</label>
            <input
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={catalogName}
              onChange={(e) => setCatalogName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs uppercase font-bold text-slate-400">Modello fornitore</label>
            <select
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              {CATALOG_IMPORT_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          {CATALOG_IMPORT_TEMPLATES.find((t) => t.id === templateId)?.description}
        </p>

        {templateId !== 'weiss-stern-json' && templateId !== 'metel' && savedTemplates.length > 0 && (
          <div className="flex flex-wrap gap-3 items-end border-t border-slate-100 pt-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs uppercase font-bold text-slate-400">Mappatura salvata</label>
              <select
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                value={selectedColumnTemplateId}
                onChange={(e) => {
                  setSelectedColumnTemplateId(e.target.value);
                  setUseSavedMapping(!!e.target.value);
                }}
              >
                <option value="">— Parsing AI (default) —</option>
                {savedTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 pb-2">
              <input
                type="checkbox"
                checked={useSavedMapping}
                onChange={(e) => setUseSavedMapping(e.target.checked)}
              />
              Usa mappatura (no AI)
            </label>
            {selectedColumnTemplateId && (
              <button
                type="button"
                onClick={handleDeleteColumnTemplate}
                className="text-xs text-rose-600 hover:underline pb-2"
              >
                Elimina template
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-sm font-medium">
            <Upload size={16} />
            {templateId === 'metel' ? 'Carica METEL (.txt/.lsg)' : 'Carica Excel / CSV'}
            <input
              type="file"
              accept={templateId === 'metel' ? '.txt,.lsg,.lsp' : '.xlsx,.xls,.csv,.txt,.lsg'}
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />
          </label>
          {lastColumnMapping && templateId !== 'metel' && (
            <button
              type="button"
              onClick={handleSaveColumnTemplate}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50"
            >
              <Save size={16} />
              Salva mappatura colonne
            </button>
          )}
          {templateId === 'weiss-stern-json' && (
            <button
              type="button"
              onClick={handleTemplatePreview}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50"
            >
              Anteprima modello Weiss-Stern
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="animate-spin" size={18} /> Elaborazione...
        </div>
      )}

      {preview && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 space-y-4">
          <h3 className="font-semibold text-slate-900">
            Anteprima import ({total} righe · {selectedCount} selezionate)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-center">
            <div className="bg-emerald-50 rounded-lg p-3">
              <div className="text-xl font-bold text-emerald-700">{preview.newProducts.length}</div>
              <div className="text-xs text-emerald-600">Nuovi</div>
            </div>
            <div className="bg-blue-50 rounded-lg p-3">
              <div className="text-xl font-bold text-blue-700">{preview.updatedProducts.length}</div>
              <div className="text-xs text-blue-600">Aggiornati</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-3">
              <div className="text-xl font-bold text-orange-700">{reviewQueueCount}</div>
              <div className="text-xs text-orange-600">Da revisionare</div>
            </div>
            <div className="bg-amber-50 rounded-lg p-3">
              <div className="text-xl font-bold text-amber-700">{preview.duplicates.length}</div>
              <div className="text-xs text-amber-600">Ignorati</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xl font-bold text-slate-600">{preview.fileDuplicates?.length ?? 0}</div>
              <div className="text-xs text-slate-500">Dup. file</div>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <div className="text-xl font-bold text-red-700">{preview.noPrice.length}</div>
              <div className="text-xs text-red-600">Senza prezzo</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-slate-500">Filtra:</span>
            {['', 'new', 'update', 'possible_match', 'duplicate', 'fileDuplicate', 'noPrice'].map((s) => (
              <button
                key={s || 'all'}
                type="button"
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  filterStatus === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {s ? STATUS_LABELS[s as CatalogImportReviewRow['status']] : 'Tutti'}
              </button>
            ))}
            <button type="button" onClick={selectNewAndUpdates} className="ml-auto text-xs text-blue-600">
              Seleziona nuovi + aggiornati
            </button>
            <button
              type="button"
              onClick={() =>
                setReviewRows((rows) =>
                  rows.map((r) => ({
                    ...r,
                    selected: r.status === 'possible_match' ? true : r.selected,
                  })),
                )
              }
              className="text-xs text-orange-600"
            >
              Seleziona coda revisione
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="p-2 text-left">✓</th>
                  <th className="p-2 text-left">Codice</th>
                  <th className="p-2 text-left">Nome</th>
                  <th className="p-2 text-left">Collezione</th>
                  <th className="p-2 text-left">Prezzo</th>
                  <th className="p-2 text-left">Stato</th>
                  <th className="p-2 text-left hidden md:table-cell">Conf.</th>
                  <th className="p-2 text-left hidden lg:table-cell">Nota</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={`${row.supplierCode}-${row.normalizedCode}`} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        disabled={row.status === 'duplicate' || row.status === 'fileDuplicate'}
                        onChange={(e) => toggleRow(row.supplierCode, 'selected', e.target.checked)}
                      />
                    </td>
                    <td className="p-2 font-mono text-xs">{row.supplierCode}</td>
                    <td className="p-2">{row.name}</td>
                    <td className="p-2">
                      <input
                        className="w-full min-w-[100px] border border-slate-200 rounded px-1 py-0.5 text-xs"
                        value={row.collection}
                        onChange={(e) => updateRow(row.supplierCode, { collection: e.target.value })}
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        step="0.01"
                        className="w-20 border border-slate-200 rounded px-1 py-0.5 text-xs"
                        value={row.listPrice ?? ''}
                        onChange={(e) =>
                          updateRow(row.supplierCode, {
                            listPrice: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                      />
                    </td>
                    <td className="p-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[row.status]}`}>
                        {STATUS_LABELS[row.status]}
                      </span>
                    </td>
                    <td className="p-2 text-xs text-slate-500 hidden md:table-cell">
                      {row.confidence != null ? `${Math.round(row.confidence * 100)}%` : '—'}
                    </td>
                    <td className="p-2 text-xs text-slate-500 hidden lg:table-cell max-w-[220px]">
                      <div className="truncate">{row.matchNote}</div>
                      {row.status === 'possible_match' && row.fuzzyCandidateName && (
                        <div className="text-[10px] text-orange-600 truncate">
                          → {row.fuzzyCandidateName}
                        </div>
                      )}
                      {row.ean && (
                        <div className="text-[10px] text-slate-400 font-mono">EAN {row.ean}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading || selectedCount === 0}
            className="w-full py-3 bg-slate-900 text-white rounded-lg font-medium disabled:opacity-50"
          >
            Importa {selectedCount} righe nel catalogo
          </button>
        </div>
      )}
    </div>
  );
};
