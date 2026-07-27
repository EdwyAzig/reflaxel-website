import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Loader2, Plus, Trash2 } from 'lucide-react';
import type { SupplierDocumentTemplate } from '@cms/types';
import { api } from '@cms/services/api';

interface SupplierDocumentTemplatePanelProps {
  supplierId: string;
  supplierName?: string;
}

export const SupplierDocumentTemplatePanel: React.FC<SupplierDocumentTemplatePanelProps> = ({
  supplierId,
  supplierName,
}) => {
  const [templates, setTemplates] = useState<SupplierDocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', docType: 'DDT', linePattern: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getSupplierDocumentTemplates(supplierId);
      setTemplates(data.items);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      await api.createSupplierDocumentTemplate(supplierId, {
        name: form.name.trim(),
        docType: form.docType,
        linePattern: form.linePattern.trim() || null,
        headerPatterns: {},
        columnMap: {},
        isActive: true,
      });
      setForm({ name: '', docType: 'DDT', linePattern: '' });
      await load();
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (tpl: SupplierDocumentTemplate) => {
    await api.updateSupplierDocumentTemplate(tpl.id, { isActive: !tpl.isActive });
    await load();
  };

  const remove = async (id: string) => {
    if (!confirm('Eliminare questo template?')) return;
    await api.deleteSupplierDocumentTemplate(id);
    await load();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-center gap-2">
        <FileText size={16} className="text-slate-500" />
        <p className="text-sm font-bold text-slate-800">
          Template documenti{supplierName ? ` · ${supplierName}` : ''}
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 size={14} className="animate-spin" /> Caricamento...
        </div>
      ) : (
        <>
          {templates.length === 0 && (
            <p className="text-xs text-slate-500 italic">Nessun template — creane uno o salvalo da una riga documento.</p>
          )}
          <ul className="space-y-2">
            {templates.map((tpl) => (
              <li key={tpl.id} className="flex items-start gap-2 p-2 rounded-lg border border-slate-100 bg-slate-50/50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{tpl.name}</p>
                  <p className="text-[11px] text-slate-500">{tpl.docType}{tpl.linePattern ? ' · regex' : ''}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleActive(tpl)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    tpl.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {tpl.isActive ? 'Attivo' : 'Off'}
                </button>
                <button type="button" onClick={() => remove(tpl.id)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nome template"
              className="p-2 text-sm border border-slate-200 rounded-lg"
            />
            <select
              value={form.docType}
              onChange={(e) => setForm((f) => ({ ...f, docType: e.target.value }))}
              className="p-2 text-sm border border-slate-200 rounded-lg"
            >
              <option value="DDT">DDT</option>
              <option value="FATTURA">Fattura</option>
            </select>
            <input
              value={form.linePattern}
              onChange={(e) => setForm((f) => ({ ...f, linePattern: e.target.value }))}
              placeholder="Regex riga (opzionale)"
              className="p-2 text-sm border border-slate-200 rounded-lg sm:col-span-1"
            />
          </div>
          <button
            type="button"
            disabled={creating || !form.name.trim()}
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {creating ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
            Aggiungi template
          </button>
        </>
      )}
    </div>
  );
};
