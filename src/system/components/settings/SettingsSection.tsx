import React from 'react';

interface SettingsSectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  compact?: boolean;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  description,
  icon,
  children,
  compact,
}) => (
  <section className={`settings-card ${compact ? 'settings-card--compact' : ''}`}>
    <header className="settings-card__header">
      {icon && <div className="settings-card__icon">{icon}</div>}
      <div className="settings-card__titles">
        <h2 className="settings-card__title">{title}</h2>
        {description && <p className="settings-card__desc">{description}</p>}
      </div>
    </header>
    <div className="settings-card__body">{children}</div>
  </section>
);
