import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Mail, Package, FileText, CreditCard, Layers, BookOpen } from 'lucide-react';
import { api, Supplier } from '../../services/api';
import { SupplierFormModal } from '../../components/catalog/SupplierFormModal';
import { listSupplierEmailAddresses } from '../../inbox/supplierContacts';

type SupplierRow = Supplier & {
  _count?: {
    catalogProducts?: number;
    supplierCatalogs?: number;
    collections?: number;
    purchaseRequests?: number;
    supplierInvoices?: number;
    emailMessages?: number;
    emails?: number;
  };
};

function usageSummary(s: SupplierRow) {
  const c = s._count || {};
  const parts: string[] = [];
  if (c.catalogProducts) parts.push(`${c.catalogProducts} prodotti`);
  if (c.supplierCatalogs) parts.push(`${c.supplierCatalogs} listini`);
  if (c.collections) parts.push(`${c.collections} collezioni`);
  if (c.purchaseRequests) parts.push(`${c.purchaseRequests} richieste`);
  if (c.supplierInvoices) parts.push(`${c.supplierInvoices} fatture`);
  if (c.emailMessages) parts.push(`${c.emailMessages} email collegate`);
  return parts.length ? parts.join(' · ') : 'Nessun collegamento';
}

function hasBlockingData(s: SupplierRow) {
  const c = s._count || {};
  return Boolean(
    c.catalogProducts || c.supplierCatalogs || c.collections || c.purchaseRequests || c.supplierInvoices,
  );
}

export function CatalogSupplierDirectory() {
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalSupplier, setModalSupplier] = useState<Supplier | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<SupplierRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.getSuppliers()
      .then(setSuppliers)
      .catch((e) => alert(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) => {
      const emails = listSupplierEmailAddresses(s).map((e) => e.email.toLowerCase()).join(' ');
      return (
        s.name.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        (s.orderEmail || '').toLowerCase().includes(q) ||
        (s.agentEmail || '').toLowerCase().includes(q) ||
        emails.includes(q)
      );
    });
  }, [suppliers, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteSupplier(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (e: any) {
      alert(e.message || 'Impossibile eliminare il fornitore');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 flex flex-col">
      <div className="border-b border-slate-200 bg-white px-4 md:px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Anagrafica fornitori</h1>
            <p className="text-sm text-slate-500 mt-1">
              Modifica nomi, email, condizioni commerciali ed elimina fornitori creati per errore
            </p>
          </div>
          <button
            onClick={() => setModalSupplier(null)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium"
          >
            <Plus size={16} /> Nuovo fornitore
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 md:p-6 min-w-0">
      <div className="mb-4 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cerca per nome, categoria o email…"
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="text-slate-400 text-sm">Caricamento fornitori…</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-xl p-12 text-center text-slate-500">
          {suppliers.length === 0
            ? 'Nessun fornitore registrato. Creane uno per iniziare.'
            : 'Nessun fornitore corrisponde alla ricerca.'}
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((s) => {
            const emails = listSupplierEmailAddresses(s);
            const blocked = hasBlockingData(s);
            return (
              <div
                key={s.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 text-lg">{s.name}</h3>
                    {s.category && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {s.category}
                      </span>
                    )}
                  </div>
                  {emails.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {emails.slice(0, 5).map((e) => (
                        <span
                          key={`${s.id}-${e.email}`}
                          className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-100"
                        >
                          <Mail size={11} />
                          {e.email}
                          {e.label && <span className="text-blue-500">({e.label})</span>}
                        </span>
                      ))}
                      {emails.length > 5 && (
                        <span className="text-xs text-slate-500 self-center">+{emails.length - 5} altre</span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-amber-600 mt-2">Nessuna email registrata</p>
                  )}
                  {(s.paymentTerms || s.deliveryTerms) && (
                    <p className="text-xs text-slate-500 mt-2">
                      {[s.paymentTerms && `Pagamento: ${s.paymentTerms}`, s.deliveryTerms && `Consegna: ${s.deliveryTerms}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {s.notes && <p className="text-xs text-slate-400 mt-1 line-clamp-2">{s.notes}</p>}
                  <p className="text-[11px] text-slate-400 mt-2">{usageSummary(s)}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setModalSupplier(s)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <Pencil size={14} /> Modifica
                  </button>
                  <button
                    onClick={() => setDeleteTarget(s)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-sm font-bold rounded-lg border ${
                      blocked
                        ? 'text-slate-400 border-slate-200 hover:bg-slate-50'
                        : 'text-red-600 border-red-200 hover:bg-red-50'
                    }`}
                    title={blocked ? 'Eliminazione bloccata: ci sono dati collegati' : 'Elimina fornitore'}
                  >
                    <Trash2 size={14} /> Elimina
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalSupplier !== undefined && (
        <SupplierFormModal
          open
          supplier={modalSupplier}
          onClose={() => setModalSupplier(undefined)}
          onSaved={() => load()}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden">
            <div className="p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Eliminare {deleteTarget.name}?</h3>
              {hasBlockingData(deleteTarget) ? (
                <div className="space-y-3">
                  <p className="text-sm text-red-700 font-medium">
                    Non puoi eliminare questo fornitore finché ha dati collegati:
                  </p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    {deleteTarget._count?.catalogProducts ? (
                      <li className="flex items-center gap-2"><Package size={14} /> {deleteTarget._count.catalogProducts} prodotti catalogo</li>
                    ) : null}
                    {deleteTarget._count?.supplierCatalogs ? (
                      <li className="flex items-center gap-2"><BookOpen size={14} /> {deleteTarget._count.supplierCatalogs} listini</li>
                    ) : null}
                    {deleteTarget._count?.collections ? (
                      <li className="flex items-center gap-2"><Layers size={14} /> {deleteTarget._count.collections} collezioni</li>
                    ) : null}
                    {deleteTarget._count?.purchaseRequests ? (
                      <li className="flex items-center gap-2"><FileText size={14} /> {deleteTarget._count.purchaseRequests} richieste acquisto</li>
                    ) : null}
                    {deleteTarget._count?.supplierInvoices ? (
                      <li className="flex items-center gap-2"><CreditCard size={14} /> {deleteTarget._count.supplierInvoices} fatture</li>
                    ) : null}
                  </ul>
                  <p className="text-xs text-slate-500">
                    Sposta o elimina i collegamenti prima di procedere. Se hai creato il fornitore per errore ma non ha ancora dati, potrai eliminarlo.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 text-sm text-slate-600">
                  <p>Il fornitore verrà rimosso definitivamente dall&apos;anagrafica.</p>
                  {(deleteTarget._count?.emailMessages || 0) > 0 && (
                    <p className="text-xs text-slate-500">
                      {deleteTarget._count?.emailMessages} email collegate verranno scollegate (non eliminate).
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2.5 text-sm font-bold text-slate-600 border border-slate-200 rounded-xl bg-white"
              >
                Annulla
              </button>
              {!hasBlockingData(deleteTarget) && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-50"
                >
                  {deleting ? 'Eliminazione…' : 'Elimina definitivamente'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
