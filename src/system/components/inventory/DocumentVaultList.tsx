import React from 'react';
import { Loader2, FolderOpen } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { DocumentVaultCard } from './DocumentVaultCard';
import { docKey } from '@cms/utils/documentVaultSettings';

interface DocumentVaultListProps {
  documents: VaultDocument[];
  loading: boolean;
  expandedId: string | null;
  processingId: string | null;
  selectedKeys: Set<string>;
  activePreviewKey?: string | null;
  onSelectDoc: (doc: VaultDocument, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onToggle: (id: string) => void;
  onProcess: (doc: VaultDocument) => void;
  onPreview: (doc: VaultDocument) => void;
  onArchive: (doc: VaultDocument) => void;
  onSetType: (doc: VaultDocument, type: string) => void;
  onOpenDdt?: (shipmentId: string) => void;
  onOpenInvoice?: (invoiceId: string) => void;
  suppliers?: Array<{ id: string; name: string }>;
  onSetSupplier?: (doc: VaultDocument, supplierId: string) => void;
  onRefresh?: (doc: VaultDocument) => void;
  onProcessWithAi?: (doc: VaultDocument) => void;
  onMarkVerified?: (doc: VaultDocument) => void;
}

export const DocumentVaultList: React.FC<DocumentVaultListProps> = ({
  documents,
  loading,
  expandedId,
  processingId,
  selectedKeys,
  activePreviewKey = null,
  onSelectDoc,
  onSelectAll,
  onToggle,
  onProcess,
  onPreview,
  onArchive,
  onSetType,
  onOpenDdt,
  onOpenInvoice,
  suppliers,
  onSetSupplier,
  onRefresh,
  onProcessWithAi,
  onMarkVerified,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 size={24} className="animate-spin mr-2" />
        Caricamento archivio...
      </div>
    );
  }

  if (!documents.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white border border-dashed border-slate-200 rounded-2xl">
        <FolderOpen size={48} className="mb-3 opacity-40" />
        <p className="font-bold text-slate-600">Nessun documento nell&apos;archivio</p>
        <p className="text-sm mt-1">Carica PDF o immagini dal pannello a sinistra</p>
      </div>
    );
  }

  const allSelected = documents.length > 0 && documents.every((d) => selectedKeys.has(docKey(d)));

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-1 py-1 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={(e) => onSelectAll(e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="font-medium">
          {selectedKeys.size > 0 ? `${selectedKeys.size} selezionati` : 'Seleziona tutti'}
        </span>
      </div>
      {documents.map((doc) => (
        <DocumentVaultCard
          key={docKey(doc)}
          doc={doc}
          expanded={expandedId === docKey(doc)}
          previewActive={activePreviewKey === docKey(doc)}
          processing={processingId === docKey(doc)}
          selected={selectedKeys.has(docKey(doc))}
          onSelect={(checked) => onSelectDoc(doc, checked)}
          onToggle={() => onToggle(docKey(doc))}
          onProcess={() => onProcess(doc)}
          onPreview={() => onPreview(doc)}
          onArchive={() => onArchive(doc)}
          onSetType={(type) => onSetType(doc, type)}
          onOpenDdt={onOpenDdt}
          onOpenInvoice={onOpenInvoice}
          suppliers={suppliers}
          onSetSupplier={onSetSupplier}
          onRefresh={onRefresh}
          onProcessWithAi={onProcessWithAi ? () => onProcessWithAi(doc) : undefined}
          onMarkVerified={onMarkVerified ? () => onMarkVerified(doc) : undefined}
        />
      ))}
    </div>
  );
};
