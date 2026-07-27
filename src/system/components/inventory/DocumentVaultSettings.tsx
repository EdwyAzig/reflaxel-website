import React from 'react';
import { X, Settings2, ExternalLink } from 'lucide-react';
import type { DocumentVaultSettings } from '@cms/utils/documentVaultSettings';
import { PAYMENT_PLAN_OPTIONS } from '@cms/utils/supplierInvoices';

interface SupplierOption {
  id: string;
  name: string;
}

interface DocumentVaultSettingsFormProps {
  settings: DocumentVaultSettings;
  onChange: (patch: Partial<DocumentVaultSettings>) => void;
  suppliers: SupplierOption[];
  onOpenOrgSettings?: () => void;
}

export const DocumentVaultSettingsForm: React.FC<DocumentVaultSettingsFormProps> = ({
  settings,
  onChange,
  suppliers,
  onOpenOrgSettings,
}) => (
  <div className="space-y-5">
    <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
      Le impostazioni di elaborazione duale e le scadenze predefinite sono condivise per tutta l&apos;organizzazione.
      {onOpenOrgSettings && (
        <>
          {' '}
          <button
            type="button"
            onClick={onOpenOrgSettings}
            className="text-blue-600 font-semibold inline-flex items-center gap-1 hover:underline"
          >
            Apri Impostazioni → Operativo <ExternalLink size={14} />
          </button>
        </>
      )}
    </p>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-sm font-bold text-slate-800">Modalità elaborazione</p>
          <p className="text-xs text-slate-500">Configurata a livello organizzazione</p>
        </div>
        <span className="text-xs font-bold uppercase bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg">
          {settings.processingMode === 'dual' ? 'Duale Fattura + DDT' : 'Smart'}
        </span>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.autoAnalyzeAfterUpload}
          onChange={(e) => onChange({ autoAnalyzeAfterUpload: e.target.checked })}
          className="mt-0.5 rounded border-slate-300"
        />
        <span>
          <span className="block text-sm font-bold text-slate-800">Analizza dopo caricamento</span>
          <span className="block text-xs text-slate-500 mt-0.5">Avvia subito il parser sui file uploadati</span>
        </span>
      </label>

      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.includeEmailInBulk}
          onChange={(e) => onChange({ includeEmailInBulk: e.target.checked })}
          className="mt-0.5 rounded border-slate-300"
        />
        <span>
          <span className="block text-sm font-bold text-slate-800">Email nel bulk</span>
          <span className="block text-xs text-slate-500 mt-0.5">Includi allegati da inbox</span>
        </span>
      </label>

      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.includeUploadInBulk}
          onChange={(e) => onChange({ includeUploadInBulk: e.target.checked })}
          className="mt-0.5 rounded border-slate-300"
        />
        <span>
          <span className="block text-sm font-bold text-slate-800">Upload nel bulk</span>
          <span className="block text-xs text-slate-500 mt-0.5">Includi file caricati manualmente</span>
        </span>
      </label>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold uppercase text-slate-500 mb-2">Rate predefinite (org)</p>
        <select
          value={settings.defaultPaymentTerms}
          disabled
          className="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-medium bg-slate-50"
        >
          {PAYMENT_PLAN_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold uppercase text-slate-500 mb-2">Fornitore predefinito</p>
        <select
          value={settings.defaultSupplierId || ''}
          onChange={(e) => onChange({ defaultSupplierId: e.target.value })}
          className="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-medium"
        >
          <option value="">— Rileva automaticamente —</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <p className="text-[11px] text-slate-400 mt-2">Fallback se AI e email non riconoscono il fornitore</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold uppercase text-slate-500 mb-2">Documenti per batch</p>
        <select
          value={settings.batchSize}
          onChange={(e) => onChange({ batchSize: Number(e.target.value) })}
          className="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-medium"
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>{n} documenti</option>
          ))}
        </select>
      </div>
    </div>
  </div>
);

interface DocumentVaultSettingsModalProps extends DocumentVaultSettingsFormProps {
  open: boolean;
  onClose: () => void;
}

export const DocumentVaultSettingsModal: React.FC<DocumentVaultSettingsModalProps> = ({
  open,
  onClose,
  ...formProps
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label="Chiudi"
      />
      <div className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[85vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <Settings2 size={20} className="text-slate-500" />
            <h2 className="text-lg font-extrabold text-slate-900">Impostazioni elaborazione</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 flex-1">
          <DocumentVaultSettingsForm {...formProps} />
        </div>
        <div className="px-5 py-4 border-t border-slate-100 shrink-0 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-sm font-bold"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
};

// Legacy inline panel — opens modal trigger only
interface DocumentVaultSettingsPanelProps {
  onOpen: () => void;
}

export const DocumentVaultSettingsPanel: React.FC<DocumentVaultSettingsPanelProps> = ({ onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="w-full flex items-center justify-between px-4 py-3.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors text-left"
  >
    <span className="flex items-center gap-2 font-bold text-slate-800 text-sm">
      <Settings2 size={18} className="text-slate-500" />
      Impostazioni elaborazione
    </span>
    <span className="text-xs font-bold text-blue-600">Apri</span>
  </button>
);
