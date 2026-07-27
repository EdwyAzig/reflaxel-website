import React from 'react';
import { Check } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import type { AccentColor, ThemeMode } from '../../types/userPreferences';
import { ACCENT_PALETTE, THEME_PRESETS } from '../../utils/themePresets';
import { SettingsSection } from './SettingsSection';
import { SettingsRow } from './SettingsToggle';

const ACCENT_ORDER: AccentColor[] = ['blue', 'indigo', 'teal', 'emerald', 'amber'];

function ThemePreviewMock({ preset }: { preset: (typeof THEME_PRESETS)[0] }) {
  const p = preset.preview;
  return (
    <div className="theme-preset__mock" style={{ background: p.bg }}>
      <div className="theme-preset__mock-sidebar" />
      <div className="theme-preset__mock-main">
        <div className="theme-preset__mock-bar" style={{ background: p.card }} />
        <div className="theme-preset__mock-line" style={{ background: p.card, opacity: 0.85 }} />
        <div className="theme-preset__mock-btn" style={{ background: p.accent }} />
      </div>
    </div>
  );
}

export const AppearanceSettings: React.FC = () => {
  const { preferences, updatePreferences } = usePreferences();

  return (
    <div className="settings-stack">
      <SettingsSection
        title="Tema interfaccia"
        description="Scegli l'aspetto generale dell'app. Si applica a tutte le pagine, desktop e mobile."
      >
        <div className="theme-preset-grid" role="radiogroup" aria-label="Tema interfaccia">
          {THEME_PRESETS.map((preset) => {
            const selected = preferences.theme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`theme-preset ${selected ? 'is-active' : ''}`}
                onClick={() => updatePreferences({ theme: preset.id as ThemeMode })}
              >
                <ThemePreviewMock preset={preset} />
                <div className="theme-preset__meta">
                  <span className="theme-preset__label">{preset.label}</span>
                  <span className="theme-preset__hint">{preset.description}</span>
                </div>
                {selected && (
                  <span className="theme-preset__check" aria-hidden>
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Colore accent"
        description="Colore principale per pulsanti, link attivi e focus."
      >
        <SettingsRow title="Palette" description="Tap per applicare subito.">
          <div className="settings-accent-grid" role="radiogroup" aria-label="Colore accent">
            {ACCENT_ORDER.map((id) => {
              const opt = ACCENT_PALETTE[id];
              const selected = preferences.accent === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => updatePreferences({ accent: id })}
                  className={`settings-accent-btn ${selected ? 'is-active' : ''}`}
                  title={opt.label}
                >
                  <span
                    className="settings-accent-swatch relative flex items-center justify-center"
                    style={{ backgroundColor: opt.primary }}
                  >
                    {selected && (
                      <Check size={14} className="text-white drop-shadow" strokeWidth={3} />
                    )}
                  </span>
                  <span className="settings-accent-label">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <div className="settings-live-preview">
          <p className="settings-live-preview__title">Anteprima live</p>
          <div className="settings-live-preview__surface">
            <div className="settings-live-preview__card">
              <div className="settings-live-preview__card-title">Card di esempio</div>
              <p className="settings-live-preview__card-text">
                Testo secondario e bordi seguono il tema scelto.
              </p>
              <div className="settings-live-preview__actions">
                <button type="button" className="btn-primary text-xs py-2 px-4">
                  Primario
                </button>
                <button type="button" className="btn-secondary text-xs py-2 px-4">
                  Secondario
                </button>
              </div>
              <input type="text" className="field-input mt-3" placeholder="Campo input" readOnly />
            </div>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
};
