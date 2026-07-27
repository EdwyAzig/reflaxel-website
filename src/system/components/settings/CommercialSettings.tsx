import React from 'react';
import { Euro, Info, Percent } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { SettingsSection } from './SettingsSection';
import { SettingsRow } from './SettingsToggle';

export const CommercialSettings: React.FC = () => {
  const { preferences, updatePreferences } = usePreferences();
  const { commercial, canOverrideCommercial } = useOrganization();

  const numInput = (
    key: 'markupOverride' | 'vatOverride' | 'sqmToleranceOverride' | 'mlToleranceOverride',
    orgValue: number,
    override: number | null
  ) => (
    <div className="relative w-full max-w-[9rem]">
      <input
        type="number"
        className="field-input text-right pr-8"
        value={override ?? orgValue}
        disabled={!canOverrideCommercial}
        onChange={(e) => {
          const v = Number(e.target.value);
          updatePreferences({ [key]: v === orgValue ? null : v });
        }}
      />
      <Percent size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );

  if (!canOverrideCommercial) {
    return (
      <SettingsSection
        title="Commerciale"
        icon={<Euro size={18} className="text-amber-500" />}
        description="Valori definiti a livello organizzazione."
      >
        <div className="settings-muted space-y-2">
          <p>
            <strong>Markup:</strong> {commercial.defaultMarkup}%
          </p>
          <p>
            <strong>IVA:</strong> {commercial.defaultVat}%
          </p>
          <p>
            <strong>Sfrido m²:</strong> {commercial.defaultSqmTolerance}%
          </p>
          <p>
            <strong>Sfrido ml:</strong> {commercial.defaultMlTolerance}%
          </p>
        </div>
        <div className="settings-info mt-4">
          <Info size={14} className="mt-0.5 flex-shrink-0" />
          <span>
            Gli override personali sono disabilitati. Un amministratore può abilitarli in{' '}
            <strong>Workspace → Policy commerciale</strong>.
          </span>
        </div>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Override commerciali personali"
      icon={<Euro size={18} className="text-amber-500" />}
      description="Sovrascrivi i default organizzazione solo per il tuo account."
    >
      <SettingsRow
        title="Ricarico (Markup %)"
        description={`Default org: ${commercial.defaultMarkup}%`}
      >
        {numInput('markupOverride', commercial.defaultMarkup, preferences.markupOverride)}
      </SettingsRow>

      <SettingsRow title="IVA (%)" description={`Default org: ${commercial.defaultVat}%`}>
        {numInput('vatOverride', commercial.defaultVat, preferences.vatOverride)}
      </SettingsRow>

      <SettingsRow
        title="Tolleranza sfrido m² (%)"
        description={`Default org: ${commercial.defaultSqmTolerance}%`}
      >
        {numInput(
          'sqmToleranceOverride',
          commercial.defaultSqmTolerance,
          preferences.sqmToleranceOverride
        )}
      </SettingsRow>

      <SettingsRow
        title="Tolleranza sfrido ml (%)"
        description={`Default org: ${commercial.defaultMlTolerance}%`}
      >
        {numInput(
          'mlToleranceOverride',
          commercial.defaultMlTolerance,
          preferences.mlToleranceOverride
        )}
      </SettingsRow>
    </SettingsSection>
  );
};
