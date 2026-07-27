import React from 'react';
import { Info, Sliders } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { SettingsSection } from './SettingsSection';
import { SettingsRow, SettingsToggle } from './SettingsToggle';

export const AppBehaviorSettings: React.FC<{ userRole?: string }> = ({ userRole }) => {
  const { preferences, updatePreferences } = usePreferences();
  const showEmailSignature = userRole !== 'WORKER';

  return (
    <SettingsSection
      title="Comportamento app"
      icon={<Sliders size={18} className="text-emerald-500" />}
      description="Toggle e preferenze operative salvate sul tuo account."
    >
      <SettingsRow
        title="Raggruppa piastrelle per codice"
        description="Quando attivo, le piastrelle sono raggruppate nello stesso codice di base nell'inventario e scanner."
        hint={
          <div className="settings-info">
            <Info size={14} className="mt-0.5 flex-shrink-0" />
            <span>
              <strong>Esempio:</strong> &quot;XYZ123 bianco grigio&quot; e &quot;XYZ123 grigio chiaro&quot;
              vengono fusi nel codice padre <strong>XYZ123</strong>.
            </span>
          </div>
        }
      >
        <SettingsToggle
          enabled={preferences.productGrouping}
          onChange={(v) => updatePreferences({ productGrouping: v })}
        />
      </SettingsRow>

      <SettingsRow
        title="Ricerca grandezze simili in inventario"
        description="Quando attivo, cercare 30x60 include anche formati vicini come 31x61 o 29x59 (±1 cm)."
        hint={
          <div className="settings-info">
            <Info size={14} className="mt-0.5 flex-shrink-0" />
            <span>
              La preferenza resta attiva su tutti i dispositivi. Puoi attivarla anche dal pulsante
              <strong> Grandezze simili </strong>
              nella barra di ricerca dell&apos;inventario.
            </span>
          </div>
        }
      >
        <SettingsToggle
          enabled={preferences.inventorySimilarSizeSearch}
          onChange={(v) => updatePreferences({ inventorySimilarSizeSearch: v })}
        />
      </SettingsRow>

      <SettingsRow
        title="Aggiornamento automatico dati"
        description="Ricarica ordini, prodotti e magazzino ogni 2 minuti in background (solo record modificati)."
      >
        <SettingsToggle
          enabled={preferences.autoRefresh}
          onChange={(v) => updatePreferences({ autoRefresh: v })}
        />
      </SettingsRow>

      {showEmailSignature && (
      <SettingsRow
        title="Firma email"
        description="Testo aggiunto automaticamente in fondo alle email compose dall'inbox."
      >
        <textarea
          className="field-input w-full md:w-96 min-h-[120px] resize-y"
          value={preferences.emailSignature}
          onChange={(e) => updatePreferences({ emailSignature: e.target.value })}
          placeholder="Cordiali saluti,&#10;Il team Aldem"
        />
      </SettingsRow>
      )}
    </SettingsSection>
  );
};
