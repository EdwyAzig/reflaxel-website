import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';
import { isMobileViewport } from '@cms/utils/mobileBreakpoint';
import { api, CatalogProduct, Supplier, PurchaseRequest } from '../services/api';
import { ShoppingBag, Search, Filter, Plus, FileText, Settings, CreditCard, Box, Tag, Euro, X, Layers, Paintbrush, Hammer, Ruler, Image, CheckCircle, Save, Loader2, ArrowRight, Menu, ShoppingCart, ChevronLeft, ChevronRight, Edit3, PackageOpen, QrCode, Printer } from 'lucide-react';
import { getPurchaseCart, savePurchaseCart, clearPurchaseCart, type PurchaseCartItem } from '../utils/purchaseCart';
import { DataTable } from '@cms/components/DataTable';
import { buildQrPayload } from '@cms/utils/qrPayload';
import { generateStandaloneQrDataUrl } from '@cms/utils/qrGenerator';
import { getStandaloneConfig } from '@cms/utils/qrStudioStorage';
import { usePreferences } from '../contexts/PreferencesContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { matchesCatalogProductSearch } from '@cms/utils/entitySearch';
import { ProductImageManager } from '../components/catalog/ProductImageManager';
import { CatalogFileUpload } from '../components/catalog/CatalogFileUpload';
import { ProductAvailabilityEditor } from '../components/catalog/ProductAvailabilityEditor';
import { InventoryLinkPanel } from '../components/catalog/InventoryLinkPanel';
import { getPrimaryImageUrl } from '../utils/catalogImageUtils';
import type { AvailabilityStatus } from '../types/catalog';

export function Purchases({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { commercial } = useOrganization();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [cart, setCart] = useState<PurchaseCartItem[]>(() => getPurchaseCart());
  
  // New Supplier form
  const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
  const [newSupplierForm, setNewSupplierForm] = useState<Partial<Supplier>>({ name: '', orderEmail: '', category: '' });

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedCollection, setSelectedCollection] = useState<string>('');

  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);

  const defaultMarkup = commercial.defaultMarkup;
  const defaultVat = commercial.defaultVat;

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 24;

  // Import State
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [parsedProductsPreview, setParsedProductsPreview] = useState<any[] | null>(null);
  const [parsedSupplierName, setParsedSupplierName] = useState<string>('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseProgress, setParseProgress] = useState('');
  const excelFileInputRef = useRef<HTMLInputElement>(null);

  // UI Toggles
  const [activeTab, setActiveTab] = useState<'requests'>('requests');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(() => !isMobileViewport());
  useBodyScrollLock(isFiltersOpen || isCartOpen);
  
  // Requests
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);

  // Edit Mode
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [editForm, setEditForm] = useState<Partial<CatalogProduct>>({});
  const [editSoldInShowroom, setEditSoldInShowroom] = useState(true);
  const [editOnDisplay, setEditOnDisplay] = useState(false);
  const [editAvailabilityStatus, setEditAvailabilityStatus] = useState<AvailabilityStatus>('UNKNOWN');
  const [showInventoryPanel, setShowInventoryPanel] = useState(false);

  // Manual Product Creation
  const [isManualProductModalOpen, setIsManualProductModalOpen] = useState(false);
  const [manualForm, setManualForm] = useState<Partial<CatalogProduct>>({
    name: '', supplierCode: '', collection: '', format: '', color: '', baseNetPrice: 0, markupPercent: defaultMarkup, vatPercent: defaultVat, showSalePrice: true, unit: 'pz'
  });

  // QR Code
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (showQRModal && selectedProduct) {
      const payload = buildQrPayload('PRODUCT', selectedProduct.id, 'scanUrl');
      generateStandaloneQrDataUrl(payload, getStandaloneConfig())
        .then(setQrDataUrl)
        .catch(console.error);
    }
  }, [showQRModal, selectedProduct]);

  const handleCreateSupplier = async () => {
    try {
      if (!newSupplierForm.name) return alert('Nome fornitore obbligatorio');
      setIsLoading(true);
      const created = await api.createSupplier(newSupplierForm);
      setIsNewSupplierModalOpen(false);
      setNewSupplierForm({ name: '', orderEmail: '', category: '' });
      setSelectedSupplierId(created.id);
      loadData();
    } catch(e: any) {
      alert("Errore creazione fornitore: " + e.message);
      setIsLoading(false);
    }
  };

  const handleCreateManualProduct = async () => {
    const supplierId = selectedSupplierId || suppliers[0]?.id;
    if (!supplierId) {
      alert('Seleziona un fornitore prima di creare il prodotto');
      return;
    }
    try {
      setIsLoading(true);
      
      const colors = (manualForm.color || '').split(',').map(c => c.trim()).filter(Boolean);
      
      if (colors.length > 1) {
         // Create a variant for each color
         for (const c of colors) {
            await api.createCatalogProduct({
              ...manualForm,
              name: manualForm.name ? `${manualForm.name} ${c}` : `Nuovo Prodotto ${c}`,
              color: c,
              supplierCode: manualForm.supplierCode ? `${manualForm.supplierCode}-${c.substring(0,3).toUpperCase()}` : `GEN-${Math.floor(Math.random() * 10000)}`,
              supplierId,
              catalog: 'Manuale'
            } as any);
         }
      } else {
         // Create single product
         await api.createCatalogProduct({
          ...manualForm,
          name: manualForm.name || 'Nuovo Prodotto',
          supplierCode: manualForm.supplierCode || `GEN-${Math.floor(Math.random() * 10000)}`,
          supplierId,
          catalog: 'Manuale'
        } as any);
      }
      
      setIsManualProductModalOpen(false);
      setManualForm({
        name: '', supplierCode: '', collection: '', format: '', color: '', baseNetPrice: 0, markupPercent: defaultMarkup, vatPercent: defaultVat, showSalePrice: true, unit: 'pz'
      });
      loadData();
    } catch (e: any) {
      alert('Errore creazione prodotto: ' + e.message);
      setIsLoading(false);
    }
  };

  const handlePrintQR = () => {
    if (!selectedProduct || !qrDataUrl) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const salePrice = (Number(selectedProduct.baseNetPrice || 0) * (1 + Number(selectedProduct.markupPercent||defaultMarkup)/100) * (1 + Number(selectedProduct.vatPercent||defaultVat)/100)).toLocaleString('it-IT', {style: 'currency', currency: 'EUR'});

    const html = `
      <html>
        <head>
          <title>Stampa Etichetta</title>
          <style>
            body { 
              margin: 0; 
              padding: 0; 
              display: flex; 
              align-items: center; 
              justify-content: center; 
              font-family: system-ui, -apple-system, sans-serif;
            }
            @page {
               size: 100mm 100mm;
               margin: 0;
            }
            .label {
               width: 100mm;
               height: 100mm;
               padding: 5mm;
               box-sizing: border-box;
               display: flex;
               flex-direction: column;
               align-items: center;
               text-align: center;
               justify-content: space-between;
               border: 1px dashed #ccc;
            }
            h1 { font-size: 16px; margin: 0; text-transform: uppercase; font-weight: 800; max-height: 40px; overflow: hidden; }
            .col { font-size: 12px; font-weight: 600; color: #555; text-transform: uppercase; margin: 2px 0; }
            .price { font-size: 18px; font-weight: bold; margin-top: 5px; }
            .img-container { flex-grow: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; max-height: 50mm; }
            img { max-height: 100%; max-width: 100%; object-fit: contain; }
            .supplier { font-size: 10px; font-weight: bold; color: #888; margin-bottom: 2px; text-transform: uppercase;}
            .code { font-size: 11px; font-family: monospace; font-weight: bold; }
            .details { display: flex; justify-content: space-between; width: 100%; gap: 10px; font-size: 10px; border-top: 1px solid #eee; padding-top: 4px; margin-top: 4px;}
            .bot-row { display: flex; justify-content: space-between; align-items: flex-end; width: 100%; margin-top:auto;}
          </style>
        </head>
        <body>
          <div class="label">
             <div style="width: 100%">
                 <div class="supplier">${selectedProduct.supplier?.name || 'ALDEM'}</div>
                 <h1>${selectedProduct.name}</h1>
                 <div class="col">${selectedProduct.collection || ''}</div>
             </div>
             
             <div class="img-container">
               <img src="${qrDataUrl}" />
             </div>
             
             <div style="width: 100%">
                 <div class="details">
                    <span>Codice: <span class="code">${selectedProduct.supplierCode}</span></span>
                    <span>${selectedProduct.format || ''} ${selectedProduct.color || ''}</span>
                 </div>
                 
                 <div class="bot-row">
                    ${selectedProduct.showSalePrice ? `<div class="price">${salePrice} / ${selectedProduct.unit||'pz'}</div>` : `<div></div>`}
                 </div>
             </div>
          </div>
          <script>
            window.onload = () => {
              window.print();
              window.close();
            }
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleSaveProduct = async () => {
    if (!selectedProduct) return;
    try {
      setIsLoading(true);
      await api.updateCatalogProduct(selectedProduct.id, {
        ...editForm,
        soldInShowroom: editSoldInShowroom,
        onDisplay: editOnDisplay,
      });
      await api.updateCatalogProductPricing(selectedProduct.id, {
        availabilityStatus: editAvailabilityStatus,
      });
      alert('Prodotto salvato con successo');
      setIsEditingProduct(false);

      const refreshed = await api.getCatalogProduct(selectedProduct.id);
      setSelectedProduct(refreshed);
      setProducts(products.map((p) => (p.id === selectedProduct.id ? refreshed : p)));
    } catch (e: any) {
      alert('Errore salvataggio: ' + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const startEditingProduct = async () => {
    if (!selectedProduct) return;
    try {
      const full = await api.getCatalogProduct(selectedProduct.id);
      const pricing = await api.getCatalogProductPricing(selectedProduct.id).catch(() => null);
      setEditForm(full);
      setEditSoldInShowroom(full.soldInShowroom !== false);
      setEditOnDisplay(Boolean(full.onDisplay));
      setEditAvailabilityStatus((pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN');
      setSelectedProduct({ ...full, pricing: pricing || full.pricing });
      setIsEditingProduct(true);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Errore caricamento prodotto');
    }
  };

  const navigateProduct = (direction: 1 | -1) => {
    if (!selectedProduct || filteredProducts.length === 0) return;
    const currentIndex = filteredProducts.findIndex(p => p.id === selectedProduct.id);
    if (currentIndex === -1) return;
    
    let nextIndex = currentIndex + direction;
    if (nextIndex < 0) nextIndex = filteredProducts.length - 1;
    if (nextIndex >= filteredProducts.length) nextIndex = 0;
    
    setSelectedProduct(filteredProducts[nextIndex]);
    setIsEditingProduct(false);
  };

  const updateRequestStatus = async (id: string, status: string) => {
    try {
      setIsLoading(true);
      await api.updatePurchaseRequest(id, { status });
      const reqs = await api.getPurchaseRequests();
      setRequests(reqs);
    } catch (e: any) {
      alert('Errore aggiornamento stato: ' + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prods, supps, reqs] = await Promise.all([
        api.getCatalogProducts(),
        api.getSuppliers(),
        api.getPurchaseRequests()
      ]);
      setProducts(prods);
      setSuppliers(supps);
      setRequests(reqs);

      // Check for scan URL parameter
      const urlParams = new URLSearchParams(window.location.search);
      const scan = urlParams.get('scan');
      if (scan && scan.startsWith('PROD-')) {
        const id = scan.replace('PROD-', '');
        const targetProd = prods.find(p => p.id === id);
        if (targetProd) {
          setSelectedProduct(targetProd);
          
          // Clean up URL without reloading
          const newUrl = window.location.pathname;
          window.history.replaceState({}, '', newUrl);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseProgress('Lettura del file...');
    
    try {
      const data = await file.arrayBuffer();
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);
      
      setParseProgress(`Elaborazione dei dati con IA... (può richiedere fino a 30s)`);
      const parsed = await api.parseExcelCatalogWithAI(jsonData);
      
      if (!parsed || !parsed.products || parsed.products.length === 0) {
        alert("Impossibile estrarre i prodotti. Controlla il formato del file.");
        setIsParsing(false);
        return;
      }
      
      setParsedSupplierName(parsed.supplierName || '');
      setParsedProductsPreview(parsed.products.map((p: any) => ({...p, selected: true})));
      setIsParsing(false);
    } catch (err: any) {
      console.error(err);
      alert('Errore durante il parsing del file Excel: ' + err.message);
      setIsParsing(false);
    } finally {
      if (excelFileInputRef.current) excelFileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedProductsPreview) return;
    
    setIsParsing(true);
    try {
      const selectedProducts = parsedProductsPreview.filter(p => p.selected);
      if (selectedProducts.length === 0) {
        alert("Seleziona almeno un prodotto da importare.");
        setIsParsing(false);
        return;
      }

      setParseProgress(`Ricerca fornitore...`);
      let supplierId = await suppliers.find(s => s.name.toLowerCase().includes(parsedSupplierName?.toLowerCase() || ''))?.id;
      
      if (!supplierId) {
        const newSupplier = await api.createSupplier({
          name: parsedSupplierName || 'Fornitore da Excel',
          category: 'Importato via Excel'
        });
        supplierId = newSupplier.id;
        
        const supps = await api.getSuppliers();
        setSuppliers(supps);
      }

      setParseProgress('Analisi duplicati catalogo...');
      const ingestRows = selectedProducts.map((rawProd) => ({
        supplierCode: rawProd.supplierCode || `GEN-${Math.floor(Math.random() * 10000)}`,
        name: String(rawProd.name || 'Prodotto Senza Nome').slice(0, 100),
        collection: rawProd.collection || rawProd.catalog || 'Generica',
        listPrice: rawProd.listPrice ?? null,
        unit: rawProd.unit || 'pz',
      }));

      const previewResult = await api.previewCatalogImport({ supplierId, rows: ingestRows });
      const toImport = previewResult.rows.filter((r) => r.selected);

      if (!toImport.length) {
        alert('Tutti i prodotti selezionati sono già nel catalogo senza modifiche.');
        setIsParsing(false);
        return;
      }

      setParseProgress(`Importazione ${toImport.length} articoli...`);
      const result = await api.confirmCatalogImport({
        supplierId,
        catalogName: `Import Excel ${parsedSupplierName || 'fornitore'}`,
        rows: toImport,
      });

      alert(
        `Importazione completata: ${result.inserted} nuovi, ${result.updated} aggiornati, ${result.skipped ?? 0} ignorati.`,
      );
      setParsedProductsPreview(null);
      setIsExcelModalOpen(false);
      await loadData();
      
    } catch (err: any) {
      console.error(err);
      alert('Errore durante il salvataggio: ' + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (selectedSupplierId && p.supplierId !== selectedSupplierId) return false;
      if (selectedCategory && p.categoryId !== selectedCategory) return false;
      if (selectedCollection && p.collection !== selectedCollection) return false;
      if (searchTerm && !matchesCatalogProductSearch(p, searchTerm)) return false;
      return true;
    });
  }, [products, selectedSupplierId, selectedCategory, selectedCollection, searchTerm]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSupplierId, selectedCategory, selectedCollection, searchTerm]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  const categories = useMemo(() => Array.from(new Set(products.map(p => p.categoryId).filter(Boolean))), [products]);
  const collections = useMemo(() => Array.from(new Set(products.map(p => p.collection).filter(Boolean))), [products]);

  const openProductModal = (product: CatalogProduct) => {
    setSelectedProduct(product);
    setIsEditingProduct(false);
    setEditForm(product);
  };

  useEffect(() => {
    const syncCart = () => setCart(getPurchaseCart());
    window.addEventListener('purchase-cart-updated', syncCart);
    return () => window.removeEventListener('purchase-cart-updated', syncCart);
  }, []);

  const updateCart = (items: PurchaseCartItem[]) => {
    setCart(items);
    savePurchaseCart(items);
  };

  const addToCart = (product: CatalogProduct, quantity: number = 1) => {
    const existing = cart.find(i => i.productId === product.id);
    let next: PurchaseCartItem[];
    if (existing) {
      next = cart.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i);
    } else {
      next = [...cart, {
        productId: product.id,
        supplierCode: product.supplierCode,
        name: product.name,
        supplierId: product.supplierId,
        supplierName: product.supplier?.name,
        unit: product.unit || 'pz',
        quantity,
        expectedNetPrice: product.baseNetPrice,
      }];
    }
    updateCart(next);
  };

  const generateEmailDraft = async () => {
    if (cart.length === 0) {
      alert("Il carrello è vuoto");
      return;
    }
    
    // Group by supplier
    const groupedBySupplier: Record<string, { supplierId: string; items: PurchaseCartItem[] }> = {};
    const skippedNoSupplier = cart.filter(item => !item.supplierId);
    
    for (const item of cart) {
      if (!item.supplierId) continue;
      if (!groupedBySupplier[item.supplierId]) {
        groupedBySupplier[item.supplierId] = { supplierId: item.supplierId, items: [] };
      }
      groupedBySupplier[item.supplierId].items.push(item);
    }

    if (skippedNoSupplier.length > 0) {
      alert(`${skippedNoSupplier.length} articoli senza fornitore verranno esclusi. Verifica che ogni prodotto abbia un fornitore associato.`);
    }
    if (Object.keys(groupedBySupplier).length === 0) {
      alert('Nessun articolo con fornitore valido nel carrello');
      return;
    }

    try {
      for (const [suppId, group] of Object.entries(groupedBySupplier)) {
        
        // Save to DB
        const prPayload = {
          supplierId: suppId,
          items: group.items.map(item => ({
             catalogProductId: item.productId,
             quantity: item.quantity,
             unit: item.unit || 'pz',
             expectedNetPrice: item.expectedNetPrice || 0
          }))
        };
        
        await api.createPurchaseRequest(prPayload);
      }
      
      alert("Richieste salvate con successo nel gestionale.");
      clearPurchaseCart();
      setCart([]);
      loadData();
    } catch (e: any) {
      console.error(e);
      alert("Errore durante la creazione degli ordini: " + e.message);
    }
  };

  return (
    <div className="flex flex-col min-h-0 font-sans bg-slate-50">
      
      {/* Sidebar Filters */}
      <aside className={`transition-all duration-300 ease-in-out border-r border-slate-200 bg-white flex flex-col hide-scrollbar overflow-y-auto z-10 shrink-0
        ${isFiltersOpen ? 'md:w-64 lg:w-72 max-md:fixed max-md:inset-0 max-md:z-[55] max-md:flex' : 'md:w-0 md:border-r-0 md:opacity-0 md:overflow-hidden max-md:hidden'}`}>
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10 w-full min-w-[16rem]">
          <h2 className="font-extrabold text-2xl tracking-tighter text-slate-900">Filtri</h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setIsFiltersOpen(false)} className="md:hidden p-2 rounded-xl text-slate-500 min-h-[44px] min-w-[44px] flex items-center justify-center">
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="p-6 flex flex-col gap-10">
          {/* Search */}
          <div>
            <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-3 block">Ricerca Testuale</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Nome, codice, collezione, formato, colore..."
                className="w-full pl-9 pr-4 py-2 border-b border-slate-200 bg-transparent focus:border-slate-900 focus:ring-0 font-medium text-sm text-slate-900 placeholder-slate-400 transition-colors"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Fornitori */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Fornitore</label>
              <div className="flex items-center gap-2">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('suppliers')}
                    className="text-[10px] uppercase font-bold tracking-widest text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Gestisci
                  </button>
                )}
                <button 
                  onClick={() => setIsNewSupplierModalOpen(true)}
                  className="text-[10px] uppercase font-bold tracking-widest text-blue-600 hover:text-blue-700 transition-colors flex items-center"
                >
                  + Nuovo
                </button>
              </div>
            </div>
            <div className="space-y-0.5 max-h-48 overflow-y-auto hide-scrollbar">
              <button 
                onClick={() => setSelectedSupplierId('')}
                className={`w-full text-left px-3 py-2 rounded-sm text-sm transition-colors ${!selectedSupplierId ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600 hover:bg-slate-50'} `}
              >
                Tutti i fornitori
              </button>
              {suppliers.map(s => (
                <button 
                  key={s.id}
                  onClick={() => setSelectedSupplierId(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-sm text-sm transition-colors truncate ${selectedSupplierId === s.id ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600 hover:bg-slate-50'} `}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          {/* Categorie */}
          {categories.length > 0 && (
            <div>
              <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-3 block">Categoria</label>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => setSelectedCategory('')}
                  className={`px-3 py-1 text-xs transition-colors rounded-full border ${!selectedCategory ? 'bg-slate-900 text-white border-slate-900' : 'bg-transparent text-slate-600 border-slate-200 hover:border-slate-300'}`}
                >
                  Tutte
                </button>
                {categories.map((c: any) => (
                  <button 
                    key={c}
                    onClick={() => setSelectedCategory(c)}
                    className={`px-3 py-1 text-xs transition-colors rounded-full border ${selectedCategory === c ? 'bg-slate-900 text-white border-slate-900' : 'bg-transparent text-slate-600 border-slate-200 hover:border-slate-300'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

           {/* Collezioni */}
           {collections.length > 0 && (
            <div>
              <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-3 block">Collezione / Serie</label>
              <select
                className="w-full bg-transparent border-b border-slate-200 focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900 p-2 pl-0 transition-colors"
                value={selectedCollection}
                onChange={e => setSelectedCollection(e.target.value)}
              >
                <option value="">Tutte le serie</option>
                {collections.map((c: any) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full bg-[#f8f9fa] relative z-0">
        
        {/* Top Header */}
        <header className="py-4 md:h-24 md:py-0 bg-transparent flex flex-col justify-center px-4 md:px-8 shrink-0 z-10 w-full mb-4">
          <div className="flex items-center justify-between w-full gap-2">
            <div className="flex items-center gap-2 md:gap-4 min-w-0">
              <button 
                onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                className="p-2.5 hover:bg-slate-200 rounded-full transition-colors text-slate-500 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              >
                <Menu size={24} />
              </button>
              <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-8 min-w-0">
                <h2 className="text-lg md:text-2xl font-medium tracking-tight text-slate-900 border-b-2 border-slate-900 truncate">
                  Richieste ({requests.length})
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-4">
               <button 
                onClick={() => setIsCartOpen(!isCartOpen)}
                className={`p-2.5 rounded-full border transition-colors flex items-center gap-2 relative ${isCartOpen ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'}`}
               >
                 <ShoppingCart size={20} />
                 {cart.length > 0 && <span className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">{cart.length}</span>}
               </button>
            </div>
          </div>
        </header>

        {/* Requests List */}
        {(
          <div className="flex-1 overflow-y-auto px-4 md:px-8 pb-12 hide-scrollbar">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin text-slate-300 flex-shrink-0" size={32} />
              </div>
            ) : requests.length === 0 ? (
              <div className="bg-white border hover:border-slate-300 transition-colors border-slate-200 border-dashed p-16 flex flex-col items-center justify-center text-center">
                 <FileText size={48} className="text-slate-300 mb-6" />
                 <h3 className="text-xl font-medium tracking-tight text-slate-900 mb-2">Nessuna richiesta fornitore trovata</h3>
                 <p className="text-slate-500 max-w-sm text-sm">Aggiungi prodotti al carrello per creare una richiesta.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {requests.map(req => (
                  <div key={req.id} className="bg-white border hover:border-slate-300 transition-colors border-slate-200 p-4 md:p-6 shadow-sm relative">
                    <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3 mb-4">
                       <div className="min-w-0">
                         <h3 className="font-semibold text-lg text-slate-900">{req.supplier?.name || 'Fornitore Ignoto'}</h3>
                         <p className="text-sm text-slate-500 flex items-center gap-2">Rif: {req.internalId} • Data: {new Date(req.createdAt).toLocaleDateString('it-IT')} • Stato: 
                           <select 
                             className="font-bold text-slate-700 bg-transparent border-b border-slate-300 focus:border-blue-500 outline-none p-0 cursor-pointer"
                             value={req.status}
                             onChange={(e) => updateRequestStatus(req.id, e.target.value)}
                           >
                             <option value="DRAFT">Bozza</option>
                             <option value="EMAIL_CREATED">Email in bozza</option>
                             <option value="SENT">Email Inviata</option>
                             <option value="RECEIVED">Risposta Ricevuta</option>
                             <option value="PRICE_CONFIRMED">Prezzo Confermato</option>
                             <option value="ORDER_CONFIRMED">Ordine Confermato</option>
                             <option value="MATERIAL_INCOMING">Materiale in arrivo</option>
                             <option value="PARTIAL">Arrivato Parziale</option>
                             <option value="COMPLETED">Arrivato Completo</option>
                             <option value="CLOSED">Chiuso</option>
                             <option value="CANCELLED">Annullato</option>
                           </select>
                         </p>
                       </div>
                       <div className="flex flex-wrap items-center gap-2">
                         {req.status === 'DRAFT' && (
                           <button onClick={async () => {
                              try {
                                await api.generatePurchaseEmail(req.id);
                                alert('Bozza generata!');
                                loadData();
                              } catch(e) { alert(e.message); }
                           }} className="px-3 py-1.5 border border-amber-200 text-amber-700 bg-amber-50 text-xs font-semibold hover:bg-amber-100 transition-colors rounded-sm">Genera testo mail</button>
                         )}
                         {req.status === 'EMAIL_CREATED' && (
                           <button onClick={async () => {
                              if (!confirm('Vuoi davvero inviare la mail a ' + req.supplier?.orderEmail + '?')) return;
                              try {
                                await api.sendPurchaseEmail(req.id);
                                alert('Email inviata!');
                                loadData();
                              } catch(e) { alert('Errore invio: ' + e.message); }
                           }} className="px-3 py-1.5 border border-blue-200 text-blue-700 bg-blue-50 text-xs font-semibold hover:bg-blue-100 transition-colors rounded-sm">Invia Mail (SMTP)</button>
                         )}
                         {(req.status === 'SENT' || req.status === 'WAITING_REPLY') && (
                           <button onClick={() => updateRequestStatus(req.id, 'RECEIVED')} className="px-3 py-1.5 border border-indigo-200 text-indigo-700 bg-indigo-50 text-xs font-semibold hover:bg-indigo-100 transition-colors rounded-sm">Ricevuta Risposta</button>
                         )}
                         {['DRAFT', 'EMAIL_CREATED', 'SENT', 'WAITING_REPLY', 'REPLY_RECEIVED', 'RECEIVED'].includes(req.status) && (
                           <button onClick={() => updateRequestStatus(req.id, 'ORDER_CONFIRMED')} className="px-3 py-1.5 border border-emerald-200 text-emerald-700 bg-emerald-50 text-xs font-semibold hover:bg-emerald-100 transition-colors rounded-sm">Conferma Ordine</button>
                         )}
                         <a 
                            href={`mailto:${req.supplier?.orderEmail || ''}?subject=Richiesta ordine materiale - Aldem Srl (Rif. ${req.internalId})&body=Buongiorno,%0D%0A%0D%0Acon la presente siamo a richiedere disponibilità e conferma ordine per il seguente materiale:%0D%0A%0D%0A${req.items.map((i, idx) => `${idx+1}. ${i.catalogProduct?.supplierCode || 'N/A'} - ${i.catalogProduct?.name} - Qtà: ${i.quantity} ${i.unit}`).join('%0D%0A')}%0D%0A%0D%0ARestiamo in attesa di vostro cortese riscontro.%0D%0A%0D%0ACordiali saluti,%0D%0AAldem Srl`}
                            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors rounded-sm flex items-center gap-2"
                            target="_blank"
                         >
                           <FileText size={16} /> Apri Mail Client
                         </a>
                       </div>
                    </div>
                    
                    <div className="md:hidden divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                      {req.items.map((i) => (
                        <div key={i.id} className="p-3">
                          <p className="font-mono text-xs font-bold text-slate-800">{i.catalogProduct?.supplierCode || 'N/A'}</p>
                          <p className="text-sm text-slate-600 mt-0.5">{i.catalogProduct?.name || 'N/A'}</p>
                          <div className="flex justify-between mt-2 text-sm">
                            <span className="font-bold text-slate-900">{i.quantity} {i.unit}</span>
                            <span className="text-slate-500">€ {Number(i.expectedNetPrice || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block border border-slate-100 rounded-sm overflow-hidden">
                       <DataTable flat>
                         <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-widest border-b border-slate-100">
                           <tr>
                             <th className="px-4 py-2 font-medium w-32">Codice</th>
                             <th className="px-4 py-2 font-medium">Prodotto</th>
                             <th className="px-4 py-2 font-medium text-right w-32">Quantità</th>
                             <th className="px-4 py-2 font-medium text-right w-32">Prezzo Indip.</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-50">
                           {req.items.map(i => (
                             <tr key={i.id} className="hover:bg-slate-50/50">
                               <td className="px-4 py-2 text-slate-900 font-medium">{i.catalogProduct?.supplierCode || 'N/A'}</td>
                               <td className="px-4 py-2 text-slate-600">{i.catalogProduct?.name || 'N/A'}</td>
                               <td className="px-4 py-2 text-right text-slate-900">{i.quantity} {i.unit}</td>
                               <td className="px-4 py-2 text-right text-slate-500">€ {Number(i.expectedNetPrice || 0).toFixed(2)}</td>
                             </tr>
                           ))}
                         </tbody>
                       </DataTable>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Cart Sidebar */}
      <aside className={`transition-all duration-300 ease-in-out bg-white border-l border-slate-200 flex flex-col shrink-0 z-20 relative
        ${isCartOpen ? 'md:w-80 max-md:fixed max-md:inset-0 max-md:z-[55] max-md:flex' : 'md:w-0 md:border-l-0 md:opacity-0 md:overflow-hidden max-md:hidden'}`}>
        <div className="p-4 md:p-8 pb-4 flex items-center justify-between w-full md:w-80">
          <div className="flex items-center gap-3">
            <h2 className="font-medium text-lg text-slate-900 tracking-tight">Carrello Acquisti</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">{cart.length}</span>
            <button type="button" onClick={() => setIsCartOpen(false)} className="md:hidden p-2 rounded-xl text-slate-500 min-h-[44px] min-w-[44px] flex items-center justify-center">
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-3 hide-scrollbar w-full md:w-80">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center px-4">
              <ShoppingBag size={24} className="text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium text-sm">Il carrello è vuoto.</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={item.productId} className="bg-white border hover:border-slate-300 border-slate-200 p-4 relative group transition-colors">
                <button 
                  onClick={() => updateCart(cart.filter((_, i) => i !== idx))}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-slate-200 text-slate-400 hover:text-red-500 shadow-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                >
                  <X size={12} />
                </button>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{item.supplierName || 'Fornitore'}</div>
                <div className="font-medium text-slate-900 text-sm leading-snug line-clamp-2 mb-2">{item.name}</div>
                <div className="flex justify-between items-end mt-3">
                  <div className="font-mono text-[10px] text-slate-400">{item.supplierCode}</div>
                  <div className="flex items-center gap-1 border border-slate-200 rounded-sm p-0.5">
                    <button className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 text-slate-500" onClick={() => {
                        const newCart = [...cart];
                        if (newCart[idx].quantity > 1) newCart[idx].quantity--;
                        updateCart(newCart);
                    }}>-</button>
                    <span className="font-medium text-xs w-6 text-center">{item.quantity}</span>
                    <button className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 text-slate-500" onClick={() => {
                        const newCart = [...cart];
                        newCart[idx].quantity++;
                        updateCart(newCart);
                    }}>+</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="p-6 bg-slate-50 border-t border-slate-200 w-full md:w-80" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
          <button 
            disabled={cart.length === 0}
            onClick={generateEmailDraft}
            className="w-full py-4 bg-slate-900 text-white font-medium text-sm hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:bg-slate-200 disabled:text-slate-500 flex items-center justify-center gap-2"
          >
            Genera Bozza Email <ArrowRight size={16} />
          </button>
        </div>
      </aside>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-900/40 backdrop-blur-sm"
             onClick={(e) => {
               if(e.target === e.currentTarget) setSelectedProduct(null);
             }}>
          <div className="bg-white w-full max-w-6xl h-[85vh] shadow-2xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-[0.98] duration-300 rounded-xl">
            
            {/* Left Image Side */}
            <div className="w-full md:w-1/2 md:border-r border-slate-200 bg-[#f8f9fa] flex flex-col items-center justify-center relative p-12 group/image">
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-6 left-6 p-2 bg-white rounded-full shadow-sm text-slate-500 hover:text-slate-900 transition-colors md:hidden"
              >
                <X size={20} />
              </button>

              <button onClick={(e) => { e.stopPropagation(); navigateProduct(-1); }} className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/80 hover:bg-white rounded-full shadow-md text-slate-700 opacity-0 group-hover/image:opacity-100 transition-opacity z-10 transform -translate-x-4 group-hover/image:translate-x-0">
                  <ChevronLeft size={24} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); navigateProduct(1); }} className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/80 hover:bg-white rounded-full shadow-md text-slate-700 opacity-0 group-hover/image:opacity-100 transition-opacity z-10 transform translate-x-4 group-hover/image:translate-x-0">
                  <ChevronRight size={24} />
              </button>

              {getPrimaryImageUrl(selectedProduct) ? (
                <img src={getPrimaryImageUrl(selectedProduct)!} className="w-full h-full object-contain mix-blend-multiply drop-shadow-xl" />
              ) : (
                <div className="w-32 h-32 flex items-center justify-center text-slate-300">
                  <Image size={48} />
                </div>
              )}
            </div>

            {/* Right Scrollable Content */}
            <div className="w-full md:w-1/2 flex flex-col h-full bg-white relative">
              <div className="absolute top-6 right-6 flex items-center gap-2 z-10 hidden md:flex">
                {!isEditingProduct && (
                  <>
                    <button 
                      onClick={() => setShowQRModal(true)}
                      className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-full transition-colors"
                      title="Genera QR Code"
                    >
                      <QrCode size={20} />
                    </button>
                    <button 
                      onClick={startEditingProduct}
                      className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-full transition-colors"
                      title="Modifica"
                    >
                      <Edit3 size={20} />
                    </button>
                  </>
                )}
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X size={24} strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-10 py-12 hide-scrollbar">
                {isEditingProduct ? (
                  /* Edit Form */
                  <div className="flex flex-col gap-5">
                    <div className="mb-4">
                      <h2 className="text-2xl font-medium tracking-tight text-slate-900">Modifica Prodotto</h2>
                      <p className="text-slate-500 text-sm mt-1">Aggiorna le informazioni direttamente nel catalogo.</p>
                    </div>
                    
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Nome Prodotto</label>
                      <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                    </div>
                    
                    <div>
                      <ProductImageManager
                        productId={selectedProduct.id}
                        images={editForm.images || selectedProduct.images || []}
                        onChange={(images) => {
                          setEditForm({ ...editForm, images });
                          const primary = images.find((img) => img.isPrimary) || images[0];
                          setSelectedProduct({
                            ...selectedProduct,
                            images,
                            imageUrl: primary?.url || selectedProduct.imageUrl,
                          });
                        }}
                        compact
                      />
                    </div>

                    <CatalogFileUpload
                      label="Scheda tecnica PDF"
                      kind="pdf"
                      value={editForm.technicalSheetUrl}
                      onChange={(url) => setEditForm({ ...editForm, technicalSheetUrl: url || null })}
                    />

                    <div className="border border-slate-200 rounded-xl p-4">
                      <ProductAvailabilityEditor
                        soldInShowroom={editSoldInShowroom}
                        onDisplay={editOnDisplay}
                        availabilityStatus={editAvailabilityStatus}
                        inventoryProduct={selectedProduct.inventoryProduct}
                        onChange={(patch) => {
                          if (patch.soldInShowroom !== undefined) setEditSoldInShowroom(patch.soldInShowroom);
                          if (patch.onDisplay !== undefined) setEditOnDisplay(patch.onDisplay);
                          if (patch.availabilityStatus !== undefined) setEditAvailabilityStatus(patch.availabilityStatus);
                        }}
                      />
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowInventoryPanel((v) => !v)}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        {showInventoryPanel ? 'Nascondi collegamento inventario' : 'Collega inventario'}
                      </button>
                      {showInventoryPanel && (
                        <div className="mt-3 border border-slate-200 rounded-xl p-4">
                          <InventoryLinkPanel
                            compact
                            catalogProduct={selectedProduct}
                            onLinked={(updated) => {
                              setSelectedProduct(updated);
                              setEditForm(updated);
                              setProducts(products.map((p) => (p.id === updated.id ? updated : p)));
                            }}
                          />
                        </div>
                      )}
                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() => onNavigate(`catalog-admin?product=${selectedProduct.id}`)}
                          className="block mt-2 text-xs text-slate-400 hover:text-slate-700"
                        >
                          Apri editor catalogo completo →
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Descrizione</label>
                      <textarea className="w-full border border-slate-200 p-3 rounded-sm text-sm focus:border-slate-900 bg-transparent hide-scrollbar min-h-[80px]" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} />
                    </div>

                    <div className="grid grid-cols-2 gap-6 border-t border-slate-100 pt-6">
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Codice Fornitore</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={editForm.supplierCode || ''} onChange={e => setEditForm({...editForm, supplierCode: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Collezione</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={editForm.collection || ''} onChange={e => setEditForm({...editForm, collection: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Formato</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={editForm.format || ''} onChange={e => setEditForm({...editForm, format: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Colore</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={editForm.color || ''} onChange={e => setEditForm({...editForm, color: e.target.value})} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6 bg-slate-50 p-6 rounded-sm mt-2 border border-slate-200">
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">Prezzo Netto (€)</label>
                        <input type="number" step="0.01" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={editForm.baseNetPrice || ''} onChange={e => setEditForm({...editForm, baseNetPrice: Number(e.target.value)})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">Ricarico (%)</label>
                        <input type="number" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={editForm.markupPercent || ''} onChange={e => setEditForm({...editForm, markupPercent: Number(e.target.value)})} />
                      </div>
                      <div>
                         <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">IVA (%)</label>
                         <input type="number" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={editForm.vatPercent || ''} onChange={e => setEditForm({...editForm, vatPercent: Number(e.target.value)})} />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2 cursor-pointer transition-opacity">
                            <input type="checkbox" className="form-checkbox text-slate-900 border-slate-300 rounded-sm focus:ring-slate-900" checked={editForm.showSalePrice || false} onChange={e => setEditForm({...editForm, showSalePrice: e.target.checked})} />
                            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-700">Mostra al cliente</span>
                        </label>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* View Mode */
                  <>
                    <div className="mb-8">
                      <div className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-3 flex items-center gap-2">
                        <span>{selectedProduct.supplier?.name}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span>{selectedProduct.categoryId || 'Generale'}</span>
                      </div>
                      <h2 className="text-4xl font-medium tracking-tight text-slate-900 leading-tight pr-8">{selectedProduct.name}</h2>
                    </div>

                    <p className="text-slate-600 leading-relaxed mb-10 text-sm">
                      {selectedProduct.description || 'Nessuna descrizione del prodotto fornita. Controllare la scheda tecnica originaria per i dettagli.'}
                    </p>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-6 mb-12 border-t border-slate-100 pt-8">
                        <div>
                          <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">Codice Fornitore</div>
                          <div className="font-mono text-slate-900 font-medium text-sm">{selectedProduct.supplierCode}</div>
                        </div>
                        {selectedProduct.collection && (
                          <div>
                            <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">Collezione</div>
                            <div className="text-slate-900 font-medium text-sm">{selectedProduct.collection}</div>
                          </div>
                        )}
                        {selectedProduct.format && (
                          <div>
                            <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">Formato / Misure</div>
                            <div className="font-mono text-slate-900 font-medium text-sm">{selectedProduct.format}</div>
                          </div>
                        )}
                        {selectedProduct.color && (
                          <div>
                            <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">Colore / Finitura</div>
                            <div className="text-slate-900 font-medium text-sm">{selectedProduct.color}</div>
                          </div>
                        )}
                    </div>

                    {/* Economics Area - Always visible for internal */}
                    <div className="bg-slate-50 border border-slate-200 p-6 mb-8 rounded-sm">
                      <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest mb-5 flex items-center gap-2"><Euro size={14} /> Dati Commerciali</h3>
                      <div className="grid grid-cols-2 gap-y-6 gap-x-8">
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium tracking-wider uppercase mb-1">Costo Fabbrica (Netto)</div>
                          <div className="font-mono text-lg text-slate-900 font-medium">{Number(selectedProduct.baseNetPrice || 0).toLocaleString('it-IT', {style: 'currency', currency: 'EUR'})} <span className="text-xs text-slate-500">/ {selectedProduct.unit}</span></div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium tracking-wider uppercase mb-1">Ricarico e IVA</div>
                          <div className="text-slate-800 text-sm font-medium mt-1">+{selectedProduct.markupPercent}% ric. • {selectedProduct.vatPercent}% IVA</div>
                        </div>
                        <div className="col-span-2 pt-5 border-t border-slate-200 mt-2 flex items-end justify-between">
                            <div>
                              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Prezzo Vendita Suggerito</div>
                              <div className="text-3xl font-medium tracking-tight text-slate-900">
                                {(Number(selectedProduct.baseNetPrice || 0) * (1 + Number(selectedProduct.markupPercent||defaultMarkup)/100) * (1 + Number(selectedProduct.vatPercent||defaultVat)/100)).toLocaleString('it-IT', {style: 'currency', currency: 'EUR'})} <span className="text-sm text-slate-500 font-normal">ivato</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <label className="flex items-center gap-2 opacity-100">
                                  {selectedProduct.showSalePrice ? <CheckCircle size={14} className="text-emerald-500"/> : <X size={14} className="text-slate-400"/>}
                                  <span className="text-[10px] uppercase tracking-widest font-bold text-slate-700">Mostra al cliente</span>
                              </label>
                            </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              {/* Action Bar */}
              <div className="p-6 bg-white border-t border-slate-100 shrink-0">
                {isEditingProduct ? (
                  <div className="flex justify-end gap-3 w-full">
                    <button 
                      onClick={() => setIsEditingProduct(false)} 
                      className="px-6 py-4 text-sm font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors w-1/2"
                    >
                      Annulla
                    </button>
                    <button 
                      onClick={handleSaveProduct} 
                      className="px-6 py-4 bg-slate-900 hover:bg-slate-800 text-white font-medium flex items-center justify-center gap-2 transition-colors flex-1"
                    >
                      <Save size={18} /> Salva Modifiche
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 font-medium flex items-center justify-center gap-2 transition-colors select-none"
                  >
                    <Plus size={18}/> Aggiungi all'Ordine
                  </button>
                )}
              </div>

            </div>

          </div>
        </div>
      )}


      {/* Excel Upload Modal */}
      {isExcelModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex flex-col justify-end md:justify-center p-0 md:p-4">
           <div className={`bg-white shadow-2xl w-full ${parsedProductsPreview ? 'md:max-w-6xl' : 'md:max-w-2xl'} overflow-hidden animate-in zoom-in-[0.98] duration-200 flex flex-col max-h-[92dvh] md:max-h-[85vh] rounded-t-3xl md:rounded-xl`}>
             <div className="p-4 md:p-8 pb-4 md:pb-6 border-b border-slate-100 flex justify-between items-center shrink-0">
               <div>
                  <h3 className="font-medium tracking-tight text-3xl text-slate-900">Carica Listino Excel</h3>
                  <p className="text-slate-500 text-sm mt-1">Acquisizione guidata e strutturazione tramite IA.</p>
               </div>
               <button onClick={() => { setParsedProductsPreview(null); setIsExcelModalOpen(false); }} className="p-2 hover:bg-slate-100 text-slate-400 transition-colors">
                 <X size={24} strokeWidth={1.5} />
               </button>
             </div>
             
             <div className="p-4 md:p-8 overflow-y-auto flex-1 bg-[#f8f9fa] hide-scrollbar overscroll-contain">
               {isParsing ? (
                 <div className="flex flex-col items-center justify-center py-16">
                    <Loader2 size={48} className="animate-spin text-slate-400 mb-6" />
                    <h4 className="font-medium tracking-tight text-slate-900 text-2xl mb-2">Attendere...</h4>
                    <p className="text-slate-500 text-center max-w-sm text-sm">{parseProgress}</p>
                 </div>
               ) : parsedProductsPreview ? (
                 <div className="flex flex-col h-full">
                    <h4 className="font-medium text-slate-900 text-lg mb-6 flex items-center gap-3 shrink-0">
                      <CheckCircle size={20} className="text-emerald-500" />
                      <div>
                        {parsedProductsPreview.length} prodotti riconosciuti <span className="text-slate-500 text-sm ml-2 font-normal">({parsedSupplierName || 'Fornitore Ignoto'})</span>
                      </div>
                    </h4>
                    <div className="md:hidden space-y-3 max-h-[50vh] overflow-y-auto">
                      {parsedProductsPreview.map((item, idx) => (
                        <div key={idx} className={`rounded-xl border p-4 space-y-2 ${item.selected ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                          <label className="flex items-center gap-3 min-h-[44px]">
                            <input type="checkbox" checked={item.selected} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, selected: e.target.checked} : p))} />
                            <span className="font-mono text-xs font-bold text-slate-800">{item.supplierCode || '—'}</span>
                          </label>
                          <input type="text" className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm min-h-[44px]" placeholder="Nome" value={item.name || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, name: e.target.value} : p))} />
                          <input type="text" className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm min-h-[44px]" placeholder="Descrizione" value={item.description || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, description: e.target.value} : p))} />
                          <div className="grid grid-cols-2 gap-2">
                            <input type="number" step="0.01" className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm min-h-[44px]" placeholder="Prezzo" value={item.listPrice || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, listPrice: parseFloat(e.target.value)} : p))} />
                            <input type="text" className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm min-h-[44px]" placeholder="Unità" value={item.unit || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, unit: e.target.value} : p))} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block bg-white border hover:border-slate-300 transition-colors border-slate-200 flex-1">
                      <div className="h-full">
                        <DataTable flat stickyHeader>
                          <thead className="bg-[#f8f9fa] sticky top-0 z-10 border-b border-slate-200">
                            <tr>
                              <th className="p-4 pl-6"><input type="checkbox" className="form-checkbox text-slate-900 border-slate-300 focus:ring-slate-900 rounded-sm" checked={parsedProductsPreview.every(p => p.selected)} onChange={e => setParsedProductsPreview(parsedProductsPreview.map(p => ({...p, selected: e.target.checked})))} /></th>
                              <th className="p-4 text-[10px] uppercase font-bold tracking-widest text-slate-500">Codice</th>
                              <th className="p-4 text-[10px] uppercase font-bold tracking-widest text-slate-500 w-1/3">Nome</th>
                              <th className="p-4 text-[10px] uppercase font-bold tracking-widest text-slate-500 w-1/3">Descrizione</th>
                              <th className="p-4 text-[10px] uppercase font-bold tracking-widest text-slate-500 text-right">Prezzo Netto</th>
                              <th className="p-4 pr-6 text-[10px] uppercase font-bold tracking-widest text-slate-500">Unità</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {parsedProductsPreview.map((item, idx) => (
                              <tr key={idx} className={item.selected ? 'bg-white hover:bg-slate-50/50 transition-colors' : 'bg-[#f8f9fa] opacity-60'}>
                                <td className="p-4 pl-6">
                                  <input type="checkbox" className="form-checkbox text-slate-900 border-slate-300 focus:ring-slate-900 rounded-sm" checked={item.selected} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, selected: e.target.checked} : p))} />
                                </td>
                                <td className="p-4">
                                  <input type="text" className="bg-transparent border-none w-32 focus:ring-0 rounded-none px-1 -ml-1 text-slate-900 font-mono text-xs border-b border-transparent focus:border-slate-300 transition-colors" value={item.supplierCode || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, supplierCode: e.target.value} : p))} />
                                </td>
                                <td className="p-4">
                                  <input type="text" className="bg-transparent border-none w-full min-w-[200px] focus:ring-0 rounded-none px-1 -ml-1 font-medium text-slate-900 text-sm border-b border-transparent focus:border-slate-300 transition-colors" value={item.name || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, name: e.target.value} : p))} />
                                </td>
                                <td className="p-4">
                                  <input type="text" className="bg-transparent border-none w-full min-w-[200px] text-slate-500 text-sm focus:ring-0 rounded-none px-1 -ml-1 border-b border-transparent focus:border-slate-300 transition-colors" value={item.description || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, description: e.target.value} : p))} />
                                </td>
                                <td className="p-4 text-right">
                                  <input type="number" step="0.01" className="bg-transparent border-none w-24 text-right focus:ring-0 rounded-none px-1 font-mono text-slate-900 text-sm border-b border-transparent focus:border-slate-300 transition-colors" value={item.listPrice || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, listPrice: parseFloat(e.target.value)} : p))} />
                                </td>
                                <td className="p-4 pr-6">
                                  <input type="text" className="bg-transparent border-none w-14 focus:ring-0 rounded-none px-1 -ml-1 uppercase text-xs font-medium text-slate-500 border-b border-transparent focus:border-slate-300 transition-colors" value={item.unit || ''} onChange={e => setParsedProductsPreview(prev => prev!.map((p, i) => i === idx ? {...p, unit: e.target.value} : p))} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </DataTable>
                      </div>
                    </div>
                 </div>
               ) : (
                 <>
                   <div 
                     className="border border-slate-300 border-dashed bg-white hover:border-slate-400 p-16 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
                     onClick={() => excelFileInputRef.current?.click()}
                   >
                     <FileText size={40} className="text-slate-300 mb-6" strokeWidth={1} />
                     <h4 className="font-medium text-slate-900 text-2xl tracking-tight mb-2">Seleziona un Listino Excel</h4>
                     <p className="text-slate-500 text-sm max-w-md">Carica il listino del fornitore in .xlsx. L'intelligenza artificiale mapperà e ottimizzerà le informazioni automaticamente.</p>
                     <button className="mt-8 px-8 py-3 bg-white border border-slate-200 text-slate-900 font-medium hover:border-slate-400 hover:shadow-sm transition-all text-sm">
                       Sfoglia File
                     </button>
                   </div>
                   <input 
                     type="file" 
                     className="hidden" 
                     ref={excelFileInputRef}
                     accept=".xlsx, .xls" 
                     onChange={handleFileUpload}
                   />
                 </>
               )}
             </div>
             
             {!parsedProductsPreview ? (
               <div className="p-6 bg-white border-t border-slate-100 shrink-0 flex justify-end">
                 <button onClick={() => setIsExcelModalOpen(false)} disabled={isParsing} className="px-6 py-2.5 font-medium text-slate-600 hover:bg-slate-50 rounded-sm transition-colors text-sm">
                   Annulla
                 </button>
               </div>
             ) : (
               <div className="p-6 bg-white border-t border-slate-100 shrink-0 flex items-center justify-between">
                 <div className="text-xs font-medium uppercase tracking-widest text-slate-400">
                    Verifica i campi riconosciuti
                 </div>
                 <div className="flex gap-3">
                   <button onClick={() => setParsedProductsPreview(null)} disabled={isParsing} className="px-6 py-2.5 font-medium text-slate-600 hover:bg-slate-50 transition-colors text-sm">
                     Scarta
                   </button>
                   <button onClick={handleConfirmImport} disabled={isParsing} className="px-6 py-2.5 font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors flex justify-center items-center gap-2 text-sm">
                     <Save size={16} /> Importa e Salva
                   </button>
                 </div>
               </div>
             )}
           </div>
        </div>
      )}


      {/* New Supplier Modal */}
      {isNewSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-900/40 backdrop-blur-sm"
             onClick={(e) => { if(e.target === e.currentTarget) setIsNewSupplierModalOpen(false); }}>
          <div className="bg-white w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-[0.98] duration-300 rounded-xl relative">
              <div className="p-8 pb-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-2xl font-medium tracking-tight text-slate-900">Nuovo Fornitore</h3>
                  <p className="text-slate-500 text-sm mt-1">Aggiungi un nuovo fornitore per acquistare prodotti o gestire le scadenze.</p>
                </div>
                <button onClick={() => setIsNewSupplierModalOpen(false)} className="p-2 hover:bg-slate-100 text-slate-400 transition-colors">
                  <X size={24} strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-8 py-6 hide-scrollbar space-y-6 bg-slate-50">
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Nome Fornitore *</label>
                      <input type="text" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-base font-medium text-slate-900 transition-colors" value={newSupplierForm.name || ''} onChange={e => setNewSupplierForm({...newSupplierForm, name: e.target.value})} placeholder="Es. Ceramiche Marazzi" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block flex justify-between">
                         Email Ordini
                         <span className="text-slate-300 font-normal normal-case tracking-normal">Opzionale, usata per inviare bozze ordini ed email per disponibilità.</span>
                      </label>
                      <input type="email" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-base font-medium text-slate-900 transition-colors" value={newSupplierForm.orderEmail || ''} onChange={e => setNewSupplierForm({...newSupplierForm, orderEmail: e.target.value})} placeholder="ordini@marazzi.it" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Categoria / Tipologia</label>
                      <input type="text" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-base font-medium text-slate-900 transition-colors" value={newSupplierForm.category || ''} onChange={e => setNewSupplierForm({...newSupplierForm, category: e.target.value})} placeholder="Es. Rivestimenti, Sanitari..." />
                    </div>
              </div>
              <div className="p-6 bg-white border-t border-slate-100 shrink-0">
                <div className="flex justify-end gap-3 w-full">
                  <button 
                    onClick={() => setIsNewSupplierModalOpen(false)} 
                    className="px-6 py-4 text-sm font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors w-1/3 rounded-sm"
                  >
                    Annulla
                  </button>
                  <button 
                    onClick={handleCreateSupplier} 
                    className="px-6 py-4 bg-slate-900 hover:bg-slate-800 text-white font-medium flex items-center justify-center gap-2 transition-colors flex-1 rounded-sm"
                  >
                    <Plus size={18} /> Aggiungi Fornitore
                  </button>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* Manual Product Creation Modal */}
      {isManualProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-900/40 backdrop-blur-sm"
             onClick={(e) => { if(e.target === e.currentTarget) setIsManualProductModalOpen(false); }}>
          <div className="bg-white w-full max-w-2xl h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-[0.98] duration-300 rounded-xl relative">
              <div className="p-8 pb-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-3xl font-medium tracking-tight text-slate-900">Nuovo Prodotto</h3>
                  <p className="text-slate-500 text-sm mt-1">Aggiungi manualmente un prodotto al catalogo.</p>
                </div>
                <button onClick={() => setIsManualProductModalOpen(false)} className="p-2 hover:bg-slate-100 text-slate-400 transition-colors">
                  <X size={24} strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-8 py-6 hide-scrollbar">
                <div className="flex flex-col gap-5">
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Nome Prodotto</label>
                      <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.name || ''} onChange={e => setManualForm({...manualForm, name: e.target.value})} placeholder="Es. OP GRIGIO 60X60 RETT" />
                    </div>
                    
                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Immagine Prodotto (URL o Carica)</label>
                      <div className="flex items-center gap-4">
                        {manualForm.imageUrl && (
                          <div className="w-16 h-16 rounded overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                            <img src={manualForm.imageUrl as string} className="w-full h-full object-contain mix-blend-multiply" />
                          </div>
                        )}
                        <input type="file" accept="image/*" className="text-sm cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 w-full" onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setManualForm({...manualForm, imageUrl: reader.result as string});
                            };
                            reader.readAsDataURL(file);
                          }
                        }} />
                      </div>
                      <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-xs text-slate-400 mt-2" placeholder="O incolla URL immagine..." value={manualForm.imageUrl || ''} onChange={e => setManualForm({...manualForm, imageUrl: e.target.value})} />
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Descrizione</label>
                      <textarea className="w-full border border-slate-200 p-3 rounded-sm text-sm focus:border-slate-900 bg-transparent hide-scrollbar min-h-[80px]" value={manualForm.description || ''} onChange={e => setManualForm({...manualForm, description: e.target.value})} placeholder="Dettagli del prodotto..." />
                    </div>

                    <div className="grid grid-cols-2 gap-6 border-t border-slate-100 pt-6">
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Codice Fornitore</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.supplierCode || ''} onChange={e => setManualForm({...manualForm, supplierCode: e.target.value})} placeholder="Es. NBOP10RT" />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Collezione</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.collection || ''} onChange={e => setManualForm({...manualForm, collection: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Formato</label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.format || ''} onChange={e => setManualForm({...manualForm, format: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block flex items-center justify-between">
                           Colore / Finitura
                           <span className="text-slate-300 font-normal lowercase tracking-normal">Separa con virgola per creare più varianti</span>
                        </label>
                        <input type="text" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.color || ''} onChange={e => setManualForm({...manualForm, color: e.target.value})} placeholder="Es. Grigio, Bianco, Nero" />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Unità di Misura</label>
                        <select className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.unit || 'pz'} onChange={e => setManualForm({...manualForm, unit: e.target.value})}>
                           <option value="pz">Pezzi (pz)</option>
                           <option value="mq">Scatole / Metri Quadri (mq)</option>
                           <option value="kg">Chilogrammi (kg)</option>
                           <option value="ml">Metri Lineari (ml)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">Pezzi per Scatola</label>
                        <input type="number" step="1" className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-sm font-medium text-slate-900" value={manualForm.unitsPerBox || ''} onChange={e => setManualForm({...manualForm, unitsPerBox: Number(e.target.value)})} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6 bg-slate-50 p-6 rounded-sm mt-2 border border-slate-200">
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">Prezzo Fabbrica Netto (€)</label>
                        <input type="number" step="0.01" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={manualForm.baseNetPrice || ''} onChange={e => setManualForm({...manualForm, baseNetPrice: Number(e.target.value)})} />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">Ricarico (%)</label>
                        <input type="number" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={manualForm.markupPercent || ''} onChange={e => setManualForm({...manualForm, markupPercent: Number(e.target.value)})} />
                      </div>
                      <div>
                         <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-2 block">IVA (%)</label>
                         <input type="number" className="w-full border-b border-slate-300 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 font-mono text-lg text-slate-900" value={manualForm.vatPercent || ''} onChange={e => setManualForm({...manualForm, vatPercent: Number(e.target.value)})} />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2 cursor-pointer transition-opacity">
                            <input type="checkbox" className="form-checkbox text-slate-900 border-slate-300 rounded-sm focus:ring-slate-900" checked={manualForm.showSalePrice || false} onChange={e => setManualForm({...manualForm, showSalePrice: e.target.checked})} />
                            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-700">Mostra al cliente</span>
                        </label>
                      </div>
                    </div>
                </div>
              </div>
              <div className="p-6 bg-white border-t border-slate-100 shrink-0">
                <div className="flex justify-end gap-3 w-full">
                  <button 
                    onClick={() => setIsManualProductModalOpen(false)} 
                    className="px-6 py-4 text-sm font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors w-1/3"
                  >
                    Annulla
                  </button>
                  <button 
                    onClick={handleCreateManualProduct} 
                    className="px-6 py-4 bg-slate-900 hover:bg-slate-800 text-white font-medium flex items-center justify-center gap-2 transition-colors flex-1"
                  >
                    <Plus size={18} /> Crea Prodotto
                  </button>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* QR Code Modal for Products */}
      {showQRModal && selectedProduct && (
         <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={(e) => { if(e.target === e.currentTarget) setShowQRModal(false); }}>
           <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-[0.98] duration-200">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center">
               <h3 className="font-medium tracking-tight text-xl text-slate-900 flex items-center gap-2"><QrCode size={20} /> QR Code Prodotto</h3>
               <button onClick={() => setShowQRModal(false)} className="p-1.5 hover:bg-slate-100 text-slate-400 transition-colors rounded-full">
                 <X size={20} />
               </button>
             </div>
             
             <div className="p-8 flex flex-col items-center justify-center bg-slate-50 relative">
                {qrDataUrl ? (
                  <div className="bg-white p-4 shadow-sm border border-slate-200 rounded-lg">
                     <img src={qrDataUrl} alt="QR Code" className="w-48 h-48" />
                  </div>
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center">
                    <Loader2 className="animate-spin text-slate-400" size={32} />
                  </div>
                )}
                
                <div className="mt-6 text-center">
                  <div className="text-sm font-bold text-slate-900 uppercase tracking-wide">{selectedProduct.supplierCode}</div>
                  <div className="text-xs text-slate-500 font-medium mt-1">{selectedProduct.name}</div>
                </div>
             </div>
             
             <div className="p-6 border-t border-slate-100 bg-white">
                <button 
                    onClick={handlePrintQR}
                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium px-4 py-3 transition-colors shadow-sm"
                >
                   <Printer size={18} /> Stampa Etichetta (100x100mm)
                </button>
             </div>
           </div>
         </div>
      )}

    </div>
  );
}

