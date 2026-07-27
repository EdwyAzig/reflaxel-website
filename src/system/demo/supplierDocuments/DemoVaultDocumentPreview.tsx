import React from 'react';
import type { VaultDocument } from '../../types';
import { getDemoSupplierDocument } from './buildDocuments';
import { SupplierDocumentPreview } from './SupplierDocumentPreview';

export function getVaultDemoDocumentId(doc: VaultDocument): string | undefined {
  const pl = doc.processingLog as { demoDocumentId?: string } | null | undefined;
  return pl?.demoDocumentId;
}

interface Props {
  vaultDoc: VaultDocument;
  className?: string;
}

/** Same HTML preview as Inbox email attachments — single source of truth. */
export const DemoVaultDocumentPreview: React.FC<Props> = ({ vaultDoc, className = '' }) => {
  const demoDocId = getVaultDemoDocumentId(vaultDoc);
  const supplierDoc = demoDocId ? getDemoSupplierDocument(demoDocId) : undefined;

  if (!supplierDoc) {
    return (
      <div className={`flex items-center justify-center p-8 text-slate-500 text-sm ${className}`}>
        Anteprima documento non disponibile
      </div>
    );
  }

  return (
    <div className={`flex justify-center p-4 overflow-auto bg-slate-100/80 ${className}`}>
      <SupplierDocumentPreview document={supplierDoc} />
    </div>
  );
};

export function resolveDemoSupplierDocument(vaultDoc: VaultDocument) {
  const demoDocId = getVaultDemoDocumentId(vaultDoc);
  return demoDocId ? getDemoSupplierDocument(demoDocId) : undefined;
}
