import React, { useRef, useState } from 'react';
import { Building2, Upload, Loader2 } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { SettingsSection } from './SettingsSection';
import { apiUrl } from '../../services/api';

export const OrganizationProfileSettings: React.FC<{ readOnly?: boolean }> = ({ readOnly }) => {
  const { organization, updateOrganization, uploadLogo, saving } = useOrganization();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});

  if (!organization) return null;

  const val = (key: keyof typeof organization) =>
    draft[key as string] ?? (organization[key] as string | null) ?? '';

  const field = (
    label: string,
    key: keyof typeof organization,
    opts?: { type?: string; placeholder?: string }
  ) => (
    <label className="block">
      <span className="settings-label">{label}</span>
      <input
        type={opts?.type || 'text'}
        className="field-input mt-1 w-full"
        value={val(key)}
        placeholder={opts?.placeholder}
        readOnly={readOnly}
        disabled={readOnly || saving}
        onChange={readOnly ? undefined : (e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
        onBlur={
          readOnly
            ? undefined
            : async () => {
                if (draft[key as string] === undefined) return;
                const v = draft[key as string];
                await updateOrganization({
                  profile: { [key]: v === '' ? null : v } as any,
                });
                setDraft((d) => {
                  const next = { ...d };
                  delete next[key as string];
                  return next;
                });
              }
        }
      />
    </label>
  );

  const logoSrc = organization.logoUrl
    ? organization.logoUrl.startsWith('http')
      ? organization.logoUrl
      : apiUrl(organization.logoUrl)
    : null;

  return (
    <SettingsSection
      title="Azienda e dati fiscali"
      icon={<Building2 size={18} className="text-blue-500" />}
      description="Profilo organizzazione usato su fatture, documenti e comunicazioni."
    >
      <div className="flex flex-col sm:flex-row gap-6 items-start">
        <div className="flex flex-col items-center gap-2">
          <div className="settings-logo-box">
            {logoSrc ? (
              <img src={logoSrc} alt="Logo" className="max-w-full max-h-full object-contain" />
            ) : (
              <Building2 style={{ color: 'var(--text-secondary)' }} size={32} />
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) await uploadLogo(file);
              e.target.value = '';
            }}
          />
          {!readOnly && (
          <button
            type="button"
            disabled={saving}
            onClick={() => fileRef.current?.click()}
            className="btn-secondary text-xs flex items-center gap-1"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            Carica logo
          </button>
          )}
        </div>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          {field('Ragione sociale', 'name')}
          {field('Denominazione legale', 'legalName')}
          {field('Partita IVA', 'vatNumber')}
          {field('Codice fiscale', 'taxId')}
          {field('Regime fiscale', 'fiscalRegime', { placeholder: 'RF01' })}
          {field('Indirizzo', 'address')}
          {field('Città', 'city')}
          {field('CAP', 'zip')}
          {field('Provincia', 'province')}
          {field('Telefono', 'phone')}
          {field('Email', 'email', { type: 'email' })}
          {field('PEC', 'pec', { type: 'email' })}
          {field('Sito web', 'website')}
          {field('Footer documenti', 'documentFooter')}
        </div>
      </div>
    </SettingsSection>
  );
};
