import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield,
  Plus,
  Loader2,
  KeyRound,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AdminUser } from '../../types/userPreferences';
import { AuthUser, ROLE_LABELS } from '../auth';
import { SettingsSection } from './SettingsSection';

interface AdminUsersPanelProps {
  currentUser: AuthUser;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

const ROLES = ['ADMIN', 'OFFICE', 'WORKER', 'TECH'] as const;

function ModalShell({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return createPortal(
    <div
      className="modal-overlay fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="modal-panel bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-700 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export const AdminUsersPanel: React.FC<AdminUsersPanelProps> = ({
  currentUser,
  onError,
  onSuccess,
}) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [resetResult, setResetResult] = useState<{ email: string; password: string } | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'OFFICE',
    password: '',
  });

  const loadCountRef = useRef(0);
  const onErrorRef = useRef(onError);
  const onSuccessRef = useRef(onSuccess);
  onErrorRef.current = onError;
  onSuccessRef.current = onSuccess;

  const loadUsers = useCallback(async () => {
    loadCountRef.current += 1;
    const loadId = loadCountRef.current;
    // #region agent log
    fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0972e7'},body:JSON.stringify({sessionId:'0972e7',location:'AdminUsersPanel.tsx:loadUsers',message:'loadUsers invoked',data:{loadId},timestamp:Date.now(),hypothesisId:'H3-loop'})}).catch(()=>{});
    // #endregion
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.listUsers();
      // #region agent log
      fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0972e7'},body:JSON.stringify({sessionId:'0972e7',location:'AdminUsersPanel.tsx:loadUsers:ok',message:'users loaded',data:{loadId,count:list.length},timestamp:Date.now(),hypothesisId:'H1-api'})}).catch(()=>{});
      // #endregion
      setUsers(list);
    } catch (e: any) {
      const msg = e?.message || 'Errore caricamento utenti';
      setLoadError(msg);
      // #region agent log
      fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0972e7'},body:JSON.stringify({sessionId:'0972e7',location:'AdminUsersPanel.tsx:loadUsers:err',message:'users load failed',data:{loadId,error:msg},timestamp:Date.now(),hypothesisId:'H1-api'})}).catch(()=>{});
      // #endregion
      onErrorRef.current(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createUser(form);
      setShowCreate(false);
      setForm({ name: '', email: '', role: 'OFFICE', password: '' });
      onSuccessRef.current('Utente creato');
      await loadUsers();
    } catch (e: any) {
      onErrorRef.current(e?.message || 'Errore creazione utente');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    try {
      await api.updateUser(user.id, { isActive: !user.isActive });
      onSuccessRef.current(user.isActive ? 'Utente disattivato' : 'Utente attivato');
      await loadUsers();
    } catch (e: any) {
      onErrorRef.current(e?.message || 'Errore aggiornamento utente');
    }
  };

  const handleRoleChange = async (user: AdminUser, role: string) => {
    if (role === user.role) return;
    try {
      await api.updateUser(user.id, { role });
      onSuccessRef.current('Ruolo aggiornato');
      await loadUsers();
    } catch (e: any) {
      onErrorRef.current(e?.message || 'Errore aggiornamento ruolo');
    }
  };

  const handleResetPassword = async (user: AdminUser) => {
    if (!window.confirm(`Reimpostare la password per ${user.name}?`)) return;
    try {
      const res = await api.resetUserPassword(user.id);
      setResetResult({ email: user.email || user.name, password: res.tempPassword });
      onSuccessRef.current('Password reimpostata');
    } catch (e: any) {
      onErrorRef.current(e?.message || 'Errore reset password');
    }
  };

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Amministrazione utenti"
        icon={<Shield size={18} className="text-red-500" />}
        description="Crea account, gestisci ruoli e accessi. Solo per amministratori."
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {loading ? 'Caricamento…' : `${users.length} utenti`}
          </p>
          <button type="button" className="btn-primary w-full sm:w-auto justify-center" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Nuovo utente
          </button>
        </div>

        {loadError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
            {loadError}
            {loadError.includes('not found') && (
              <p className="mt-2 text-xs opacity-80">
                Riavvia il server backend per caricare le nuove route API.
              </p>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={28} className="animate-spin text-blue-500" />
          </div>
        ) : users.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">Nessun utente trovato.</p>
        ) : (
          <>
            <div className="hidden md:block table-wrap overflow-x-auto -mx-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-2">Nome</th>
                    <th className="py-3 px-2">Email</th>
                    <th className="py-3 px-2">Ruolo</th>
                    <th className="py-3 px-2">Stato</th>
                    <th className="py-3 px-2 text-right">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <UserRow
                      key={user.id}
                      user={user}
                      currentUser={currentUser}
                      onRoleChange={handleRoleChange}
                      onToggleActive={handleToggleActive}
                      onResetPassword={handleResetPassword}
                      layout="table"
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  currentUser={currentUser}
                  onRoleChange={handleRoleChange}
                  onToggleActive={handleToggleActive}
                  onResetPassword={handleResetPassword}
                  layout="card"
                />
              ))}
            </div>
          </>
        )}
      </SettingsSection>

      {showCreate && (
        <ModalShell onClose={() => setShowCreate(false)}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">Nuovo utente</h3>
            <button
              type="button"
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setShowCreate(false)}
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="field-group">
              <label className="field-label">Nome</label>
              <input
                className="field-input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Email</label>
              <input
                type="email"
                className="field-input"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Ruolo</label>
              <select
                className="field-input"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Password iniziale</label>
              <input
                type="password"
                className="field-input"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                minLength={8}
                required
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn-secondary flex-1" onClick={() => setShowCreate(false)}>
                Annulla
              </button>
              <button type="submit" className="btn-primary flex-1" disabled={creating}>
                {creating ? <Loader2 size={16} className="animate-spin" /> : 'Crea'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {resetResult && (
        <ModalShell onClose={() => setResetResult(null)}>
          <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-2">
            Password temporanea
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Comunica questa password a <strong>{resetResult.email}</strong>. Non sarà mostrata di nuovo.
          </p>
          <div className="bg-slate-100 dark:bg-slate-900 rounded-xl p-4 font-mono text-center text-lg font-bold tracking-wider select-all break-all">
            {resetResult.password}
          </div>
          <button
            type="button"
            className="btn-primary w-full mt-4"
            onClick={() => setResetResult(null)}
          >
            Ho copiato la password
          </button>
        </ModalShell>
      )}
    </div>
  );
};

function UserRow({
  user,
  currentUser,
  onRoleChange,
  onToggleActive,
  onResetPassword,
  layout,
}: {
  user: AdminUser;
  currentUser: AuthUser;
  onRoleChange: (user: AdminUser, role: string) => void;
  onToggleActive: (user: AdminUser) => void;
  onResetPassword: (user: AdminUser) => void;
  layout: 'table' | 'card';
}) {
  const roleSelect = (
    <select
      className="field-input py-1.5 text-xs w-full"
      value={user.role}
      disabled={user.id === currentUser.id}
      onChange={(e) => onRoleChange(user, e.target.value)}
    >
      {ROLES.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );

  const actions = (
    <div className={`flex ${layout === 'card' ? 'justify-start' : 'justify-end'} gap-1`}>
      <button
        type="button"
        className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
        title="Reset password"
        onClick={() => onResetPassword(user)}
      >
        <KeyRound size={16} />
      </button>
      {user.id !== currentUser.id && (
        <button
          type="button"
          className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
          title={user.isActive ? 'Disattiva' : 'Attiva'}
          onClick={() => onToggleActive(user)}
        >
          {user.isActive ? <UserX size={16} /> : <UserCheck size={16} />}
        </button>
      )}
    </div>
  );

  const statusBadge = (
    <span
      className={`badge ${
        user.isActive
          ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
      }`}
    >
      {user.isActive ? 'Attivo' : 'Disattivo'}
    </span>
  );

  if (layout === 'card') {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/20">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-slate-900 dark:text-slate-100">
              {user.name}
              {user.id === currentUser.id && (
                <span className="ml-2 text-[10px] text-blue-500 font-bold">(tu)</span>
              )}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 break-all">{user.email || '—'}</p>
          </div>
          {statusBadge}
        </div>
        <div className="field-group">
          <label className="field-label">Ruolo</label>
          {roleSelect}
        </div>
        {actions}
      </div>
    );
  }

  return (
    <tr className="border-b border-slate-100 dark:border-slate-700/50 table-row-hover">
      <td className="py-3 px-2 font-semibold text-slate-900 dark:text-slate-100">
        {user.name}
        {user.id === currentUser.id && (
          <span className="ml-2 text-[10px] text-blue-500 font-bold">(tu)</span>
        )}
      </td>
      <td className="py-3 px-2 text-slate-600 dark:text-slate-400">{user.email || '—'}</td>
      <td className="py-3 px-2 min-w-[140px]">{roleSelect}</td>
      <td className="py-3 px-2">{statusBadge}</td>
      <td className="py-3 px-2">{actions}</td>
    </tr>
  );
}
