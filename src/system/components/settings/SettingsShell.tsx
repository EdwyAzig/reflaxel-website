import React from 'react';
import { Loader2, Check, AlertCircle } from 'lucide-react';

export interface SettingsTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  group: 'personal' | 'workspace';
}

interface SettingsShellProps {
  title?: string;
  subtitle?: string;
  tabs: SettingsTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  userName?: string;
  userRole?: string;
  children: React.ReactNode;
}

export const SettingsShell: React.FC<SettingsShellProps> = ({
  title = 'Impostazioni',
  subtitle = 'Personalizza account, aspetto e workspace',
  tabs,
  activeTab,
  onTabChange,
  loading,
  saving,
  error,
  userName,
  userRole,
  children,
}) => {
  const personal = tabs.filter((t) => t.group === 'personal');
  const workspace = tabs.filter((t) => t.group === 'workspace');
  const active = tabs.find((t) => t.id === activeTab);

  const StatusBadge = () => {
    if (loading) {
      return (
        <span className="settings-status settings-status--loading">
          <Loader2 size={14} className="animate-spin" /> Caricamento
        </span>
      );
    }
    if (saving) {
      return (
        <span className="settings-status settings-status--loading">
          <Loader2 size={14} className="animate-spin" /> Salvataggio
        </span>
      );
    }
    return (
      <span className="settings-status settings-status--ok">
        <Check size={14} /> Sincronizzato
      </span>
    );
  };

  const NavGroup = ({ label, items }: { label: string; items: SettingsTabItem[] }) => (
    <div className="settings-nav-group">
      <p className="settings-nav-group__label">{label}</p>
      <div className="settings-nav-list">
        {items.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`settings-nav-item ${activeTab === tab.id ? 'is-active' : ''}`}
          >
            <span className="settings-nav-item__icon">{tab.icon}</span>
            <span className="settings-nav-item__label">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="settings-shell page-container">
      <header className="settings-hero">
        <div className="settings-hero__text">
          <h1 className="settings-hero__title">{title}</h1>
          <p className="settings-hero__subtitle">{subtitle}</p>
          {(userName || userRole) && (
            <p className="settings-hero__user">
              {userName}
              {userRole ? ` · ${userRole}` : ''}
            </p>
          )}
        </div>
        <StatusBadge />
      </header>

      {error && (
        <div className="settings-alert" role="alert">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mobile: sticky tab bar */}
      <div className="settings-mobile-bar md:hidden">
        <div className="settings-mobile-scroll">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`settings-mobile-chip ${activeTab === tab.id ? 'is-active' : ''}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-aside hidden md:block">
          <div className="settings-aside__panel">
            <NavGroup label="Personale" items={personal} />
            {workspace.length > 0 && <NavGroup label="Workspace" items={workspace} />}
          </div>
        </aside>

        <main className="settings-main">
          {active && (
            <div className="settings-main__heading md:hidden">
              <span className="settings-main__heading-icon">{active.icon}</span>
              <h2 className="settings-main__heading-title">{active.label}</h2>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
