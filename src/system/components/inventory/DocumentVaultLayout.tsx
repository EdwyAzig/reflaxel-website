import React from 'react';
import { DocumentVaultKpiBar } from './DocumentVaultKpiBar';
import { DocumentUploadZone } from './DocumentUploadZone';
import { DocumentVaultSettingsPanel } from './DocumentVaultSettings';

interface DocumentVaultLayoutProps {
  kpis: React.ComponentProps<typeof DocumentVaultKpiBar>['kpis'];
  total: number;
  onUpload: (files: File[]) => Promise<void>;
  uploadDisabled?: boolean;
  onUploadError?: (message: string) => void;
  onOpenSettings: () => void;
  sidebarExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const DocumentVaultLayout: React.FC<DocumentVaultLayoutProps> = ({
  kpis,
  total,
  onUpload,
  uploadDisabled,
  onUploadError,
  onOpenSettings,
  sidebarExtra,
  children,
}) => (
  <div className="grid grid-cols-1 xl:grid-cols-[minmax(260px,300px)_1fr] gap-4 items-start">
    <aside className="space-y-3 xl:sticky xl:top-4">
      <DocumentVaultKpiBar kpis={kpis} total={total} />
      <DocumentUploadZone
        onUpload={onUpload}
        disabled={uploadDisabled}
        onError={onUploadError}
      />
      <DocumentVaultSettingsPanel onOpen={onOpenSettings} />
      {sidebarExtra}
    </aside>
    <main className="min-w-0 space-y-4">{children}</main>
  </div>
);
