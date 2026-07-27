import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2, ChevronDown, Cpu, Loader2, Plus, Sparkles, Trash2, Truck, FileText, Layers,
  Brain, GraduationCap, Wand2,
} from 'lucide-react';
import type {
  DocumentParseIdentity,
  DocumentParseIdentityPreview,
  DocumentParseMeta,
  ParsedDocumentLine,
  ParserLearnSummary,
  VaultDocument,
} from '@cms/types';
import { api } from '@cms/services/api';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import { useMaterialCategories } from '@cms/hooks/useMaterialCategories';
import { categoryUsesSqm } from '@cms/utils/materialCategories';
import { DdtMeasureInput } from './DdtMeasureInput';
import type { MaterialCategory } from '@cms/types';

type ApplyMode = 'DDT' | 'FATTURA' | 'BOTH';

function lineUsesSqm(line: ParsedDocumentLine, categories: MaterialCategory[]): boolean {
  return line.unitType === 'SQM' || categoryUsesSqm(line.category || 'GRES', categories);
}

function emptyLine(): ParsedDocumentLine {
  return {
    description: '',
    code: '',
    unitType: 'SQM',
    category: 'GRES',
    boxes: 0,
    totalSqm: 0,
    pieces: 0,
    lineConfidence: 1,
    originalDescription: '',
  };
}

function normalizePreviewLines(items: ParsedDocumentLine[]): ParsedDocumentLine[] {
  return items.map((i) => ({
    ...i,
    lineConfidence: i.lineConfidence ?? 0.55,
    originalDescription: i.originalDescription || i.description,
  }));
}

function linesFromIdentity(identity?: DocumentParseIdentityPreview): ParsedDocumentLine[] {
  if (!identity?.available) return [];
  if (identity.itemDetails?.length) return normalizePreviewLines(identity.itemDetails);

  const ddtItems = (identity.ddtParsed as { items?: ParsedDocumentLine[] })?.items || [];
  const invItems = (identity.invParsed as { items?: ParsedDocumentLine[] })?.items || [];
  const sourceItems = ddtItems.length > 0 ? ddtItems : invItems;
  return normalizePreviewLines(sourceItems);
}

function ddtNumberFromIdentity(identity?: DocumentParseIdentityPreview): string {
  if (!identity) return '';
  const inv = identity.invParsed as { linkedDdtNumber?: string } | undefined;
  const ddt = identity.ddtParsed as { documentNumber?: string } | undefined;
  return inv?.linkedDdtNumber || ddt?.documentNumber || '';
}

interface DocumentLineReviewPanelProps {
  doc: VaultDocument;
  supplierId?: string;
  onDocUpdated?: (doc: VaultDocument) => void;
  onProcessWithAi?: () => void;
  onSetType?: (type: string) => void | Promise<void>;
}

const DOCUMENT_TYPES = [
  { id: 'DDT', label: 'Solo DDT' },
  { id: 'FATTURA', label: 'Solo fattura' },
  { id: 'FATTURA+DDT', label: 'Fattura + DDT', highlight: true },
] as const;

export const DocumentLineReviewPanel: React.FC<DocumentLineReviewPanelProps> = ({
  doc,
  supplierId,
  onDocUpdated,
  onProcessWithAi,
  onSetType,
}) => {
  const { organization } = useOrganization();
  const { categories: materialCategories } = useMaterialCategories();
  const geminiEnabled = organization?.settings?.features?.geminiAi === true;

  const [docType, setDocType] = useState(doc.detectedType || '');
  const [typeSaving, setTypeSaving] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lines, setLines] = useState<ParsedDocumentLine[]>([]);
  const [parserLines, setParserLines] = useState<ParsedDocumentLine[]>([]);
  const [aiLines, setAiLines] = useState<ParsedDocumentLine[]>([]);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [activeSource, setActiveSource] = useState<DocumentParseIdentity>('parser');
  const [linkedDdtHint, setLinkedDdtHint] = useState('');
  const [manualDdtNumber, setManualDdtNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [parseMeta, setParseMeta] = useState<DocumentParseMeta | null>(null);
  const [learnInfo, setLearnInfo] = useState<ParserLearnSummary | null>(null);
  const loadedForRef = useRef<string | null>(null);

  useEffect(() => {
    setDocType(doc.detectedType || '');
  }, [doc.detectedType, doc.id]);

  const applySourceLines = useCallback((source: DocumentParseIdentity, parser: ParsedDocumentLine[], ai: ParsedDocumentLine[]) => {
    if (source === 'ai' && ai.length) {
      setLines(ai.map((l) => ({ ...l })));
      setActiveSource('ai');
      return;
    }
    if (parser.length) {
      setLines(parser.map((l) => ({ ...l })));
      setActiveSource('parser');
      return;
    }
    if (ai.length) {
      setLines(ai.map((l) => ({ ...l })));
      setActiveSource('ai');
      return;
    }
    setLines([]);
    setActiveSource('parser');
  }, []);

  const loadPreview = useCallback(async (_forceAi = false, force = false, typeOverride?: string) => {
    if (dirty && !force) return;
    setLoading(true);
    setError(null);
    if (force) setSavedMsg(null);
    const activeType = typeOverride || docType || doc.detectedType || undefined;
    try {
      const result = await api.previewInventoryDocumentParse(doc.id, doc.source, {
        supplierId: supplierId || doc.linkedSupplierId || undefined,
        detectedType: activeType,
      });
      if (!result.ok) {
        setError('Anteprima non disponibile');
        return;
      }

      const parser = linesFromIdentity(result.parser);
      const ai = linesFromIdentity(result.ai);
      const aiReady = result.ai?.available === true || ai.length > 0;
      setParserLines(parser);
      setAiLines(ai);
      setAiAvailable(aiReady);
      setParseMeta((result.parseMeta as DocumentParseMeta) || null);

      const metaSource = (result.parseMeta as { activeSource?: DocumentParseIdentity })?.activeSource;
      const defaultSource: DocumentParseIdentity =
        metaSource === 'ai' && ai.length ? 'ai' : 'parser';
      applySourceLines(defaultSource, parser, ai);

      const ddtNum =
        ddtNumberFromIdentity(result.parser) ||
        ddtNumberFromIdentity(result.ai) ||
        ddtNumberFromIdentity({ ddtParsed: result.ddtParsed, invParsed: result.invParsed, available: true });
      setLinkedDdtHint(ddtNum);
      if (!manualDdtNumber && ddtNum) setManualDdtNumber(ddtNum);
      loadedForRef.current = `${doc.source}:${doc.id}:${doc.processingLog?.summary || doc.vaultStatus || 'preview'}`;
      setDirty(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore anteprima');
    } finally {
      setLoading(false);
    }
  }, [doc.id, doc.source, doc.linkedSupplierId, doc.detectedType, doc.processingLog?.summary, doc.vaultStatus, supplierId, dirty, applySourceLines, manualDdtNumber, docType]);

  const handleSetDocType = async (type: string) => {
    setTypeSaving(true);
    setError(null);
    try {
      if (onSetType) {
        await onSetType(type);
      } else {
        await api.setInventoryDocumentType(doc.id, doc.source, type);
      }
      setDocType(type);
      onDocUpdated?.({ ...doc, detectedType: type });
      await loadPreview(false, true, type);
      setSavedMsg(
        type === 'FATTURA+DDT'
          ? 'Tipo Fattura + DDT — rilettura con estrazione righe e rif. DDT'
          : `Tipo impostato: ${type}`,
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore classificazione');
    } finally {
      setTypeSaving(false);
    }
  };

  useEffect(() => {
    const revision = doc.processingLog?.summary || doc.vaultStatus || '';
    const key = `${doc.source}:${doc.id}:${revision}`;
    if (loadedForRef.current !== key) {
      loadPreview(false, true);
    }
  }, [doc.id, doc.source, doc.processingLog?.summary, doc.vaultStatus, loadPreview]);

  const switchSource = (source: DocumentParseIdentity) => {
    if (source === 'ai' && !aiLines.length) return;
    if (source === 'parser' && !parserLines.length) return;
    applySourceLines(source, parserLines, aiLines);
  };

  const updateLine = (idx: number, patch: Partial<ParsedDocumentLine>) => {
    setDirty(true);
    setActiveSource('manual');
    setLines((prev) => prev.map((l, i) => {
      if (i !== idx) return l;
      const next = { ...l, ...patch };
      if (patch.category !== undefined) {
        next.unitType = categoryUsesSqm(next.category || 'GRES', materialCategories) ? 'SQM' : 'PIECES';
      }
      return next;
    }));
  };

  const updateBoxes = (idx: number, raw: string) => {
    const line = lines[idx];
    const boxes = Math.max(0, parseInt(raw, 10) || 0);
    const patch: Partial<ParsedDocumentLine> = { boxes };
    const prevBoxes = Number(line.boxes) || 0;
    const prevSqm = Number(line.totalSqm) || 0;
    if (prevBoxes > 0 && prevSqm > 0 && boxes > 0) {
      const m2PerBox = prevSqm / prevBoxes;
      patch.totalSqm = Number((boxes * m2PerBox).toFixed(2));
    }
    updateLine(idx, patch);
  };

  const addLine = () => {
    setDirty(true);
    setActiveSource('manual');
    setLines((prev) => [...prev, emptyLine()]);
  };

  const removeLine = (idx: number) => {
    setDirty(true);
    setActiveSource('manual');
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const mergeDocFromProcess = async (processResult: {
    ok?: boolean;
    vaultStatus?: string;
    processingLog?: VaultDocument['processingLog'];
    linkedShipmentId?: string;
    linkedInvoiceId?: string;
    error?: string;
  }) => {
    if (!processResult?.ok) {
      setError(processResult.error || 'Import fallito');
      return false;
    }
    setSavedMsg('Import completato');
    setDirty(false);
    onDocUpdated?.({
      ...doc,
      vaultStatus: (processResult.vaultStatus as VaultDocument['vaultStatus']) || doc.vaultStatus,
      processingLog: processResult.processingLog || doc.processingLog,
      linkedShipmentId: processResult.linkedShipmentId || doc.linkedShipmentId,
      linkedInvoiceId: processResult.linkedInvoiceId || doc.linkedInvoiceId,
    });
    return true;
  };

  const resolveChosenSource = (): 'parser' | 'ai' | 'human' => {
    if (activeSource === 'ai') return 'ai';
    if (activeSource === 'parser') return 'parser';
    return 'human';
  };

  const handleImport = async (applyMode: ApplyMode, learnOnly = false) => {
    const validLines = lines.filter((l) => l.description?.trim());
    if (!validLines.length) {
      setError('Aggiungi almeno una riga con descrizione');
      return;
    }
    if (applyMode !== 'FATTURA' && !manualDdtNumber.trim() && !linkedDdtHint) {
      setError('Inserisci il numero DDT per creare/aggiornare il carico');
      return;
    }

    setSaving(true);
    setError(null);
    setLearnInfo(null);
    try {
      const chosenSource = resolveChosenSource();
      const payload = {
        lines: validLines.map((l) => ({
          ...l,
          originalDescription: l.originalDescription || l.description,
        })),
        supplierId: supplierId || doc.linkedSupplierId || undefined,
        applyDocument: !learnOnly,
        applyMode: learnOnly ? undefined : applyMode,
        manualDdtNumber: manualDdtNumber.trim() || linkedDdtHint || undefined,
        chosenSource,
        parserLines: parserLines.length ? parserLines : undefined,
        aiLines: aiLines.length ? aiLines : undefined,
        detectedType: docType || doc.detectedType || undefined,
      };

      const result = await api.confirmInventoryDocumentLines(doc.id, doc.source, payload);
      if (result.learnSummary) setLearnInfo(result.learnSummary);
      if (learnOnly) {
        const learnLabel =
          chosenSource === 'ai'
            ? 'Parser aggiornato dalle correzioni AI'
            : 'Correzioni memorizzate per il parser';
        setSavedMsg(learnLabel);
        return;
      }
      if (result.processResult) {
        await mergeDocFromProcess(result.processResult);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore import');
    } finally {
      setSaving(false);
    }
  };

  const sourceLabel =
    activeSource === 'ai'
      ? 'AI Gemini'
      : activeSource === 'manual'
        ? 'Modifica manuale'
        : 'Parser deterministico';

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3 py-2 border-b border-amber-100 bg-amber-50/60 space-y-2">
        <p className="text-[11px] font-bold text-amber-900">
          Tipo documento
          {docType === 'FATTURA+DDT' && (
            <span className="ml-2 font-normal text-amber-700">— fattura con rif. DDT e righe merce</span>
          )}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DOCUMENT_TYPES.map((dt) => {
            const { id, label } = dt;
            const highlight = 'highlight' in dt ? dt.highlight : false;
            return (
            <button
              key={id}
              type="button"
              disabled={typeSaving || loading}
              onClick={() => handleSetDocType(id)}
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-colors disabled:opacity-50 ${
                docType === id
                  ? highlight
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-800 text-white border-slate-800'
                  : highlight
                    ? 'bg-white text-amber-800 border-amber-300 hover:bg-amber-100'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
            );
          })}
        </div>
        {docType !== 'FATTURA+DDT' && (
          <p className="text-[10px] text-amber-800/80">
            PDF con fattura e rif. DDT ma senza righe? Seleziona <strong>Fattura + DDT</strong> per forzare parser e AI.
          </p>
        )}
      </div>

      <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-slate-50">
        <button
          type="button"
          onClick={addLine}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
        >
          <Plus size={12} /> Riga
        </button>

        <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => switchSource('parser')}
            disabled={!parserLines.length}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold ${
              activeSource === 'parser'
                ? 'bg-slate-800 text-white'
                : 'text-slate-600 hover:bg-slate-50 disabled:opacity-40'
            }`}
          >
            <Cpu size={11} /> Parser
            {parserLines.length > 0 && (
              <span className="opacity-80">({parserLines.length})</span>
            )}
          </button>
          {geminiEnabled && (
            <button
              type="button"
              onClick={() => switchSource('ai')}
              disabled={!aiAvailable || !aiLines.length}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold border-l border-slate-200 ${
                activeSource === 'ai'
                  ? 'bg-violet-600 text-white'
                  : 'text-violet-700 hover:bg-violet-50 disabled:opacity-40'
              }`}
            >
              <Sparkles size={11} /> AI
              {aiLines.length > 0 && (
                <span className="opacity-80">({aiLines.length})</span>
              )}
            </button>
          )}
        </div>

        <span className="text-[10px] font-bold text-slate-500 ml-auto">
          {sourceLabel} · {lines.length} righe{loading ? ' · lettura…' : ''}
        </span>
      </div>

      <div className="p-3 space-y-2 max-h-[420px] overflow-y-auto">
        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg px-2 py-1.5">{error}</p>
        )}
        {savedMsg && (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-2 py-1.5 flex items-center gap-1">
            <CheckCircle2 size={12} /> {savedMsg}
          </p>
        )}

        {parseMeta?.classificationReason && (
          <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-2 text-[11px] text-indigo-900 space-y-1">
            <div className="flex items-center gap-1 font-bold">
              <Wand2 size={12} /> Cosa ho fatto
            </div>
            <p className="leading-snug">{parseMeta.classificationReason}</p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {typeof parseMeta.supplierTrust === 'number' && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700">
                  Affidabilità parser: {Math.round((parseMeta.supplierTrust || 0) * 100)}%
                </span>
              )}
              {parseMeta.parserTrusted ? (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                  <Brain size={10} /> Fornitore appreso — AI non necessaria
                </span>
              ) : (
                parseMeta.usedAi && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 inline-flex items-center gap-1">
                    <Sparkles size={10} /> AI usata come insegnante
                  </span>
                )
              )}
            </div>
          </div>
        )}

        {learnInfo && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-900 space-y-1">
            <div className="flex items-center gap-1 font-bold">
              <GraduationCap size={13} /> Il parser ha imparato
            </div>
            <ul className="space-y-0.5 list-disc list-inside marker:text-emerald-400">
              {learnInfo.lineMemories > 0 && <li>+{learnInfo.lineMemories} righe memorizzate</li>}
              {learnInfo.layoutUpdated && (
                <li>
                  Layout fornitore aggiornato
                  {learnInfo.layoutSource === 'ai' ? ' (ricetta AI)' : ''}
                  {learnInfo.layoutMatched ? ` · ${learnInfo.layoutMatched} righe` : ''}
                </li>
              )}
              {learnInfo.combinedFatturaDdt && <li>Riconosciuto come fornitore con Fattura + DDT</li>}
              {learnInfo.ddtPatternsLearned > 0 && <li>Nuovo riferimento DDT appreso</li>}
              {typeof learnInfo.deterministicTrust === 'number' && (
                <li>Affidabilità parser ora: {Math.round((learnInfo.deterministicTrust || 0) * 100)}%</li>
              )}
            </ul>
          </div>
        )}

        {dirty && activeSource === 'manual' && (
          <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1.5 flex items-center gap-1">
            <GraduationCap size={11} /> Le tue correzioni insegneranno al parser quando salvi o importi.
          </p>
        )}

        {geminiEnabled && aiAvailable && parserLines.length > 0 && aiLines.length > 0 && activeSource !== 'manual' && (
          <p className="text-[10px] text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5">
            Confronta Parser e AI: scegli la versione giusta, poi importa. Se il parser sbaglia, usa AI e conferma — il parser imparerà.
          </p>
        )}

        {lines.length === 0 && !loading && (
          <div className="text-center py-4 space-y-2">
            <p className="text-xs text-slate-500">Nessuna riga estratta. Aggiungi manualmente o rileggi il PDF.</p>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 text-white"
            >
              <Plus size={12} /> Prima riga
            </button>
          </div>
        )}

        {lines.map((line, idx) => {
          const usesSqm = lineUsesSqm(line, materialCategories);
          const hasColli = usesSqm || Number(line.boxes) > 0;
          const lowConf = (line.lineConfidence ?? 1) < 0.65;
          const gridCols = hasColli
            ? 'grid-cols-[1fr_56px_44px_44px_52px]'
            : 'grid-cols-[1fr_56px_44px_52px]';
          return (
            <div key={idx} className="flex gap-1.5 items-start group">
              <div className={`flex-1 grid gap-1.5 ${gridCols}`}>
                <input
                  value={line.description || ''}
                  onChange={(e) => updateLine(idx, { description: e.target.value })}
                  className="col-span-1 text-sm p-1.5 border border-slate-200 rounded-lg min-w-0"
                  placeholder="Descrizione prodotto"
                />
                <input
                  value={line.code || ''}
                  onChange={(e) => updateLine(idx, { code: e.target.value })}
                  className="text-xs p-1.5 border border-slate-200 rounded-lg"
                  placeholder="Codice"
                />
                <select
                  value={line.category || 'GRES'}
                  onChange={(e) => updateLine(idx, { category: e.target.value })}
                  className="text-[10px] p-1 border border-slate-200 rounded-lg bg-white"
                >
                  {materialCategories.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.shortLabel || cat.label}
                    </option>
                  ))}
                </select>
                {hasColli && (
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={line.boxes ? line.boxes : ''}
                    onChange={(e) => updateBoxes(idx, e.target.value)}
                    className="text-xs p-1.5 border border-blue-200 rounded-lg text-right bg-blue-50/40 font-semibold text-blue-800"
                    placeholder="Colli"
                    title="Numero colli"
                  />
                )}
                {usesSqm ? (
                  <DdtMeasureInput
                    fractionDigits={2}
                    className="text-xs p-1.5 border border-blue-200 rounded-lg text-right bg-blue-50/40 font-semibold text-blue-800"
                    placeholder="Mq"
                    value={line.totalSqm || 0}
                    onChange={(val) => updateLine(idx, { totalSqm: typeof val === 'number' ? val : 0 })}
                  />
                ) : (
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={line.pieces ? line.pieces : ''}
                    onChange={(e) => updateLine(idx, { pieces: parseInt(e.target.value, 10) || 0 })}
                    className="text-xs p-1.5 border border-violet-200 rounded-lg text-right bg-violet-50/40 font-semibold text-violet-800"
                    placeholder="Pezzi"
                    title="Quantità pezzi"
                  />
                )}
              </div>
              {line.memoryMatch ? (
                <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded shrink-0 mt-1.5" title="Riconosciuto dalla memoria parser">
                  mem
                </span>
              ) : activeSource === 'manual' ? (
                <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded shrink-0 mt-1.5" title="Modifica manuale">
                  man
                </span>
              ) : activeSource === 'ai' ? (
                <span className="text-[9px] font-bold text-violet-700 bg-violet-50 px-1 py-0.5 rounded shrink-0 mt-1.5" title="Estratto dall'AI">
                  ai
                </span>
              ) : (
                <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1 py-0.5 rounded shrink-0 mt-1.5" title="Estratto dal parser">
                  par
                </span>
              )}
              {lowConf && !line.memoryMatch && (
                <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded shrink-0 mt-1.5" title="Confidenza bassa">
                  {Math.round((line.lineConfidence ?? 0) * 100)}%
                </span>
              )}
              <button
                type="button"
                onClick={() => removeLine(idx)}
                className="p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Elimina riga"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>

      {lines.length > 0 && (
        <div className="px-3 pb-3 space-y-2 border-t border-slate-100 pt-2">
          <div className="flex items-center gap-2">
            <Truck size={14} className="text-indigo-600 shrink-0" />
            <input
              value={manualDdtNumber}
              onChange={(e) => { setManualDdtNumber(e.target.value); setDirty(true); }}
              placeholder={linkedDdtHint ? `N. DDT (es. ${linkedDdtHint})` : 'N. DDT per carico'}
              className="flex-1 text-xs p-1.5 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleImport('DDT')}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Truck size={12} />}
              Solo DDT
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleImport('FATTURA')}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
              Solo fattura
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleImport('BOTH')}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-bold rounded-lg bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Layers size={12} />}
              Entrambi
            </button>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleImport('BOTH', true)}
            className="w-full text-[11px] font-bold text-slate-500 hover:text-slate-700 py-1"
          >
            Salva correzioni per il parser (senza importare)
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="w-full flex items-center justify-center gap-1 text-[10px] font-bold text-slate-400 hover:text-slate-600 py-1.5 border-t border-slate-100"
      >
        <ChevronDown size={12} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        {showAdvanced ? 'Nascondi' : 'Rileggi documento'}
      </button>

      {showAdvanced && (
        <div className="px-3 pb-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPreview(false, true)}
            disabled={loading}
            className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
          >
            Rileggi Parser + AI
          </button>
          {geminiEnabled && onProcessWithAi && (
            <button
              type="button"
              onClick={() => onProcessWithAi()}
              disabled={loading}
              className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-100"
            >
              <Sparkles size={12} /> Elabora con AI
            </button>
          )}
        </div>
      )}
    </div>
  );
};
