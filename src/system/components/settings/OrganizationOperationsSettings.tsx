import React, { useState } from 'react';
import { Cog, FileStack } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { SettingsSection } from './SettingsSection';
import { SettingsRow } from './SettingsToggle';
import type { DocumentVaultSettings } from '../../types/organizationSettings';
import { DEFAULT_DOCUMENT_VAULT_SETTINGS } from '../../types/organizationSettings';
import { PAYMENT_PLAN_OPTIONS } from '../../utils/supplierInvoices';

export const OrganizationOperationsSettings: React.FC = () => {
  const { organization, updateOrganization, saving } = useOrganization();
  const settings = organization?.settings;
  const [local, setLocal] = useState<Record<string, string | number | boolean | null>>({});

  if (!settings) return null;

  const vault: DocumentVaultSettings = {
    ...DEFAULT_DOCUMENT_VAULT_SETTINGS,
    ...(settings.documentVaultSettings || {}),
  };

  const save = async (patch: Record<string, unknown>) => {
    await updateOrganization({ settings: patch as any });
    setLocal({});
  };

  const saveVault = async (patch: Partial<DocumentVaultSettings>) => {
    await updateOrganization({
      settings: {
        documentVaultSettings: { ...vault, ...patch },
      } as any,
    });
    setLocal({});
  };

  const localStr = (key: string, fallback: string | number | undefined | null) => {
    const value = local[key];
    if (value === undefined || value === null) return fallback ?? '';
    return value;
  };

  const localBool = (key: string, fallback: boolean) =>
    typeof local[key] === 'boolean' ? (local[key] as boolean) : fallback;

  return (
    <>
      <SettingsSection
        title="Operativo"
        icon={<Cog size={18} className="text-slate-500" />}
        description="Prefissi ordini, soglie magazzino e workflow email fornitori."
      >
        <SettingsRow title="Prefisso numeri ordine" description="Es. ORD → ORD-2024-001">
          <input
            className="field-input w-full max-w-[9rem]"
            value={String(localStr('orderNumberPrefix', settings.orderNumberPrefix))}
            disabled={saving}
            onChange={(e) => setLocal((l) => ({ ...l, orderNumberPrefix: e.target.value }))}
            onBlur={() => {
              if (local.orderNumberPrefix !== undefined) {
                save({ orderNumberPrefix: local.orderNumberPrefix });
              }
            }}
          />
        </SettingsRow>

        <SettingsRow title="Giorni follow-up fornitori" description="Soglia per solleciti automatici email.">
          <input
            type="number"
            className="field-input w-full max-w-[9rem]"
            value={Number(localStr('supplierFollowupDays', settings.supplierFollowupDays))}
            disabled={saving}
            onChange={(e) =>
              setLocal((l) => ({ ...l, supplierFollowupDays: Number(e.target.value) }))
            }
            onBlur={() => {
              if (local.supplierFollowupDays !== undefined) {
                save({ supplierFollowupDays: local.supplierFollowupDays });
              }
            }}
          />
        </SettingsRow>

        <SettingsRow title="Soglia stock basso" description="Avviso quando scorte sotto questa quantità (opzionale).">
          <input
            type="number"
            className="field-input w-full max-w-[9rem]"
            value={
              local.lowStockThreshold !== undefined
                ? (local.lowStockThreshold === null ? '' : String(local.lowStockThreshold))
                : (settings.lowStockThreshold ?? '')
            }
            disabled={saving}
            placeholder="—"
            onChange={(e) =>
              setLocal((l) => ({
                ...l,
                lowStockThreshold: e.target.value === '' ? null : Number(e.target.value),
              }))
            }
            onBlur={() => {
              if (local.lowStockThreshold !== undefined) {
                save({ lowStockThreshold: local.lowStockThreshold as number | null });
              }
            }}
          />
        </SettingsRow>

        <SettingsRow
          title="Import DDT automatico da Inbox"
          description="Separato dall'archivio Documenti in Inventario — elabora email in arrivo senza intervento manuale."
        >
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={localBool('autoDdtImportFromEmail', settings.autoDdtImportFromEmail)}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.checked;
                setLocal((l) => ({ ...l, autoDdtImportFromEmail: val }));
                save({ autoDdtImportFromEmail: val });
              }}
              className="rounded border-slate-300"
            />
            <span className="text-sm font-medium">Attivo</span>
          </label>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="Archivio documenti (Fattura + DDT)"
        icon={<FileStack size={18} className="text-slate-500" />}
        description="Impostazioni condivise per l'elaborazione duale in Inventario → Documenti."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="settings-field-card">
            <p className="settings-field-card__label">Modalità elaborazione</p>
            <p className="settings-field-card__hint">Duale: sempre fattura e DDT in parallelo</p>
            <select
              className="field-input w-full mt-2"
              value={String(localStr('processingMode', vault.processingMode))}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.value as DocumentVaultSettings['processingMode'];
                setLocal((l) => ({ ...l, processingMode: val }));
                saveVault({ processingMode: val });
              }}
            >
              <option value="dual">Duale (sempre Fattura + DDT)</option>
              <option value="smart">Smart (soglia confidenza)</option>
            </select>
          </div>

          <div className="settings-field-card">
            <p className="settings-field-card__label">Rate pagamento predefinite</p>
            <p className="settings-field-card__hint">Fallback se la fattura non specifica le scadenze</p>
            <select
              className="field-input w-full mt-2"
              value={String(localStr('defaultPaymentTerms', vault.defaultPaymentTerms))}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.value as DocumentVaultSettings['defaultPaymentTerms'];
                setLocal((l) => ({ ...l, defaultPaymentTerms: val }));
                saveVault({ defaultPaymentTerms: val });
              }}
            >
              {PAYMENT_PLAN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <label className="settings-field-card flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={localBool('preferSupplierPaymentTerms', vault.preferSupplierPaymentTerms)}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.checked;
                setLocal((l) => ({ ...l, preferSupplierPaymentTerms: val }));
                saveVault({ preferSupplierPaymentTerms: val });
              }}
              className="mt-1 rounded border-slate-300"
            />
            <span>
              <span className="settings-field-card__label block">Preferisci scadenze fornitore</span>
              <span className="settings-field-card__hint block">Usa i termini in anagrafica fornitore</span>
            </span>
          </label>

          <label className="settings-field-card flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={localBool('linkInvoiceToDdt', vault.linkInvoiceToDdt)}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.checked;
                setLocal((l) => ({ ...l, linkInvoiceToDdt: val }));
                saveVault({ linkInvoiceToDdt: val });
              }}
              className="mt-1 rounded border-slate-300"
            />
            <span>
              <span className="settings-field-card__label block">Cross-link fattura ↔ DDT</span>
              <span className="settings-field-card__hint block">Collega automaticamente nello stesso documento</span>
            </span>
          </label>

          <label className="settings-field-card flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={localBool('autoAnalyzeAfterUpload', vault.autoAnalyzeAfterUpload)}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.checked;
                setLocal((l) => ({ ...l, autoAnalyzeAfterUpload: val }));
                saveVault({ autoAnalyzeAfterUpload: val });
              }}
              className="mt-1 rounded border-slate-300"
            />
            <span>
              <span className="settings-field-card__label block">Analisi post-upload</span>
              <span className="settings-field-card__hint block">Elabora subito i file caricati manualmente</span>
            </span>
          </label>

          <div className="settings-field-card">
            <p className="settings-field-card__label">Documenti per batch</p>
            <select
              className="field-input w-full mt-2"
              value={Number(localStr('batchSize', vault.batchSize))}
              disabled={saving}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLocal((l) => ({ ...l, batchSize: val }));
                saveVault({ batchSize: val });
              }}
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>{n} documenti</option>
              ))}
            </select>
          </div>

          <div className="settings-field-card">
            <p className="settings-field-card__label">Modalità parser documenti</p>
            <p className="settings-field-card__hint">
              Deterministico: OCR e regole. Ibrido: AI solo se confidenza bassa. AI-only: richiede Gemini.
            </p>
            <select
              className="field-input w-full mt-2"
              value={String(localStr('parserMode', vault.parserMode || 'deterministic'))}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.value as DocumentVaultSettings['parserMode'];
                setLocal((l) => ({ ...l, parserMode: val }));
                saveVault({ parserMode: val });
              }}
            >
              <option value="deterministic">Deterministico (default)</option>
              <option value="hybrid">Ibrido (AI fallback)</option>
              <option value="ai_only">Solo AI (premium)</option>
            </select>
          </div>

          <div className="settings-field-card">
            <p className="settings-field-card__label">Soglia confidenza parser</p>
            <p className="settings-field-card__hint">Sotto questa soglia, in modalità ibrida, interviene l&apos;AI</p>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              className="field-input w-full mt-2"
              value={Number(localStr('parserMinConfidence', vault.parserMinConfidence ?? 0.55))}
              disabled={saving}
              onChange={(e) => setLocal((l) => ({ ...l, parserMinConfidence: Number(e.target.value) }))}
              onBlur={() => {
                if (local.parserMinConfidence !== undefined) {
                  saveVault({ parserMinConfidence: local.parserMinConfidence as number });
                }
              }}
            />
          </div>

          {vault.processingMode === 'smart' && (
            <>
              <div className="settings-field-card">
                <p className="settings-field-card__label">Soglia confidenza DDT</p>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  className="field-input w-full mt-2"
                  value={Number(localStr('minDdtConfidence', vault.minDdtConfidence))}
                  disabled={saving}
                  onChange={(e) => setLocal((l) => ({ ...l, minDdtConfidence: Number(e.target.value) }))}
                  onBlur={() => {
                    if (local.minDdtConfidence !== undefined) {
                      saveVault({ minDdtConfidence: local.minDdtConfidence as number });
                    }
                  }}
                />
              </div>
              <div className="settings-field-card">
                <p className="settings-field-card__label">Soglia confidenza fattura</p>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  className="field-input w-full mt-2"
                  value={Number(localStr('minInvoiceConfidence', vault.minInvoiceConfidence))}
                  disabled={saving}
                  onChange={(e) => setLocal((l) => ({ ...l, minInvoiceConfidence: Number(e.target.value) }))}
                  onBlur={() => {
                    if (local.minInvoiceConfidence !== undefined) {
                      saveVault({ minInvoiceConfidence: local.minInvoiceConfidence as number });
                    }
                  }}
                />
              </div>
            </>
          )}
        </div>
      </SettingsSection>
    </>
  );
};
