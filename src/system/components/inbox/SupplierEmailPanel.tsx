import React, { useMemo, useState } from 'react';
import { Mail, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../services/api';
import { isEmailKnownForSupplier, listSupplierEmailAddresses } from '../../inbox/supplierContacts';
import type { SupplierEmailEntry } from '../../inbox/supplierContacts';

type SupplierLike = {
  id: string;
  name: string;
  orderEmail?: string | null;
  agentEmail?: string | null;
  emails?: SupplierEmailEntry[];
};

interface SupplierEmailPanelProps {
  supplier: SupplierLike;
  contactEmail?: string;
  onUpdated: (supplierId: string, emails: SupplierEmailEntry[]) => void;
  onToast?: (message: string) => void;
}

export function SupplierEmailPanel({ supplier, contactEmail, onUpdated, onToast }: SupplierEmailPanelProps) {
  const [newEmail, setNewEmail] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const rows = useMemo(() => listSupplierEmailAddresses(supplier), [supplier]);
  const unknownContact = contactEmail?.trim() && !isEmailKnownForSupplier(supplier, contactEmail);

  const refreshSupplierEmails = async () => {
    const emails = await api.getSupplierEmails(supplier.id);
    onUpdated(supplier.id, emails);
    return emails;
  };

  const handleAdd = async (email: string, label?: string) => {
    const trimmed = email.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const result = await api.addSupplierEmail(supplier.id, trimmed, label);
      onUpdated(supplier.id, result.emails);
      onToast?.(result.duplicate ? 'Email già collegata al fornitore' : 'Email aggiunta al fornitore');
      setNewEmail('');
      setNewLabel('');
      setShowForm(false);
    } catch (e: any) {
      onToast?.(e.message || 'Errore nel salvataggio email');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emailId?: string) => {
    if (!emailId) return;
    if (!confirm('Rimuovere questa email dal fornitore?')) return;
    setSaving(true);
    try {
      await api.deleteSupplierEmail(supplier.id, emailId);
      await refreshSupplierEmails();
      onToast?.('Email rimossa');
    } catch (e: any) {
      onToast?.(e.message || 'Errore nella rimozione');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 border border-blue-100 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-blue-50/60 hover:bg-blue-50 transition-colors text-left"
      >
        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
          <Mail size={12} /> Email fornitore · {supplier.name}
          {rows.length > 0 && <span className="text-blue-500 font-semibold normal-case">({rows.length})</span>}
        </span>
        <span className="text-[10px] font-bold text-blue-600">{expanded ? 'Nascondi' : 'Mostra'}</span>
      </button>

      {unknownContact && !expanded && (
        <button
          type="button"
          disabled={saving}
          onClick={() => { setExpanded(true); handleAdd(contactEmail!, 'da email'); }}
          className="w-full text-left px-3 py-2 border-t border-dashed border-blue-200 bg-white hover:bg-blue-50 transition-colors disabled:opacity-60"
        >
          <span className="text-xs font-bold text-blue-800 block">Salva {contactEmail} nel fornitore</span>
          <span className="text-[10px] text-blue-600">Aggiungi questo indirizzo alle email note</span>
        </button>
      )}

      {expanded && (
      <div className="p-3 bg-blue-50/40 border-t border-blue-100">
      <div className="flex items-center justify-end gap-2 mb-2">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="text-[10px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1"
        >
          <Plus size={12} /> Aggiungi
        </button>
      </div>

      {unknownContact && (
        <button
          type="button"
          disabled={saving}
          onClick={() => handleAdd(contactEmail!, 'da email')}
          className="w-full mb-2 text-left px-3 py-2 rounded-lg border border-dashed border-blue-300 bg-white hover:bg-blue-50 transition-colors disabled:opacity-60"
        >
          <span className="text-xs font-bold text-blue-800 block">Salva anche {contactEmail}</span>
          <span className="text-[10px] text-blue-600">Aggiungi l&apos;indirizzo di questa conversazione al fornitore</span>
        </button>
      )}

      <div className="space-y-1.5">
        {rows.length === 0 ? (
          <p className="text-xs text-slate-500">Nessuna email registrata per {supplier.name}.</p>
        ) : (
          rows.map((row) => (
            <div key={`${row.email}-${row.id || 'legacy'}`} className="flex items-center gap-2 px-2.5 py-1.5 bg-white border border-blue-100 rounded-lg">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{row.email}</p>
                {row.label && <p className="text-[10px] text-slate-500">{row.label}</p>}
              </div>
              {row.id && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(row.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md disabled:opacity-50"
                  title="Rimuovi email"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showForm && (
        <div className="mt-3 p-3 bg-white border border-blue-200 rounded-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Nuova email</span>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <X size={14} />
            </button>
          </div>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="nome@fornitore.it"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Etichetta (opzionale)"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            disabled={saving || !newEmail.trim()}
            onClick={() => handleAdd(newEmail, newLabel || undefined)}
            className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold rounded-lg"
          >
            {saving ? 'Salvataggio...' : 'Salva email'}
          </button>
        </div>
      )}
      </div>
      )}
    </div>
  );
}
