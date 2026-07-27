
import React, { useState, useRef, useEffect, useMemo, useLayoutEffect, useCallback } from 'react';
import { Product, Shipment, ShipmentItem, Supplier, VaultDocument } from '@cms/types';
import {
  Search, Loader2, Save, Plus, Trash2, Truck, X, PackageOpen,
  AlertCircle, ScanLine, FileSearch, Ruler,
  Calendar, Filter, SlidersHorizontal, Layers, Box, FileBarChart, Download, Edit2, Check, ChevronDown, History
} from 'lucide-react';
import { InventoryHeader } from '@cms/components/inventory/InventoryHeader';
import { ProductSetModal } from '@cms/components/inventory/ProductSetModal';
import { DocumentCloudPanel } from '@cms/components/inventory/DocumentCloudPanel';
import { DdtList } from '@cms/components/inventory/DdtList';
import { DdtDetail } from '@cms/components/inventory/DdtDetail';
import { StockMovementDrawer } from '@cms/components/inventory/StockMovementDrawer';
import { useInventoryMutations } from '@cms/hooks/useInventoryMutations';
import {
  aggregateShipmentItems,
  buildStornoSummary,
  computeInventoryKpis,
  filterShipments,
  enrichShipmentFromProducts,
  enrichShipmentItemsFromProducts,
  parseShipmentItems,
  toInventoryNumber,
  type DdtStatusFilter,
} from '@cms/utils/inventoryHelpers';
import { suggestFormatFromDescription, parseDdtDocument } from '@cms/services/geminiService';
import { api, apiUrl } from '@cms/services/api';
import { MobileCardList } from '@cms/components/MobileCardList';
import { groupProductsByBaseCode } from '@cms/utils/productGrouping';
import { usePreferences } from '@cms/contexts/PreferencesContext';
import { InventoryAdjustmentModal } from '../components/InventoryAdjustmentModal';
import { DataTable } from '@cms/components/DataTable';
import { FormField, FieldInput } from '@cms/components/FormField';
import { MaterialCategorySelect } from '@cms/components/MaterialCategorySelect';
import { MaterialCategoryManager } from '@cms/components/MaterialCategoryManager';
import { useMaterialCategories } from '@cms/hooks/useMaterialCategories';
import { categoryUsesSqm, getCategoryLabel } from '@cms/utils/materialCategories';
import {
  buildDdtHighlights,
  mapParsedDocumentToRows,
  resolveUnitType,
  type DdtUnitType,
} from '@cms/utils/ddtItemParsing';
import { DdtMeasureInput } from '@cms/components/inventory/DdtMeasureInput';
import { InvoiceVaultDocumentPanel } from '@cms/components/inventory/InvoiceVaultDocumentPanel';
import { normalizeM2PerBox } from '@cms/utils/quantityMath';
import { docKey } from '@cms/utils/documentVaultSettings';
import {
  analyzeInventorySearch,
  filterInventoryProducts,
} from '@cms/utils/inventoryProductFilter';
import { getEffectiveProductStock, formatSetComponentSummary } from '@cms/utils/productSet';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { DEMO_PLAN_CHANGED_EVENT } from '@cms/demo/demoPlanSession';
import { isDemoInventoryDocumentVaultEnabled } from '@cms/demo/demoPlanTiers';

// External Assets
const headerImg = "https://media.discordapp.net/attachments/763832083952828418/1463878013245718599/image21.png?ex=69736e23&is=69721ca3&hm=a9675629e434e83ed29e92f4066bc688f64821e0988833090fbe38fe3d92611f&=&format=webp&quality=lossless&width=1860&height=261";
const signatureImg = "https://media.discordapp.net/attachments/763832083952828418/1463573951102849179/path9.webp?ex=697252f5&is=69710175&hm=2113e87cde53b91cc58db5da879309014bbcb7b511b38f2797c6b96a828334b7&=&format=webp&width=293&height=199";

interface InventoryProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  shipments: Shipment[];
  setShipments: React.Dispatch<React.SetStateAction<Shipment[]>>;
  onRefreshData?: () => Promise<void>;
  onNavigateTab?: (tab: string) => void;
  stockOnly?: boolean;
}

// Interface for the temporary row in the DDT table
interface DdtRow {
  id: string;
  code: string;
  description: string;
  format: string;
  category: string;
  unitType: DdtUnitType;
  boxes: number | 'ND'; // Colli
  totalSqm: number | 'ND'; // Mq Totali (input from paper)
  pieces: number | 'ND'; // Pezzi (sanitari, rubinetteria, ecc.)
  m2PerBox: number; // m2 per box (derived or manual)
  isLoadingAI: boolean;
  isExisting: boolean; // UI Helper
}

export const Inventory: React.FC<InventoryProps> = ({
  products,
  setProducts,
  shipments,
  setShipments,
  onRefreshData,
  onNavigateTab,
  stockOnly = false,
}) => {
  const { preferences, updatePreferences } = usePreferences();
  const {
    categories: materialCategories,
    defaultSlug: defaultCategorySlug,
    createCategory,
    deleteCategory,
  } = useMaterialCategories();
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [viewMode, setViewMode] = useState<'STOCK' | 'DDT' | 'DOCUMENTS'>('STOCK');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [ddtViewMode, setDdtViewMode] = useState<'DETAIL' | 'SUMMARY'>('DETAIL');

  // Purchase Requests for Linking
  const [purchaseRequests, setPurchaseRequests] = useState<any[]>([]);

  useEffect(() => {
    api.getPurchaseRequests().then(setPurchaseRequests).catch(console.error);
  }, []);

  const [showDdtModal, setShowDdtModal] = useState(false);
  const [ddtEditId, setDdtEditId] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showSetModal, setShowSetModal] = useState(false);
  const [editingSet, setEditingSet] = useState<Product | null>(null);
  const [setSeedIds, setSetSeedIds] = useState<string[]>([]);
  const [demoPlanRevision, setDemoPlanRevision] = useState(0);

  const showInventoryDocuments = useMemo(
    () => isDemoInventoryDocumentVaultEnabled(),
    [demoPlanRevision],
  );

  useEffect(() => {
    if (!IS_WEBSITE_DEMO) return;
    const onPlanChange = () => setDemoPlanRevision((n) => n + 1);
    window.addEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
    return () => window.removeEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
  }, []);

  useEffect(() => {
    if (!showInventoryDocuments && viewMode === 'DOCUMENTS') {
      setViewMode('STOCK');
    }
  }, [showInventoryDocuments, viewMode]);

  const openSetModal = useCallback((opts?: { editing?: Product | null; seedIds?: string[] }) => {
    setEditingSet(opts?.editing ?? null);
    setSetSeedIds(opts?.seedIds ?? []);
    setShowSetModal(true);
  }, []);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<Product>>({ supplier: '', m2PerBox: 1, code: '', description: '' });

  const openProductEditor = useCallback((product: Product) => {
    if (product.unitType === 'SET') {
      openSetModal({ editing: product });
      return;
    }
    setEditingProduct(product);
    setEditFormData({
      supplier: product.supplier || '',
      m2PerBox: product.m2PerBox,
      code: product.code,
      description: product.description,
      format: product.format || '',
      category: product.category || defaultCategorySlug,
      priceNet: product.priceNet || 0,
      imageUrl: product.imageUrl || '',
    });
  }, [defaultCategorySlug, openSetModal]);

  // Grouping State
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // PDF Generation State
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // A4 single-page report (wrapper + content)
  const reportPaperRef = useRef<HTMLDivElement>(null);
  const reportContentRef = useRef<HTMLDivElement>(null);
  const [reportScale, setReportScale] = useState(1);
  const MIN_REPORT_SCALE = 0.6;

  const fitReportToA4 = useCallback(() => {
    const paper = reportPaperRef.current;
    const content = reportContentRef.current;
    if (!paper || !content) return;

    const paperH = paper.clientHeight;       // A4 height in px
    const contentH = content.scrollHeight;   // Real content height in px

    if (!contentH) return;

    const next = Math.min(1, paperH / contentH);
    setReportScale(Math.max(MIN_REPORT_SCALE, next));
  }, []);

  useLayoutEffect(() => {
    if (!showReportModal) return;

    setReportScale(1);

    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => fitReportToA4());
      return () => cancelAnimationFrame(r2);
    });

    window.addEventListener('resize', fitReportToA4);
    return () => {
      cancelAnimationFrame(r1);
      window.removeEventListener('resize', fitReportToA4);
    };
  }, [
    showReportModal,
    viewMode,
    selectedShipment?.id,
    products.length, // use length as proxy for filtering changes generally or just use filteredProducts below
    fitReportToA4
  ]);

  // --- ADVANCED FILTER STATE ---
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [filters, setFilters] = useState({
    format: '',
    category: '',
    supplier: '',
    stockStatus: 'ALL'
  });

  // Scanner State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);

  // DDT State
  const [ddtInfo, setDdtInfo] = useState({
    supplier: '',
    documentNumber: '',
    date: new Date().toISOString().split('T')[0],
    purchaseRequestId: ''
  });
  const [activeSearch, setActiveSearch] = useState<{ rowId: string, field: 'code' | 'description' } | null>(null);
  const [rows, setRows] = useState<DdtRow[]>([createEmptyRow()]);
  const [ddtScanHighlights, setDdtScanHighlights] = useState<string[]>([]);
  const [ddtNotesExpanded, setDdtNotesExpanded] = useState(false);
  const [ddtDocuments, setDdtDocuments] = useState<VaultDocument[]>([]);
  const [activeDdtDocument, setActiveDdtDocument] = useState<VaultDocument | null>(null);
  const [showDdtDocumentPanel, setShowDdtDocumentPanel] = useState(false);
  const [ddtSuppliers, setDdtSuppliers] = useState<Supplier[]>([]);
  const [ddtStatusFilter, setDdtStatusFilter] = useState<DdtStatusFilter>('ALL');
  const [ddtSupplierFilter, setDdtSupplierFilter] = useState('');
  const [movementProduct, setMovementProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!showDdtModal) return;
    api.getSuppliers().then(setDdtSuppliers).catch(console.error);
  }, [showDdtModal]);

  const ddtSupplierId = useMemo(() => {
    const name = ddtInfo.supplier.trim().toLowerCase();
    if (!name) return undefined;
    return ddtSuppliers.find((s) => s.name.trim().toLowerCase() === name)?.id;
  }, [ddtInfo.supplier, ddtSuppliers]);

  useEffect(() => {
    if (!ddtDocuments.length) {
      setActiveDdtDocument(null);
      return;
    }
    if (!activeDdtDocument || !ddtDocuments.some((d) => docKey(d) === docKey(activeDdtDocument))) {
      setActiveDdtDocument(ddtDocuments[0]);
    }
  }, [ddtDocuments, activeDdtDocument]);

  const {
    deleteShipment: deleteShipmentMutation,
    cancelShipment: cancelShipmentMutation,
    confirmShipment,
    saveShipment,
  } = useInventoryMutations({
    setProducts,
    setShipments,
    setSelectedShipment,
    onRefreshData,
  });

  const inventoryKpis = useMemo(
    () => computeInventoryKpis(products, shipments),
    [products, shipments],
  );

  const shipmentSuppliers = useMemo(() => {
    const suppliers = new Set(shipments.map((s) => s.supplier).filter(Boolean));
    return Array.from(suppliers).sort();
  }, [shipments]);

  // --- DERIVED DATA FOR FILTERS ---
  const uniqueFormats = useMemo(() => {
    const formats = new Set(products.map(p => p.format).filter(Boolean));
    return Array.from(formats).sort();
  }, [products]);

  const uniqueSuppliers = useMemo(() => {
    const suppliers = new Set(products.map(p => p.supplier).filter(Boolean));
    return Array.from(suppliers).sort();
  }, [products]);

  // --- FILTERING LOGIC ---
  const filteredProducts = useMemo(
    () =>
      filterInventoryProducts(products, {
        searchTerm,
        filters,
        similarSizeSearch: preferences.inventorySimilarSizeSearch,
        knownSuppliers: uniqueSuppliers,
      }),
    [products, searchTerm, filters, preferences.inventorySimilarSizeSearch, uniqueSuppliers],
  );

  const searchAnalysis = useMemo(
    () => analyzeInventorySearch(searchTerm, uniqueSuppliers),
    [searchTerm, uniqueSuppliers],
  );

  // Toggle group expansion
  const toggleGroupExpanded = (baseCode: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(baseCode)) {
        next.delete(baseCode);
      } else {
        next.add(baseCode);
      }
      return next;
    });
  };

  // Data to display: either grouped or flat
  const displayData = useMemo(() => {
    if (!preferences.productGrouping) {
      // Return flat array for simple rendering
      return {
        type: 'flat' as const,
        items: filteredProducts
      };
    }

    // Return grouped data
    const groups = groupProductsByBaseCode(filteredProducts);
    return {
      type: 'grouped' as const,
      items: groups
    };
  }, [filteredProducts, preferences.productGrouping]);

  // Also trigger re-fit if filtered results change
  useLayoutEffect(() => {
    if (showReportModal) fitReportToA4();
  }, [filteredProducts, showReportModal, fitReportToA4]);


  // Click outside to close autocomplete/ddt autocomplete
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      setActiveSearch(null); // Existing logic for DDT
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function createEmptyRow(): DdtRow {
    return {
      id: Math.random().toString(36).substr(2, 9),
      code: '',
      description: '',
      format: '',
      category: defaultCategorySlug,
      unitType: categoryUsesSqm(defaultCategorySlug, materialCategories) ? 'SQM' : 'PIECES',
      boxes: 0,
      totalSqm: 0,
      pieces: 0,
      m2PerBox: 0,
      isLoadingAI: false,
      isExisting: false
    };
  }

  const closeDdtModal = () => {
    setShowDdtModal(false);
    setDdtEditId(null);
    setRows([createEmptyRow()]);
    setDdtScanHighlights([]);
    setDdtNotesExpanded(false);
    setDdtDocuments([]);
    setActiveDdtDocument(null);
    setShowDdtDocumentPanel(false);
    setDdtInfo({ supplier: '', documentNumber: '', date: new Date().toISOString().split('T')[0], purchaseRequestId: '' });
  };

  const openCreateDdtModal = () => {
    setDdtEditId(null);
    setRows([createEmptyRow()]);
    setDdtScanHighlights([]);
    setDdtNotesExpanded(false);
    setDdtDocuments([]);
    setActiveDdtDocument(null);
    setShowDdtDocumentPanel(false);
    setDdtInfo({ supplier: '', documentNumber: '', date: new Date().toISOString().split('T')[0], purchaseRequestId: '' });
    setShowDdtModal(true);
  };

  const openEditDdtModal = (shipment: Shipment) => {
    const enriched = enrichShipmentFromProducts(shipment, products, materialCategories);
    setDdtEditId(enriched.id);
    setDdtInfo({
      supplier: enriched.supplier,
      documentNumber: enriched.documentNumber,
      date: enriched.date?.split('T')[0] || new Date().toISOString().split('T')[0],
      purchaseRequestId: enriched.purchaseRequestId || '',
    });
    setRows(enriched.items.length > 0 ? enriched.items.map((item) => {
      const existing = products.find(p => p.code === item.productCode);
      const boxesNd = item.quantityBoxes === -1 || item.isND;
      const sqmNd = item.quantitySqm === -1 || item.isND;
      const cat = item.category || existing?.category || defaultCategorySlug;
      const unitType = item.unitType || resolveUnitType(cat, materialCategories, item);
      return {
        id: Math.random().toString(36).substr(2, 9),
        code: item.productCode,
        description: item.description,
        format: item.format || '',
        category: cat,
        unitType,
        boxes: boxesNd ? 'ND' as const : ((item.missingColli || (Number(item.quantitySqm) > 0 && (item.quantityBoxes == null || item.quantityBoxes === 0))) ? 0 : (item.quantityBoxes || 0)),
        totalSqm: sqmNd ? 'ND' as const : (item.quantitySqm || 0),
        pieces: item.quantityPieces === -1 ? 'ND' as const : ((item.quantityPieces ?? (unitType === 'PIECES' ? item.quantityBoxes : 0)) || 0),
        m2PerBox: normalizeM2PerBox(item.m2PerBox || existing?.m2PerBox),
        isLoadingAI: false,
        isExisting: !!existing,
      };
    }) : [createEmptyRow()]);
    const highlights = buildDdtHighlights(enriched.items, materialCategories);
    setDdtScanHighlights(highlights);
    setDdtNotesExpanded(highlights.length <= 2);
    setShowDdtModal(true);
  };

  const buildDdtItemsPayload = (validRows: DdtRow[]) =>
    validRows.map(row => {
      const usesSqm = row.unitType === 'SQM' || categoryUsesSqm(row.category, materialCategories);
      let finalM2PerBox = normalizeM2PerBox(row.m2PerBox);
      const boxesIsND = row.boxes === 'ND';
      const sqmIsND = row.totalSqm === 'ND';
      const piecesIsND = row.pieces === 'ND';
      const numBoxes = boxesIsND ? 1 : (Number(row.boxes) || 0);
      const numSqm = sqmIsND ? 1 : (Number(row.totalSqm) || 0);
      const numPieces = piecesIsND ? 1 : (Number(row.pieces) || 0);

      if (usesSqm && finalM2PerBox === 0 && numBoxes > 0 && numSqm > 0 && !boxesIsND && !sqmIsND) {
        finalM2PerBox = normalizeM2PerBox(numSqm / numBoxes);
      }
      if (!usesSqm) finalM2PerBox = 1;
      const missingColli = usesSqm && !boxesIsND && !sqmIsND && numSqm > 0 && numBoxes <= 0;
      return {
        productCode: row.code,
        description: row.description,
        format: row.format,
        category: row.category,
        unitType: usesSqm ? 'SQM' as const : 'PIECES' as const,
        quantityBoxes: usesSqm
          ? (boxesIsND ? null : missingColli ? null : numBoxes)
          : (numBoxes > 0 ? numBoxes : null),
        quantitySqm: usesSqm ? (sqmIsND ? null : numSqm) : null,
        quantityPieces: usesSqm ? null : (piecesIsND ? null : numPieces),
        isND: boxesIsND || sqmIsND || piecesIsND,
        missingColli: missingColli || undefined,
        m2PerBox: finalM2PerBox,
      };
    });

  const addRow = () => {
    setRows([...rows, createEmptyRow()]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    } else {
      setRows([createEmptyRow()]);
    }
  };

  // DELETE ACTIONS
  const handleDeleteProduct = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    const isSet = product.unitType === 'SET';
    const hasStock = !isSet && (product.boxesInStock > 0 || Number(product.totalSqm) > 0);
    const msg = isSet
      ? `Eliminare il set "${product.description}"? Gli articoli componenti restano in magazzino.`
      : hasStock
      ? `Il prodotto ${product.code} ha ancora stock (${product.boxesInStock} colli / ${Number(product.totalSqm).toFixed(2)} mq), probabilmente da un DDT precedente.\n\nEliminare comunque? Verranno rimossi stock, movimenti e collegamenti pallet.`
      : `Eliminare definitivamente ${product.code} dal magazzino? Verranno rimossi anche storico movimenti e collegamenti.`;
    if (!window.confirm(msg)) return;

    const deleteCall = isSet
      ? api.deleteProductSet(product.id)
      : api.deleteProduct(product.id, { force: hasStock });

    deleteCall
      .then((res) => {
        if (res.products?.length) setProducts(res.products);
        else setProducts((prev) => prev.filter((p) => p.id !== product.id));
      })
      .catch((err) => alert(err?.message || 'Errore eliminazione prodotto'));
  };

  const handleDeleteShipment = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    await deleteShipmentMutation(
      id,
      "Eliminare questo DDT provvisorio? L'operazione non modifica lo stock (non ancora confermato).",
    );
  };

  const updateRow = (id: string, field: keyof DdtRow, value: any) => {
    setRows(prev => prev.map(row => {
      if (row.id !== id) return row;

      const newRow = { ...row, [field]: value };

      // Smart Logic: Check if product exists when Code changes
      if (field === 'code') {
        const existingProduct = products.find(p => p.code.toLowerCase() === String(value).toLowerCase());
        if (existingProduct) {
          newRow.isExisting = true;
          newRow.description = newRow.description || existingProduct.description;
          newRow.format = newRow.format || existingProduct.format;
          newRow.category = existingProduct.category;
          newRow.unitType = categoryUsesSqm(existingProduct.category, materialCategories) ? 'SQM' : 'PIECES';
          newRow.m2PerBox = normalizeM2PerBox(existingProduct.m2PerBox);
          if (!ddtInfo.supplier && existingProduct.supplier) {
            setDdtInfo(prev => ({ ...prev, supplier: existingProduct.supplier! }));
          }
        } else {
          newRow.isExisting = false;
        }
      }

      if (field === 'category') {
        newRow.unitType = categoryUsesSqm(String(value), materialCategories) ? 'SQM' : 'PIECES';
      }

      // Auto-calculation / Validation Logic
      if (field === 'boxes') {
        const boxesVal = Number(value);
        const m2 = normalizeM2PerBox(newRow.m2PerBox);
        if (m2 > 0) {
          newRow.totalSqm = Number((boxesVal * m2).toFixed(2));
        }
      }
      else if (field === 'm2PerBox') {
        const m2Val = normalizeM2PerBox(value);
        newRow.m2PerBox = m2Val;
        const boxesVal = Number(newRow.boxes);
        if (boxesVal > 0) {
          newRow.totalSqm = Number((boxesVal * m2Val).toFixed(2));
        }
      }
      else if (field === 'totalSqm') {
        if (value !== 'ND') {
          const sqmVal = Number(value);
          const boxesVal = Number(newRow.boxes);
          if (boxesVal > 0 && sqmVal > 0) {
            newRow.m2PerBox = normalizeM2PerBox(sqmVal / boxesVal);
          }
        }
      }

      return newRow;
    }));
  };

  const selectProductSuggestion = (rowId: string, product: Product) => {
    setRows(prev => prev.map(row => {
      if (row.id !== rowId) return row;
      return {
        ...row,
        code: product.code,
        description: product.description,
        format: product.format,
        category: product.category,
        unitType: categoryUsesSqm(product.category, materialCategories) ? 'SQM' : 'PIECES',
        m2PerBox: normalizeM2PerBox(product.m2PerBox),
        isExisting: true
      };
    }));
    setActiveSearch(null);
  };

  const handleDescriptionBlur = async (rowId: string, description: string) => {
    if (!description) return;
    const row = rows.find(r => r.id === rowId);
    if (row && row.format) return;

    updateRow(rowId, 'isLoadingAI', true);
    const suggested = await suggestFormatFromDescription(description);
    updateRow(rowId, 'isLoadingAI', false);

    if (suggested) {
      updateRow(rowId, 'format', suggested);
    }
  };

  // --- SCANNER LOGIC ---
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    try {
      const base64 = await fileToBase64(file);
      const base64Data = base64.split(',')[1];

      const data = await parseDdtDocument(base64Data, file.type);

      if (data) {
        setDdtInfo(prev => ({
          ...prev,
          supplier: data.supplier || prev.supplier,
          documentNumber: data.documentNumber || prev.documentNumber,
          date: data.date || prev.date
        }));

        if (data.items && Array.isArray(data.items)) {
          const mapped = mapParsedDocumentToRows(data.items, products, materialCategories, defaultCategorySlug);
          const newRows = mapped.map((item) => ({
            id: Math.random().toString(36).substr(2, 9),
            code: item.code,
            description: item.description,
            format: item.format,
            category: item.category,
            unitType: item.unitType,
            boxes: item.boxes,
            totalSqm: item.totalSqm,
            pieces: item.pieces,
            m2PerBox: normalizeM2PerBox(item.m2PerBox),
            isLoadingAI: false,
            isExisting: products.some(p => p.code.toLowerCase() === item.code.toLowerCase()),
          }));

          if (newRows.length > 0) {
            setRows(prev => prev.length > 0 ? [...prev, ...newRows] : newRows);
            const highlights = [
              ...(data.highlights || []),
              ...buildDdtHighlights(
                newRows.map(r => ({
                  productCode: r.code,
                  description: r.description,
                  category: r.category,
                  unitType: r.unitType,
                  quantityPieces: typeof r.pieces === 'number' ? r.pieces : null,
                  quantityBoxes: typeof r.boxes === 'number' ? r.boxes : null,
                })),
                materialCategories,
              ),
            ].filter((h, i, arr) => h && arr.indexOf(h) === i);
            setDdtScanHighlights(highlights);
            setDdtNotesExpanded(highlights.length <= 2);
          }
        }
      } else {
        alert("Non sono riuscito a leggere il documento. Riprova con un'immagine più chiara.");
      }
    } catch (error) {
      console.error(error);
      alert("Errore durante la scansione.");
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const isRowValid = (r: DdtRow) => {
    if (!r.code?.trim()) return false;
    const usesSqm = r.unitType === 'SQM' || categoryUsesSqm(r.category, materialCategories);
    if (usesSqm) {
      if (r.totalSqm === 'ND') return true;
      return Number(r.totalSqm) > 0;
    }
    return r.pieces === 'ND' || Number(r.pieces) > 0 || r.boxes === 'ND' || Number(r.boxes) > 0;
  };

  const ddtRowsMissingColli = useMemo(
    () =>
      rows.filter((r) => {
        if (!r.code?.trim()) return false;
        const usesSqm = r.unitType === 'SQM' || categoryUsesSqm(r.category, materialCategories);
        if (!usesSqm || r.boxes === 'ND' || r.totalSqm === 'ND') return false;
        const sqm = Number(r.totalSqm) || 0;
        const boxes = Number(r.boxes) || 0;
        return sqm > 0 && boxes <= 0;
      }).length,
    [rows, materialCategories],
  );

  const handleSaveDDT = async () => {
    const validRows = rows.filter(isRowValid);
    if (validRows.length === 0) return;

    try {
      let items = buildDdtItemsPayload(validRows);
      items = enrichShipmentItemsFromProducts(items, products, materialCategories);
      await saveShipment(ddtEditId, {
        date: ddtInfo.date,
        documentNumber: ddtInfo.documentNumber,
        supplier: ddtInfo.supplier,
        purchaseRequestId: ddtInfo.purchaseRequestId || undefined,
        items,
      });
      if (!ddtEditId) setViewMode('DDT');
      closeDdtModal();
    } catch (err: any) {
      alert(err?.message || 'Errore salvataggio DDT');
    }
  };

  const filteredShipments = useMemo(
    () => filterShipments(shipments, searchTerm, ddtStatusFilter, ddtSupplierFilter),
    [shipments, searchTerm, ddtStatusFilter, ddtSupplierFilter],
  );

  const displayShipments = useMemo(
    () => filteredShipments.map((s) => enrichShipmentFromProducts(s, products, materialCategories)),
    [filteredShipments, products, materialCategories],
  );

  const displaySelectedShipment = useMemo(
    () =>
      selectedShipment
        ? enrichShipmentFromProducts(selectedShipment, products, materialCategories)
        : null,
    [selectedShipment, products, materialCategories],
  );

  const getDdtSuggestions = (row: DdtRow, field: 'code' | 'description') => {
    if (!activeSearch || activeSearch.rowId !== row.id || activeSearch.field !== field) return [];
    const val = field === 'code' ? row.code : row.description;
    if (!val) return [];

    return products.filter(p =>
      field === 'code'
        ? p.code.toLowerCase().includes(val.toLowerCase())
        : p.description.toLowerCase().includes(val.toLowerCase())
    ).slice(0, 5);
  };

  const ddtTotals = useMemo(() => {
    return rows.reduce((acc, row) => {
      const usesSqm = row.unitType === 'SQM' || categoryUsesSqm(row.category, materialCategories);
      if (usesSqm) {
        acc.boxes += Number(row.boxes) || 0;
        acc.sqm += Number(row.totalSqm) || 0;
      } else {
        acc.pieces += Number(row.pieces) || 0;
      }
      return acc;
    }, { boxes: 0, sqm: 0, pieces: 0 });
  }, [rows, materialCategories]);

  // RESET FILTERS
  const clearFilters = () => {
    setFilters({
      format: '',
      category: '',
      supplier: '',
      stockStatus: 'ALL'
    });
  };

  const activeFilterCount = Object.values(filters).filter(v => v !== '' && v !== 'ALL').length;

  const handleDownloadPDF = async () => {
    const paper = reportPaperRef.current;
    if (!paper) return;

    setIsGeneratingPdf(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      // Generate canvas with full content (NOT fitting to single page)
      const canvas = await html2canvas(paper, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true
      });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();

      const imgProps = pdf.getImageProperties(imgData);

      // Use full width to fit the content across the PDF width
      const w = pdfW;
      const h = (imgProps.height * pdfW) / imgProps.width;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, 0, w, h, undefined, 'FAST');

      // Calculate if we need multiple pages
      let heightLeft = h - pdfH;
      let position = pdfH;

      // Add additional pages if content is longer than one page
      while (heightLeft > 0) {
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -position, w, h, undefined, 'FAST');
        heightLeft -= pdfH;
        position += pdfH;
      }

      pdf.save(`Resoconto_${viewMode === 'DDT' && selectedShipment ? selectedShipment.documentNumber : 'Inventario'}.pdf`);
    } catch (error) {
      console.error("PDF Error", error);
      alert("Errore generazione PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="page-container space-y-4 page-enter">
      <InventoryHeader
        viewMode={stockOnly ? 'STOCK' : viewMode}
        onViewModeChange={(mode) => {
          if (stockOnly) return;
          setViewMode(mode);
          setSelectedShipment(null);
          setSearchTerm('');
        }}
        onOpenCategories={() => setShowCategoryManager(true)}
        onOpenReport={() => setShowReportModal(true)}
        onNewDdt={openCreateDdtModal}
        onCreateSet={stockOnly ? undefined : () => openSetModal()}
        stockOnly={stockOnly}
        showDocumentsTab={showInventoryDocuments}
        kpis={inventoryKpis}
      />

      {/* SEARCH & FILTERS */}
      {!selectedShipment && viewMode !== 'DOCUMENTS' && (
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex flex-col md:flex-row gap-3 items-center">
          {/* SEARCH INPUT */}
          <FormField icon={Search} className="search-field flex-1 w-full">
            <FieldInput
              hasIconLeft
              placeholder={viewMode === 'STOCK' ? 'Cerca codice, descrizione, formato, fornitore...' : 'Cerca DDT, fornitore, prodotto...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </FormField>

          {viewMode === 'STOCK' && (
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  inventorySimilarSizeSearch: !preferences.inventorySimilarSizeSearch,
                })
              }
              title={
                preferences.inventorySimilarSizeSearch
                  ? 'Ricerca grandezze simili attiva (±1 cm). Clicca per disattivare.'
                  : 'Attiva ricerca grandezze simili: 30x60 trova anche 31x61, 29x59, ecc. (±1 cm)'
              }
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                preferences.inventorySimilarSizeSearch
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <Ruler size={14} />
              Grandezze simili
              {preferences.inventorySimilarSizeSearch && (
                <span className="text-[10px] font-semibold uppercase tracking-wide text-blue-600">Attiva</span>
              )}
            </button>
          )}

          {/* FILTER TOGGLE & RESET */}
          {viewMode === 'STOCK' && (
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none focus:border-blue-50 cursor-pointer"
                value={filters.category}
                onChange={e => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">Tutte Categorie</option>
                {materialCategories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>{cat.label}</option>
                ))}
              </select>

              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none focus:border-blue-50 cursor-pointer"
                value={filters.supplier}
                onChange={e => setFilters({ ...filters, supplier: e.target.value })}
              >
                <option value="">Tutti i fornitori</option>
                {uniqueSuppliers.map((supplier) => (
                  <option key={supplier} value={supplier}>{supplier}</option>
                ))}
              </select>

              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none focus:border-blue-50 cursor-pointer"
                value={filters.format}
                onChange={e => setFilters({ ...filters, format: e.target.value })}
              >
                <option value="">Tutti Formati</option>
                {uniqueFormats.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>

              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none cursor-pointer"
                value={filters.stockStatus}
                onChange={e => setFilters({ ...filters, stockStatus: e.target.value })}
              >
                <option value="ALL">Tutto lo stock</option>
                <option value="IN_STOCK">In stock</option>
                <option value="OUT_OF_STOCK">Esaurito</option>
                <option value="LOW_STOCK">Stock basso</option>
                <option value="BELOW_MIN">Sotto scorta min.</option>
              </select>

              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Resetta filtri">
                  <X size={16} />
                </button>
              )}
            </div>
          )}

          {viewMode === 'DDT' && (
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none cursor-pointer"
                value={ddtStatusFilter}
                onChange={(e) => setDdtStatusFilter(e.target.value as DdtStatusFilter)}
              >
                <option value="ALL">Tutti gli stati</option>
                <option value="PROVISIONAL">Provvisori</option>
                <option value="CONFIRMED">Confermati</option>
                <option value="CANCELLED">Annullati</option>
              </select>
              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none cursor-pointer"
                value={ddtSupplierFilter}
                onChange={(e) => setDdtSupplierFilter(e.target.value)}
              >
                <option value="">Tutti i fornitori</option>
                {shipmentSuppliers.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
          </div>

          {viewMode === 'STOCK' && searchAnalysis.detectedSupplier && !filters.supplier && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>
                Fornitore rilevato:{' '}
                <strong className="text-slate-800">{searchAnalysis.detectedSupplier}</strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  setSearchTerm((current) =>
                    removeSupplierFromQuery(current, searchAnalysis.detectedSupplier!),
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                title="Rimuovi fornitore dalla ricerca"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW: STOCK (CLEAN TABLE) */}
      {viewMode === 'STOCK' && (
        <>
          {/* MOBILE CARD VIEW */}
          {displayData.type === 'grouped' && (displayData.items as { baseCode: string; displayCode: string; variants: Product[] }[]).length > 0 && (
            <div className="md:hidden space-y-2">
              {(displayData.items as { baseCode: string; displayCode: string; variants: Product[] }[]).map((group) => {
                const isExpanded = expandedGroups.has(group.baseCode);
                const totalBoxes = group.variants.reduce((sum, v) => sum + v.boxesInStock, 0);
                const totalSqm = group.variants.reduce((sum, v) => sum + (v.totalSqm || 0), 0);
                return (
                  <div key={group.baseCode} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleGroupExpanded(group.baseCode)}
                      className="w-full p-4 text-left flex items-center gap-3 min-h-[52px] active:bg-slate-50"
                    >
                      <ChevronDown size={18} className={`text-blue-600 shrink-0 transition-transform ${isExpanded ? '' : '-rotate-90'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-800 text-sm uppercase">{group.displayCode}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {group.variants.length} varianti · {totalBoxes} colli · {totalSqm.toFixed(2)} mq
                        </p>
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="border-t border-slate-100 divide-y divide-slate-50">
                        {group.variants.map((product) => (
                          <div key={product.id} className="p-3 pl-10">
                            <p className="font-mono font-bold text-sm text-slate-800">{product.code}</p>
                            <p className="text-xs text-slate-500 truncate">{product.description}</p>
                            <p className="text-xs font-bold text-slate-600 mt-1">{product.boxesInStock} colli · {(product.totalSqm || 0).toFixed(2)} mq</p>
                            <div className="flex gap-2 mt-2">
                              <button
                                type="button"
                                onClick={() => setAdjustingProduct(product)}
                                className="bg-purple-50 text-purple-600 px-3 py-2 rounded-lg text-xs font-bold min-h-[44px]"
                              >
                                Rettifica
                              </button>
                              <button
                                type="button"
                                onClick={() => openProductEditor(product)}
                                className="bg-blue-50 text-blue-600 px-3 py-2 rounded-lg text-xs font-bold min-h-[44px]"
                              >
                                Modifica
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {displayData.type === 'flat' && displayData.items.length > 0 && (
            <div className="md:hidden bg-white shadow-sm rounded-lg overflow-hidden border border-slate-200 p-2">
              <MobileCardList
                items={(displayData.items as Product[]).map((product) => {
                  const isSet = product.unitType === 'SET';
                  const displayStock = isSet ? getEffectiveProductStock(product, products) : product.boxesInStock;
                  const sqmDisplay = isSet
                    ? '—'
                    : typeof product.totalSqm === 'number' ? product.totalSqm.toFixed(2) : String(product.totalSqm || '0');
                  return {
                    id: product.id,
                    primary: isSet ? `${product.code} · SET` : product.code,
                    secondary: product.description.substring(0, 40),
                    tertiary: isSet
                      ? `${displayStock} set disponibili`
                      : `${product.boxesInStock} colli • ${sqmDisplay} mq`,
                    badgeColor: displayStock === 0 ? 'bg-red-100 text-red-700' : displayStock < 10 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700',
                    meta: {
                      'Categoria': product.category,
                      ...(isSet && formatSetComponentSummary(product)
                        ? { 'Componenti': formatSetComponentSummary(product) }
                        : { 'Formato': product.format || '-', 'mq Totali': sqmDisplay }),
                      'mq/Collo': isSet ? '—' : Number(product.m2PerBox) ? Number(product.m2PerBox).toFixed(4) : '0',
                      'Fornitore': product.supplier || '-'
                    },
                    actions: (
                      <div className="flex gap-2 flex-wrap">
                        {!isSet && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setAdjustingProduct(product); }}
                          className="bg-purple-50 text-purple-600 px-3 py-1.5 rounded-lg text-xs font-bold font-bold hover:bg-purple-100 flex items-center gap-1"
                        >
                          <SlidersHorizontal size={14} /> Rettifica
                        </button>
                        )}
                        {!isSet && (
                        <button
                          onClick={(e) => { e.stopPropagation(); openSetModal({ seedIds: [product.id] }); }}
                          className="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg text-xs font-bold font-bold hover:bg-indigo-100 flex items-center gap-1"
                        >
                          <Layers size={14} /> In set
                        </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openProductEditor(product);
                          }}
                          className="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold font-bold hover:bg-blue-100 flex items-center gap-1"
                        >
                          <Edit2 size={14} /> {isSet ? 'Set' : 'Modifica'}
                        </button>
                      </div>
                    )
                  };
                })}
              />
            </div>
          )}

          {/* DESKTOP TABLE VIEW */}
          <div className="hidden md:block">
          <DataTable variant="bordered">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-200 w-32">Codice</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-200">Descrizione</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-200 w-24">Formato</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-200 w-24">Cat.</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-200 w-32">Fornitore</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-slate-600 uppercase tracking-wider border-r border-slate-200 bg-blue-50/30 w-24">Colli</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-blue-600 uppercase tracking-wider border-r border-slate-200 bg-blue-50/30 w-24">mq Totali</th>
                  <th className="px-2 py-3 w-10 text-center"></th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {displayData.type === 'flat' && displayData.items.length > 0 && (
                  <>
                    {(displayData.items as Product[]).map((product, idx) => {
                      const isSet = product.unitType === 'SET';
                      const displayStock = isSet ? getEffectiveProductStock(product, products) : product.boxesInStock;
                      return (
                      <tr key={product.id} className={`hover:bg-blue-50/50 transition-colors group border-b border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                        <td className="px-4 py-3 border-r border-slate-100 font-mono font-bold text-slate-800 text-sm">
                          {product.code}
                          {isSet && (
                            <span className="ml-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">Set</span>
                          )}
                          {!isSet && product.boxesInStock < 10 && product.boxesInStock > 0 && (
                            <span className="ml-2 w-2 h-2 rounded-full bg-amber-500 inline-block" title="Pochi pezzi"></span>
                          )}
                        </td>
                        <td className="px-4 py-3 border-r border-slate-100 text-sm text-slate-700 font-medium">
                          <div>{product.description}</div>
                          {isSet && formatSetComponentSummary(product) && (
                            <div className="text-[11px] text-indigo-600 mt-0.5">{formatSetComponentSummary(product)}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 border-r border-slate-100 text-sm text-slate-600">
                          {product.format || '-'}
                        </td>
                        <td className="px-4 py-3 border-r border-slate-100">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${categoryUsesSqm(product.category, materialCategories) ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}>{getCategoryLabel(product.category, materialCategories)}</span>
                          <span className="ml-1 text-[9px] text-slate-400 font-bold">
                            {isSet ? 'set' : product.unitType === 'PIECE' ? 'pz' : 'mq'}
                          </span>
                        </td>
                        <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-500 truncate max-w-[120px]" title={product.supplier}>
                          {product.supplier || '-'}
                        </td>

                        <td className="px-4 py-3 border-r border-slate-100 text-right bg-blue-50/10">
                          <span className={`font-mono font-bold text-sm ${displayStock === 0 ? 'text-red-400' : 'text-slate-700'}`}>
                            {isSet ? displayStock : product.boxesInStock}
                          </span>
                        </td>

                        <td className="px-4 py-3 border-r border-slate-100 text-right bg-blue-50/10">
                          <span className={`font-mono font-bold text-sm ${isSet ? 'text-slate-400' : product.boxesInStock === 0 ? 'text-red-300' : 'text-slate-900'}`}>
                            {isSet ? '—' : typeof product.totalSqm === 'number' ? product.totalSqm.toFixed(2) : String(product.totalSqm || '0')}
                          </span>
                        </td>

                        <td className="px-2 py-3 text-center">
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!isSet && (
                            <button
                              onClick={() => setMovementProduct(product)}
                              className="text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Storico movimenti"
                            >
                              <History size={16} />
                            </button>
                            )}
                            {!isSet && (
                            <button
                              onClick={() => setAdjustingProduct(product)}
                              className="text-slate-400 hover:text-purple-600 transition-colors"
                              title="Rettifica inventario"
                            >
                              <SlidersHorizontal size={16} />
                            </button>
                            )}
                            <button
                              onClick={() => openProductEditor(product)}
                              className="text-slate-400 hover:text-blue-600 transition-colors"
                              title={isSet ? 'Modifica set' : 'Modifica prodotto'}
                            >
                              <Edit2 size={16} />
                            </button>
                            {!isSet && (
                            <button
                              onClick={() => openSetModal({ seedIds: [product.id] })}
                              className="text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Usa in nuovo set"
                            >
                              <Layers size={16} />
                            </button>
                            )}
                            <button
                              onClick={(e) => handleDeleteProduct(e, product)}
                              className="text-slate-300 hover:text-red-500 transition-colors"
                              title="Elimina prodotto"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </>
                )}

                {displayData.type === 'grouped' && (displayData.items as any[]).length > 0 && (
                  <>
                    {(displayData.items as any[]).map((group, groupIdx) => {
                      const isExpanded = expandedGroups.has(group.baseCode);
                      const totalBoxes = group.variants.reduce((sum: number, v: Product) => sum + v.boxesInStock, 0);
                      const totalSqm = group.variants.reduce((sum: number, v: Product) => sum + v.totalSqm, 0);

                      return (
                        <React.Fragment key={group.baseCode}>
                          {/* Group Header Row */}
                          <tr className="bg-blue-50/50 border-b-2 border-blue-100 hover:bg-blue-100/50 transition-colors cursor-pointer group"
                            onClick={() => toggleGroupExpanded(group.baseCode)}>
                            <td colSpan={8} className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <ChevronDown
                                  size={18}
                                  className={`text-blue-600 transition-transform flex-shrink-0 ${isExpanded ? '' : '-rotate-90'}`}
                                />
                                <div className="flex-1">
                                  <p className="font-bold text-slate-800 text-sm uppercase tracking-wider">
                                    {group.displayCode}
                                  </p>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {group.variants.length} variante{group.variants.length !== 1 ? 's' : ''} •
                                    {' '} <span className="font-mono font-bold">{totalBoxes}</span> colli •
                                    {' '} <span className="font-mono font-bold">{typeof totalSqm === 'number' ? totalSqm.toFixed(2) : String(totalSqm || '0')}</span> mq
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>

                          {/* Variants Rows */}
                          {isExpanded && group.variants.map((product: Product, variantIdx: number) => (
                            <tr key={product.id} className={`border-b border-slate-100 transition-colors hover:bg-blue-50/30 ${variantIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                              <td className="px-4 py-2 border-r border-slate-100 font-mono text-slate-700 text-xs pl-12">
                                {product.code}
                                {product.boxesInStock < 10 && product.boxesInStock > 0 && (
                                  <span className="ml-2 w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" title="Pochi pezzi"></span>
                                )}
                              </td>
                              <td className="px-4 py-2 border-r border-slate-100 text-xs text-slate-600 font-medium">
                                {product.description}
                              </td>
                              <td className="px-4 py-2 border-r border-slate-100 text-xs text-slate-500">
                                {product.format || '-'}
                              </td>
                              <td className="px-4 py-2 border-r border-slate-100">
                                <span className={`text-[9px] font-bold px-1 py-0.5 rounded border ${categoryUsesSqm(product.category, materialCategories) ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                                  }`}>{getCategoryLabel(product.category, materialCategories)}</span>
                              </td>
                              <td className="px-4 py-2 border-r border-slate-100 text-xs text-slate-400 truncate max-w-[100px]">
                                {product.supplier || '-'}
                              </td>

                              <td className="px-4 py-2 border-r border-slate-100 text-right bg-blue-50/5">
                                <span className={`font-mono font-bold text-xs ${product.boxesInStock === 0 ? 'text-red-400' : 'text-slate-700'}`}>
                                  {product.boxesInStock}
                                </span>
                              </td>

                              <td className="px-4 py-2 border-r border-slate-100 text-right bg-blue-50/5">
                                <span className={`font-mono font-bold text-xs ${product.boxesInStock === 0 ? 'text-red-300' : 'text-slate-800'}`}>
                                  {typeof product.totalSqm === 'number' ? product.totalSqm.toFixed(2) : String(product.totalSqm || '0')}
                                </span>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    onClick={() => setAdjustingProduct(product)}
                                    className="text-slate-300 hover:text-purple-600 transition-colors"
                                    title="Rettifica inventario"
                                  >
                                    <SlidersHorizontal size={14} />
                                  </button>
                                  <button
                                    onClick={() => openProductEditor(product)}
                                    className="text-slate-300 hover:text-blue-600 transition-colors"
                                    title="Modifica"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button
                                    onClick={(e) => handleDeleteProduct(e, product)}
                                    className="text-slate-300 hover:text-red-500 transition-colors"
                                    title="Elimina"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    })}
                  </>
                )}

                {displayData.items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                      Nessun prodotto trovato.
                    </td>
                  </tr>
                )}
              </tbody>
            </DataTable>
            </div>
          </>
        )}

      {viewMode === 'DDT' && !selectedShipment && (
        <DdtList
          shipments={displayShipments}
          categories={materialCategories}
          onSelect={setSelectedShipment}
          onDelete={handleDeleteShipment}
        />
      )}

      {viewMode === 'DDT' && displaySelectedShipment && (
        <DdtDetail
          shipment={displaySelectedShipment}
          viewMode={ddtViewMode}
          onViewModeChange={setDdtViewMode}
          onBack={() => setSelectedShipment(null)}
          onEdit={() => openEditDdtModal(selectedShipment)}
          onDelete={() => {
            deleteShipmentMutation(
              selectedShipment.id,
              "Eliminare questo DDT provvisorio? Lo stock non verrà modificato.",
            );
          }}
          onCancel={async () => {
            const summary = buildStornoSummary(selectedShipment.items, materialCategories);
            const ok = await cancelShipmentMutation(
              selectedShipment.id,
              `Annullare il DDT ${selectedShipment.documentNumber}? Lo stock verrà decrementato di: ${summary}.`,
            );
            if (ok) alert('DDT annullato. Lo stock è stato stornato.');
          }}
          onConfirm={async () => {
            const ok = await confirmShipment(selectedShipment.id);
            if (!ok) return;
            setViewMode('STOCK');
            setSearchTerm('');
            setSelectedShipment(null);
            try {
              const [freshProducts, freshShipments] = await Promise.all([
                api.getProducts(),
                api.getShipments(),
              ]);
              setProducts(freshProducts);
              setShipments(freshShipments);
            } catch {
              /* applyShipmentMutationResult already refreshed products */
            }
            alert('DDT confermato. Stock aggiornato in magazzino.');
          }}
          categories={materialCategories}
          purchaseRequests={purchaseRequests}
          onPurchaseRequestStatusChange={async (prId, status) => {
            try {
              await fetch(apiUrl(`/api/purchase-requests/${prId}`), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
              });
              setPurchaseRequests((prev) =>
                prev.map((p) => (p.id === prId ? { ...p, status } : p)),
              );
            } catch (err) {
              console.error(err);
            }
          }}
        />
      )}

      {showInventoryDocuments && viewMode === 'DOCUMENTS' && (
        <DocumentCloudPanel
          onShipmentLinked={async (result) => {
            if (result?.products?.length) {
              setProducts(result.products);
            } else {
              try {
                setProducts(await api.getProducts());
              } catch {
                /* keep current */
              }
            }
            try {
              const freshShipments = await api.getShipments();
              setShipments(freshShipments);
              if (result?.linkedShipmentId) {
                const sh =
                  freshShipments.find((s) => s.id === result.linkedShipmentId) ??
                  result.shipment ??
                  null;
                if (sh) setSelectedShipment(sh);
              }
            } catch {
              /* keep current */
            }
          }}
          onNavigateToDdt={async (shipmentId) => {
            setViewMode('DDT');
            setSearchTerm('');
            setDdtStatusFilter('ALL');
            let sh = shipments.find((s) => s.id === shipmentId);
            if (!sh) {
              try {
                const fresh = await api.getShipments();
                setShipments(fresh);
                sh = fresh.find((s) => s.id === shipmentId);
              } catch {
                /* keep current */
              }
            }
            if (sh) setSelectedShipment(sh);
          }}
          onNavigateToInvoice={() => {
            onNavigateTab?.('supplierinvoices');
          }}
          onOpenOrgSettings={() => {
            onNavigateTab?.('settings');
          }}
        />
      )}

      <StockMovementDrawer
        product={movementProduct}
        onClose={() => setMovementProduct(null)}
      />

      {/* DDT MODAL - CLEANER SLOTS */}
      {showDdtModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-[98vw] h-[95vh] flex flex-col overflow-hidden ring-1 ring-slate-900/5">

            {/* Modal Header — solo barra titolo (fissa) */}
            <div className="shrink-0 bg-white px-6 py-3 border-b border-slate-200 flex justify-between items-center z-20 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-blue-100 p-2 rounded-lg text-blue-600 shrink-0">
                  <Truck size={22} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-slate-800">{ddtEditId ? 'Modifica DDT' : 'Nuovo Carico Merce'}</h3>
                  {!showDdtDocumentPanel && (
                    <p className="text-xs text-slate-500">
                      {ddtEditId
                        ? 'Aggiorna righe e dati del documento provvisorio.'
                        : 'Compila manualmente o apri &quot;Cerca documento&quot; per avere il DDT sotto mano mentre incolli le righe.'}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDdtDocumentPanel((v) => !v)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${
                    showDdtDocumentPanel
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <FileSearch size={16} />
                  {showDdtDocumentPanel ? 'Nascondi documento' : 'Cerca documento'}
                </button>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isScanning}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg shadow-md flex items-center gap-2 text-sm font-bold transition-all disabled:opacity-50"
                >
                  {isScanning ? <Loader2 className="animate-spin" size={16} /> : <ScanLine size={16} />} Scan DDT (AI)
                </button>
                <button onClick={closeDdtModal} className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors">
                  <X size={22} />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {showDdtDocumentPanel && (
                <div className="shrink-0 h-[min(42vh,380px)] overflow-hidden border-b border-slate-200 bg-white isolate">
                  <InvoiceVaultDocumentPanel
                    key={`${ddtEditId || 'new'}-${ddtSupplierId || 'none'}-${showDdtDocumentPanel ? 'open' : 'closed'}`}
                    selectedDocuments={ddtDocuments}
                    activeDoc={activeDdtDocument}
                    onSelectedDocumentsChange={setDdtDocuments}
                    onActiveDocChange={setActiveDdtDocument}
                    supplierId={ddtSupplierId}
                  />
                </div>
              )}

            {/* Area scrollabile: campi, note e tabella righe */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-white relative">
              <div className="px-6 pt-4 pb-2">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fornitore</label>
                    <input
                      type="text"
                      className="bg-transparent border-b border-slate-300 py-1 text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none placeholder-slate-300"
                      placeholder="Nome Fornitore"
                      value={ddtInfo.supplier}
                      onChange={e => setDdtInfo({ ...ddtInfo, supplier: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">N. Documento</label>
                    <input
                      type="text"
                      className="bg-transparent border-b border-slate-300 py-1 text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none placeholder-slate-300"
                      placeholder="Rif. Bolla"
                      value={ddtInfo.documentNumber}
                      onChange={e => setDdtInfo({ ...ddtInfo, documentNumber: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data Ricezione</label>
                    <input
                      type="date"
                      className="bg-transparent border-b border-slate-300 py-1 text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
                      value={ddtInfo.date}
                      onChange={e => setDdtInfo({ ...ddtInfo, date: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ordine Acquisto (Opz.)</label>
                    <select
                      className="bg-transparent border-b border-slate-300 py-1 flex-1 text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
                      value={ddtInfo.purchaseRequestId}
                      onChange={e => {
                          const prId = e.target.value;
                          setDdtInfo({ ...ddtInfo, purchaseRequestId: prId });
                          if (prId) {
                              const linkedPr = purchaseRequests.find(pr => pr.id === prId);
                              if (linkedPr && linkedPr.items && window.confirm('Vuoi importare le righe da questo Ordine di Acquisto?')) {
                                  const newRows = linkedPr.items.map((it: any) => {
                                      const p = products.find(prod => prod.code === it.catalogProduct?.supplierCode);
                                      const isMq = it.unit === 'mq';
                                      return {
                                          id: Math.random().toString(36).substr(2, 9),
                                          code: it.catalogProduct?.supplierCode || '',
                                          description: it.catalogProduct?.name || '',
                                          format: p?.format || '',
                                          category: p?.category || defaultCategorySlug,
                                          boxes: isMq ? 'ND' : it.quantity,
                                          totalSqm: isMq ? it.quantity : 'ND',
                                          m2PerBox: p?.m2PerBox || 0,
                                          isExisting: !!p
                                      };
                                  });
                                  if (newRows.length > 0) setRows(newRows);
                              }
                          }
                      }}
                    >
                      <option value="">Nessuno</option>
                      {purchaseRequests.filter(pr => ['SENT', 'RECEIVED', 'ORDER_CONFIRMED', 'DRAFT'].includes(pr.status)).map(pr => (
                        <option key={pr.id} value={pr.id}>{pr.internalId} ({pr.supplier?.name || 'Sconosciuto'})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {ddtScanHighlights.length > 0 && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setDdtNotesExpanded((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-amber-100/60 transition-colors"
                    >
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        Note dal documento ({ddtScanHighlights.length})
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-amber-700 shrink-0 transition-transform ${ddtNotesExpanded ? '' : '-rotate-90'}`}
                      />
                    </button>
                    {ddtNotesExpanded && (
                      <ul className="px-4 pb-3 text-sm text-amber-900 space-y-1 max-h-36 overflow-y-auto border-t border-amber-200/80">
                        {ddtScanHighlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2 py-0.5">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

            {/* Spreadsheet Grid - CLEANER SLOTS */}
              {isScanning && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
                  <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
                  <h3 className="text-xl font-bold text-indigo-900">Analisi Documento...</h3>
                </div>
              )}
              <div className="md:hidden p-3 space-y-3">
                {rows.map((row, index) => (
                  <div key={row.id} className="border border-slate-200 rounded-xl p-3 space-y-2 bg-slate-50">
                    <input
                      type="text"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono font-bold min-h-[44px]"
                      placeholder="Codice"
                      value={row.code}
                      onChange={e => { updateRow(row.id, 'code', e.target.value); setActiveSearch({ rowId: row.id, field: 'code' }); }}
                    />
                    {activeSearch?.rowId === row.id && activeSearch?.field === 'code' && getDdtSuggestions(row, 'code').length > 0 && (
                      <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-50 max-h-40 overflow-y-auto">
                        {getDdtSuggestions(row, 'code').map(p => (
                          <button
                            key={p.id}
                            type="button"
                            className="w-full text-left px-3 py-2.5 min-h-[44px]"
                            onClick={() => selectProductSuggestion(row.id, p)}
                          >
                            <span className="font-bold text-sm">{p.code}</span>
                            <span className="block text-xs text-slate-500 truncate">{p.description}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <input
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm min-h-[44px]"
                      placeholder="Descrizione"
                      value={row.description}
                      onChange={e => updateRow(row.id, 'description', e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        className="w-full border border-blue-200 rounded-lg px-3 py-2.5 text-sm font-bold text-blue-700 min-h-[44px]"
                        placeholder="Colli"
                        value={row.boxes === 0 && row.code ? '' : (typeof row.boxes === 'string' ? row.boxes : row.boxes || '')}
                        onChange={e => {
                          const val = e.target.value.toUpperCase();
                          if (val === 'ND') updateRow(row.id, 'boxes', 'ND' as any);
                          else updateRow(row.id, 'boxes', parseInt(val) || 0);
                        }}
                      />
                      <DdtMeasureInput
                        allowND
                        fractionDigits={2}
                        className="w-full border border-blue-200 rounded-lg px-3 py-2.5 text-sm font-bold text-blue-700 min-h-[44px]"
                        placeholder="Mq tot"
                        value={typeof row.totalSqm === 'string' ? row.totalSqm : (row.totalSqm || 0)}
                        onChange={(val) => updateRow(row.id, 'totalSqm', val)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setRows(rows.filter((_, i) => i !== index))}
                      className="text-xs font-bold text-red-600 min-h-[44px]"
                    >
                      Rimuovi riga
                    </button>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
              <DataTable flat variant="bordered" stickyHeader>
                <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-2 py-2 w-8 border-b border-r border-slate-200"></th>
                    <th className="px-2 py-2 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-48">Codice</th>
                    <th className="px-2 py-2 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 min-w-[300px]">Descrizione</th>
                    <th className="px-2 py-2 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-24">Formato</th>
                    <th className="px-2 py-2 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-24">Cat.</th>
                    <th className="px-2 py-2 text-center text-xs font-bold text-blue-600 uppercase border-b border-r border-slate-200 bg-blue-50/50 w-24">Colli/Pz</th>
                    <th className="px-2 py-2 text-center text-xs font-bold text-blue-600 uppercase border-b border-r border-slate-200 bg-blue-50/50 w-24">Mq Tot</th>
                    <th className="px-2 py-2 text-center text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-24">Mq/Collo</th>
                    <th className="px-2 py-2 text-center text-xs font-bold text-slate-500 uppercase border-b border-slate-200 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const codeSuggestions = getDdtSuggestions(row, 'code');
                    const usesSqm = row.unitType === 'SQM' || categoryUsesSqm(row.category, materialCategories);
                    const isComplete = row.code && (
                      usesSqm
                        ? (row.boxes === 'ND' || Number(row.boxes) > 0)
                        : (row.pieces === 'ND' || Number(row.pieces) > 0)
                    );

                    return (
                      <tr key={row.id} className={`group border-b border-slate-100 ${isComplete ? 'bg-white' : 'bg-slate-50/20'}`}>

                        <td className="border-r border-slate-100 p-2 text-center align-middle">
                          {row.isExisting ? (
                            <div className="w-2 h-2 rounded-full bg-blue-500 mx-auto" title="Update Stock"></div>
                          ) : row.code ? (
                            <div className="w-2 h-2 rounded-full bg-green-500 mx-auto" title="New Item"></div>
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-auto"></div>
                          )}
                        </td>

                        {/* CODE SLOT */}
                        <td className="border-r border-slate-100 p-0 relative h-10">
                          <input
                            type="text"
                            className="w-full h-full px-2 bg-transparent font-mono font-medium text-slate-700 focus:bg-blue-50/30 focus:outline-none focus:ring-0 placeholder-slate-300 text-sm"
                            placeholder="Codice"
                            value={row.code}
                            autoFocus={index === rows.length - 1}
                            onClick={(e) => { e.stopPropagation(); setActiveSearch({ rowId: row.id, field: 'code' }); }}
                            onChange={e => { updateRow(row.id, 'code', e.target.value); setActiveSearch({ rowId: row.id, field: 'code' }); }}
                          />
                          {activeSearch?.rowId === row.id && activeSearch?.field === 'code' && codeSuggestions.length > 0 && (
                            <ul className="absolute z-50 left-0 top-full mt-1 w-72 bg-white border border-slate-200 rounded-lg shadow-xl py-1">
                              {codeSuggestions.map(p => (
                                <li
                                  key={p.id}
                                  className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-slate-50 last:border-0 flex flex-col gap-0.5"
                                  onMouseDown={(e) => { e.preventDefault(); selectProductSuggestion(row.id, p); }}
                                >
                                  <span className="font-bold text-slate-800 text-sm">{p.code}</span>
                                  <span className="text-xs text-slate-500 truncate">{p.description}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>

                        {/* DESCRIPTION SLOT */}
                        <td className="border-r border-slate-100 p-0 h-10">
                          <input
                            className="w-full h-full px-2 bg-transparent text-slate-700 focus:bg-blue-50/30 focus:outline-none focus:ring-0 placeholder-slate-300 text-sm"
                            placeholder="Descrizione..."
                            value={row.description}
                            onChange={e => updateRow(row.id, 'description', e.target.value)}
                            onBlur={() => setTimeout(() => handleDescriptionBlur(row.id, row.description), 200)}
                          />
                        </td>

                        {/* FORMAT SLOT */}
                        <td className="border-r border-slate-100 p-0 h-10">
                          <input
                            className="w-full h-full px-2 bg-transparent text-slate-600 focus:bg-blue-50/30 focus:outline-none focus:ring-0 placeholder-slate-300 text-sm"
                            placeholder="60x60"
                            value={row.format}
                            onChange={e => updateRow(row.id, 'format', e.target.value)}
                          />
                        </td>

                        {/* CATEGORY SLOT */}
                        <td className="border-r border-slate-100 p-0 h-10">
                          <MaterialCategorySelect
                            categories={materialCategories}
                            value={row.category}
                            onChange={(slug) => updateRow(row.id, 'category', slug)}
                            compact
                            className="w-full h-full px-1 bg-transparent text-slate-600 focus:bg-blue-50/30 focus:outline-none focus:ring-0 text-sm appearance-none cursor-pointer"
                          />
                        </td>

                        {/* QTY SLOT (Colli o Pezzi) */}
                        <td className="border-r border-slate-100 p-0 h-10 bg-blue-50/10">
                          {usesSqm ? (
                            <input
                              type="text"
                              className="w-full h-full px-2 bg-transparent text-blue-700 font-bold text-right focus:bg-blue-100/50 focus:outline-none focus:ring-0 placeholder-blue-200 text-sm"
                              value={row.boxes === 0 && row.code ? '' : (typeof row.boxes === 'string' ? row.boxes : row.boxes || '')}
                              placeholder="Colli"
                              onChange={e => {
                                const val = e.target.value.toUpperCase();
                                if (val === 'ND') updateRow(row.id, 'boxes', 'ND' as any);
                                else updateRow(row.id, 'boxes', parseInt(val) || 0);
                              }}
                            />
                          ) : (
                            <input
                              type="text"
                              className="w-full h-full px-2 bg-transparent text-violet-700 font-bold text-right focus:bg-violet-100/50 focus:outline-none focus:ring-0 placeholder-violet-200 text-sm"
                              value={row.pieces === 0 && row.code ? '' : (typeof row.pieces === 'string' ? row.pieces : row.pieces || '')}
                              placeholder="Pezzi"
                              onChange={e => {
                                const val = e.target.value.toUpperCase();
                                if (val === 'ND') updateRow(row.id, 'pieces', 'ND' as any);
                                else updateRow(row.id, 'pieces', parseInt(val) || 0);
                              }}
                            />
                          )}
                        </td>

                        {/* SQM SLOT (solo piastrelle) */}
                        <td className="border-r border-slate-100 p-0 h-10 bg-blue-50/10">
                          {usesSqm ? (
                            <DdtMeasureInput
                              allowND
                              fractionDigits={2}
                              className="w-full h-full px-2 bg-transparent text-blue-700 font-bold text-right focus:bg-blue-100/50 focus:outline-none focus:ring-0 placeholder-blue-200 text-sm"
                              placeholder="Mq"
                              value={typeof row.totalSqm === 'string' ? row.totalSqm : (row.totalSqm || 0)}
                              onChange={(val) => updateRow(row.id, 'totalSqm', val)}
                            />
                          ) : (
                            <span className="block w-full h-full px-2 text-slate-300 text-sm text-right leading-10">—</span>
                          )}
                        </td>

                        {/* M2/BOX SLOT */}
                        <td className="border-r border-slate-100 p-0 h-10">
                          {usesSqm ? (
                            <DdtMeasureInput
                              fractionDigits={4}
                              readOnly={row.isExisting}
                              className="w-full h-full px-2 bg-transparent text-slate-400 text-center focus:bg-blue-50/30 focus:outline-none focus:ring-0 placeholder-slate-200 text-sm"
                              placeholder="Auto"
                              value={row.m2PerBox || 0}
                              onChange={(val) => updateRow(row.id, 'm2PerBox', typeof val === 'number' ? val : 0)}
                            />
                          ) : (
                            <span className="block w-full h-full px-2 text-violet-400 text-xs text-center leading-10">pz</span>
                          )}
                        </td>

                        <td className="p-0 text-center h-10">
                          <button onClick={() => removeRow(row.id)} className="w-full h-full flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
              </div>

              <button
                type="button"
                onClick={addRow}
                className="w-full py-3 border-t border-dashed border-slate-300 text-slate-500 hover:text-blue-600 hover:bg-slate-50 font-medium text-sm flex items-center justify-center gap-2 transition-colors min-h-[48px]"
              >
                <Plus size={16} /> Aggiungi Riga
              </button>
            </div>
            </div>

            {/* Modal Footer */}
            <div className="shrink-0 bg-white border-t border-slate-200 z-20">
              <div className="flex divide-x divide-slate-100 border-b border-slate-100">
                <div className="flex-1 px-6 py-3 flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Righe</span>
                  <span className="text-xl font-bold text-slate-700">{rows.length}</span>
                </div>
                {ddtTotals.pieces > 0 ? (
                  <div className="flex-1 px-6 py-3 flex flex-col bg-violet-50/40">
                    <span className="text-[10px] font-bold text-violet-500 uppercase tracking-wider">Totale Pezzi</span>
                    <span className="text-xl font-bold text-violet-700">{ddtTotals.pieces}</span>
                  </div>
                ) : (
                  <div className="flex-1 px-6 py-3 flex flex-col bg-blue-50/30">
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Totale Colli</span>
                    <span className="text-xl font-bold text-blue-700">{ddtTotals.boxes}</span>
                  </div>
                )}
                <div className="flex-1 px-6 py-3 flex flex-col bg-blue-50/30">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Totale Mq</span>
                  <span className="text-xl font-bold text-blue-700">{typeof ddtTotals.sqm === 'number' ? ddtTotals.sqm.toFixed(2) : String(ddtTotals.sqm || '0')}</span>
                </div>
              </div>

              <div className="px-6 py-4 flex justify-between items-center bg-slate-50">
                <div className="flex flex-col gap-1 text-sm max-w-lg">
                  {rows.some((r) => !isRowValid(r)) && (
                    <div className="flex items-center gap-2 text-amber-700">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>Ogni riga richiede codice e mq (o pezzi).</span>
                    </div>
                  )}
                  {ddtRowsMissingColli > 0 && (
                    <div className="flex items-center gap-2 text-amber-700">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>
                        {ddtRowsMissingColli} righe senza colli — puoi salvare. I colli si calcoleranno automaticamente quando mq/collo è disponibile (scheda prodotto o ordine).
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={closeDdtModal}
                    className="px-6 py-2.5 rounded-lg border border-slate-300 text-slate-600 font-bold hover:bg-white transition-colors"
                  >
                    Annulla
                  </button>
                  <button
                    onClick={handleSaveDDT}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold shadow-md flex items-center gap-2 active:scale-95 transition-all"
                  >
                    <Save size={18} />
                    {ddtEditId ? 'SALVA MODIFICHE' : 'CONFERMA CARICO'}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* REPORT PRINT MODAL - UNCHANGED LOGIC */}
      {showReportModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-slate-800 text-white p-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  Anteprima di Stampa
                </h3>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPdf}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-bold text-sm shadow transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingPdf ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />} Scarica PDF
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded font-bold text-sm transition-colors"
                >
                  Chiudi
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100 p-8 flex justify-center items-start">
              <div
                ref={reportPaperRef}
                className="bg-white text-black shadow-xl box-border relative print:shadow-none print:m-0"
                style={{ width: '210mm', height: '297mm', overflow: 'hidden' }}
              >
                <div
                  ref={reportContentRef}
                  className="flex flex-col h-full"
                  style={{
                    padding: '10mm 15mm',
                    transform: `scale(${reportScale})`,
                    transformOrigin: 'top center',
                    width: '100%',
                    boxSizing: 'border-box'
                  }}
                >
                  <div className="flex justify-between items-end mb-4 border-b-2 border-slate-900 pb-2">
                    <div>
                      <h1 className="text-2xl font-black uppercase tracking-tight">
                        {viewMode === 'DDT' && selectedShipment ? `CARICO MERCE - DDT ${selectedShipment.documentNumber}` : "INVENTARIO"}
                      </h1>
                      <p className="text-sm font-bold uppercase text-slate-500">
                        {viewMode === 'DDT' && selectedShipment
                          ? `Fornitore: ${selectedShipment.supplier}`
                          : (filters.format ? filters.format : (filters.category ? filters.category : 'GENERALE'))
                        }
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold uppercase text-xs text-slate-400">
                        {viewMode === 'DDT' && selectedShipment ? 'Data Ricezione' : 'Data Stampa'}
                      </p>
                      <p className="text-lg font-bold">
                        {viewMode === 'DDT' && selectedShipment ? selectedShipment.date : new Date().toLocaleDateString('it-IT')}
                      </p>
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-slate-900 text-xs mb-3 text-black table-fixed">
                    <thead>
                      <tr className="bg-slate-100 print:bg-slate-100">
                        <th className="border border-slate-900 px-3 py-2 text-left text-black font-bold w-[18%]">Codice</th>
                        <th className="border border-slate-900 px-3 py-2 text-left text-black font-bold w-[45%]">Descrizione</th>
                        <th className="border border-slate-900 px-3 py-2 text-center text-black font-bold w-[17%]">Formato</th>
                        <th className="border border-slate-900 px-3 py-2 text-right text-black font-bold w-[8%]">Colli</th>
                        <th className="border border-slate-900 px-3 py-2 text-right text-black font-bold w-[12%]">m²</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const itemsToRender = viewMode === 'DDT' && selectedShipment
                          ? aggregateShipmentItems(parseShipmentItems(selectedShipment.items)).map((item, id) => ({
                            id: id,
                            code: item.productCode,
                            description: item.description,
                            format: item.format,
                            boxes: item.quantityBoxes,
                            sqm: item.quantitySqm
                          }))
                          : filteredProducts.map(p => ({
                            id: p.id,
                            code: p.code,
                            description: p.description,
                            format: p.format,
                            boxes: p.boxesInStock,
                            sqm: p.totalSqm
                          }));

                        return itemsToRender.map((p, idx) => (
                          <tr key={p.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50 print:bg-white'}>
                            <td className="border border-slate-900 px-3 py-2 font-medium text-black align-top">{p.code}</td>
                            <td className="border border-slate-900 px-3 py-2 text-black whitespace-normal break-words align-top">{p.description}</td>
                            <td className="border border-slate-900 px-3 py-2 text-center text-black align-top">{p.format}</td>
                            <td className="border border-slate-900 px-3 py-2 text-right text-black align-top">{p.boxes === -1 ? 'ND' : p.boxes}</td>
                            <td className="border border-slate-900 px-3 py-2 text-right text-black font-bold align-top">{p.sqm === -1 ? 'ND' : toInventoryNumber(p.sqm).toFixed(2).replace('.', ',')}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>

                  <div className="mb-3">
                    <div className="text-right border-t-2 border-slate-900 pt-2">
                      <p className="font-bold text-lg uppercase">TOTALE M² {viewMode === 'DDT' && selectedShipment ? 'CARICO' : 'INVENTARIO'}:</p>
                      <p className="text-2xl font-black">
                        {(viewMode === 'DDT' && selectedShipment
                          ? toInventoryNumber(selectedShipment.totalSqm)
                          : filteredProducts.reduce((acc, p) => acc + toInventoryNumber(p.totalSqm), 0)
                        ).toFixed(2).replace('.', ',')} m²
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MODIFICA INVENTARIO CON CODICE E DESCRIZIONE */}
      {editingProduct && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md mx-2 md:mx-auto w-[calc(100%-16px)] md:w-full overflow-hidden ring-1 ring-slate-900/5">
            <div className="p-4">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Modifica Prodotto</h3>
                <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-3 max-h-[60vh] overflow-y-auto px-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Codice Prodotto</label>
                    <input
                      type="text"
                      value={editFormData.code || editingProduct.code}
                      onChange={e => setEditFormData({ ...editFormData, code: e.target.value })}
                      placeholder="Codice Prodotto"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 font-mono outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Formato</label>
                    <input
                      type="text"
                      value={editFormData.format !== undefined ? editFormData.format : editingProduct.format || ''}
                      onChange={e => setEditFormData({ ...editFormData, format: e.target.value })}
                      placeholder="Es. 60x60"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Descrizione</label>
                  <textarea
                    value={editFormData.description !== undefined ? editFormData.description : editingProduct.description}
                    onChange={e => setEditFormData({ ...editFormData, description: e.target.value })}
                    placeholder="Descrizione del prodotto"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none h-16"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Fornitore</label>
                    <input
                      type="text"
                      value={editFormData.supplier !== undefined ? editFormData.supplier : editingProduct.supplier || ''}
                      onChange={e => setEditFormData({ ...editFormData, supplier: e.target.value })}
                      placeholder="Es. Fornitori, ND..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Categoria</label>
                    <MaterialCategorySelect
                      categories={materialCategories}
                      value={editFormData.category !== undefined ? editFormData.category : editingProduct.category || defaultCategorySlug}
                      onChange={(slug) => setEditFormData({ ...editFormData, category: slug })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Mq per Collo</label>
                    <input
                      type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                      step="0.01"
                      value={editFormData.m2PerBox}
                      onChange={e => setEditFormData({ ...editFormData, m2PerBox: parseFloat(e.target.value) || 1 })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 font-mono outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Prezzo di Acquisto (€)</label>
                    <input
                      type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                      step="0.01"
                      value={editFormData.priceNet !== undefined ? editFormData.priceNet : editingProduct.priceNet || 0}
                      onChange={e => setEditFormData({ ...editFormData, priceNet: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 font-mono outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">URL Foto Prodotto</label>
                  <input
                    type="text"
                    value={editFormData.imageUrl !== undefined ? editFormData.imageUrl : editingProduct.imageUrl || ''}
                    onChange={e => setEditFormData({ ...editFormData, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                </div>

                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 flex flex-col gap-1 text-sm mt-4">
                  <p className="text-blue-800">
                    <strong>Colli Disponibili:</strong> {editingProduct?.boxesInStock}
                  </p>
                  <p className="text-blue-800">
                    <strong>Totale Mq Ricalcolato:</strong> {((editingProduct?.boxesInStock || 0) * Number(editFormData.m2PerBox || 0)).toFixed(2)} m²
                  </p>
                  <p className="text-xs text-blue-600 mt-2">Per modificare la quantità in stock, usa il pulsante <SlidersHorizontal size={12} className="inline mx-1" /><strong>Rettifica</strong> dalla tabella.</p>
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-lg transition-colors"
                >
                  Annulla
                </button>
                <button
                  onClick={async () => {
                    try {
                      const newCode = (editFormData.code || editingProduct.code).trim();
                      const newDescription = (editFormData.description !== undefined ? editFormData.description : editingProduct.description).trim();

                      // Validate code is not empty
                      if (!newCode) {
                        alert('Il codice prodotto non può essere vuoto');
                        return;
                      }

                      // Check for duplicate code (excluding current product)
                      const hasDuplicateCode = products.some(p =>
                        p.id !== editingProduct.id &&
                        p.code.toLowerCase() === newCode.toLowerCase()
                      );

                      if (hasDuplicateCode) {
                        alert(`Il codice "${newCode}" è già utilizzato da un altro prodotto`);
                        return;
                      }

                      const updated = await api.updateProduct(editingProduct.id, {
                        code: newCode,
                        description: newDescription,
                        format: editFormData.format,
                        category: editFormData.category,
                        supplier: editFormData.supplier !== undefined ? editFormData.supplier : editingProduct.supplier,
                        m2PerBox: editFormData.m2PerBox,
                        totalSqm: editingProduct.boxesInStock * editFormData.m2PerBox,
                        priceNet: editFormData.priceNet,
                        imageUrl: editFormData.imageUrl
                      });
                      setProducts(prev => prev.map(p => p.id === editingProduct.id ? updated : p));
                      const backfilled = (updated as Product & { backfilledShipments?: Shipment[] }).backfilledShipments;
                      if (backfilled?.length) {
                        setShipments((prev) => {
                          const byId = new Map(prev.map((s) => [s.id, s]));
                          for (const s of backfilled) byId.set(s.id, s);
                          return [...byId.values()].sort(
                            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
                          );
                        });
                        if (selectedShipment) {
                          const refreshed = backfilled.find((s) => s.id === selectedShipment.id);
                          if (refreshed) setSelectedShipment(refreshed);
                        }
                      } else if (onRefreshData) {
                        await onRefreshData();
                      }
                      setEditingProduct(null);
                    } catch (err) {
                      alert(err?.message || 'Errore aggiornamento prodotto');
                    }
                  }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Save size={18} /> Salva
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCategoryManager && (
        <MaterialCategoryManager
          categories={materialCategories}
          onCreate={async (payload) => { await createCategory(payload); }}
          onDelete={deleteCategory}
          onClose={() => setShowCategoryManager(false)}
        />
      )}

      {adjustingProduct && (
        <InventoryAdjustmentModal
          product={adjustingProduct}
          onClose={() => setAdjustingProduct(null)}
          onSaved={(updated) => {
            setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            setAdjustingProduct(null);
          }}
        />
      )}

      {showSetModal && (
        <ProductSetModal
          products={products}
          defaultCategory={defaultCategorySlug}
          editingSet={editingSet}
          seedProductIds={setSeedIds}
          onClose={() => { setShowSetModal(false); setEditingSet(null); setSetSeedIds([]); }}
          onSaved={(saved) => {
            setProducts((prev) => {
              const idx = prev.findIndex((p) => p.id === saved.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = saved;
                return next;
              }
              return [saved, ...prev];
            });
          }}
        />
      )}
    </div>
  );
};
