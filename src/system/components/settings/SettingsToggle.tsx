import React from 'react';

interface SettingsToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
  title?: string;
}

export const SettingsToggle: React.FC<SettingsToggleProps> = ({
  enabled,
  onChange,
  disabled,
  title,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    disabled={disabled}
    onClick={() => onChange(!enabled)}
    className={`settings-toggle ${enabled ? 'is-on' : ''}`}
    title={title || (enabled ? 'Disabilita' : 'Abilita')}
  >
    <span className="settings-toggle__knob" />
  </button>
);

interface SettingsRowProps {
  title: string;
  description?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({
  title,
  description,
  hint,
  children,
}) => (
  <div className="settings-row">
    <div className="settings-row__meta">
      <h3 className="settings-row__title">{title}</h3>
      {description && <p className="settings-row__desc">{description}</p>}
      {hint && <div className="mt-2">{hint}</div>}
    </div>
    <div className="settings-row__control">{children}</div>
  </div>
);
