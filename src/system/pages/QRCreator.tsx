import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, Printer, CheckSquare, Square, Search, Plus, Download, Save, FileText, ExternalLink, Move, Eye } from 'lucide-react';
import { Product, Pallet, WarehouseLocation, Shipment, PalletLabelData } from '@cms/types';
import type { BuiltinFieldKey, CustomTextField, LabelFieldLayout, QrEntityType, StudioElementId } from '@cms/types/qrStudio';
import { api } from '@cms/services/api';
import { PALLET_STATUS_LABELS } from '@cms/utils/palletUtils';
import { buildLabelPdf, labelPdfFilename, type LabelPrintFormat } from '@cms/utils/labelPdf';
import { PhomemoPrintPanel } from '@cms/components/PhomemoPrintPanel';
import { LabelStudioCanvas } from '@cms/components/qrStudio/LabelStudioCanvas';
import { LayoutToolbar } from '@cms/components/qrStudio/LayoutToolbar';
import { useQrStudio } from '@cms/hooks/useQrStudio';
import { applyLayoutPreset } from '@cms/utils/qrStudioDefaults';
import { buildQrPayload } from '@cms/utils/qrPayload';
import { generateQrDataUrl, qrSizePxFromMm } from '@cms/utils/qrGenerator';
import { phomemoBleClient } from '@cms/services/phomemoBle';
import {
  applyAssistAfterQrChange,
  applyAssistToField,
  applyLayoutQuickMode,
  createCustomTextField,
  type LayoutQuickMode,
} from '@cms/utils/qrLayoutEngine';

interface QRCreatorProps {
  products: Product[];
  pallets: Pallet[];
  shipments: Shipment[];
}

type QrTab = 'PALLET' | 'PRODUCT' | 'CATALOG' | 'LOCATION' | 'DDT';

interface LabelOptions {
  showSupplier: boolean;
  showDdt: boolean;
  showPrice: boolean;
  showToneCaliber: boolean;
  showNotes: boolean;
  layout: 'compact' | 'large';
}

interface SavedLabelPdf {
  filename: string;
  url: string;
  size: number;
  createdAt: string;
}

const defaultOptions: LabelOptions = {
  showSupplier: true,
  showDdt: true,
  showPrice: false,
  showToneCaliber: true,
  showNotes: false,
  layout: 'large',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatPdfDate(iso: string) {
  return new Date(iso).toLocaleString('it-IT', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export const QRCreator: React.FC<QRCreatorProps> = ({ products, pallets, shipments }) => {
  const [activeTab, setActiveTab] = useState<QrTab>('PALLET');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [printFormat, setPrintFormat] = useState<LabelPrintFormat>('50x80');
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [newLocCode, setNewLocCode] = useState('');
  const [newLocLabel, setNewLocLabel] = useState('');
  const [addingLocation, setAddingLocation] = useState(false);
  const [labelOptions, setLabelOptions] = useState<LabelOptions>(defaultOptions);
  const [labelData, setLabelData] = useState<PalletLabelData[]>([]);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [savedPdfs, setSavedPdfs] = useState<SavedLabelPdf[]>([]);
  const [savingPdf, setSavingPdf] = useState(false);
  const [lastSavedUrl, setLastSavedUrl] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<StudioElementId | null>('qr');

  const entityType: QrEntityType = activeTab === 'CATALOG' ? 'CATALOG' : activeTab;
  const {
    template,
    standalone,
    updateTemplate,
    saveCurrentTemplate,
    resetCurrentTemplate,
    duplicateFromFormat,
    updateStandalone,
  } = useQrStudio(printFormat, entityType);

  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterDdt, setFilterDdt] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<Array<{ id: string; name: string; supplierCode?: string; format?: string }>>([]);
  const reprintAutoPrintDone = useRef(false);

  const handleQrChange = (qr: typeof template.qr) => {
    updateTemplate(applyAssistAfterQrChange(template, qr));
  };

  const handleBuiltinFieldChange = (key: BuiltinFieldKey, patch: Partial<LabelFieldLayout>) => {
    const field = template.fields[key];
    if (!field) return;
    const next = applyAssistToField(template, { ...field, ...patch });
    updateTemplate({ fields: { ...template.fields, [key]: next } });
  };

  const handleCustomTextChange = (id: string, patch: Partial<CustomTextField>) => {
    const customTexts = (template.customTexts ?? []).map(ct => {
      if (ct.id !== id) return ct;
      const merged = { ...ct, ...patch };
      if (patch.xMm !== undefined || patch.yMm !== undefined) {
        return applyAssistToField(template, merged) as CustomTextField;
      }
      return merged;
    });
    updateTemplate({ customTexts });
  };

  const handleApplyQuickMode = (mode: LayoutQuickMode) => {
    updateTemplate(applyLayoutQuickMode(template, mode));
  };

  const handleAddCustomText = () => {
    const newField = createCustomTextField(template);
    const customTexts = [...(template.customTexts ?? []), newField];
    updateTemplate({ customTexts });
    setSelectedElement(`custom:${newField.id}`);
  };

  const handleRemoveCustomText = (id: string) => {
    updateTemplate({ customTexts: (template.customTexts ?? []).filter(c => c.id !== id) });
    if (selectedElement === `custom:${id}`) setSelectedElement('qr');
  };

  useEffect(() => {
    api.getLocations().then(setLocations).catch(() => setLocations([]));
    api.listLabelPdfs().then(setSavedPdfs).catch(() => setSavedPdfs([]));
    api.getCatalogProducts().then(setCatalogProducts).catch(() => setCatalogProducts([]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reprint = params.get('reprint');
    if (reprint) {
      setActiveTab('PALLET');
      const code = normalizePalletCode(reprint);
      const pallet = pallets.find(p => p.code === code);
      setSelectedItems(pallet ? [pallet.id] : []);
    }
  }, [pallets]);

  function normalizePalletCode(raw: string) {
    const code = raw.trim().toUpperCase();
    if (/^\d+$/.test(code)) return `PAL-${code.padStart(3, '0')}`;
    return code;
  }

  const suppliers = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => p.supplier && set.add(p.supplier));
    pallets.forEach(p => p.product?.supplier && set.add(p.product.supplier));
    return Array.from(set).sort();
  }, [products, pallets]);

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const getFilteredItems = (): Array<{ id: string; code: string; description?: string; meta?: string }> => {
    const q = searchQuery.toLowerCase();

    if (activeTab === 'PALLET') {
      return pallets
        .filter(p => {
          if (q && !p.code.toLowerCase().includes(q)) return false;
          const prod = p.product || products.find(x => x.id === p.productId);
          if (filterSupplier && prod?.supplier !== filterSupplier) return false;
          if (filterStatus && p.status !== filterStatus) return false;
          if (filterLocation && !(p.location || '').toLowerCase().includes(filterLocation.toLowerCase())) return false;
          if (filterDdt && p.shipmentId !== filterDdt) return false;
          return true;
        })
        .map(p => ({
          id: p.id,
          code: p.code,
          description: p.product?.description || products.find(x => x.id === p.productId)?.description || 'Vuoto',
          meta: [p.location, p.status ? PALLET_STATUS_LABELS[p.status] : ''].filter(Boolean).join(' · '),
        }));
    }

    if (activeTab === 'PRODUCT') {
      return products
        .filter(p => {
          if (q && !p.code.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
          if (filterSupplier && p.supplier !== filterSupplier) return false;
          if (filterLocation && !(p.location || '').toLowerCase().includes(filterLocation.toLowerCase())) return false;
          return true;
        })
        .map(p => ({ id: p.id, code: p.code, description: p.description, meta: p.format }));
    }

    if (activeTab === 'CATALOG') {
      return catalogProducts
        .filter(p => {
          if (q && !p.name.toLowerCase().includes(q) && !(p.supplierCode || '').toLowerCase().includes(q)) return false;
          return true;
        })
        .map(p => ({
          id: p.id,
          code: p.supplierCode || p.id.slice(0, 8),
          description: p.name,
          meta: p.format || 'Showroom',
        }));
    }

    if (activeTab === 'DDT') {
      return shipments
        .filter(s => {
          if (q && !s.documentNumber.toLowerCase().includes(q) && !s.supplier.toLowerCase().includes(q)) return false;
          if (filterSupplier && s.supplier !== filterSupplier) return false;
          if (filterDdt && s.id !== filterDdt) return false;
          return true;
        })
        .map(s => ({
          id: s.id,
          code: s.documentNumber,
          description: `${s.date} · ${s.supplier}`,
          meta: `${s.totalBoxes} colli · ${s.status}`,
        }));
    }

    return locations
      .filter(l =>
        l.code.toLowerCase().includes(q) ||
        (l.label || '').toLowerCase().includes(q)
      )
      .map(l => ({
        id: l.code,
        code: l.code,
        description: l.label || 'Posizione magazzino',
        meta: [l.aisle, l.rack, l.slot].filter(Boolean).join(' / '),
      }));
  };

  const applyPayload = (label: PalletLabelData, type: QrEntityType, payloadId?: string): PalletLabelData => {
    const payloadKey = payloadId ?? label.palletCode;
    const qrData = buildQrPayload(type, payloadKey, template.payloadMode);
    return { ...label, qrData, layout: labelOptions.layout };
  };

  const buildQrImages = async (labels: PalletLabelData[]) => {
    const sizePx = printFormat === '50x80'
      ? qrSizePxFromMm(template.qr.sizeMm)
      : qrSizePxFromMm(template.qr.sizeMm, 72);
    const imgs: Record<string, string> = {};
    for (const label of labels) {
      imgs[label.qrData] = await generateQrDataUrl(label.qrData, template.qrGen, sizePx);
    }
    return imgs;
  };

  const loadLabelPreview = async () => {
    if (activeTab === 'PALLET' && selectedItems.length > 0) {
      const data = await api.getPalletLabelData({
        ids: selectedItems,
        ...labelOptions,
      });
      const items = data.map(l => applyPayload(l, 'PALLET'));
      setLabelData(items);
      setQrImages(await buildQrImages(items));
      return;
    }

    const items = selectedItems.map(id => {
      if (activeTab === 'CATALOG') {
        const cp = catalogProducts.find(x => x.id === id);
        const base: PalletLabelData = {
          qrType: 'SHOWROOM',
          qrData: '',
          palletCode: cp?.supplierCode || id.slice(0, 8),
          productName: cp?.name || 'Showroom',
          productCode: `CAT-${id}`,
          format: cp?.format || '',
          supplier: null,
          quantity: '',
          location: '',
          status: 'SHOWROOM',
          toneCaliber: null,
          ddt: null,
          price: null,
          notes: null,
          layout: labelOptions.layout,
        };
        return applyPayload(base, 'CATALOG', id);
      }
      if (activeTab === 'PRODUCT') {
        const p = products.find(x => x.id === id);
        const base: PalletLabelData = {
          qrType: 'PRODUCT',
          qrData: '',
          palletCode: p?.code || id,
          productName: p?.description || '',
          productCode: p?.code || '',
          format: p?.format || '',
          supplier: labelOptions.showSupplier ? p?.supplier : null,
          quantity: p ? `${p.boxesInStock} colli` : '',
          location: p?.location || '',
          status: p?.completionStatus || '',
          toneCaliber: labelOptions.showToneCaliber ? [p?.tone, p?.caliber].filter(Boolean).join(' / ') : null,
          ddt: null,
          price: labelOptions.showPrice && p ? `€ ${p.priceGross.toFixed(2)}` : null,
          notes: null,
          layout: labelOptions.layout,
        };
        return applyPayload(base, 'PRODUCT', p?.id || id);
      }
      if (activeTab === 'LOCATION') {
        const base: PalletLabelData = {
          qrType: 'LOCATION',
          qrData: '',
          palletCode: id,
          productName: 'POSIZIONE',
          productCode: id,
          format: '',
          supplier: null,
          quantity: '',
          location: id,
          status: '',
          toneCaliber: null,
          ddt: null,
          price: null,
          notes: null,
          layout: labelOptions.layout,
        };
        return applyPayload(base, 'LOCATION');
      }
      const s = shipments.find(x => x.id === id);
      const base: PalletLabelData = {
        qrType: 'DDT',
        qrData: '',
        palletCode: s?.documentNumber || id,
        productName: s?.supplier || 'DDT',
        productCode: s?.documentNumber || id,
        format: s?.date || '',
        supplier: s?.supplier || null,
        quantity: s ? `${s.totalBoxes} colli` : '',
        location: '',
        status: s?.status || '',
        toneCaliber: null,
        ddt: s ? `${s.documentNumber} (${s.date})` : null,
        price: null,
        notes: null,
        layout: labelOptions.layout,
      };
      return applyPayload(base, 'DDT');
    });

    setLabelData(items);
    setQrImages(await buildQrImages(items));
  };

  useEffect(() => {
    if (selectedItems.length > 0) {
      loadLabelPreview().catch(console.error);
    } else {
      setLabelData([]);
      setQrImages({});
    }
  }, [
    selectedItems,
    activeTab,
    labelOptions,
    pallets,
    products,
    shipments,
    catalogProducts,
    printFormat,
    template.payloadMode,
    template.qrGen.margin,
    template.qrGen.errorCorrectionLevel,
  ]);

  useEffect(() => {
    if (!editMode && selectedItems.length > 0) {
      loadLabelPreview().catch(console.error);
    }
  }, [editMode, template.qr.sizeMm]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('reprint') || reprintAutoPrintDone.current || labelData.length === 0) return;
    if (!phomemoBleClient.getState().connected) return;
    reprintAutoPrintDone.current = true;
    phomemoBleClient.printLabels(labelData, qrImages, { template }).catch(console.error);
  }, [labelData, qrImages]);

  const handleAddLocation = async () => {
    if (!newLocCode.trim()) return;
    setAddingLocation(true);
    try {
      const loc = await api.createLocation({ code: newLocCode.trim(), label: newLocLabel.trim() || undefined });
      setLocations(prev => [...prev, loc].sort((a, b) => a.code.localeCompare(b.code)));
      setNewLocCode('');
      setNewLocLabel('');
    } catch (e: any) {
      alert(e?.message || 'Errore creazione posizione');
    } finally {
      setAddingLocation(false);
    }
  };

  const handlePrint = () => window.print();

  const makePdf = () => buildLabelPdf(labelData, qrImages, {
    format: printFormat,
    layout: labelOptions.layout,
    template,
  });

  const handleDownloadPdf = async () => {
    if (labelData.length === 0) return;
    const pdf = await makePdf();
    pdf.save(labelPdfFilename(activeTab, printFormat, labelData.length));
  };

  const handleSavePdf = async () => {
    if (labelData.length === 0 || savingPdf) return;
    setSavingPdf(true);
    try {
      const pdf = await makePdf();
      const dataUri = pdf.output('datauristring');
      const base64 = dataUri.split(',')[1] || '';
      const filename = labelPdfFilename(activeTab, printFormat, labelData.length);
      const saved = await api.saveLabelPdf({
        data: base64,
        filename,
        labelType: activeTab,
        itemCount: labelData.length,
        format: printFormat,
      });
      setLastSavedUrl(saved.url);
      setSavedPdfs(prev => [saved, ...prev.filter(p => p.filename !== saved.filename)]);
      pdf.save(filename);
    } catch (e: any) {
      alert(e?.message || 'Errore salvataggio PDF');
    } finally {
      setSavingPdf(false);
    }
  };

  const filteredItems = getFilteredItems();
  const tabLabels: Record<QrTab, string> = {
    PALLET: 'Bancale',
    PRODUCT: 'Prodotto',
    CATALOG: 'Showroom',
    LOCATION: 'Posizione',
    DDT: 'DDT',
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <QrCode className="text-indigo-500" />
            QR Code Studio
          </h2>
          <p className="text-slate-500 text-sm">
            Layout etichette · drag QR · PDF o stampa Phomemo 50×80mm
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleDownloadPdf}
            disabled={selectedItems.length === 0}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-800 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg font-bold"
          >
            <Download size={18} /> Scarica PDF
          </button>
          <button
            onClick={handleSavePdf}
            disabled={selectedItems.length === 0 || savingPdf}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg font-bold"
          >
            <Save size={18} /> {savingPdf ? 'Salvataggio…' : 'Salva PDF'}
          </button>
          <button
            onClick={handlePrint}
            disabled={selectedItems.length === 0}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg font-bold"
          >
            <Printer size={18} /> Stampa ({selectedItems.length})
          </button>
        </div>
      </div>

      {lastSavedUrl && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-bold text-emerald-800">PDF salvato nel sistema.</span>
          <a
            href={lastSavedUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
          >
            <ExternalLink size={14} /> Apri / scarica per Phomemo
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:hidden">
          <div className="flex border-b border-slate-200 overflow-x-auto">
            {(['PALLET', 'PRODUCT', 'CATALOG', 'LOCATION', 'DDT'] as QrTab[]).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSelectedItems([]); setSearchQuery(''); }}
                className={`flex-1 min-w-[100px] py-3 font-bold text-sm ${activeTab === tab ? 'border-b-2 border-indigo-600 text-indigo-700 bg-indigo-50' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </div>

          <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
                  placeholder="Cerca..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              {(activeTab === 'PALLET' || activeTab === 'PRODUCT' || activeTab === 'DDT') && (
                <select className="border rounded-lg py-2 px-3 text-sm" value={filterSupplier} onChange={e => setFilterSupplier(e.target.value)}>
                  <option value="">Tutti fornitori</option>
                  {suppliers.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
              {activeTab === 'PALLET' && (
                <>
                  <select className="border rounded-lg py-2 px-3 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="">Tutti stati</option>
                    {Object.entries(PALLET_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <input className="border rounded-lg py-2 px-3 text-sm w-28" placeholder="Posizione" value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
                  <select className="border rounded-lg py-2 px-3 text-sm max-w-[160px]" value={filterDdt} onChange={e => setFilterDdt(e.target.value)}>
                    <option value="">Tutti DDT</option>
                    {shipments.map(s => <option key={s.id} value={s.id}>{s.documentNumber}</option>)}
                  </select>
                </>
              )}
              <select className="border rounded-lg py-2 px-3 text-sm font-bold" value={printFormat} onChange={e => setPrintFormat(e.target.value as LabelPrintFormat)}>
                <option value="50x80">Phomemo 50×80mm</option>
                <option value="70x50">70×50mm</option>
                <option value="A4">A4 griglia</option>
                <option value="A6">A6</option>
                <option value="A7">A7</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              {([
                ['showSupplier', 'Fornitore'],
                ['showDdt', 'DDT'],
                ['showPrice', 'Prezzo'],
                ['showToneCaliber', 'Tono/Calibro'],
                ['showNotes', 'Note'],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={labelOptions[key]}
                    onChange={e => setLabelOptions(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="accent-indigo-600"
                  />
                  {label}
                </label>
              ))}
              <label className="flex items-center gap-2 font-medium text-slate-700">
                Layout:
                <select
                  className="border rounded py-1 px-2"
                  value={labelOptions.layout}
                  onChange={e => {
                    const layout = e.target.value as 'compact' | 'large';
                    setLabelOptions(prev => ({ ...prev, layout }));
                    const preset = applyLayoutPreset(template, layout);
                    updateTemplate({ qr: preset.qr, fields: preset.fields });
                  }}
                >
                  <option value="large">Grande</option>
                  <option value="compact">Compatto</option>
                </select>
              </label>
            </div>

            {printFormat === '50x80' && (
              <p className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                Formato Phomemo 50×80mm: stampa diretta via Bluetooth (pannello a destra) oppure PDF da scaricare / inviare all&apos;app Phomemo.
              </p>
            )}

            {activeTab === 'LOCATION' && (
              <div className="flex gap-2 items-center flex-wrap">
                <input className="border rounded-lg py-1.5 px-3 text-sm w-28" placeholder="Codice" value={newLocCode} onChange={e => setNewLocCode(e.target.value)} />
                <input className="border rounded-lg py-1.5 px-3 text-sm w-36" placeholder="Etichetta" value={newLocLabel} onChange={e => setNewLocLabel(e.target.value)} />
                <button onClick={handleAddLocation} disabled={addingLocation || !newLocCode.trim()} className="flex items-center gap-1 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold">
                  <Plus size={16} /> Aggiungi
                </button>
              </div>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredItems.map(item => {
                const selId = item.id;
                const isSelected = selectedItems.includes(selId);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleSelect(selId)}
                    className={`p-3 rounded-lg border-2 cursor-pointer flex items-center gap-3 ${isSelected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}
                  >
                    {isSelected ? <CheckSquare size={20} className="text-indigo-600" /> : <Square size={20} className="text-slate-300" />}
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{item.code}</div>
                      <div className="text-xs text-slate-500 truncate">{item.description}</div>
                      {item.meta && <div className="text-[10px] text-slate-400 truncate">{item.meta}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="space-y-4 print:hidden h-fit">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold ${!editMode ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                <Eye size={14} /> Anteprima
              </button>
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold ${editMode ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                <Move size={14} /> Modifica layout
              </button>
            </div>
            {editMode && (
              <LayoutToolbar
                template={template}
                printFormat={printFormat}
                selectedElement={selectedElement}
                onSelectElement={setSelectedElement}
                onUpdate={updateTemplate}
                onApplyQuickMode={handleApplyQuickMode}
                onQrChange={handleQrChange}
                onBuiltinFieldChange={handleBuiltinFieldChange}
                onCustomTextChange={handleCustomTextChange}
                onAddCustomText={handleAddCustomText}
                onRemoveCustomText={handleRemoveCustomText}
                onSave={saveCurrentTemplate}
                onReset={resetCurrentTemplate}
                onDuplicateFrom={duplicateFromFormat}
                standaloneSizePx={standalone.sizePx}
                onStandaloneSizeChange={sizePx => updateStandalone({ sizePx })}
              />
            )}
          </div>

          {printFormat === '50x80' && !editMode && (
            <PhomemoPrintPanel labels={labelData} qrImages={qrImages} template={template} />
          )}

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <h3 className="font-black text-slate-800 flex items-center gap-2 mb-3">
            <FileText size={18} className="text-slate-500" />
            Archivio PDF
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Documenti salvati sul server, pronti per download e stampa Phomemo.
          </p>
          {savedPdfs.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Nessun PDF ancora. Usa &quot;Salva PDF&quot; dopo aver selezionato le etichette.</p>
          ) : (
            <ul className="space-y-2 max-h-[420px] overflow-y-auto">
              {savedPdfs.map(file => (
                <li key={file.filename} className="border border-slate-200 rounded-lg p-2.5 hover:bg-slate-50">
                  <a href={file.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-indigo-700 hover:underline break-all">
                    {file.filename}
                  </a>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {formatPdfDate(file.createdAt)} · {formatBytes(file.size)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          </div>
        </aside>
      </div>

      {labelData.length > 0 && (
        <div className="bg-slate-200 p-6 rounded-xl print:bg-transparent print:p-0 overflow-auto">
          <div className="flex items-center justify-between mb-4 print:hidden">
            <h3 className="font-black text-slate-700">
              {editMode ? 'Editor layout' : 'Anteprima studio'}
            </h3>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
              {printFormat === '50x80' ? '50 × 80 mm · Phomemo' : printFormat}
            </span>
          </div>
          <div className={`mx-auto print:shadow-none ${
            printFormat === 'A4' ? 'flex flex-wrap gap-6 justify-center p-6' :
            printFormat === '50x80' ? 'flex flex-wrap gap-6 justify-center p-6' :
            'flex flex-wrap gap-4 justify-center p-4'
          }`}>
            {labelData.map(label => (
              <LabelStudioCanvas
                key={label.qrData}
                label={label}
                template={template}
                qrImage={qrImages[label.qrData]}
                editMode={editMode}
                selectedElement={selectedElement}
                onSelectElement={setSelectedElement}
                onQrChange={handleQrChange}
                onBuiltinFieldChange={handleBuiltinFieldChange}
                onCustomTextChange={handleCustomTextChange}
                className="break-after-page shrink-0"
              />
            ))}
          </div>
        </div>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print\\:block, .print\\:block * { visibility: visible; }
          .print\\:hidden { display: none !important; }
          @page {
            size: ${printFormat === '50x80' ? '50mm 80mm' : printFormat === '70x50' ? '70mm 50mm landscape' : 'auto'};
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
};
