
import React, { useState, useRef, useEffect } from 'react';
import { Pallet, Product } from '@cms/types';
import { Search, Plus, QrCode, Trash2, Save, X, Printer, Package, Box, Check, Loader2, PackageOpen, ArrowLeft, CheckCircle, Calculator, Edit } from 'lucide-react';
import { api } from '@cms/services/api';
import { isWebBluetoothSupported, phomemoBleClient } from '@cms/services/phomemoBle';
import { getCompanyForDocuments } from '@cms/utils/orgSettings';
import { PhomemoPrintPanel } from '@cms/components/PhomemoPrintPanel';
import { buildQrPayload } from '@cms/utils/qrPayload';
import { generateQrDataUrl, generateStandaloneQrDataUrl, qrSizePxFromMm } from '@cms/utils/qrGenerator';
import { getStandaloneConfig, getTemplate } from '@cms/utils/qrStudioStorage';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import { matchesPalletSearch } from '@cms/utils/entitySearch';

interface PalletManagerProps {
  products: Product[];
  pallets: Pallet[];
  setPallets: React.Dispatch<React.SetStateAction<Pallet[]>>;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

export const PalletManager: React.FC<PalletManagerProps> = ({ products, pallets, setPallets, setProducts }) => {
  const { organization } = useOrganization();
  const documentFooter =
    organization?.documentFooter ?? getCompanyForDocuments().documentFooter;
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPalletId, setEditingPalletId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [printingPallet, setPrintingPallet] = useState<Pallet | null>(null);
  const [selectedPallets, setSelectedPallets] = useState<Set<string>>(new Set());
  const [showBulkCreateModal, setShowBulkCreateModal] = useState(false);
  const [bulkCreateCount, setBulkCreateCount] = useState(5);

  // Edit State
  const [editForm, setEditForm] = useState<{
    productId: string | null;
    quantityBoxes: number;
    m2PerBox: number;
    batchCode: string | null;
  }>({
    productId: null,
    quantityBoxes: 0,
    m2PerBox: 0,
    batchCode: null
  });

  // Creation State
  const [newPallet, setNewPallet] = useState<{
    id: string,
    productId: string | null,
    customCode: string,
    customDesc: string,
    quantityBoxes: number,
    m2PerBox: number,
    isNewProduct: boolean
  }>({
    id: '',
    productId: null,
    customCode: '',
    customDesc: '',
    quantityBoxes: 0,
    m2PerBox: 1,
    isNewProduct: false
  });

  const [updateStock, setUpdateStock] = useState(false);

  // New Product Creation Form State
  const [newProductForm, setNewProductForm] = useState<{
    code: string,
    description: string,
    quantityBoxes: number,
    m2PerBox: number,
    totalM2: number
  }>({
    code: '',
    description: '',
    quantityBoxes: 0,
    m2PerBox: 0,
    totalM2: 0
  });

  const [productSearch, setProductSearch] = useState('');
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // Handle ?scan= URL param for pallet search
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const scan = urlParams.get('scan');
    if (scan) {
      setSearchTerm(scan);
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  // --- HELPER to find next available pallet number ---
  const findNextAvailablePalletNumber = (): number => {
    // Extract all existing numbers from pallet codes
    const existingNumbers = pallets
      .map(p => {
        const code = p.code || '';
        const match = code.match(/PAL-(\d+)/);
        return match ? parseInt(match[1], 10) : null;
      })
      .filter((n): n is number => n !== null);

    if (existingNumbers.length === 0) {
      return 1; // First pallet starts at 1
    }

    // Sort numbers
    existingNumbers.sort((a, b) => a - b);

    // Find holes in sequence
    const minNum = Math.min(...existingNumbers);
    const maxNum = Math.max(...existingNumbers);

    for (let i = minNum; i <= maxNum; i++) {
      if (!existingNumbers.includes(i)) {
        return i; // Return first hole
      }
    }

    // No holes, return next number after max
    return maxNum + 1;
  };

  // --- ACTIONS ---

  const handleOpenModal = () => {
    // Auto-generate ID using smart number finder
    const nextNum = findNextAvailablePalletNumber();
    const nextId = `PAL-${nextNum.toString().padStart(3, '0')}`;

    setNewPallet({
      id: nextId,
      productId: null,
      customCode: '',
      customDesc: '',
      quantityBoxes: 0,
      m2PerBox: 1,
      isNewProduct: false
    });
    setProductSearch('');
    setQrCodeData(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (pallet: Pallet) => {
    const product = products.find(p => p.id === pallet.productId);
    setEditingPalletId(pallet.id);
    setEditForm({
      productId: pallet.productId,
      quantityBoxes: pallet.quantityBoxes,
      m2PerBox: product?.m2PerBox || 0,
      batchCode: null
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editingPalletId) return;

    setIsSaving(true);
    try {
      const pallet = pallets.find(p => p.id === editingPalletId);
      if (!pallet) {
        throw new Error('Pallet not found');
      }

      console.log(`📝 handleSaveEdit for pallet ${editingPalletId}`);
      console.log(`   Current pallet state: productId=${pallet.productId}, quantityBoxes=${pallet.quantityBoxes}`);

      // Check if pallet is empty (no active load)
      if (!pallet.productId) {
        // Pallet is empty → Create a NEW load
        console.log(`   ➕ Pallet is empty, creating new load...`);
        const newLoadPayload = {
          productId: editForm.productId,
          batchCode: editForm.batchCode || null,
          boxesQty: editForm.quantityBoxes,
          sqmQty: editForm.quantityBoxes * editForm.m2PerBox
        };
        console.log(`   📤 Creating load:`, newLoadPayload);
        await api.createPalletLoad(editingPalletId, newLoadPayload);
      } else {
        // Pallet has content → UPDATE the existing load
        console.log(`   ✏️ Pallet has content, updating load...`);
        const updatePayload = {
          productId: editForm.productId || undefined,
          boxesQty: editForm.quantityBoxes,
          sqmQty: editForm.quantityBoxes * editForm.m2PerBox
        };
        console.log(`   📤 Updating load:`, updatePayload);
        await api.updatePallet(editingPalletId, updatePayload);
      }

      // Reload pallets from database
      const reloadedPallets = await api.getPallets();
      setPallets(reloadedPallets);
      console.log('✅ Pallet updated and reloaded');

      setShowEditModal(false);
      alert('✅ Bancale modificato con successo!');
    } catch (err) {
      console.error('Error updating pallet:', err);
      alert('Errore nella modifica del bancale: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectProduct = (product: Product) => {
    setNewPallet(prev => ({
      ...prev,
      productId: product.id,
      customCode: product.code,
      customDesc: product.description,
      m2PerBox: product.m2PerBox,
      isNewProduct: false
    }));
    setProductSearch(''); // Clear search to show selection
  };

  const handleManualProductInput = (val: string) => {
    setProductSearch(val);
    // Solo ricerca nell'inventario, NON marcarlo come nuovo prodotto
    // isNewProduct viene impostato solo quando l'utente clicca "Crea Nuovo"
  };

  const handleCreateNewProduct = (code: string, desc: string) => {
    setNewProductForm({
      code: code.toUpperCase(),
      description: desc,
      quantityBoxes: 0,
      m2PerBox: 0,
      totalM2: 0
    });
    setNewPallet(prev => ({ ...prev, isNewProduct: true }));
    setProductSearch('');
  };

  // Smart m2 calculation: se conosco due valori, calcolo il terzo
  const handleM2Change = (field: 'quantityBoxes' | 'm2PerBox' | 'totalM2', value: number) => {
    const updated = { ...newProductForm, [field]: value || 0 };

    // Se cambio quantità colli e ho m2/collo, calcola totale m2
    if (field === 'quantityBoxes' && Number(updated.m2PerBox) > 0) {
      updated.totalM2 = Number(((Number(updated.quantityBoxes) || 0) * Number(updated.m2PerBox)).toFixed(2));
    }
    // Se cambio m2/collo e ho quantità, calcola totale m2
    else if (field === 'm2PerBox' && Number(updated.quantityBoxes) > 0) {
      updated.totalM2 = Number(((Number(updated.quantityBoxes) || 0) * Number(updated.m2PerBox || 0)).toFixed(2));
    }
    // Se cambio totale m2 e ho quantità, calcola m2/collo
    else if (field === 'totalM2' && typeof updated.quantityBoxes === 'number' && updated.quantityBoxes > 0) {
      updated.m2PerBox = Number(((typeof updated.totalM2 === 'number' ? updated.totalM2 : 0) / updated.quantityBoxes).toFixed(2));
    }

    setNewProductForm(updated);
  };

  const handleSaveNewProduct = async () => {
    if (!newProductForm.description) {
      alert('Inserisci il nome del prodotto');
      return;
    }
    if (!newProductForm.quantityBoxes) {
      alert('Inserisci il numero di colli');
      return;
    }

    setIsSaving(true);
    try {
      // Se non ha m2/collo specificato, usa 1 come default
      const m2PerBox = newProductForm.m2PerBox || 1;

      const newProd: Product = {
        id: Math.random().toString(36).substr(2, 9),
        code: newProductForm.code || `PROD-${Date.now()}`,
        description: newProductForm.description,
        format: '',
        m2PerBox: m2PerBox,
        boxesInStock: newProductForm.quantityBoxes,
        totalSqm: newProductForm.totalM2 || (newProductForm.quantityBoxes * m2PerBox),
        category: 'GRES',
        priceNet: 0,
        priceGross: 0
      };

      // Salva in database via API
      await api.createProduct(newProd);

      // Aggiungi allo stato locale
      setProducts(prev => [...prev, newProd]);

      // Setta il pallet con questo prodotto
      setNewPallet(prev => ({
        ...prev,
        productId: newProd.id,
        customCode: newProd.code,
        customDesc: newProd.description,
        m2PerBox: newProd.m2PerBox,
        quantityBoxes: newProductForm.quantityBoxes,
        isNewProduct: false
      }));

      // Chiudi il form di nuovo prodotto
      setNewProductForm({
        code: '',
        description: '',
        quantityBoxes: 0,
        m2PerBox: 0,
        totalM2: 0
      });

      alert('✅ Prodotto creato e aggiunto al bancale!');
    } catch (err) {
      console.error(err);
      alert('Errore nella creazione del prodotto');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePallet = async () => {
    if (!newPallet.id) return;

    setIsSaving(true);

    try {
      let finalProductId = newPallet.productId;
      console.log(`📦 handleSavePallet started: isNewProduct=${newPallet.isNewProduct}, productId=${finalProductId}`);

      // Create new product if needed
      if (newPallet.isNewProduct && !finalProductId) {
        console.log(`   📝 Creating new product: ${newPallet.customDesc}`);
        const newProd: Product = {
          id: Math.random().toString(36).substr(2, 9),
          code: newPallet.customCode,
          description: newPallet.customDesc,
          format: '',
          m2PerBox: newPallet.m2PerBox,
          boxesInStock: 0,
          totalSqm: 0,
          category: 'GRES',
          priceNet: 0,
          priceGross: 0
        };
        console.log(`   📤 Sending to API: id=${newProd.id}, code=${newProd.code}`);
        await api.createProduct(newProd);
        console.log(`   ✅ Product saved to database`);
        setProducts(prev => [...prev, newProd]);
        finalProductId = newProd.id;
      }

      console.log(`   📦 Final productId=${finalProductId}`);

      // Save pallet to database
      const createdPallet = await api.createPallet(newPallet.id);
      console.log('✅ Pallet created:', createdPallet);

      // If there's a product, create a PalletLoad
      if (finalProductId) {
        const loadPayload = {
          productId: finalProductId,
          batchCode: null,
          boxesQty: newPallet.quantityBoxes,
          sqmQty: newPallet.quantityBoxes * newPallet.m2PerBox
        };
        console.log(`   📤 Creating load with payload:`, loadPayload);
        await api.createPalletLoad(createdPallet.id, loadPayload);
        console.log('✅ PalletLoad created');

        if (updateStock) {
           const existingProduct = products.find(p => p.id === finalProductId);
           if (existingProduct) {
             const newBoxes = existingProduct.boxesInStock + newPallet.quantityBoxes;
             const newTotalSqm = (existingProduct.totalSqm || 0) + (newPallet.quantityBoxes * newPallet.m2PerBox);
             await api.updateProduct(finalProductId, {
               boxesInStock: newBoxes,
               totalSqm: newTotalSqm
             });
             // Update local product state
             setProducts(prev => prev.map(p => p.id === finalProductId ? { ...p, boxesInStock: newBoxes, totalSqm: newTotalSqm } : p));
           }
        }
      } else {
        console.warn(`⚠️ No productId, skipping load creation`);
      }

      // Create local pallet object using the database ID
      const pallet: Pallet = {
        id: createdPallet.id,  // Use CUID from database
        code: newPallet.id,    // Store qrCode as display code
        productId: finalProductId,
        quantityBoxes: newPallet.quantityBoxes,
        location: 'Magazzino'
      };

      // Check if pallet already exists in local state (shouldn't happen, but safety check)
      if (pallets.find(p => p.id === pallet.id)) {
        setPallets(prev => prev.map(p => p.id === pallet.id ? pallet : p));
      } else {
        setPallets(prev => [...prev, pallet]);
      }

      // Generate QR for immediate print
      const template = getTemplate('50x80', 'PALLET');
      const payload = buildQrPayload('PALLET', pallet.code, template.payloadMode);
      const qr = await generateStandaloneQrDataUrl(payload, getStandaloneConfig());
      setQrCodeData(qr);

      // Reload pallets from database to ensure sync
      const reloadedPallets = await api.getPallets();
      setPallets(reloadedPallets);
      console.log('🔄 Pallets reloaded from database:', reloadedPallets.length);

      // Auto-close modal after success
      setTimeout(() => {
        setShowModal(false);
        setNewPallet({
          id: '',
          productId: null,
          customCode: '',
          customDesc: '',
          quantityBoxes: 0,
          m2PerBox: 1,
          isNewProduct: false
        });
        setNewProductForm({
          code: '',
          description: '',
          quantityBoxes: 0,
          m2PerBox: 0,
          totalM2: 0
        });
        setQrCodeData(null);
      }, 2000);

      alert('✅ Bancale salvato nel database!');
    } catch (err) {
      console.error('Error saving pallet:', err);
      alert('Errore nel salvataggio del bancale: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrintLabel = async (palletId: string, specificQr?: string) => {
    setIsPrinting(true);

    // Find the pallet data from the list
    const pallet = pallets.find(p => p.id === palletId);
    if (!pallet) {
      console.error('Pallet not found:', palletId);
      setIsPrinting(false);
      return;
    }

    const product = products.find(p => p.id === pallet.productId);

    // If we are printing from list, we might need to regenerate QR
    const template = getTemplate('50x80', 'PALLET');

    if (isWebBluetoothSupported() && phomemoBleClient.getState().connected) {
      try {
        const labels = await api.getPalletLabelData({ ids: [palletId], layout: 'large' });
        const items = labels.map(l => ({
          ...l,
          qrData: buildQrPayload('PALLET', l.palletCode, template.payloadMode),
        }));
        const sizePx = qrSizePxFromMm(template.qr.sizeMm);
        const qrImages: Record<string, string> = {};
        for (const label of items) {
          qrImages[label.qrData] = specificQr && label.palletCode === pallet.code
            ? specificQr
            : await generateQrDataUrl(label.qrData, template.qrGen, sizePx);
        }
        await phomemoBleClient.printLabels(items, qrImages, { template });
        setIsPrinting(false);
        return;
      } catch (e) {
        console.warn('Stampa Phomemo BLE fallita, uso fallback HTML', e);
      }
    }

    let qr = specificQr;
    if (!qr) {
      try {
        const payload = buildQrPayload('PALLET', pallet.code, template.payloadMode);
        qr = await generateStandaloneQrDataUrl(payload, getStandaloneConfig());
      } catch (e) { console.error(e); setIsPrinting(false); return; }
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Abilita i popup per stampare le etichette.");
      setIsPrinting(false);
      return;
    }

    const docFooter = documentFooter;
    const html = `
      <html>
        <head>
          <title>Stampa Etichetta Bancale ${pallet.code}</title>
          <style>
            body { 
              margin: 0; 
              padding: 0; 
              display: flex; 
              align-items: center; 
              justify-content: center; 
              font-family: system-ui, -apple-system, sans-serif;
              background: #fff;
            }
            @page {
               size: 100mm 150mm; /* A6 roughly */
               margin: 0;
            }
            .label {
               width: 100mm;
               height: 148mm;
               padding: 8mm;
               box-sizing: border-box;
               display: flex;
               flex-direction: column;
               border: 2px dashed #ccc;
            }
            .header {
               text-align: center;
               border-bottom: 3px solid #000;
               padding-bottom: 5px;
               margin-bottom: 10px;
            }
            .title { font-size: 24px; font-weight: 900; letter-spacing: 2px; }
            .pallet-code { font-size: 42px; font-weight: 900; margin: 5px 0; }
            .qr-wrapper {
               display: flex;
               justify-content: center;
               align-items: center;
               margin: 10px 0;
               flex-grow: 1;
            }
            .qr-wrapper img {
               width: 75mm;
               height: 75mm;
            }
            .content-section {
               border-top: 3px solid #000;
               padding-top: 10px;
            }
            .label-sm { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #555; }
            .prod-name { font-size: 16px; font-weight: 800; text-transform: uppercase; margin-bottom: 5px; line-height: 1.2; max-height: 40px; overflow: hidden; }
            .prod-code { font-size: 14px; font-family: monospace; font-weight: bold; }
            
            .stats-row {
               display: flex;
               justify-content: space-between;
               align-items: flex-end;
               margin-top: 10px;
            }
            .qty-box {
               text-align: right;
            }
            .qty-number { font-size: 36px; font-weight: 900; line-height: 1; }
            .qty-label { font-size: 12px; font-weight: bold; }
            .footer {
               text-align: center;
               font-size: 9px;
               font-weight: bold;
               margin-top: auto;
               padding-top: 5mm;
            }
          </style>
        </head>
        <body>
          <div class="label">
             <div class="header">
                <div class="title">BANCALE</div>
                <div class="pallet-code">${pallet.code}</div>
             </div>
             
             <div class="qr-wrapper">
                <img src="${qr}" />
             </div>
             
             <div class="content-section">
                <div class="label-sm">Contenuto</div>
                <div class="prod-name">${product ? product.description : (newPallet.customDesc || 'VUOTO')}</div>
                
                <div class="stats-row">
                   <div>
                     <div class="prod-code">${product ? product.code : ''}</div>
                   </div>
                   <div class="qty-box">
                      <div class="qty-number">${pallet.quantityBoxes || 0}</div>
                      <div class="qty-label">COLLI</div>
                   </div>
                </div>
             </div>
             <div class="footer">${docFooter}</div>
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

    setIsPrinting(false);
  };

  // --- BULK ACTIONS ---

  const handleTogglePalletSelection = (palletId: string) => {
    setSelectedPallets(prev => {
      const newSet = new Set(prev);
      if (newSet.has(palletId)) {
        newSet.delete(palletId);
      } else {
        newSet.add(palletId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedPallets.size === filteredPallets.length) {
      setSelectedPallets(new Set());
    } else {
      setSelectedPallets(new Set(filteredPallets.map(p => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPallets.size === 0) {
      alert('Seleziona almeno un bancale da eliminare');
      return;
    }

    if (window.confirm(`Sei sicuro di voler eliminare ${selectedPallets.size} bancale/i? Questa azione non è reversibile.`)) {
      try {
        setIsSaving(true);
        const idsToDelete: string[] = Array.from(selectedPallets);

        for (const palletId of idsToDelete) {
          await api.deletePallet(palletId);
          console.log(`✅ Deleted pallet: ${palletId}`);
        }

        setPallets(prev => prev.filter(p => !selectedPallets.has(p.id)));
        setSelectedPallets(new Set());
        alert(`✅ ${selectedPallets.size} bancale/i eliminati con successo!`);
      } catch (error) {
        console.error('Error deleting pallets:', error);
        alert('Errore nell\'eliminazione dei bancali');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleBulkCreate = async () => {
    if (bulkCreateCount <= 0) {
      alert('Inserisci un numero valido');
      return;
    }

    try {
      setIsSaving(true);

      // Estrai i numeri dai pallet esistenti (es: "PAL-001" -> 1)
      const existingNumbers = pallets
        .map(p => {
          const code = p.code || '';
          const match = code.match(/PAL-(\d+)/);
          return match ? parseInt(match[1], 10) : null;
        })
        .filter((n): n is number => n !== null);

      // Ordina i numeri
      existingNumbers.sort((a, b) => a - b);

      // Trova i buchi nella sequenza
      const holes: number[] = [];
      if (existingNumbers.length > 0) {
        const minNum = Math.min(...existingNumbers);
        const maxNum = Math.max(...existingNumbers);

        for (let i = minNum; i <= maxNum; i++) {
          if (!existingNumbers.includes(i)) {
            holes.push(i);
          }
        }
      }

      const newPalletsList: Pallet[] = [];
      let palletNumsToCreate: number[] = [];

      // Prima riempi i buchi
      if (holes.length > 0) {
        palletNumsToCreate = holes.slice(0, bulkCreateCount);
      }

      // Se ancora servono pallet, crea nuovi alla fine
      if (palletNumsToCreate.length < bulkCreateCount) {
        const lastNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0;
        const remainingNeeded = bulkCreateCount - palletNumsToCreate.length;

        for (let i = 1; i <= remainingNeeded; i++) {
          palletNumsToCreate.push(lastNum + holes.length + i);
        }
      }

      // Crea i bancali
      for (const palletNum of palletNumsToCreate) {
        const palletId = `PAL-${palletNum.toString().padStart(3, '0')}`;
        const createdPallet = await api.createPallet(palletId);
        newPalletsList.push(createdPallet);
        console.log(`✅ Created pallet: ${palletId}`);
      }

      setPallets(prev => [...prev, ...newPalletsList]);
      setShowBulkCreateModal(false);
      setBulkCreateCount(5);

      // Mostra il riassunto
      const holesMsg = holes.length > 0 ? `\n🔧 Buchi riempiti: ${holes.map(n => `PAL-${n.toString().padStart(3, '0')}`).join(', ')}` : '';
      alert(`✅ ${bulkCreateCount} bancali creati!${holesMsg}`);
    } catch (error) {
      console.error('Error creating pallets:', error);
      alert('Errore nella creazione dei bancali');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredPallets = pallets
    .filter(p => {
      const product = p.productId ? products.find((prod) => prod.id === p.productId) : undefined;
      return !searchTerm.trim() || matchesPalletSearch(p, searchTerm, product);
    })
    .sort((a, b) => {
      // Extract numbers and sort
      const numA = parseInt(a.code.match(/PAL-(\d+)/)?.[1] || '999999', 10);
      const numB = parseInt(b.code.match(/PAL-(\d+)/)?.[1] || '999999', 10);
      return numA - numB;
    });

  return (
    <div className="p-3 max-w-7xl mx-auto space-y-3 bg-slate-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Gestione Bancali QR</h2>
          <p className="text-slate-500 text-sm">Crea, assegna e stampa etichette per i bancali.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={() => setShowBulkCreateModal(true)}
            className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-green-200 transition-all font-bold active:scale-95 min-h-[48px]"
          >
            <Plus size={20} />
            Crea in Bulk
          </button>
          <button
            onClick={handleOpenModal}
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition-all font-bold active:scale-95 min-h-[48px]"
          >
            <Plus size={20} />
            Nuovo Bancale
          </button>
        </div>
      </div>

      <PhomemoPrintPanel labels={[]} qrImages={{}} compact />

      {/* BULK ACTIONS TOOLBAR */}
      {selectedPallets.size > 0 && (
        <div className="bg-blue-50 border border-blue-300 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={selectedPallets.size === filteredPallets.length && filteredPallets.length > 0}
              onChange={handleSelectAll}
              className="w-5 h-5 rounded border-blue-400 accent-blue-600 cursor-pointer"
            />
            <span className="font-bold text-blue-900">
              {selectedPallets.size} bancale/i selezionato/i
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedPallets(new Set())}
              className="px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors"
            >
              Deseleziona
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={isSaving}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
              Elimina Selezionati
            </button>
          </div>
        </div>
      )}

      {/* SEARCH */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl text-slate-800 font-medium outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
          placeholder="Cerca bancale, ubicazione, prodotto, DDT..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredPallets.map(pallet => {
          const product = products.find(p => p.id === pallet.productId);
          return (
            <div key={pallet.id} className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow ${selectedPallets.has(pallet.id) ? 'ring-2 ring-blue-500 border-blue-300' : ''}`}>
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedPallets.has(pallet.id)}
                    onChange={() => handleTogglePalletSelection(pallet.id)}
                    className="w-5 h-5 rounded border-slate-300 accent-blue-600 cursor-pointer"
                  />
                  <h3 className="font-black text-slate-800 text-lg">{pallet.code}</h3>
                </div>
                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${product ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'}`}>
                  {product ? 'ASSEGNATO' : 'VUOTO'}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col gap-3">
                {product ? (
                  <>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Contenuto</p>
                      <p className="font-bold text-slate-800 leading-snug line-clamp-2" title={product.description}>{product.description}</p>
                      <p className="text-xs text-slate-500 mt-1">{product.code}</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg flex justify-between items-center border border-slate-100">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Box size={16} />
                        <span className="font-bold text-sm">{pallet.quantityBoxes}</span>
                        <span className="text-xs">Colli</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-indigo-600">{((typeof pallet.quantityBoxes === 'number' ? pallet.quantityBoxes : 0) * Number(product.m2PerBox || 0)).toFixed(2)}</span>
                        <span className="text-xs text-indigo-400 ml-1">mq</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-300 py-4">
                    <PackageOpen size={40} strokeWidth={1.5} />
                    <p className="text-xs font-bold mt-2">Nessun Prodotto</p>
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-slate-100 flex gap-2">
                <button
                  onClick={() => handlePrintLabel(pallet.id)}
                  disabled={isPrinting}
                  className="flex-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  {isPrinting ? <Loader2 className="animate-spin" size={14} /> : <Printer size={14} />}
                  Etichetta
                </button>
                <button
                  onClick={() => handleOpenEditModal(pallet)}
                  className="flex-1 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Edit size={14} />
                  Modifica
                </button>
                <button
                  onClick={async () => {
                    console.log(`🗑️ Delete button clicked for pallet: id=${pallet.id}, code=${pallet.code}`);
                    if (window.confirm(`Sei sicuro di voler eliminare il bancale ${pallet.code}?`)) {
                      try {
                        console.log(`📤 Sending DELETE request for pallet.id=${pallet.id}`);
                        await api.deletePallet(pallet.id);
                        setPallets(prev => prev.filter(p => p.id !== pallet.id));
                        console.log('✅ Pallet deleted:', pallet.id);
                        alert('✅ Bancale eliminato dal database!');
                      } catch (err) {
                        console.error('❌ Error deleting pallet:', err);
                        alert('Errore nell\'eliminazione del bancale: ' + (err instanceof Error ? err.message : String(err)));
                      }
                    }
                  }}
                  className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* CREATE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in zoom-in-95">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden ring-1 ring-slate-900/5 flex flex-col max-h-[90vh]">
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Nuovo Bancale</h3>
                <p className="text-slate-500 text-sm">Crea bancale e assegna contenuto</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-slate-50"><X size={24} /></button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              {/* ID Section */}
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex items-center gap-6">
                <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200">
                  <QrCode size={40} className="text-slate-800" />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">ID Bancale (Automatico)</label>
                  <input
                    className="w-full bg-transparent text-3xl font-black text-slate-800 outline-none placeholder-slate-300"
                    value={newPallet.id}
                    onChange={e => setNewPallet({ ...newPallet, id: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              {/* Product Selection */}
              <div className="space-y-4">
                <label className="text-sm font-bold text-slate-700 flex justify-between">
                  Contenuto Bancale
                  {newPallet.isNewProduct && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Nuovo Prodotto</span>}
                </label>

                {!newPallet.productId && !newPallet.isNewProduct ? (
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      className="w-full pl-12 pr-4 py-4 bg-white border-2 border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      placeholder="Cerca nell'inventario..."
                      value={productSearch}
                      onChange={e => handleManualProductInput(e.target.value)}
                      autoFocus
                    />
                    {productSearch.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl z-20 max-h-60 overflow-y-auto">
                        {(() => {
                          const filteredProds = products.filter(p =>
                            p.code.toLowerCase().includes(productSearch.toLowerCase()) ||
                            p.description.toLowerCase().includes(productSearch.toLowerCase())
                          );

                          return filteredProds.length > 0 ? (
                            filteredProds.map(p => (
                              <button
                                key={p.id}
                                onClick={() => handleSelectProduct(p)}
                                className="w-full text-left p-4 hover:bg-indigo-50 border-b border-slate-50 last:border-0 transition-colors flex justify-between items-center"
                              >
                                <div>
                                  <div className="font-bold text-slate-800">{p.code}</div>
                                  <div className="text-xs text-slate-500">{p.description}</div>
                                </div>
                                <CheckCircle size={16} className="text-indigo-600" />
                              </button>
                            ))
                          ) : (
                            <div className="p-4 space-y-3">
                              <div className="text-center text-slate-500 text-sm">
                                <p className="font-medium">Nessun prodotto trovato</p>
                                <p className="text-xs mt-1">Non è stato trovato nessun articolo nell'inventario</p>
                              </div>
                              <button
                                onClick={() => handleCreateNewProduct(productSearch, productSearch)}
                                className="w-full bg-amber-100 hover:bg-amber-200 text-amber-900 px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                              >
                                <Plus size={16} />
                                Crea Nuovo Prodotto
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                ) : newPallet.isNewProduct ? (
                  // Smart Product Creation Form
                  <div className="bg-amber-50 border border-amber-100 p-6 rounded-xl space-y-4 animate-in fade-in">
                    <div className="flex items-center gap-2 mb-4">
                      <Calculator size={20} className="text-amber-600" />
                      <h4 className="font-bold text-amber-900">Crea Nuovo Prodotto</h4>
                    </div>

                    {/* Codice (Optional) */}
                    <div>
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide block mb-2">Codice Prodotto (Optional)</label>
                      <input
                        className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-400"
                        value={newProductForm.code}
                        onChange={e => setNewProductForm({ ...newProductForm, code: e.target.value.toUpperCase() })}
                        placeholder="Es: ROCCIA-VERDE"
                      />
                    </div>

                    {/* Descrizione (Obbligatorio) */}
                    <div>
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide block mb-2">Nome Prodotto *</label>
                      <input
                        className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-400"
                        value={newProductForm.description}
                        onChange={e => setNewProductForm({ ...newProductForm, description: e.target.value })}
                        placeholder="Es: Piastrelle Roccia Verde"
                      />
                    </div>

                    {/* Numero Colli (Obbligatorio) */}
                    <div>
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide block mb-2">Numero di Colli *</label>
                      <input
                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                        className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-400"
                        value={newProductForm.quantityBoxes || ''}
                        onChange={e => handleM2Change('quantityBoxes', Number(e.target.value))}
                        placeholder="Es: 50"
                      />
                    </div>

                    {/* M2 Per Collo */}
                    <div>
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide block mb-2">M² per Collo (Optional)</label>
                      <input
                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                        step="0.01"
                        className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-400"
                        value={newProductForm.m2PerBox || ''}
                        onChange={e => handleM2Change('m2PerBox', Number(e.target.value))}
                        placeholder="Es: 1.44"
                      />
                    </div>

                    {/* Totale M2 */}
                    <div>
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide block mb-2">Totale M² (Optional)</label>
                      <input
                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                        step="0.01"
                        className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-400"
                        value={newProductForm.totalM2 || ''}
                        onChange={e => handleM2Change('totalM2', Number(e.target.value))}
                        placeholder="Es: 72 - Calcolo automatico dai colli e m2/collo"
                      />
                    </div>

                    {/* Riepilogo Calcoli */}
                    <div className="bg-amber-100 p-3 rounded-lg border border-amber-200">
                      <p className="text-xs text-amber-800 mb-2"><strong>📊 Riepilogo:</strong></p>
                      <div className="text-sm font-medium text-amber-900 space-y-1">
                        <p>📦 Colli: {newProductForm.quantityBoxes}</p>
                        <p>📐 M² per collo: {newProductForm.m2PerBox || '-'}</p>
                        <p>📈 Totale M²: {newProductForm.totalM2 || 'Calcolato automaticamente'}</p>
                      </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={handleSaveNewProduct}
                        disabled={isSaving || !newProductForm.description || !newProductForm.quantityBoxes}
                        className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                      >
                        {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                        Crea e Assegna
                      </button>
                      <button
                        onClick={() => {
                          setNewPallet({ ...newPallet, isNewProduct: false });
                          setNewProductForm({ code: '', description: '', quantityBoxes: 0, m2PerBox: 0, totalM2: 0 });
                        }}
                        className="px-4 py-2 bg-white border border-amber-200 text-amber-700 rounded-lg font-bold text-sm hover:bg-amber-50"
                      >
                        Annulla
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl flex justify-between items-start animate-in fade-in">
                    <div>
                      <div className="font-bold text-indigo-900 text-lg">{newPallet.customCode}</div>
                      <div className="text-sm text-indigo-700">{newPallet.customDesc}</div>
                    </div>
                    <button
                      onClick={() => {
                        setNewPallet(prev => ({ ...prev, productId: null, isNewProduct: false, customCode: '', customDesc: '' }));
                        setProductSearch('');
                      }}
                      className="bg-white p-1.5 rounded-lg text-slate-400 hover:text-red-500 shadow-sm border border-slate-100"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}
              </div>

              {/* Quantity - Solo se prodotto selezionato */}
              {!newPallet.isNewProduct && newPallet.productId && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2">Quantità (Colli)</label>
                      <div className="relative">
                        <Box className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <input
                          type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xl text-slate-800"
                          placeholder="0"
                          value={newPallet.quantityBoxes || ''}
                          onChange={e => setNewPallet({ ...newPallet, quantityBoxes: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2">Mq / Collo</label>
                      <input
                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                        className="w-full px-4 py-3 bg-slate-50 opacity-80 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-600 cursor-not-allowed"
                        placeholder="1.00"
                        value={newPallet.m2PerBox || ''}
                        onChange={e => setNewPallet({ ...newPallet, m2PerBox: Number(e.target.value) })}
                        disabled={true}
                      />
                    </div>
                  </div>

                  {/* UPDATE INTRINSIC STOCK TOGGLE */}
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
                    <input 
                      type="checkbox" 
                      id="updateStockCb"
                      className="mt-1 w-5 h-5 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                      checked={updateStock}
                      onChange={(e) => setUpdateStock(e.target.checked)}
                    />
                    <div>
                      <label htmlFor="updateStockCb" className="font-bold text-blue-900 cursor-pointer">Aggiorna Giacenza Inventario (+)</label>
                      <p className="text-xs text-blue-700 leading-snug mt-0.5">Seleziona questa opzione se stai scaricando merce dal camion. Verrà aumentata la giacenza totale di questo prodotto nel gestionale.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* QR Preview & Save */}
              {qrCodeData && (
                <div className="bg-green-50 p-6 rounded-xl border border-green-100 text-center animate-in fade-in slide-in-from-bottom-4">
                  <CheckCircle size={32} className="mx-auto text-green-600 mb-2" />
                  <h4 className="font-bold text-green-800">Bancale Salvato!</h4>
                  <p className="text-green-600 text-sm mb-4">Puoi scaricare l'etichetta ora.</p>
                  <button
                    onClick={() => handlePrintLabel(newPallet.id, qrCodeData)}
                    disabled={isPrinting}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold shadow-md inline-flex items-center gap-2"
                  >
                    {isPrinting ? <Loader2 className="animate-spin" /> : <Printer />}
                    Stampa Etichetta
                  </button>
                </div>
              )}

              {/* Empty Pallet Info */}
              {!newPallet.productId && !newPallet.isNewProduct && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-start gap-3 animate-in fade-in">
                  <PackageOpen size={20} className="text-slate-400 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-600">
                    <p className="font-bold text-slate-700">💡 Suggerimento</p>
                    <p>Puoi creare un bancale vuoto e assegnare il contenuto successivamente tramite Modifica.</p>
                  </div>
                </div>
              )}
            </div>

            {!qrCodeData && (
              <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3">
                {newPallet.productId || newPallet.isNewProduct ? (
                  <button
                    onClick={handleSavePallet}
                    className="flex-1 bg-slate-900 hover:bg-black text-white py-4 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Save size={20} />
                    Salva e Genera QR
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 py-4 rounded-xl font-bold transition-all active:scale-95"
                    >
                      <X size={20} className="inline mr-2" />
                      Annulla
                    </button>
                    <button
                      onClick={handleSavePallet}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                      <Save size={20} />
                      Crea Bancale Vuoto
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && editingPalletId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in zoom-in-95">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden ring-1 ring-slate-900/5">
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-white">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Modifica Bancale</h3>
                <p className="text-slate-500 text-sm">Correggi i dati del bancale</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                <X size={24} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {/* Product Selection */}
              <div>
                <label className="text-sm font-bold text-slate-700 mb-2 block">Prodotto</label>
                <select
                  value={editForm.productId || ''}
                  onChange={e => {
                    const selectedProduct = products.find(p => p.id === e.target.value);
                    setEditForm({
                      ...editForm,
                      productId: e.target.value || null,
                      m2PerBox: selectedProduct?.m2PerBox || 0
                    });
                  }}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Seleziona Prodotto --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.code} - {p.description}</option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="text-sm font-bold text-slate-700 mb-2 block flex items-center gap-2">
                  <Box size={16} />
                  Quantità Colli
                </label>
                <input
                  type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                  value={editForm.quantityBoxes}
                  onChange={e => setEditForm({ ...editForm, quantityBoxes: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 font-bold text-lg"
                />
              </div>

              {/* M2 Info (readonly) */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <p className="text-xs font-bold text-slate-500 uppercase mb-2">Calcolo</p>
                <p className="text-lg font-bold text-slate-800">
                  {editForm.quantityBoxes} colli × {editForm.m2PerBox} m²/collo = <span className="text-indigo-600">{((typeof editForm.quantityBoxes === 'number' ? editForm.quantityBoxes : 0) * Number(editForm.m2PerBox || 0)).toFixed(2)} m²</span>
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3">
              <button
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Check size={20} />}
                Salva Modifiche
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 bg-white border border-slate-300 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-50"
              >
                Annulla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HIDDEN PRINT TEMPLATE (A6 Size) */}
      <div className="fixed -left-[9999px] top-0">
        <div ref={labelRef} className="w-[105mm] h-[148mm] bg-white p-4 box-border border-4 border-black flex flex-col items-center justify-between text-center font-sans">
          <div className="w-full border-b-2 border-black pb-2 mb-2">
            <h1 className="text-4xl font-black uppercase">BANCALE</h1>
            <h2 className="text-6xl font-black mt-2">{printingPallet?.code || newPallet.id || 'PAL-XXX'}</h2>
          </div>

          <div className="flex-1 flex items-center justify-center w-full">
            {qrCodeData && <img src={qrCodeData} alt="QR" className="w-[70mm] h-[70mm] object-contain" />}
          </div>

          <div className="w-full border-t-2 border-black pt-4 text-left">
            <p className="text-xs font-bold uppercase text-slate-500">Contenuto</p>
            <div className="text-xl font-bold leading-tight line-clamp-2 h-14 overflow-hidden">
              {printingPallet ? (
                products.find(p => p.id === printingPallet.productId)?.description || 'Prodotto non trovato'
              ) : (
                newPallet.customDesc || (newPallet.productId ? products.find(p => p.id === newPallet.productId)?.description : '...')
              )}
            </div>
            <div className="flex justify-between items-end mt-2">
              <p className="text-lg font-mono font-bold">
                {printingPallet ? (
                  products.find(p => p.id === printingPallet.productId)?.code || ''
                ) : (
                  newPallet.customCode || (newPallet.productId ? products.find(p => p.id === newPallet.productId)?.code : '')
                )}
              </p>
              <div className="text-right">
                <span className="text-4xl font-black">
                  {printingPallet?.quantityBoxes || newPallet.quantityBoxes}
                </span>
                <span className="text-sm font-bold ml-1">COLLI</span>
              </div>
            </div>
          </div>
          <p className="text-[10px] font-bold mt-2">{documentFooter}</p>
        </div>
      </div>

      {/* BULK CREATE MODAL */}
      {showBulkCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in zoom-in-95">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-2 md:mx-auto w-[calc(100%-16px)] md:w-full overflow-hidden ring-1 ring-slate-900/5">
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-white">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Crea Bancali in Bulk</h3>
                <p className="text-slate-500 text-sm">Crea più bancali in una sola operazione</p>
              </div>
              <button onClick={() => setShowBulkCreateModal(false)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-slate-50">
                <X size={24} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700">Numero di Bancali da Creare</label>
                <p className="text-xs text-slate-500">Attualmente hai {pallets.length} bancali. Verranno numerati automaticamente.</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setBulkCreateCount(Math.max(1, bulkCreateCount - 1))}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-bold"
                  >
                    −
                  </button>
                  <input
                    type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                    min="1"
                    max="100"
                    value={bulkCreateCount}
                    onChange={(e) => setBulkCreateCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="flex-1 px-4 py-3 border-2 border-slate-300 rounded-lg font-bold text-center text-lg outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10"
                  />
                  <button
                    onClick={() => setBulkCreateCount(bulkCreateCount + 1)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-green-50 border border-green-300 p-4 rounded-xl">
                <p className="text-sm font-bold text-green-900">
                  📊 Risultato: Verranno creati <span className="text-xl text-green-600">{bulkCreateCount}</span> bancali
                </p>
                <p className="text-xs text-green-700 mt-2">
                  Da: <span className="font-mono font-bold">PAL-{String((pallets.length || 0) + 1).padStart(3, '0')}</span>
                  <br />
                  A: <span className="font-mono font-bold">PAL-{String((pallets.length || 0) + bulkCreateCount).padStart(3, '0')}</span>
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3">
              <button
                onClick={() => setShowBulkCreateModal(false)}
                className="flex-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 py-3 rounded-lg font-bold transition-all"
              >
                Annulla
              </button>
              <button
                onClick={handleBulkCreate}
                disabled={isSaving}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
                Crea {bulkCreateCount} Bancali
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
