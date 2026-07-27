import React, { useState } from 'react';
import { Euro, Percent } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { SettingsSection } from './SettingsSection';
import { SettingsRow, SettingsToggle } from './SettingsToggle';

export const OrganizationCommercialSettings: React.FC = () => {
  const { organization, updateOrganization, saving } = useOrganization();
  const settings = organization?.settings;
  const [local, setLocal] = useState<Record<string, number | boolean>>({});

  if (!settings) return null;

  const numVal = (key: 'defaultMarkup' | 'defaultVat' | 'defaultSqmTolerance' | 'defaultMlTolerance') =>
    local[key] !== undefined ? (local[key] as number) : settings[key];

  const saveNum = async (key: 'defaultMarkup' | 'defaultVat' | 'defaultSqmTolerance' | 'defaultMlTolerance', value: number) => {
    await updateOrganization({ settings: { [key]: value } });
    setLocal((l) => {
      const next = { ...l };
      delete next[key];
      return next;
    });
  };

  const numInput = (key: 'defaultMarkup' | 'defaultVat' | 'defaultSqmTolerance' | 'defaultMlTolerance') => (
    <div className="relative w-full max-w-[9rem]">
      <input
        type="number"
        className="field-input text-right pr-8"
        value={numVal(key)}
        disabled={saving}
        onChange={(e) => setLocal((l) => ({ ...l, [key]: Number(e.target.value) }))}
        onBlur={() => {
          if (local[key] !== undefined) saveNum(key, local[key] as number);
        }}
      />
      <Percent size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );

  return (
    <SettingsSection
      title="Policy commerciale"
      icon={<Euro size={18} className="text-amber-500" />}
      description="Valori predefiniti per tutta l'organizzazione (calcolatore, acquisti, import listini)."
    >
      <SettingsRow
        title="Ricarico predefinito (Markup %)"
        description="Applicato ai nuovi prodotti importati dal listino fornitore."
      >
        {numInput('defaultMarkup')}
      </SettingsRow>

      <SettingsRow title="IVA standard (%)" description="Valore IVA suggerito in acquisto/vendita.">
        {numInput('defaultVat')}
      </SettingsRow>

      <SettingsRow title="Tolleranza sfrido m² (%)" description="Percentuale aggiunta nel calcolatore metri quadri.">
        {numInput('defaultSqmTolerance')}
      </SettingsRow>

      <SettingsRow title="Tolleranza sfrido ml (%)" description="Percentuale aggiunta nel calcolatore metri lineari (battiscopa/zoccolino).">
        {numInput('defaultMlTolerance')}
      </SettingsRow>

      <SettingsRow
        title="Consenti override personali"
        description="Se attivo, uffici e admin possono impostare valori commerciali personali."
      >
        <SettingsToggle
          enabled={settings.allowUserCommercialOverrides}
          onChange={async (v) => {
            await updateOrganization({ settings: { allowUserCommercialOverrides: v } });
          }}
        />
      </SettingsRow>
    </SettingsSection>
  );
};
