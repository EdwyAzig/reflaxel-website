import React, { useState } from 'react';
import { User, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { AuthUser, ROLE_LABELS } from '../auth';
import { SettingsSection } from './SettingsSection';
import { SettingsRow } from './SettingsToggle';

interface AccountSettingsProps {
  currentUser: AuthUser;
  onUserUpdate: (user: AuthUser) => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

export const AccountSettings: React.FC<AccountSettingsProps> = ({
  currentUser,
  onUserUpdate,
  onError,
  onSuccess,
}) => {
  const [name, setName] = useState(currentUser.name);
  const [savingName, setSavingName] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleSaveName = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === currentUser.name) return;
    setSavingName(true);
    try {
      const updated = await api.updateProfile({ name: trimmed });
      onUserUpdate({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      });
      onSuccess('Nome aggiornato');
    } catch (e: any) {
      onError(e?.message || 'Errore aggiornamento nome');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onError('La nuova password deve avere almeno 8 caratteri');
      return;
    }
    if (newPassword !== confirmPassword) {
      onError('Le password non coincidono');
      return;
    }
    setChangingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onSuccess('Password aggiornata');
    } catch (e: any) {
      onError(e?.message || 'Errore cambio password');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="settings-stack">
      <SettingsSection title="Profilo" icon={<User size={18} className="text-blue-500" />}>
        <SettingsRow title="Nome" description="Il nome mostrato nella sidebar e nelle attività.">
          <div className="flex gap-2 w-full md:w-auto">
            <input
              type="text"
              className="field-input flex-1 md:w-64"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type="button"
              className="btn-primary shrink-0"
              disabled={savingName || name.trim() === currentUser.name || !name.trim()}
              onClick={handleSaveName}
            >
              {savingName ? <Loader2 size={16} className="animate-spin" /> : 'Salva'}
            </button>
          </div>
        </SettingsRow>

        <SettingsRow title="Email" description="Indirizzo di accesso (non modificabile).">
          <span className="settings-value">
            {currentUser.email || '—'}
          </span>
        </SettingsRow>

        <SettingsRow title="Ruolo" description="Permessi assegnati al tuo account.">
          <span className="settings-badge">
            {ROLE_LABELS[currentUser.role] || currentUser.role}
          </span>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Sicurezza" description="Cambia la password del tuo account.">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="field-group">
            <label className="field-label">Password attuale</label>
            <input
              type="password"
              className="field-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Nuova password</label>
            <input
              type="password"
              className="field-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Conferma nuova password</label>
            <input
              type="password"
              className="field-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={changingPassword}>
            {changingPassword ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Aggiornamento…
              </>
            ) : (
              'Cambia password'
            )}
          </button>
        </form>
      </SettingsSection>
    </div>
  );
};
