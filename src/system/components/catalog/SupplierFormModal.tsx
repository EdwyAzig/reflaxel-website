import React, { useEffect, useState } from 'react';
import { X, Save, Briefcase } from 'lucide-react';
import { api, Supplier } from '../../services/api';
import { SupplierEmailPanel } from '../inbox/SupplierEmailPanel';
import { SupplierDocumentTemplatePanel } from '../inventory/SupplierDocumentTemplatePanel';
import { SupplierKnowledgePanel } from '../inventory/SupplierKnowledgePanel';
import { listSupplierEmailAddresses } from '../../inbox/supplierContacts';

export type SupplierFormData = {
  name: string;
  orderEmail: string;
  agentEmail: string;
  phone: string;
  category: string;
  paymentTerms: string;
  deliveryTerms: string;
  notes: string;
  preferredCategory: string;
};

const EMPTY_FORM: SupplierFormData = {
  name: '',
  orderEmail: '',
  agentEmail: '',
  phone: '',
  category: '',
  paymentTerms: '',
  deliveryTerms: '',
  notes: '',
  preferredCategory: '',
};

function toForm(s?: Partial<Supplier> | null): SupplierFormData {
  if (!s) return { ...EMPTY_FORM };
  return {
    name: s.name || '',
    orderEmail: s.orderEmail || '',
    agentEmail: s.agentEmail || '',
    phone: s.phone || '',
    category: s.category || '',
    paymentTerms: s.paymentTerms || '',
    deliveryTerms: s.deliveryTerms || '',
    notes: s.notes || '',
    preferredCategory: s.preferredCategory || '',
  };
}

interface Props {
  open: boolean;
  supplier?: Supplier | null;
  onClose: () => void;
  onSaved: (supplier: Supplier) => void;
}

export function SupplierFormModal({ open, supplier, onClose, onSaved }: Props) {
  const [form, setForm] = useState<SupplierFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [savedSupplier, setSavedSupplier] = useState<Supplier | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(toForm(supplier));
    setSavedSupplier(supplier || null);
  }, [open, supplier]);

  if (!open) return null;

  const editing = Boolean(supplier?.id);
  const panelSupplier = savedSupplier || supplier;

  const handleSave = async () => {
    if (!form.name.trim()) {
      alert('Il nome fornitore è obbligatorio.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        orderEmail: form.orderEmail.trim() || undefined,
        agentEmail: form.agentEmail.trim() || undefined,
        phone: form.phone.trim() || undefined,
        category: form.category.trim() || undefined,
        paymentTerms: form.paymentTerms.trim() || undefined,
        deliveryTerms: form.deliveryTerms.trim() || undefined,
        notes: form.notes.trim() || undefined,
        preferredCategory: form.preferredCategory.trim() || undefined,
      };
      const result = editing
        ? await api.updateSupplier(supplier!.id, payload)
        : await api.createSupplier(payload);
      setSavedSupplier(result);
      onSaved(result);
      if (!editing) onClose();
    } catch (e: any) {
      alert(e.message || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const field = (
    label: string,
    key: keyof SupplierFormData,
    opts?: { type?: string; placeholder?: string; multiline?: boolean },
  ) => {
    const common = 'w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';
    return (
      <div>
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
        {opts?.multiline ? (
          <textarea
            className={`${common} min-h-[88px] resize-y`}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            placeholder={opts.placeholder}
          />
        ) : (
          <input
            type={opts?.type || 'text'}
            className={common}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            placeholder={opts?.placeholder}
          />
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl shadow-xl rounded-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Briefcase size={20} className="text-blue-600" />
            {editing ? `Modifica ${supplier?.name}` : 'Nuovo fornitore'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 text-slate-400 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1 bg-slate-50/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('Nome fornitore *', 'name', { placeholder: 'Es. Marazzi Group' })}
            {field('Categoria / settore', 'category', { placeholder: 'Es. Gres, Sanitari…' })}
            {field('Email ordini', 'orderEmail', { type: 'email', placeholder: 'ordini@fornitore.it' })}
            {field('Email agente', 'agentEmail', { type: 'email', placeholder: 'agente@fornitore.it' })}
            {field('Telefono', 'phone', { type: 'tel', placeholder: '+39 …' })}
            {field('Cartella email preferita', 'preferredCategory', { placeholder: 'Es. Fornitori' })}
            {field('Termini pagamento', 'paymentTerms', { placeholder: 'Es. 30 gg df' })}
            {field('Termini consegna', 'deliveryTerms', { placeholder: 'Es. Franco magazzino' })}
          </div>
          {field('Note interne', 'notes', { multiline: true, placeholder: 'Note visibili solo internamente…' })}

          {panelSupplier?.id && (
            <div className="rounded-xl border border-slate-200 bg-white p-1">
              <SupplierEmailPanel
                supplier={panelSupplier}
                onUpdated={(supplierId, emails) => {
                  setSavedSupplier((prev) => (prev ? { ...prev, emails } : prev));
                }}
              />
              {listSupplierEmailAddresses(panelSupplier).length === 0 && (
                <p className="px-3 pb-3 text-xs text-slate-500">
                  Aggiungi le email usate dal fornitore: verranno riconosciute automaticamente in inbox.
                </p>
              )}
            </div>
          )}

          {panelSupplier?.id && (
            <SupplierKnowledgePanel
              supplierId={panelSupplier.id}
              supplierName={panelSupplier.name}
            />
          )}

          {panelSupplier?.id && (
            <SupplierDocumentTemplatePanel
              supplierId={panelSupplier.id}
              supplierName={panelSupplier.name}
            />
          )}

          {!editing && (
            <p className="text-xs text-slate-500">
              Dopo il salvataggio potrai aggiungere altre email dal pannello fornitori.
            </p>
          )}
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-100 flex gap-3 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 text-sm font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50"
          >
            Annulla
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-3 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save size={16} />
            {saving ? 'Salvataggio…' : editing ? 'Salva modifiche' : 'Crea fornitore'}
          </button>
        </div>
      </div>
    </div>
  );
}
