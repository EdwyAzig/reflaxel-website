import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera, FileText, Info, Loader2, Package, Save, Warehouse,
} from 'lucide-react';
import type { AvailabilityStatus, CatalogProduct, CollectionType, PublicCatalogProduct } from '../../types/catalog';
import { COLLECTION_TYPE_LABELS } from '../../types/catalog';
import { api } from '../../services/api';
import { computePricing, getActiveCustomerPrice, pricingFromProduct } from '../../utils/catalogPricing';
import { getCollectionTypeFromProduct } from './layouts/resolveLayout';
import { CatalogFileUpload } from './CatalogFileUpload';
import { ProductImageManager } from './ProductImageManager';
import { ProductAvailabilityEditor } from './ProductAvailabilityEditor';
import { InventoryLinkPanel } from './InventoryLinkPanel';
import { ProductTypeAttributesFields } from './ProductTypeAttributesFields';
import { ProductTypeLayout } from './layouts/resolveLayout';
import { CatalogEditorSection } from './CatalogEditorSection';
import { getPrimaryImageUrl } from '../../utils/catalogImageUtils';

export type EditorSection = 'foto' | 'scheda' | 'dettagli' | 'disponibilita' | 'magazzino';

interface Props {
  productId: string;
  activeSection: EditorSection;
  onSaved?: (product: CatalogProduct) => void;
  showPreview?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  saveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
}

const SPEC_FIELD_LABELS: Record<string, string> = {
  format: 'Formato',
  color: 'Colore',
  surface: 'Superficie',
  thickness: 'Spessore',
  material: 'Materiale',
};

function buildEditorSnapshot(
  product: CatalogProduct,
  soldInShowroom: boolean,
  onDisplay: boolean,
  availabilityStatus: AvailabilityStatus,
  deliveryLeadDays: number | null,
  deliveryNote: string | null,
) {
  return JSON.stringify({
    name: product.name,
    description: product.description,
    format: product.format,
    color: product.color,
    surface: product.surface,
    thickness: product.thickness,
    material: product.material,
    technicalSheetUrl: product.technicalSheetUrl,
    soldInShowroom,
    onDisplay,
    typeAttributes: product.typeAttributes,
    visibility: product.visibility,
    availabilityStatus,
    deliveryLeadDays,
    deliveryNote,
  });
}

function toPreviewProduct(
  product: CatalogProduct,
  soldInShowroom: boolean,
  onDisplay: boolean,
  availabilityStatus: AvailabilityStatus,
): PublicCatalogProduct {
  const collectionType = getCollectionTypeFromProduct(product);
  const computed = computePricing(pricingFromProduct(product));
  const activePrice = getActiveCustomerPrice(product.pricing, computed);
  const showPrice = product.showSalePrice !== false
    && activePrice.mode !== 'INTERNAL'
    && activePrice.mode !== 'TBD';

  return {
    id: product.id,
    name: product.name,
    format: product.format,
    color: product.color,
    surface: product.surface,
    thickness: product.thickness,
    material: product.material,
    unit: product.unit,
    description: product.description,
    imageUrl: getPrimaryImageUrl(product),
    images: product.images,
    technicalSheetUrl: product.technicalSheetUrl,
    typeAttributes: product.typeAttributes,
    soldInShowroom,
    onDisplay,
    availabilityStatus,
    showPrice,
    customerPrice: showPrice ? activePrice.price : null,
    collection: product.collectionRef
      ? {
          id: product.collectionRef.id,
          name: product.collectionRef.name,
          type: product.collectionRef.type,
          mood: product.collectionRef.mood,
          coverImageUrl: product.collectionRef.coverImageUrl,
          description: product.collectionRef.description,
        }
      : product.collection
        ? { name: product.collection, type: collectionType || undefined }
        : null,
    inventoryProductId: product.inventoryProductId,
    stock: product.inventoryProduct
      ? {
          boxesInStock: product.inventoryProduct.boxesInStock,
          totalSqm: 0,
          availabilityStatus,
        }
      : null,
  };
}

const SECTIONS: Array<{ id: EditorSection; label: string; shortLabel: string; icon: typeof Camera }> = [
  { id: 'foto', label: 'Foto', shortLabel: 'Foto', icon: Camera },
  { id: 'scheda', label: 'Scheda tecnica', shortLabel: 'PDF', icon: FileText },
  { id: 'dettagli', label: 'Dettagli', shortLabel: 'Testi', icon: Info },
  { id: 'disponibilita', label: 'Disponibilità', shortLabel: 'Stock', icon: Package },
  { id: 'magazzino', label: 'Magazzino', shortLabel: 'Link', icon: Warehouse },
];

export { SECTIONS as CATALOG_EDITOR_SECTIONS };

export function ProductCatalogEditor({
  productId,
  activeSection,
  onSaved,
  showPreview = true,
  onDirtyChange,
  saveRef,
}: Props) {
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState('');

  const [soldInShowroom, setSoldInShowroom] = useState(true);
  const [onDisplay, setOnDisplay] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('UNKNOWN');
  const [deliveryLeadDays, setDeliveryLeadDays] = useState<number | null>(null);
  const [deliveryNote, setDeliveryNote] = useState<string | null>(null);

  const applyLoadedProduct = useCallback((full: CatalogProduct) => {
    const sold = full.soldInShowroom !== false;
    const display = Boolean(full.onDisplay);
    const avail = (full.pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN';
    const lead = full.pricing?.deliveryLeadDays ?? null;
    const note = full.pricing?.deliveryNote ?? null;
    setProduct(full);
    setSoldInShowroom(sold);
    setOnDisplay(display);
    setAvailabilityStatus(avail);
    setDeliveryLeadDays(lead);
    setDeliveryNote(note);
    setSavedSnapshot(buildEditorSnapshot(full, sold, display, avail, lead, note));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, pricing] = await Promise.all([
        api.getCatalogProduct(productId),
        api.getCatalogProductPricing(productId).catch(() => null),
      ]);
      applyLoadedProduct({ ...p, pricing: pricing || p.pricing });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore caricamento prodotto');
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [productId, applyLoadedProduct]);

  useEffect(() => {
    load();
  }, [load]);

  const isDirty = useMemo(() => {
    if (!product || !savedSnapshot) return false;
    return buildEditorSnapshot(
      product,
      soldInShowroom,
      onDisplay,
      availabilityStatus,
      deliveryLeadDays,
      deliveryNote,
    ) !== savedSnapshot;
  }, [product, savedSnapshot, soldInShowroom, onDisplay, availabilityStatus, deliveryLeadDays, deliveryNote]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const patchProduct = (patch: Partial<CatalogProduct>) => {
    setProduct((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const patchTypeAttribute = (key: string, value: unknown) => {
    setProduct((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        typeAttributes: { ...(prev.typeAttributes || {}), [key]: value },
      };
    });
  };

  const handleSave = useCallback(async () => {
    if (!product) return;
    setSaving(true);
    setError(null);
    try {
      await api.updateCatalogProduct(product.id, {
        name: product.name,
        description: product.description,
        format: product.format,
        color: product.color,
        surface: product.surface,
        thickness: product.thickness,
        material: product.material,
        technicalSheetUrl: product.technicalSheetUrl,
        soldInShowroom,
        onDisplay,
        typeAttributes: product.typeAttributes,
        visibility: product.visibility,
      });
      await api.updateCatalogProductPricing(product.id, {
        availabilityStatus,
        deliveryLeadDays,
        deliveryNote,
      });
      const refreshed = await api.getCatalogProduct(product.id);
      const pricing = await api.getCatalogProductPricing(product.id).catch(() => null);
      const full = { ...refreshed, pricing: pricing || refreshed.pricing };
      applyLoadedProduct(full);
      onSaved?.(full);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 2500);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore salvataggio');
    } finally {
      setSaving(false);
    }
  }, [
    product,
    soldInShowroom,
    onDisplay,
    availabilityStatus,
    deliveryLeadDays,
    deliveryNote,
    applyLoadedProduct,
    onSaved,
  ]);

  useEffect(() => {
    if (saveRef) saveRef.current = handleSave;
    return () => {
      if (saveRef) saveRef.current = null;
    };
  }, [saveRef, handleSave]);

  const handleTechnicalSheetChange = async (url: string) => {
    if (!product) return;
    const nextUrl = url || null;
    patchProduct({ technicalSheetUrl: nextUrl });
    if (!nextUrl) return;
    try {
      await api.updateCatalogProduct(product.id, { technicalSheetUrl: nextUrl });
      const refreshed = { ...product, technicalSheetUrl: nextUrl };
      setSavedSnapshot(buildEditorSnapshot(
        refreshed,
        soldInShowroom,
        onDisplay,
        availabilityStatus,
        deliveryLeadDays,
        deliveryNote,
      ));
      onSaved?.(refreshed);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore salvataggio PDF');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-slate-300" size={32} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-slate-500">{error || 'Prodotto non trovato'}</p>
        <button
          type="button"
          onClick={() => load()}
          className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-xl"
        >
          Riprova
        </button>
      </div>
    );
  }

  const collectionType = (product.collectionRef?.type || 'ARREDO_COMPLEMENTI') as CollectionType;
  const previewProduct = toPreviewProduct(product, soldInShowroom, onDisplay, availabilityStatus);

  const completion = [
    getPrimaryImageUrl(product),
    product.technicalSheetUrl,
    product.description || product.format,
    product.inventoryProductId,
  ].filter(Boolean).length;

  return (
    <div className={`h-full flex flex-col ${showPreview ? 'lg:flex-row lg:gap-6' : ''}`}>
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <div className="shrink-0 mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 leading-tight">{product.name}</h2>
            <p className="text-xs text-slate-500 font-mono mt-1">{product.supplierCode}</p>
            {product.collectionRef && (
              <p className="text-xs text-slate-400 mt-1">
                {product.collectionRef.name} · {COLLECTION_TYPE_LABELS[collectionType]}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <div className="h-1.5 w-24 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${(completion / 4) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                Scheda {completion}/4
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className={`hidden md:inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl shadow-sm transition-all disabled:opacity-50 ${
              savedFlash
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {savedFlash ? 'Salvato!' : 'Salva modifiche'}
          </button>
        </div>

        {isDirty && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900 shrink-0">
            Modifiche non salvate — premi Salva prima di uscire.
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 shrink-0">{error}</div>
        )}

        <div className="flex-1 overflow-y-auto pb-6 md:pb-6 space-y-4">
          {activeSection === 'foto' && (
            <CatalogEditorSection
              step={1}
              icon={Camera}
              title="Carica le foto del prodotto"
              description="Trascina le immagini o incolla un URL. La stella indica la foto principale — è quella che il cliente vede per prima nella vetrina."
            >
              <ProductImageManager
                productId={product.id}
                images={product.images || []}
                onChange={(images) => {
                  const primary = images.find((i) => i.isPrimary) || images[0];
                  patchProduct({ images, imageUrl: primary?.url || product.imageUrl });
                }}
              />
            </CatalogEditorSection>
          )}

          {activeSection === 'scheda' && (
            <CatalogEditorSection
              step={2}
              icon={FileText}
              title="Scheda tecnica PDF"
              description="Carica il PDF scaricabile dal cliente. Viene salvato automaticamente dopo il caricamento."
            >
              <CatalogFileUpload
                label="File PDF scheda tecnica"
                kind="pdf"
                value={product.technicalSheetUrl}
                onChange={(url) => { void handleTechnicalSheetChange(url); }}
              />
            </CatalogEditorSection>
          )}

          {activeSection === 'dettagli' && (
            <>
              <CatalogEditorSection
                step={3}
                icon={Info}
                title="Nome e descrizione"
                description="Testi visibili nella vetrina cliente. La descrizione appare sotto le specifiche tecniche."
              >
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">Nome prodotto</label>
                    <input
                      type="text"
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                      value={product.name}
                      onChange={(e) => patchProduct({ name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">Descrizione</label>
                    <textarea
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm min-h-[100px]"
                      placeholder="Descrivi finitura, uso consigliato, note per il cliente..."
                      value={product.description || ''}
                      onChange={(e) => patchProduct({ description: e.target.value })}
                    />
                  </div>
                </div>
              </CatalogEditorSection>

              <CatalogEditorSection
                icon={Info}
                title="Specifiche visibili"
                description="Formato, colore e altri dati mostrati come pillole e griglia nella scheda prodotto."
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(['format', 'color', 'surface', 'thickness', 'material'] as const).map((key) => (
                    <div key={key}>
                      <label className="text-xs font-medium text-slate-600 mb-1.5 block">
                        {SPEC_FIELD_LABELS[key]}
                      </label>
                      <input
                        type="text"
                        className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                        value={(product[key] as string) || ''}
                        onChange={(e) => patchProduct({ [key]: e.target.value })}
                      />
                    </div>
                  ))}
                </div>
              </CatalogEditorSection>

              {product.collectionRef && (
                <CatalogEditorSection
                  icon={Info}
                  title={`Attributi ${COLLECTION_TYPE_LABELS[collectionType]}`}
                  description="Campi specifici per questo tipo di prodotto (gres, sanitari, box doccia...)."
                >
                  <ProductTypeAttributesFields
                    collectionType={collectionType}
                    values={product.typeAttributes || {}}
                    onChange={patchTypeAttribute}
                  />
                </CatalogEditorSection>
              )}
            </>
          )}

          {activeSection === 'disponibilita' && (
            <CatalogEditorSection
              step={4}
              icon={Package}
              title="Disponibilità e vendita"
              description="Indica se lo vendi in sede, se è esposto fisicamente, e lo stato per i clienti che non hanno stock collegato."
            >
              <ProductAvailabilityEditor
                soldInShowroom={soldInShowroom}
                onDisplay={onDisplay}
                availabilityStatus={availabilityStatus}
                deliveryLeadDays={deliveryLeadDays}
                deliveryNote={deliveryNote}
                inventoryProduct={product.inventoryProduct}
                onChange={(patch) => {
                  if (patch.soldInShowroom !== undefined) setSoldInShowroom(patch.soldInShowroom);
                  if (patch.onDisplay !== undefined) setOnDisplay(patch.onDisplay);
                  if (patch.availabilityStatus !== undefined) setAvailabilityStatus(patch.availabilityStatus);
                  if (patch.deliveryLeadDays !== undefined) setDeliveryLeadDays(patch.deliveryLeadDays);
                  if (patch.deliveryNote !== undefined) setDeliveryNote(patch.deliveryNote);
                }}
              />
            </CatalogEditorSection>
          )}

          {activeSection === 'magazzino' && (
            <CatalogEditorSection
              icon={Warehouse}
              title="Collega al magazzino"
              description="Collega questo articolo catalogo a un prodotto inventario per mostrare colli e m² disponibili ai clienti registrati."
            >
              <InventoryLinkPanel
                catalogProduct={product}
                onLinked={(updated) => {
                  applyLoadedProduct(updated);
                  onSaved?.(updated);
                }}
              />
            </CatalogEditorSection>
          )}
        </div>
      </div>

      {showPreview && (
        <aside className="hidden lg:flex lg:w-[min(420px,38%)] shrink-0 flex-col min-h-0 mt-6 lg:mt-0">
          <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2 px-1">
            Anteprima vetrina cliente
          </div>
          <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-200 bg-gradient-to-b from-stone-50 to-white shadow-inner p-4">
            <div className="mx-auto max-w-sm scale-[0.92] origin-top">
              <ProductTypeLayout
                product={previewProduct}
                showPrice={previewProduct.showPrice}
                customerPrice={previewProduct.customerPrice}
                variant="showroom"
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
