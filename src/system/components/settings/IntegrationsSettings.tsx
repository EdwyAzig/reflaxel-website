import React, { useState } from 'react';
import { Plug, Loader2, CheckCircle2, XCircle, Download } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import { SettingsSection } from './SettingsSection';

export const IntegrationsSettings: React.FC = () => {
  const { integrations, updateIntegrations, testIntegrations, saving } = useOrganization();
  const [form, setForm] = useState({
    smtpHost: '',
    smtpPort: '465',
    smtpUser: '',
    smtpPass: '',
    imapHost: '',
    imapPort: '993',
    imapUser: '',
    imapPass: '',
    geminiKeys: '',
  });
  const [testResult, setTestResult] = useState<{
    smtp: boolean;
    imap: boolean;
    errors: Record<string, string>;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  if (!integrations) {
    return (
      <SettingsSection title="Integrazioni" icon={<Plug size={18} className="text-indigo-500" />}>
        <p className="settings-muted">Caricamento…</p>
      </SettingsSection>
    );
  }

  const handleSave = async () => {
    await updateIntegrations({
      smtpHost: form.smtpHost || integrations.smtpHost,
      smtpPort: form.smtpPort ? Number(form.smtpPort) : integrations.smtpPort,
      smtpUser: form.smtpUser || integrations.smtpUser,
      smtpPass: form.smtpPass || undefined,
      imapHost: form.imapHost || integrations.imapHost,
      imapPort: form.imapPort ? Number(form.imapPort) : integrations.imapPort,
      imapUser: form.imapUser || integrations.imapUser,
      imapPass: form.imapPass || undefined,
      geminiKeys: form.geminiKeys || undefined,
    });
    setForm((f) => ({ ...f, smtpPass: '', imapPass: '', geminiKeys: '' }));
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const result = await testIntegrations();
      setTestResult(result);
    } finally {
      setTesting(false);
    }
  };

  const inputValue = (key: keyof typeof form): string => {
    const draft = form[key];
    if (key === 'smtpPass' || key === 'imapPass') {
      const passSet = (integrations as unknown as Record<string, boolean>)[key.replace('Pass', 'PassSet')];
      return draft || passSet ? draft : '';
    }
    return draft || String((integrations as unknown as Record<string, unknown>)[key] ?? '');
  };

  const input = (
    label: string,
    key: keyof typeof form,
    opts?: { type?: string; placeholder?: string }
  ) => (
    <label className="block">
      <span className="settings-label">{label}</span>
      <input
        type={opts?.type || 'text'}
        className="field-input mt-1 w-full"
        placeholder={opts?.placeholder}
        value={inputValue(key)}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </label>
  );

  return (
    <SettingsSection
      title="Integrazioni"
      icon={<Plug size={18} className="text-indigo-500" />}
      description="Email (SMTP/IMAP) e chiavi Gemini. I segreti sono cifrati sul server."
    >
      <div className="flex flex-wrap gap-2 mb-4">
        <span
          className={`settings-badge ${
            integrations.source === 'database'
              ? 'settings-badge--success'
              : integrations.source === 'env'
                ? 'settings-badge--warn'
                : 'settings-badge--neutral'
          }`}
        >
          Fonte: {integrations.source === 'database' ? 'Database' : integrations.source === 'env' ? '.env' : 'Non configurato'}
        </span>
        {integrations.smtpPassSet && (
          <span className="settings-muted">SMTP password salvata</span>
        )}
        {integrations.geminiKeysSet && (
          <span className="settings-muted">Gemini configurato</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="settings-subheading">SMTP (invio)</h3>
          {input('Host SMTP', 'smtpHost', { placeholder: integrations.smtpHost || 'smtp.hostinger.com' })}
          {input('Porta SMTP', 'smtpPort')}
          {input('Utente SMTP', 'smtpUser', { placeholder: integrations.smtpUser || '' })}
          {input('Password SMTP', 'smtpPass', { type: 'password', placeholder: integrations.smtpPassSet ? '••••••••' : '' })}
        </div>
        <div className="space-y-3">
          <h3 className="settings-subheading">IMAP (ricezione)</h3>
          {input('Host IMAP', 'imapHost', { placeholder: integrations.imapHost || 'imap.hostinger.com' })}
          {input('Porta IMAP', 'imapPort')}
          {input('Utente IMAP', 'imapUser', { placeholder: integrations.imapUser || '' })}
          {input('Password IMAP', 'imapPass', { type: 'password', placeholder: integrations.imapPassSet ? '••••••••' : '' })}
        </div>
      </div>

      <div className="mt-4">
        <label className="block">
          <span className="settings-label">Chiavi Gemini (una per riga o separate da virgola)</span>
          <textarea
            className="field-input mt-1 w-full min-h-[80px]"
            placeholder={integrations.geminiKeysSet ? 'Lascia vuoto per mantenere le chiavi attuali' : ''}
            value={form.geminiKeys}
            onChange={(e) => setForm((f) => ({ ...f, geminiKeys: e.target.value }))}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2 mt-6">
        <button type="button" disabled={saving} onClick={handleSave} className="btn-primary">
          {saving ? <Loader2 size={16} className="animate-spin" /> : 'Salva integrazioni'}
        </button>
        <button type="button" disabled={testing} onClick={handleTest} className="btn-secondary">
          {testing ? <Loader2 size={16} className="animate-spin" /> : 'Test connessione'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => updateIntegrations({ importFromEnv: true })}
          className="btn-secondary flex items-center gap-1"
        >
          <Download size={16} /> Importa da .env
        </button>
      </div>

      {testResult && (
        <div className="settings-tile mt-4 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            {testResult.smtp ? (
              <CheckCircle2 size={16} className="text-green-500" />
            ) : (
              <XCircle size={16} className="text-red-500" />
            )}
            SMTP: {testResult.smtp ? 'OK' : testResult.errors.smtp || 'Errore'}
          </div>
          <div className="flex items-center gap-2 text-sm">
            {testResult.imap ? (
              <CheckCircle2 size={16} className="text-green-500" />
            ) : (
              <XCircle size={16} className="text-red-500" />
            )}
            IMAP: {testResult.imap ? 'OK' : testResult.errors.imap || 'Errore'}
          </div>
        </div>
      )}
    </SettingsSection>
  );
};
