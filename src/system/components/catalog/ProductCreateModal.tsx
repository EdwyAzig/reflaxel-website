import React, { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { api, Supplier } from '../../services/api';
import type { CatalogVisibility, Collection } from '../../types/catalog';
import { VISIBILITY_LABELS } from '../../types/catalog';
import { useOrganization } from '../../contexts/OrganizationContext';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (product: import('../../types/catalog').CatalogProduct) => void;
  defaultSupplierId?: string;
  defaultCollectionId?: string;
}

export function ProductCreateModal({
  open,
  onClose,
  onCreated,
  defaultSupplierId,
  defaultCollectionId,
}: Props) {
  const { commercial } = useOrganization();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [supplierId, setSupplierId] = useState(defaultSupplierId || '');
  const [collectionId, setCollectionId] = useState(defaultCollectionId || '');
  const [supplierCode, setSupplierCode] = useState('');
  const [name, setName] = useState('');
  const [format, setFormat] = useState('');
  const [color, setColor] = useState('');
  const [unit, setUnit] = useState('pz');
  const [visibility, setVisibility] = useState<CatalogVisibility>('SHOWROOM');

  useEffect(() => {
    if (!open) return;
    (async () => {
      let rows = await api.getSuppliers().catch(() => [] as Supplier[]);
      if (!rows.length) {
        const ensured = await api.ensureShowroomSupplier();
        rows = [ensured as Supplier];
      }
      setSuppliers(rows);
      if (!supplierId && rows[0]) setSupplierId(rows[0].id);
    })();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (defaultSupplierId) setSupplierId(defaultSupplierId);
    if (defaultCollectionId) setCollectionId(defaultCollectionId);
  }, [open, defaultSupplierId, defaultCollectionId]);

  useEffect(() => {
    if (!supplierId) {
      setCollections([]);
      return;
    }
    api.getCollections({ supplierId }).then(setCollections).catch(() => setCollections([]));
  }, [supplierId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !supplierCode.trim()) {
      setError('Fornitore e codice articolo sono obbligatori');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const collection = collections.find((c) => c.id === collectionId);
      const created = await api.createCatalogProduct({
        supplierId,
        supplierCode: supplierCode.trim(),
        name: name.trim() || supplierCode.trim(),
        collectionId: collectionId || undefined,
        collection: collection?.name,
        format: format.trim() || undefined,
        color: color.trim() || undefined,
        unit,
        visibility,
        markupPercent: commercial.defaultMarkup,
        vatPercent: commercial.defaultVat,
        showSalePrice: true,
        soldInShowroom: true,
      });
      onCreated(created);
      onClose();
      setSupplierCode('');
      setName('');
      setFormat('');
      setColor('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Errore creazione prodotto');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Nuovo prodotto</h2>
            <p className="text-sm text-slate-500 mt-0.5">Poi aggiungi foto e scheda tecnica nel curatore</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1.5 block">Fornitore</label>
            <select
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-white"
              value={supplierId}
              onChange={(e) => {
                setSupplierId(e.target.value);
                setCollectionId('');
              }}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <p className="text-xs text-slate-400 mt-1">Usato solo internamente — non compare in vetrina</p>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1.5 block">Codice articolo fornitore *</label>
            <input
              required
              type="text"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-mono"
              placeholder="Es. NBOP10RT"
              value={supplierCode}
              onChange={(e) => setSupplierCode(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1.5 block">Nome prodotto</label>
            <input
              type="text"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              placeholder="Es. Gres effetto pietra grigio 60x120"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {supplierId && (
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1.5 block">Collezione (opzionale)</label>
              <select
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-white"
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
              >
                <option value="">Nessuna collezione</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">La collezione definisce il tipo (gres, sanitari, box doccia...)</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1.5 block">Formato</label>
              <input
                type="text"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                placeholder="60x120"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1.5 block">Colore</label>
              <input
                type="text"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                placeholder="Grigio"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1.5 block">Unità</label>
              <select
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-white"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="pz">pz</option>
                <option value="m²">m²</option>
                <option value="scatola">scatola</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1.5 block">Visibilità vetrina</label>
              <select
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-white"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as CatalogVisibility)}
              >
                {(['SHOWROOM', 'CUSTOMER', 'DRAFT', 'INTERNAL_ONLY'] as CatalogVisibility[]).map((v) => (
                  <option key={v} value={v}>{VISIBILITY_LABELS[v]}</option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              Crea e continua
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
