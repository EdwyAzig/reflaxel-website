/**
 * Generates realistic Flexius demo data anchored to the current date.
 * Historical months shift automatically (Aug demo → Feb–Jul data; Sep demo → Mar–Aug, same shape).
 */
import type {
  Client,
  EmailMessageSummary,
  EmailTask,
  MaterialCategory,
  Order,
  OrderItem,
  Pallet,
  PaymentInfo,
  Product,
  Shipment,
  StockMovement,
  WarehouseLocation,
} from '../types';
import type { CatalogProduct, PurchaseRequest, Supplier, SupplierInvoice } from '../services/api.http';
import {
  daysFromToday,
  demoYear,
  datetimeFromToday,
  monthsFromToday,
} from './demoDateUtils';

export interface DemoSeedBundle {
  materialCategories: MaterialCategory[];
  products: Product[];
  clients: Client[];
  orders: Order[];
  shipments: Shipment[];
  pallets: Pallet[];
  locations: WarehouseLocation[];
  suppliers: Supplier[];
  catalogProducts: CatalogProduct[];
  purchaseRequests: PurchaseRequest[];
  supplierInvoices: SupplierInvoice[];
  stockMovements: StockMovement[];
  emails: EmailMessageSummary[];
  emailTasks: EmailTask[];
  orderSeq: number;
}

function grossPayment(totalGross: number, paidRatio = 1): PaymentInfo {
  const vatRate = 22;
  const taxableAmount = Math.round((totalGross / 1.22) * 100) / 100;
  const vatAmount = Math.round((totalGross - taxableAmount) * 100) / 100;
  const paid = Math.round(totalGross * paidRatio * 100) / 100;
  return {
    method: 'BANK_TRANSFER',
    deposit: paid,
    history:
      paid > 0
        ? [
            {
              id: `pay-${Math.random().toString(36).slice(2, 9)}`,
              date: daysFromToday(-3),
              amount: paid,
              method: 'BANK_TRANSFER',
              note: paidRatio >= 1 ? 'Saldo' : 'Acconto',
            },
          ]
        : [],
    totalAmount: totalGross,
    taxableAmount,
    vatAmount,
    vatRate,
    taxMode: 'INCLUDED',
    manualTotalInput: totalGross,
    discountPercent: 0,
    discountFixed: 0,
    isPaid: paid >= totalGross - 0.05,
  };
}

function orderItem(
  product: Product,
  boxes: number,
  unitPrice: number,
  catalogId?: string,
): OrderItem {
  const sqm = Math.round(boxes * product.m2PerBox * 100) / 100;
  return {
    productId: product.id,
    productCode: product.code,
    description: product.description,
    format: product.format,
    quantityBoxes: boxes,
    quantitySqm: sqm,
    unitPrice,
    totalPrice: Math.round(sqm * unitPrice * 100) / 100,
    priceType: 'MQ',
    catalogProductId: catalogId,
    source: catalogId ? 'catalog' : 'inventory',
  };
}

export function buildDemoSeed(): DemoSeedBundle {
  const year = demoYear();

  const materialCategories: MaterialCategory[] = [
    { id: 'cat-gres', slug: 'gres', label: 'Gres porcellanato', shortLabel: 'Gres', sortOrder: 1, usesSqm: true, isSystem: false },
    { id: 'cat-profili', slug: 'profili', label: 'Profili e battiscopa', shortLabel: 'Profili', sortOrder: 2, usesSqm: false, isSystem: false },
    { id: 'cat-sanitari', slug: 'sanitari', label: 'Sanitari e rubinetteria', shortLabel: 'Sanitari', sortOrder: 3, usesSqm: false, isSystem: false },
    { id: 'cat-adesivi', slug: 'adesivi', label: 'Adesivi e posa', shortLabel: 'Adesivi', sortOrder: 4, usesSqm: false, isSystem: false },
  ];

  const suppliers: Supplier[] = [
    {
      id: 'sup-ceramica-nord',
      name: 'Ceramica Nord Srl',
      category: 'Gres porcellanato',
      orderEmail: 'ordini@ceramicanord-demo.it',
      agentEmail: 'commerciale.rossi@ceramicanord-demo.it',
      phone: '0536 860800',
      paymentTerms: 'Bonifico 30 gg fm',
      deliveryTerms: '5 gg lavorativi',
    },
    {
      id: 'sup-profili-design',
      name: 'Profili & Design SpA',
      category: 'Profili',
      orderEmail: 'ordini@profilidesign-demo.it',
      agentEmail: 'bianchi@profilidesign-demo.it',
      phone: '049 8598732',
      paymentTerms: 'Ri.Ba 60 gg',
      deliveryTerms: '3 gg lavorativi',
    },
    {
      id: 'sup-gres-italia',
      name: 'Gres Italia Distribuzione',
      category: 'Gres porcellanato',
      orderEmail: 'logistica@grestalia-demo.it',
      agentEmail: 'verdi@grestalia-demo.it',
      phone: '02 94761234',
      paymentTerms: 'Bonifico 45 gg',
      deliveryTerms: '7 gg lavorativi',
    },
    {
      id: 'sup-rub-lombarda',
      name: 'Rubinetteria Lombarda',
      category: 'Sanitari',
      orderEmail: 'ordini@rublombarda-demo.it',
      phone: '035 441122',
      paymentTerms: 'Bonifico 30 gg',
      deliveryTerms: '4 gg lavorativi',
    },
    {
      id: 'sup-arredo-nord',
      name: 'Arredo Bagno Nord SpA',
      category: 'Arredo bagno',
      orderEmail: 'ordini@arredobagnonord-demo.it',
      agentEmail: 'commerciale@arredobagnonord-demo.it',
      phone: '0434 567890',
      paymentTerms: 'Ri.Ba 60/90 gg',
      deliveryTerms: '10 gg lavorativi',
    },
  ];

  const products: Product[] = [
    { id: 'prod-stone-60', code: 'CN-STONE-60', description: 'Pietra di Ostuni', format: '60x60', m2PerBox: 1.44, boxesInStock: 42, totalSqm: 60.48, category: 'gres', priceNet: 28.5, priceGross: 34.77, supplier: 'Ceramica Nord Srl', minStock: 15, location: 'A1-01' },
    { id: 'prod-calacatta-120', code: 'CN-MARM-120', description: 'Calacatta Lux', format: '120x60', m2PerBox: 2.16, boxesInStock: 8, totalSqm: 17.28, category: 'gres', priceNet: 42, priceGross: 51.24, supplier: 'Ceramica Nord Srl', minStock: 12, location: 'A1-02' },
    { id: 'prod-rovere-120', code: 'GI-WOOD-20', description: 'Rovere Natural', format: '20x120', m2PerBox: 1.26, boxesInStock: 36, totalSqm: 45.36, category: 'gres', priceNet: 31, priceGross: 37.82, supplier: 'Gres Italia Distribuzione', minStock: 10, location: 'A2-01' },
    { id: 'prod-cemento-80', code: 'GI-CEM-80', description: 'Cemento Grigio', format: '80x80', m2PerBox: 1.92, boxesInStock: 24, totalSqm: 46.08, category: 'gres', priceNet: 26, priceGross: 31.72, supplier: 'Gres Italia Distribuzione', minStock: 8, location: 'A2-02' },
    { id: 'prod-jolly-10', code: 'PD-JOLLY-10', description: 'Profilo Jolly Alluminio 10mm', format: '260cm', m2PerBox: 1, boxesInStock: 118, totalSqm: 118, category: 'profili', unitType: 'BOX', priceNet: 8.12, priceGross: 9.91, supplier: 'Profili & Design SpA', minStock: 40, location: 'B1-01' },
    { id: 'prod-coppia-8', code: 'PD-COPPIA-8', description: 'Copriprofilo 8mm', format: '250cm', m2PerBox: 1, boxesInStock: 76, totalSqm: 76, category: 'profili', unitType: 'BOX', priceNet: 6.4, priceGross: 7.81, supplier: 'Profili & Design SpA', minStock: 30, location: 'B1-02' },
    { id: 'prod-lavabo-60', code: 'RL-LAVABO-60', description: 'Lavabo sospeso 60cm', format: '60cm', m2PerBox: 1, boxesInStock: 11, totalSqm: 11, category: 'sanitari', unitType: 'PIECE', priceNet: 185, priceGross: 225.7, supplier: 'Rubinetteria Lombarda', minStock: 4, location: 'C1-01' },
    { id: 'prod-miscelatore', code: 'RL-MIX-CROMO', description: 'Miscelatore lavabo Cromo', format: '—', m2PerBox: 1, boxesInStock: 26, totalSqm: 26, category: 'sanitari', unitType: 'PIECE', priceNet: 89, priceGross: 108.58, supplier: 'Rubinetteria Lombarda', minStock: 8, location: 'C1-02' },
    { id: 'prod-colla-flex', code: 'AP-FLEX-WH', description: 'Colla flex bianca 25kg', format: '25kg', m2PerBox: 1, boxesInStock: 5, totalSqm: 5, category: 'adesivi', unitType: 'BOX', priceNet: 14.5, priceGross: 17.69, supplier: 'Profili & Design SpA', minStock: 12, location: 'D1-01' },
    { id: 'prod-stucco', code: 'AP-STUCCO-GR', description: 'Stucco cementizio grigio 5kg', format: '5kg', m2PerBox: 1, boxesInStock: 48, totalSqm: 48, category: 'adesivi', unitType: 'BOX', priceNet: 9.8, priceGross: 11.96, supplier: 'Profili & Design SpA', minStock: 15, location: 'D1-02' },
  ];

  const clients: Client[] = [
    { id: 'cli-001', type: 'COMPANY', name: 'Edilizia Veneta Srl', vatNumber: 'IT04123456789', email: 'acquisti@edilveneta-demo.it', phone: '041 5567890', address: 'Via Roma 45', city: 'Padova', zip: '35100', province: 'PD' },
    { id: 'cli-002', type: 'PRIVATE', name: 'Giulia', surname: 'Conti', taxId: 'CNTGLI85M41F205X', email: 'giulia.conti@email-demo.it', phone: '347 1122334', address: 'Corso Garibaldi 12', city: 'Verona', zip: '37121', province: 'VR' },
    { id: 'cli-003', type: 'COMPANY', name: 'Studio Arch. Ferraro', vatNumber: 'IT02876543210', email: 'progetti@ferraro-arch-demo.it', phone: '045 9988776', address: 'Piazza Erbe 3', city: 'Verona', zip: '37121', province: 'VR' },
    { id: 'cli-004', type: 'PRIVATE', name: 'Marco', surname: 'Bellini', taxId: 'BLLMRC78H15L781Z', email: 'marco.bellini@email-demo.it', phone: '333 4455667', address: 'Via Mazzini 88', city: 'Vicenza', zip: '36100', province: 'VI' },
    { id: 'cli-005', type: 'COMPANY', name: 'Ristrutturazioni Delta', vatNumber: 'IT01234560987', email: 'ordini@delta-ristr-demo.it', phone: '049 3344556', address: 'Viale della Scienza 19', city: 'Padova', zip: '35127', province: 'PD' },
    { id: 'cli-006', type: 'PRIVATE', name: 'Elena', surname: 'Moretti', taxId: 'MRTELN92D45G224Y', email: 'elena.moretti@email-demo.it', phone: '328 7766554', city: 'Treviso', zip: '31100', province: 'TV' },
  ];

  const catalogProducts: CatalogProduct[] = [
    { id: 'cat-stone-60', internalId: 'PROD-000101', supplierCode: 'STONE60', name: 'Pietra di Ostuni 60x60', supplierId: 'sup-ceramica-nord', supplier: suppliers[0], unit: 'mq', unitsPerBox: 1.44, inventoryProductId: 'prod-stone-60', format: '60x60', description: 'Gres effetto pietra', baseNetPrice: 28.5, showSalePrice: true, inventoryProduct: { id: 'prod-stone-60', code: 'CN-STONE-60', description: 'Pietra di Ostuni', boxesInStock: 42, totalSqm: 60.48 } },
    { id: 'cat-rovere-120', internalId: 'PROD-000102', supplierCode: 'WOOD20', name: 'Rovere Natural 20x120', supplierId: 'sup-gres-italia', supplier: suppliers[2], unit: 'mq', unitsPerBox: 1.26, inventoryProductId: 'prod-rovere-120', format: '20x120', baseNetPrice: 31, showSalePrice: true, inventoryProduct: { id: 'prod-rovere-120', code: 'GI-WOOD-20', description: 'Rovere Natural', boxesInStock: 36, totalSqm: 45.36 } },
    { id: 'cat-jolly-10', internalId: 'PROD-000103', supplierCode: 'ALQL10', name: 'Profilo Jolly Alluminio 10mm', supplierId: 'sup-profili-design', supplier: suppliers[1], unit: 'box', unitsPerBox: 25, inventoryProductId: 'prod-jolly-10', baseNetPrice: 8.12, showSalePrice: true, inventoryProduct: { id: 'prod-jolly-10', code: 'PD-JOLLY-10', description: 'Profilo Jolly Alluminio 10mm', boxesInStock: 118, totalSqm: 118 } },
  ];

  const purchaseRequests: PurchaseRequest[] = [
    { id: 'pr-001', internalId: 'OA-2026-0042', supplierId: 'sup-profili-design', supplier: suppliers[1], status: 'WAITING_REPLY', createdAt: datetimeFromToday(-12, 11, 20), items: [{ id: 'pri-001', catalogProductId: 'cat-jolly-10', quantity: 40, unit: 'box', expectedNetPrice: 8.12, catalogProduct: catalogProducts[2] }] },
    { id: 'pr-002', internalId: 'OA-2026-0038', supplierId: 'sup-ceramica-nord', supplier: suppliers[0], status: 'RECEIVED', createdAt: datetimeFromToday(-45, 9, 15), items: [{ id: 'pri-002', catalogProductId: 'cat-stone-60', quantity: 30, unit: 'mq', expectedNetPrice: 28.5, catalogProduct: catalogProducts[0] }] },
  ];

  const shipments: Shipment[] = [
    { id: 'ship-001', purchaseRequestId: 'pr-002', date: monthsFromToday(-4, 18), documentNumber: 'DDT 1247/2026', supplier: 'Ceramica Nord Srl', status: 'CONFIRMED', totalBoxes: 20, totalSqm: 28.8, items: [{ productCode: 'CN-STONE-60', description: 'Pietra di Ostuni', format: '60x60', category: 'gres', quantityBoxes: 20, quantitySqm: 28.8, m2PerBox: 1.44, unitNetPrice: 18.5, lineTotalNet: 532.8 }] },
    { id: 'ship-002', date: monthsFromToday(-3, 8), documentNumber: 'DDT 892/2026', supplier: 'Gres Italia Distribuzione', status: 'CONFIRMED', totalBoxes: 15, totalSqm: 18.9, items: [{ productCode: 'GI-WOOD-20', description: 'Rovere Natural', format: '20x120', category: 'gres', quantityBoxes: 15, quantitySqm: 18.9, m2PerBox: 1.26, unitNetPrice: 21, lineTotalNet: 396.9 }] },
    { id: 'ship-003', date: daysFromToday(-5), documentNumber: 'DDT 445/2026', supplier: 'Profili & Design SpA', purchaseRequestId: 'pr-001', status: 'PROVISIONAL', totalBoxes: 40, totalSqm: 40, items: [{ productCode: 'PD-JOLLY-10', description: 'Profilo Jolly Alluminio 10mm', format: '260cm', category: 'profili', quantityBoxes: 40, quantitySqm: 40, unitNetPrice: 8.12, lineTotalNet: 324.8 }] },
  ];

  const locations: WarehouseLocation[] = [
    { id: 'loc-a1-01', code: 'A1-01', label: 'Corridoio A — Scaffale 1', aisle: 'A', rack: '1', slot: '01', isActive: true },
    { id: 'loc-a1-02', code: 'A1-02', label: 'Corridoio A — Scaffale 2', aisle: 'A', rack: '1', slot: '02', isActive: true },
    { id: 'loc-a2-01', code: 'A2-01', label: 'Corridoio A — Scaffale 3', aisle: 'A', rack: '2', slot: '01', isActive: true },
    { id: 'loc-b1-01', code: 'B1-01', label: 'Corridoio B — Profili', aisle: 'B', rack: '1', slot: '01', isActive: true },
    { id: 'loc-receiving', code: 'RECEIVING', label: 'Area ricevimento', aisle: null, rack: null, slot: null, isActive: true },
  ];

  const pallets: Pallet[] = [
    { id: 'pal-001', code: 'PLT-240301', productId: 'prod-stone-60', quantityBoxes: 12, quantitySqm: 17.28, shipmentId: 'ship-001', location: 'A1-01', status: 'AVAILABLE' },
    { id: 'pal-002', code: 'PLT-240302', productId: 'prod-stone-60', quantityBoxes: 8, quantitySqm: 11.52, shipmentId: 'ship-001', location: 'A1-01', status: 'AVAILABLE' },
    { id: 'pal-003', code: 'PLT-240401', productId: 'prod-rovere-120', quantityBoxes: 10, quantitySqm: 12.6, shipmentId: 'ship-002', location: 'A2-01', status: 'AVAILABLE' },
    { id: 'pal-004', code: 'PLT-240501', productId: 'prod-jolly-10', quantityBoxes: 40, quantitySqm: 40, shipmentId: 'ship-003', location: 'RECEIVING', status: 'TO_CHECK' },
  ];

  const stockMovements: StockMovement[] = [
    { id: 'sm-001', type: 'SHIPMENT_IN', productId: 'prod-stone-60', qtyBoxesDelta: 20, qtySqmDelta: 28.8, refShipmentId: 'ship-001', createdAt: datetimeFromToday(-120, 14, 30), note: 'Carico DDT 1247/2026', shipment: { id: 'ship-001', documentNumber: 'DDT 1247/2026', status: 'CONFIRMED' } },
    { id: 'sm-002', type: 'SHIPMENT_IN', productId: 'prod-rovere-120', qtyBoxesDelta: 15, qtySqmDelta: 18.9, refShipmentId: 'ship-002', createdAt: datetimeFromToday(-90, 10, 0), note: 'Carico DDT 892/2026', shipment: { id: 'ship-002', documentNumber: 'DDT 892/2026', status: 'CONFIRMED' } },
    { id: 'sm-003', type: 'ORDER_OUT', productId: 'prod-stone-60', qtyBoxesDelta: -6, qtySqmDelta: -8.64, refOrderId: 'ord-003', createdAt: datetimeFromToday(-60, 16, 0), note: 'Scarico ordine #2026-0003' },
    { id: 'sm-004', type: 'ORDER_OUT', productId: 'prod-rovere-120', qtyBoxesDelta: -4, qtySqmDelta: -5.04, refOrderId: 'ord-005', createdAt: datetimeFromToday(-28, 11, 30), note: 'Scarico ordine #2026-0005' },
  ];

  const prod = (id: string) => products.find((x) => x.id === id)!;
  const cli = (id: string) => clients.find((x) => x.id === id)!;

  const orders: Order[] = [
    { id: 'ord-001', orderNumber: `#${year}-0001`, date: monthsFromToday(-5, 6), clientId: 'cli-001', clientName: cli('cli-001').name, clientAddress: cli('cli-001').address, clientCity: cli('cli-001').city, clientZip: cli('cli-001').zip, clientProvince: cli('cli-001').province, clientTaxId: cli('cli-001').vatNumber, clientPhone: cli('cli-001').phone, clientEmail: cli('cli-001').email, items: [orderItem(prod('prod-stone-60'), 8, 34.77, 'cat-stone-60')], delivery: { method: 'DELIVERY', date: monthsFromToday(-5, 12), city: 'Padova', address: cli('cli-001').address }, payment: grossPayment(399.5, 1), status: 'DELIVERED' },
    { id: 'ord-002', orderNumber: `#${year}-0002`, date: monthsFromToday(-4, 14), clientId: 'cli-002', clientName: `${cli('cli-002').name} ${cli('cli-002').surname}`, clientCity: cli('cli-002').city, clientTaxId: cli('cli-002').taxId, clientPhone: cli('cli-002').phone, clientEmail: cli('cli-002').email, items: [orderItem(prod('prod-jolly-10'), 6, 9.91)], delivery: { method: 'PICKUP', date: monthsFromToday(-4, 20) }, payment: grossPayment(59.46, 1), status: 'CLOSED' },
    { id: 'ord-003', orderNumber: `#${year}-0003`, date: monthsFromToday(-3, 9), clientId: 'cli-003', clientName: cli('cli-003').name, clientCity: cli('cli-003').city, clientTaxId: cli('cli-003').vatNumber, clientEmail: cli('cli-003').email, items: [orderItem(prod('prod-stone-60'), 6, 34.77, 'cat-stone-60')], delivery: { method: 'DELIVERY', date: monthsFromToday(-3, 16), city: 'Verona' }, payment: grossPayment(299.6, 1), status: 'DELIVERED' },
    { id: 'ord-004', orderNumber: `#${year}-0004`, date: monthsFromToday(-2, 21), clientId: 'cli-004', clientName: `${cli('cli-004').name} ${cli('cli-004').surname}`, clientCity: cli('cli-004').city, clientTaxId: cli('cli-004').taxId, clientPhone: cli('cli-004').phone, items: [orderItem(prod('prod-calacatta-120'), 3, 51.24)], delivery: { method: 'PICKUP' }, payment: grossPayment(331.5, 0.5), status: 'READY' },
    { id: 'ord-005', orderNumber: `#${year}-0005`, date: monthsFromToday(-1, 11), clientId: 'cli-005', clientName: cli('cli-005').name, clientCity: cli('cli-005').city, clientTaxId: cli('cli-005').vatNumber, clientEmail: cli('cli-005').email, items: [orderItem(prod('prod-rovere-120'), 4, 37.82, 'cat-rovere-120')], delivery: { method: 'DELIVERY', date: daysFromToday(3), city: 'Padova' }, payment: grossPayment(190.5, 0.3), status: 'CONFIRMED' },
    { id: 'ord-006', orderNumber: `#${year}-0006`, date: monthsFromToday(-1, 25), clientId: 'cli-006', clientName: `${cli('cli-006').name} ${cli('cli-006').surname}`, clientCity: cli('cli-006').city, clientTaxId: cli('cli-006').taxId, clientEmail: cli('cli-006').email, items: [orderItem(prod('prod-lavabo-60'), 1, 225.7), orderItem(prod('prod-miscelatore'), 1, 108.58)], delivery: { method: 'DELIVERY', date: daysFromToday(5), city: 'Treviso' }, payment: grossPayment(334.28, 0), status: 'SCHEDULED' },
    { id: 'ord-007', orderNumber: `#${year}-0007`, date: daysFromToday(-18), clientId: 'cli-001', clientName: cli('cli-001').name, clientCity: cli('cli-001').city, clientTaxId: cli('cli-001').vatNumber, items: [orderItem(prod('prod-cemento-80'), 5, 31.72)], delivery: { method: 'DELIVERY', date: daysFromToday(-10), city: 'Padova' }, payment: grossPayment(304.5, 1), status: 'DELIVERED' },
    { id: 'ord-008', orderNumber: `#${year}-0008`, date: daysFromToday(-12), clientId: 'cli-003', clientName: cli('cli-003').name, clientCity: cli('cli-003').city, clientTaxId: cli('cli-003').vatNumber, items: [orderItem(prod('prod-stucco'), 10, 11.96), orderItem(prod('prod-colla-flex'), 4, 17.69)], delivery: { method: 'PICKUP' }, payment: grossPayment(190.4, 1), status: 'CLOSED' },
    { id: 'ord-009', orderNumber: `#${year}-0009`, date: daysFromToday(-8), clientId: 'cli-002', clientName: `${cli('cli-002').name} ${cli('cli-002').surname}`, clientCity: cli('cli-002').city, items: [orderItem(prod('prod-rovere-120'), 6, 37.82, 'cat-rovere-120')], delivery: { method: 'DELIVERY', date: daysFromToday(2), city: 'Verona' }, payment: grossPayment(285.8, 0.4), status: 'CONFIRMED' },
    { id: 'ord-010', orderNumber: `#${year}-0010`, date: daysFromToday(-3), clientId: 'cli-005', clientName: cli('cli-005').name, clientCity: cli('cli-005').city, clientTaxId: cli('cli-005').vatNumber, items: [orderItem(prod('prod-stone-60'), 10, 34.77, 'cat-stone-60')], delivery: { method: 'DELIVERY', date: daysFromToday(7), city: 'Padova' }, payment: grossPayment(499.4, 0), status: 'PENDING' },
    { id: 'ord-011', orderNumber: `#${year}-0011`, date: daysFromToday(-1), clientId: 'cli-004', clientName: `${cli('cli-004').name} ${cli('cli-004').surname}`, clientCity: cli('cli-004').city, items: [orderItem(prod('prod-coppia-8'), 8, 7.81)], delivery: { method: 'PICKUP' }, payment: grossPayment(62.48, 0), status: 'DRAFT' },
    { id: 'ord-012', orderNumber: `#${year}-0012`, date: daysFromToday(0), clientId: 'cli-006', clientName: `${cli('cli-006').name} ${cli('cli-006').surname}`, clientCity: cli('cli-006').city, items: [orderItem(prod('prod-calacatta-120'), 2, 51.24)], delivery: { method: 'PICKUP', date: daysFromToday(4) }, payment: grossPayment(221, 0), status: 'PENDING' },
  ];

  const supplierInvoices: SupplierInvoice[] = [
    { id: 'inv-001', supplierId: 'sup-ceramica-nord', supplier: suppliers[0], invoiceNumber: 'FT 8842/2026', amount: 532.8, dueDate: daysFromToday(12), invoiceDate: monthsFromToday(-4, 20), isPaid: false, payments: [{ id: 'pay-inv-001', invoiceId: 'inv-001', label: 'Rata unica', dueDate: daysFromToday(12), amount: 532.8, isPaid: false, sortOrder: 0 }] },
    { id: 'inv-002', supplierId: 'sup-gres-italia', supplier: suppliers[2], invoiceNumber: 'FT 1204/2026', amount: 396.9, dueDate: daysFromToday(-8), invoiceDate: monthsFromToday(-3, 10), isPaid: false, payments: [{ id: 'pay-inv-002', invoiceId: 'inv-002', label: 'Rata unica', dueDate: daysFromToday(-8), amount: 396.9, isPaid: false, sortOrder: 0 }] },
    { id: 'inv-003', supplierId: 'sup-profili-design', supplier: suppliers[1], invoiceNumber: 'FT 331/2026', amount: 1240, dueDate: daysFromToday(25), invoiceDate: monthsFromToday(-2, 5), isPaid: true, payments: [{ id: 'pay-inv-003', invoiceId: 'inv-003', label: 'Saldo', dueDate: daysFromToday(-15), amount: 1240, isPaid: true, sortOrder: 0 }] },
  ];

  const emails: EmailMessageSummary[] = [
    { id: 'em-001', subject: 'DDT n. 445/2026 — Profili & Design SpA', from: 'logistica@profilidesign-demo.it', to: 'magazzino@flexius.it', date: datetimeFromToday(-5, 8, 42), category: 'DDT', workflowStatus: 'IMPORTED', isRead: false, direction: 'IN', hasAttachments: true, supplierId: 'sup-profili-design', purchaseRequestId: 'pr-001', shipmentId: 'ship-003' },
    { id: 'em-002', subject: 'Conferma spedizione lavabi — DDT in arrivo', from: 'ordini@rublombarda-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-2, 15, 10), category: 'DDT', workflowStatus: 'ACTION_REQUIRED', isRead: false, direction: 'IN', hasAttachments: true, supplierId: 'sup-rub-lombarda' },
    { id: 'em-003', subject: 'Re: Ordine OA-2026-0042 — disponibilità profili jolly', from: 'bianchi@profilidesign-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-11, 10, 5), category: 'Fornitori', workflowStatus: 'WAITING_REPLY', isRead: true, direction: 'IN', hasAttachments: false, supplierId: 'sup-profili-design', purchaseRequestId: 'pr-001' },
    { id: 'em-004', subject: 'Richiesta preventivo bagno completo', from: 'giulia.conti@email-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-4, 9, 30), category: 'Clienti', workflowStatus: 'ACTION_REQUIRED', isRead: false, direction: 'IN', hasAttachments: false, clientId: 'cli-002' },
    { id: 'em-005', subject: 'Ordine confermato #2026-0009 — consegna Verona', from: 'ufficio@flexius.it', to: 'giulia.conti@email-demo.it', date: datetimeFromToday(-7, 14, 0), category: 'Clienti', workflowStatus: 'HANDLED', isRead: true, direction: 'OUT', hasAttachments: false, clientId: 'cli-002', orderId: 'ord-009' },
    { id: 'em-006', subject: 'Listino aggiornato gres 2026 — Gres Italia', from: 'verdi@grestalia-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-20, 11, 0), category: 'Fornitori', workflowStatus: 'TO_CLASSIFY', isRead: true, direction: 'IN', hasAttachments: true, supplierId: 'sup-gres-italia' },
    { id: 'em-007', subject: 'Sollecito pagamento FT 1204/2026', from: 'amministrazione@grestalia-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-1, 9, 0), category: 'Fornitori', workflowStatus: 'ACTION_REQUIRED', isRead: false, direction: 'IN', hasAttachments: true, supplierId: 'sup-gres-italia', invoiceId: 'inv-002' },
    { id: 'em-008', subject: 'Progetto rivestimento showroom — materiali', from: 'progetti@ferraro-arch-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-6, 16, 45), category: 'Clienti', workflowStatus: 'LINKED', isRead: true, direction: 'IN', hasAttachments: true, clientId: 'cli-003' },
    { id: 'em-009', subject: 'Fattura 1897/2026 — Arredo Bagno Nord SpA', from: 'ordini@arredobagnonord-demo.it', to: 'ufficio@flexius.it', date: datetimeFromToday(-12, 10, 15), category: 'Fornitori', workflowStatus: 'ACTION_REQUIRED', isRead: false, direction: 'IN', hasAttachments: true, supplierId: 'sup-arredo-nord' },
  ];

  const emailTasks: EmailTask[] = [
    { id: 'et-001', title: 'Confermare DDT Profili & Design (445/2026)', description: 'Verificare colli e mettere in stock profili jolly', dueDate: daysFromToday(1), isCompleted: false, emailMessageId: 'em-001', createdAt: datetimeFromToday(-5, 9, 0), updatedAt: datetimeFromToday(-5, 9, 0), emailMessage: { id: 'em-001', subject: emails[0].subject, from: emails[0].from, date: emails[0].date } },
    { id: 'et-002', title: 'Rispondere a Giulia Conti — preventivo bagno', dueDate: daysFromToday(2), isCompleted: false, emailMessageId: 'em-004', createdAt: datetimeFromToday(-4, 10, 0), updatedAt: datetimeFromToday(-4, 10, 0), emailMessage: { id: 'em-004', subject: emails[3].subject, from: emails[3].from, date: emails[3].date } },
    { id: 'et-003', title: 'Sollecitare pagamento Gres Italia FT 1204', dueDate: daysFromToday(0), isCompleted: false, emailMessageId: 'em-007', createdAt: datetimeFromToday(-1, 9, 30), updatedAt: datetimeFromToday(-1, 9, 30), emailMessage: { id: 'em-007', subject: emails[6].subject, from: emails[6].from, date: emails[6].date } },
  ];

  return {
    materialCategories,
    products,
    clients,
    orders,
    shipments,
    pallets,
    locations,
    suppliers,
    catalogProducts,
    purchaseRequests,
    supplierInvoices,
    stockMovements,
    emails,
    emailTasks,
    orderSeq: orders.length,
  };
}

export const DEMO_EMAIL_BODIES: Record<string, string> = {
  'em-001': `<p>Buongiorno,</p><p>In allegato il DDT n. <strong>445/2026</strong> relativo all'ordine OA-2026-0042 (40 colli Profilo Jolly 10mm).</p><p>La merce è stata affidata al corriere ieri pomeriggio.</p><p>Cordiali saluti,<br/>Ufficio Logistica — Profili & Design SpA</p>`,
  'em-002': `<p>Spett.le Flexius Showroom,</p><p>Confermiamo la spedizione di <strong>4 lavabi</strong> e <strong>2 miscelatori</strong>. In allegato DDT provvisorio n. 118/2026.</p><p>Rubinetteria Lombarda</p>`,
  'em-003': `<p>Confermiamo disponibilità per 40 colli profilo jolly 10mm. Spedizione prevista entro 48 ore.</p><p>Marco Bianchi — Profili & Design</p>`,
  'em-004': `<p>Avrei bisogno di un preventivo per rifacimento bagno ~6 mq: gres, profili e sanitari. Grazie!</p><p>Giulia Conti</p>`,
  'em-007': `<p>Con riferimento alla fattura <strong>FT 1204/2026</strong> (€ 396,90) non risultano pagamenti registrati. In allegato copia del documento.</p><p>Vi preghiamo di provvedere.</p><p>Gres Italia Distribuzione</p>`,
  'em-009': `<p>Spett.le Flexius Showroom,</p><p>In allegato fattura n. <strong>1897/2026</strong> relativa a mobiletti, sanitari e box doccia.</p><p>DDT di riferimento: BW/2026/001897.</p><p>Cordiali saluti,<br/>Arredo Bagno Nord SpA</p>`,
};

export const DEMO_EMAIL_ATTACHMENTS: Record<string, Array<Record<string, unknown>>> = {
  'em-001': [{ id: 'att-em-001', filename: 'DDT-445-2026-Profili-Design.pdf', mimeType: 'application/pdf', fileSize: 284000, documentStatus: 'IMPORTED', detectedType: 'DDT', linkedShipmentId: 'ship-003', linkedSupplierId: 'sup-profili-design', demoDocumentId: 'doc-ship-003' }],
  'em-002': [{ id: 'att-em-002', filename: 'DDT-118-2026-Rub-Lombarda.pdf', mimeType: 'application/pdf', fileSize: 312000, documentStatus: 'TO_IMPORT', detectedType: 'DDT', linkedSupplierId: 'sup-rub-lombarda', demoDocumentId: 'doc-ship-004' }],
  'em-006': [{ id: 'att-em-006', filename: 'Listino-Gres-Italia-2026.pdf', mimeType: 'application/pdf', fileSize: 890000, documentStatus: 'TO_CLASSIFY', detectedType: 'LISTINO', linkedSupplierId: 'sup-gres-italia', demoDocumentId: 'doc-listino-gres' }],
  'em-007': [{ id: 'att-em-007', filename: 'Fattura-1204-2026-Gres-Italia.pdf', mimeType: 'application/pdf', fileSize: 245000, documentStatus: 'ARCHIVED', detectedType: 'FATTURA', linkedSupplierId: 'sup-gres-italia', linkedInvoiceId: 'inv-002', demoDocumentId: 'doc-ship-001' }],
  'em-009': [{ id: 'att-em-009', filename: 'Fattura-1897-2026-Arredo-Bagno-Nord.pdf', mimeType: 'application/pdf', fileSize: 368000, documentStatus: 'TO_IMPORT', detectedType: 'FATTURA+DDT', linkedSupplierId: 'sup-arredo-nord', demoDocumentId: 'doc-mobiletti-001' }],
};

/** Immutable snapshot used to restore attachments after demo idle reset. */
export const DEMO_EMAIL_ATTACHMENTS_INITIAL = structuredClone(DEMO_EMAIL_ATTACHMENTS);
