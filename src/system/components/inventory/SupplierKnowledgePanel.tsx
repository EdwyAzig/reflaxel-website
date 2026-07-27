import React, { useCallback, useEffect, useState } from 'react';
import { Brain, Loader2, Layers, FileText, GraduationCap, History, ChevronDown } from 'lucide-react';
import type { DocumentParseFeedback, SupplierParseProfile } from '@cms/types';
import { api } from '@cms/services/api';

interface SupplierKnowledgePanelProps {
  supplierId: string;
  supplierName?: string;
}

interface ProfileResponse {
  profile: SupplierParseProfile | null;
  parserTrusted: boolean;
  templateCount: number;
  lineMemoryCount: number;
  hasLineMemory: boolean;
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: '2-digit' });
  } catch {
    return '—';
  }
}

export const SupplierKnowledgePanel: React.FC<SupplierKnowledgePanelProps> = ({
  supplierId,
  supplierName,
}) => {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [feedback, setFeedback] = useState<DocumentParseFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [profileRes, feedbackRes] = await Promise.all([
        api.getSupplierParseProfile(supplierId),
        api.getSupplierParseFeedback(supplierId, 20),
      ]);
      setData(profileRes);
      setFeedback(feedbackRes.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    load();
  }, [load]);

  const profile = data?.profile;
  const trustPct = Math.round((profile?.deterministicTrust || 0) * 100);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Brain size={16} className="text-indigo-500" />
        <p className="text-sm font-bold text-slate-800">
          Conoscenza del parser{supplierName ? ` · ${supplierName}` : ''}
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 size={14} className="animate-spin" /> Caricamento...
        </div>
      ) : !profile || profile.docsSeenCount === 0 ? (
        <p className="text-xs text-slate-500 italic">
          Il parser non ha ancora imparato nulla da questo fornitore. Conferma o correggi un documento per iniziare.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Affidabilità</p>
              <p className={`text-lg font-black ${trustPct >= 80 ? 'text-emerald-600' : trustPct >= 50 ? 'text-amber-600' : 'text-slate-700'}`}>
                {trustPct}%
              </p>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1">
                <div
                  className={`h-full ${trustPct >= 80 ? 'bg-emerald-500' : trustPct >= 50 ? 'bg-amber-500' : 'bg-slate-400'}`}
                  style={{ width: `${trustPct}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Documenti visti</p>
              <p className="text-lg font-black text-slate-700">{profile.docsSeenCount}</p>
              <p className="text-[10px] text-slate-400">{profile.aiNeededCount} con AI</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                <FileText size={10} /> Memoria righe
              </p>
              <p className="text-lg font-black text-slate-700">{data?.lineMemoryCount ?? 0}</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                <Layers size={10} /> Layout appresi
              </p>
              <p className="text-lg font-black text-slate-700">{data?.templateCount ?? 0}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {data?.parserTrusted ? (
              <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                <Brain size={11} /> Fornitore appreso — l&apos;AI non viene più usata
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-600">
                In apprendimento — l&apos;AI aiuta finché l&apos;affidabilità non sale
              </span>
            )}
            {profile.combinedFatturaDdt && (
              <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-100 text-amber-800">
                Invia Fattura con DDT incluso
              </span>
            )}
            {profile.defaultDocType && (
              <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-600">
                Tipo abituale: {profile.defaultDocType}
              </span>
            )}
          </div>

          {profile.ddtRefPatterns.length > 0 && (
            <div className="text-[11px] text-slate-600">
              <span className="font-bold">Riferimenti DDT appresi:</span> {profile.ddtRefPatterns.length}
            </div>
          )}

          <p className="text-[10px] text-slate-400">
            Ultimo apprendimento: {formatDate(profile.lastLearnedAt)}
            {profile.lastAiAt ? ` · Ultima AI: ${formatDate(profile.lastAiAt)}` : ''}
          </p>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="w-full flex items-center justify-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-700 py-1.5 border-t border-slate-100"
          >
            <History size={12} />
            {showHistory ? 'Nascondi correzioni' : `Storico correzioni (${feedback.length})`}
            <ChevronDown size={12} className={`transition-transform ${showHistory ? 'rotate-180' : ''}`} />
          </button>

          {showHistory && (
            feedback.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Nessuna correzione registrata.</p>
            ) : (
              <ul className="space-y-1.5">
                {feedback.map((fb) => {
                  const source =
                    fb.chosenSource === 'ai' ? 'AI' : fb.chosenSource === 'parser' ? 'Parser' : 'Manuale';
                  const diffCount = fb.fieldDiffs?.length || 0;
                  return (
                    <li key={fb.id} className="flex items-start gap-2 p-2 rounded-lg border border-slate-100 bg-slate-50/50 text-[11px]">
                      <GraduationCap size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-700">
                          <span className="font-bold">{source}</span>
                          {fb.detectedType ? ` · ${fb.detectedType}` : ''}
                          {diffCount > 0 ? ` · ${diffCount} correzioni` : ' · nessuna correzione'}
                        </p>
                        {fb.learnSummary?.layoutUpdated && (
                          <p className="text-emerald-700">Layout aggiornato{fb.learnSummary.layoutSource === 'ai' ? ' (AI)' : ''}</p>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">{formatDate(fb.createdAt)}</span>
                    </li>
                  );
                })}
              </ul>
            )
          )}
        </>
      )}
    </div>
  );
};
