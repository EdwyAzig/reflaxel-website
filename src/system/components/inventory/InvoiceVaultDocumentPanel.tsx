import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, Cloud, FileText, Loader2, Mail, Search } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { api } from '@cms/services/api';
import { docKey } from '@cms/utils/documentVaultSettings';
import { DocumentInlinePreview } from './DocumentInlinePreview';

interface InvoiceVaultDocumentPanelProps {
  selectedDocuments: VaultDocument[];
  activeDoc: VaultDocument | null;
  onSelectedDocumentsChange: (docs: VaultDocument[]) => void;
  onActiveDocChange: (doc: VaultDocument | null) => void;
  supplierId?: string;
}

function sortDocumentsForPicker(items: VaultDocument[], supplierId?: string) {
  if (!supplierId) return items;
  return [...items].sort((a, b) => {
    const aMatch = a.linkedSupplierId === supplierId ? 0 : 1;
    const bMatch = b.linkedSupplierId === supplierId ? 0 : 1;
    if (aMatch !== bMatch) return aMatch - bMatch;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export const InvoiceVaultDocumentPanel: React.FC<InvoiceVaultDocumentPanelProps> = ({
  selectedDocuments,
  activeDoc,
  onSelectedDocumentsChange,
  onActiveDocChange,
  supplierId,
}) => {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSearch, setShowSearch] = useState(() => !activeDoc);
  const loadSeq = useRef(0);

  const loadVault = useCallback(async (query: string) => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setResults([]);
    try {
      const data = await api.getInventoryDocuments({
        filter: 'ALL',
        search: query.trim() || undefined,
        limit: 200,
      });
      if (seq !== loadSeq.current) return;

      const items = sortDocumentsForPicker(
        data.items.filter((d) => d.vaultStatus !== 'ARCHIVED'),
        supplierId,
      );
      setResults(items);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      console.error(e);
      setResults([]);
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    if (!showSearch) return undefined;
    const timer = setTimeout(() => loadVault(search), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search, loadVault, showSearch]);

  useEffect(() => {
    if (!activeDoc) setShowSearch(true);
  }, [activeDoc]);

  const openSearchPanel = () => {
    setSearch('');
    setResults([]);
    setShowSearch(true);
  };

  const attachDocument = (doc: VaultDocument) => {
    const exists = selectedDocuments.some((d) => docKey(d) === docKey(doc));
    if (!exists) {
      onSelectedDocumentsChange([...selectedDocuments, doc]);
    }
    onActiveDocChange(doc);
    setShowSearch(false);
  };

  const detachDocument = (doc: VaultDocument) => {
    const next = selectedDocuments.filter((d) => docKey(d) !== docKey(doc));
    onSelectedDocumentsChange(next);
    if (activeDoc && docKey(activeDoc) === docKey(doc)) {
      onActiveDocChange(next[0] || null);
    }
  };

  const selectedKeys = new Set(selectedDocuments.map((d) => docKey(d)));

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-white border-b border-slate-200">
      {showSearch ? (
        <>
          <div className="shrink-0 p-3 border-b border-slate-100 space-y-2">
            {activeDoc && (
              <button
                type="button"
                onClick={() => setShowSearch(false)}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                <ChevronLeft size={14} />
                Torna al documento
              </button>
            )}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca nell'archivio inventario (nome file, fornitore...)"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                autoFocus
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Scegli un documento dall&apos;archivio inventario — poi la ricerca si chiude da sola.
              {supplierId && ' I documenti del fornitore selezionato compaiono per primi.'}
            </p>
          </div>

          <div className="shrink-0 flex-1 min-h-0 overflow-y-auto border-b border-slate-100">
            {loading && (
              <div className="flex items-center gap-2 px-3 py-3 text-xs text-slate-500">
                <Loader2 size={14} className="animate-spin" /> Ricerca...
              </div>
            )}
            {!loading && results.length === 0 && (
              <p className="px-3 py-3 text-xs text-slate-500 italic">Nessun documento trovato nell&apos;archivio.</p>
            )}
            {!loading &&
              results.map((doc) => {
                const attached = selectedKeys.has(docKey(doc));
                return (
                  <button
                    key={docKey(doc)}
                    type="button"
                    onClick={() => attachDocument(doc)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm border-b border-slate-50 last:border-0 hover:bg-blue-50 transition-colors ${
                      attached ? 'bg-blue-50/80' : ''
                    }`}
                  >
                    <FileText size={15} className={attached ? 'text-blue-600' : 'text-slate-400'} />
                    <span className={`flex-1 min-w-0 truncate ${attached ? 'font-bold text-blue-800' : 'text-slate-800'}`}>
                      {doc.filename}
                    </span>
                    {doc.source === 'EMAIL' ? (
                      <Mail size={12} className="text-indigo-500 shrink-0" />
                    ) : (
                      <Cloud size={12} className="text-blue-500 shrink-0" />
                    )}
                    {doc.supplierName && (
                      <span className="text-[10px] text-slate-400 truncate max-w-[100px] hidden sm:inline">
                        {doc.supplierName}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </>
      ) : (
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50">
          <FileText size={16} className="text-slate-400 shrink-0" />
          <span className="flex-1 min-w-0 text-sm font-semibold text-slate-800 truncate" title={activeDoc?.filename}>
            {activeDoc?.filename || 'Documento'}
          </span>
          <button
            type="button"
            onClick={openSearchPanel}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100"
          >
            <Search size={13} />
            Cambia documento
          </button>
        </div>
      )}

      {!showSearch && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <DocumentInlinePreview
            documents={selectedDocuments}
            activeDoc={activeDoc}
            onActiveDocChange={(doc) => {
              onActiveDocChange(doc);
              setShowSearch(false);
            }}
            onRemove={detachDocument}
            compact
          />
        </div>
      )}
    </div>
  );
};
