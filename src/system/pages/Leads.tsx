import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Phone, Building2, UserPlus, MessageSquare, RefreshCw } from 'lucide-react';
import { api } from '@cms/services/api';
import type { Lead, LeadStatus } from '@cms/types';

const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'Nuovo',
  CONTACTED: 'Contattato',
  QUALIFIED: 'Qualificato',
  CONVERTED: 'Convertito',
  LOST: 'Perso',
};

const STATUS_COLORS: Record<LeadStatus, string> = {
  NEW: 'bg-blue-100 text-blue-700',
  CONTACTED: 'bg-amber-100 text-amber-700',
  QUALIFIED: 'bg-emerald-100 text-emerald-700',
  CONVERTED: 'bg-slate-100 text-slate-600',
  LOST: 'bg-red-100 text-red-700',
};

interface LeadsProps {
  onClientCreated?: () => void;
}

export const Leads: React.FC<LeadsProps> = ({ onClientCreated }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Lead | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getLeads(statusFilter === 'ALL' ? undefined : statusFilter);
      setLeads(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore caricamento contatti');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const updateStatus = async (lead: Lead, status: LeadStatus) => {
    setBusy(true);
    try {
      const updated = await api.updateLead(lead.id, { status });
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setSelected((prev) => (prev?.id === updated.id ? updated : prev));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Errore aggiornamento');
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (!selected || !note.trim()) return;
    setBusy(true);
    try {
      const updated = await api.updateLead(selected.id, { note: note.trim() });
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setSelected(updated);
      setNote('');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Errore salvataggio nota');
    } finally {
      setBusy(false);
    }
  };

  const convertToClient = async (lead: Lead) => {
    if (!confirm(`Convertire "${lead.name}" in cliente?`)) return;
    setBusy(true);
    try {
      const result = await api.convertLead(lead.id);
      setLeads((prev) => prev.map((l) => (l.id === result.lead.id ? result.lead : l)));
      setSelected(result.lead);
      onClientCreated?.();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Errore conversione');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contatti</h1>
          <p className="text-sm text-slate-500 mt-1">Lead dal sito e richieste demo</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LeadStatus | 'ALL')}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
          >
            <option value="ALL">Tutti gli stati</option>
            {(Object.keys(STATUS_LABELS) as LeadStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadLeads}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50"
            aria-label="Aggiorna"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Nome</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden sm:table-cell">Email</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Pacchetto</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Stato</th>
                </tr>
              </thead>
              <tbody>
                {loading && leads.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Caricamento...</td></tr>
                ) : leads.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Nessun contatto</td></tr>
                ) : (
                  leads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelected(lead)}
                      className={`border-b border-slate-100 cursor-pointer hover:bg-slate-50 ${selected?.id === lead.id ? 'bg-blue-50' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{lead.name}</div>
                        {lead.company && <div className="text-xs text-slate-500">{lead.company}</div>}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-slate-600">{lead.email}</td>
                      <td className="px-4 py-3 hidden md:table-cell text-slate-600">{lead.package || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[lead.status]}`}>
                          {STATUS_LABELS[lead.status]}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          {!selected ? (
            <p className="text-sm text-slate-400 text-center py-12">Seleziona un contatto</p>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selected.name}</h2>
                {selected.company && (
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                    <Building2 size={14} /> {selected.company}
                  </p>
                )}
              </div>

              <div className="space-y-2 text-sm">
                <a href={`mailto:${selected.email}`} className="flex items-center gap-2 text-blue-600 hover:underline">
                  <Mail size={14} /> {selected.email}
                </a>
                {selected.phone && (
                  <a href={`tel:${selected.phone}`} className="flex items-center gap-2 text-slate-600">
                    <Phone size={14} /> {selected.phone}
                  </a>
                )}
              </div>

              {selected.message && (
                <div className="text-sm bg-slate-50 rounded-lg p-3 text-slate-700">
                  <MessageSquare size={14} className="inline mr-1 text-slate-400" />
                  {selected.message}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                {selected.status === 'NEW' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateStatus(selected, 'CONTACTED')}
                    className="px-3 py-1.5 text-xs font-medium bg-amber-100 text-amber-800 rounded-lg hover:bg-amber-200 disabled:opacity-50"
                  >
                    Segna contattato
                  </button>
                )}
                {selected.status !== 'CONVERTED' && selected.status !== 'LOST' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => convertToClient(selected)}
                    className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
                  >
                    <UserPlus size={14} /> Converti in cliente
                  </button>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-2">
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Aggiungi una nota..."
                  rows={2}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none"
                />
                <button
                  type="button"
                  disabled={busy || !note.trim()}
                  onClick={addNote}
                  className="text-sm text-blue-600 font-medium hover:underline disabled:opacity-50"
                >
                  Salva nota
                </button>
              </div>

              {selected.notes && selected.notes.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selected.notes.map((n) => (
                    <div key={n.id} className="text-xs bg-slate-50 rounded p-2 text-slate-600">
                      <div>{n.body}</div>
                      <div className="text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString('it-IT')}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Leads;
