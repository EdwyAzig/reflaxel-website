/**
 * In-memory mock API for the website demo copy of the CMS.
 * The real HTTP client lives in api.http.ts (not used here).
 */
import type {
  Client,
  MaterialCategory,
  Order,
  Pallet,
  Product,
  Shipment,
  StockMovement,
  Lead,
  LeadStatus,
} from '../types';
import type { EmailMessageSummary } from '../types';
import type { CatalogProduct, PurchaseRequest, Supplier, SupplierInvoice } from './api.http';
import type { DashboardExtras, DashboardStats } from '../types/dashboard';
import type {
  OrganizationFeatures,
  OrganizationIntegrations,
  OrganizationProfile,
} from '../types/organizationSettings';
import type { UserPreferences, UserPreferencesUpdate } from '../types/userPreferences';
import {
  buildDashboardStats,
  createInitialDemoState,
  demoEffectiveSettings,
  type DemoState,
} from '../demo/seedData';
import { DEMO_EMAIL_ATTACHMENTS } from '../demo/buildDemoSeed';
import { demoYear } from '../demo/demoDateUtils';
import {
  demoEmailSuggestions,
  enrichDemoEmail,
  filterDemoEmailsByView,
} from '../demo/demoEmailHelpers';
import { DEFAULT_DEMO_USER, DEMO_USERS } from '../demo/demoConfig';
import {
  queryDemoVaultDocuments,
  buildDemoEmailVaultDocuments,
  setDemoVaultOverride,
} from '../demo/demoVaultDocuments';
import { resolveDemoSupplierDocument } from '../demo/supplierDocuments/DemoVaultDocumentPreview';
import {
  previewDemoVaultDocumentParse,
  processDemoVaultDocument,
  confirmDemoVaultDocumentLines,
} from '../demo/demoDocumentParser';
import {
  confirmDemoShipmentInStock,
  updateDemoProvisionalShipment,
} from '../demo/demoDocumentApply';
import { enrichShipmentFromProducts } from '../utils/inventoryHelpers';
import { resetDemoSandboxMutables } from '../demo/demoResetHelpers';
import { touchDemoActivity } from '../demo/demoIdleSession';
import type { PackageTier } from '@/data/types';
import { applyDemoPlanToSettings } from '../demo/demoPlan';
import {
  getDemoSelectedPlanId,
  initDemoPlanFromStorage,
  setDemoSelectedPlanId,
} from '../demo/demoPlanSession';

initDemoPlanFromStorage();
applyDemoPlanToSettings(getDemoSelectedPlanId(), demoEffectiveSettings);

export type {
  CatalogProduct,
  PurchaseRequest,
  Supplier,
  SupplierInvoice,
  SupplierInvoicePayment,
  SupplierInvoicesSummary,
} from './api.http';

export function apiUrl(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

export function clearEmailCache() {
  // no-op in demo
}

let authToken: string | null = 'demo-token';
let state: DemoState = createInitialDemoState();

const demoLeads: Lead[] = [
  {
    id: 'lead-demo-1',
    name: 'Laura Ferrari',
    company: 'Edil Ferrari Srl',
    email: 'laura@edilferrari.it',
    phone: '+39 333 1234567',
    message: 'Vorrei una demo del gestionale per il nostro showroom.',
    package: 'professional',
    source: 'website',
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'flexius-demo',
    status: 'NEW',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    notes: [],
  },
];

function clone<T>(value: T): T {
  return structuredClone(value);
}

function nextOrderNumber(): string {
  state.orderSeq += 1;
  return `#${demoYear()}-${String(state.orderSeq).padStart(4, '0')}`;
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function findProduct(id: string) {
  return state.products.find((p) => p.id === id);
}

function recalcProductTotals(product: Product): Product {
  const m2 = product.m2PerBox || 1;
  return {
    ...product,
    totalSqm: Math.round(product.boxesInStock * m2 * 100) / 100,
  };
}

function palletsWithProducts(): Pallet[] {
  return state.pallets.map((p) => ({
    ...p,
    product: p.productId ? findProduct(p.productId) ?? null : null,
  }));
}

function dashboardStats() {
  return buildDashboardStats(
    state.orders,
    state.products,
    state.pallets,
    state.catalogProducts.length,
    state.shipments,
    state.supplierInvoices,
    state.emails,
    state.purchaseRequests,
    state.materialCategories,
  );
}

function deductStockForOrder(order: Order) {
  for (const item of order.items) {
    const product = findProduct(item.productId);
    if (!product) continue;
    product.boxesInStock = Math.max(0, product.boxesInStock - item.quantityBoxes);
    recalcProductTotals(product);
    const movement: StockMovement = {
      id: uid('sm'),
      type: 'ORDER_OUT',
      productId: product.id,
      qtyBoxesDelta: -item.quantityBoxes,
      qtySqmDelta: -item.quantitySqm,
      refOrderId: order.id,
      createdAt: new Date().toISOString(),
      note: `Scarico ordine ${order.orderNumber}`,
    };
    state.stockMovements.unshift(movement);
    // Aggiorna catalogo collegato
    const cat = state.catalogProducts.find((c) => c.inventoryProductId === product.id);
    if (cat?.inventoryProduct) {
      cat.inventoryProduct = {
        ...cat.inventoryProduct,
        boxesInStock: product.boxesInStock,
        totalSqm: product.totalSqm,
      };
    }
  }
}

async function ok<T>(value: T): Promise<T> {
  return clone(value);
}

const noopList = async () => [] as unknown[];
const noopObj = async () => ({ ok: true }) as Record<string, unknown>;

export const serverUtils = {
  getServerUrl: () => '',
  getServerInfo: () => ({ url: '', discoveredAt: new Date().toISOString() }),
  resetServerCache: async () => ({ url: '' }),
  setServerUrl: (_url: string) => {},
  getAttachmentUrl: (fileUrl: string) => fileUrl || '',
};

const implementedCore = {
  health: () => ok({ ok: true, time: new Date().toISOString() }),

  login: async (email: string, _password: string) => {
    const user =
      Object.values(DEMO_USERS).find((u) => u.email === email) ?? DEFAULT_DEMO_USER;
    authToken = 'demo-token';
    localStorage.setItem('wmsToken', authToken);
    state.currentUserId = user.id;
    return ok({ token: authToken, user });
  },

  getCurrentUser: async () => {
    const user =
      Object.values(DEMO_USERS).find((u) => u.id === state.currentUserId) ?? DEFAULT_DEMO_USER;
    return ok({ ...user, isActive: true });
  },

  getAuthToken: () => authToken || localStorage.getItem('wmsToken'),

  logout: () => {
    authToken = null;
    localStorage.removeItem('wmsToken');
    localStorage.removeItem('aldem_jwt');
  },

  getPreferences: () => ok(state.preferences),

  updatePreferences: async (patch: UserPreferencesUpdate) => {
    state.preferences = { ...state.preferences, ...patch, updatedAt: new Date().toISOString() };
    return ok(state.preferences);
  },

  getEffectiveSettings: () => ok(demoEffectiveSettings),

  getOrganization: () => ok(demoEffectiveSettings.organization),

  updateOrganization: async (payload: {
    profile?: Partial<OrganizationProfile>;
    settings?: Partial<NonNullable<OrganizationProfile['settings']>>;
  }) => {
    const org = demoEffectiveSettings.organization;
    if (payload.profile) Object.assign(org, payload.profile);
    if (payload.settings && org.settings) Object.assign(org.settings, payload.settings);
    return ok(org);
  },

  getIntegrations: (): Promise<OrganizationIntegrations> =>
    ok({
      smtpHost: null,
      smtpPort: null,
      smtpUser: null,
      smtpPassSet: false,
      imapHost: null,
      imapPort: null,
      imapUser: null,
      imapPassSet: false,
      geminiKeysSet: false,
      source: 'none',
    }),

  updateIntegrations: async () => {},
  testIntegrations: async () => ok({ smtp: false, imap: false, errors: {} }),

  getFeatures: () => ok(demoEffectiveSettings.features),

  updateFeatures: async (patch: Partial<OrganizationFeatures>) => {
    Object.assign(demoEffectiveSettings.features, patch);
    return ok(demoEffectiveSettings.features);
  },

  updateProfile: async (payload: { name: string }) => {
    demoEffectiveSettings.organization.name = payload.name;
    return ok({ ok: true });
  },

  getProducts: (_since?: string) => ok(state.products),
  createProduct: async (payload: Partial<Product>) => {
    const product = recalcProductTotals({
      id: uid('prod'),
      code: payload.code || 'NEW',
      description: payload.description || 'Nuovo prodotto',
      format: payload.format || '',
      m2PerBox: payload.m2PerBox ?? 1,
      boxesInStock: payload.boxesInStock ?? 0,
      totalSqm: 0,
      category: payload.category || 'porcelain',
      priceNet: payload.priceNet ?? 0,
      priceGross: payload.priceGross ?? 0,
      ...payload,
    } as Product);
    state.products.unshift(product);
    return ok(product);
  },
  updateProduct: async (id: string, payload: Partial<Product>) => {
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error('Prodotto non trovato');
    state.products[idx] = recalcProductTotals({ ...state.products[idx], ...payload });
    return ok(state.products[idx]);
  },
  deleteProduct: async (id: string) => {
    state.products = state.products.filter((p) => p.id !== id);
    return ok({ ok: true });
  },
  getProductSets: () => ok(state.products.filter((p) => p.unitType === 'SET')),
  getProductSet: async (id: string) => {
    const p = findProduct(id);
    if (!p) throw new Error('Set non trovato');
    return ok({ ...p, availableQty: p.boxesInStock });
  },
  createProductSet: noopList,
  updateProductSet: noopList,
  deleteProductSet: noopObj,

  getClients: (_since?: string) => ok(state.clients),

  getLeads: async (status?: string) => {
    const list = status ? demoLeads.filter((l) => l.status === status) : demoLeads;
    return ok(clone(list));
  },

  updateLead: async (id: string, payload: { status?: LeadStatus; note?: string }) => {
    const lead = demoLeads.find((l) => l.id === id);
    if (!lead) throw new Error('Lead not found');
    if (payload.status) lead.status = payload.status;
    if (payload.note?.trim()) {
      lead.notes = lead.notes ?? [];
      lead.notes.unshift({
        id: uid('note'),
        body: payload.note.trim(),
        createdAt: new Date().toISOString(),
      });
    }
    lead.updatedAt = new Date().toISOString();
    return ok(clone(lead));
  },

  convertLead: async (id: string) => {
    const lead = demoLeads.find((l) => l.id === id);
    if (!lead) throw new Error('Lead not found');
    if (lead.clientId) throw new Error('Lead già convertito');
    const client: Client = {
      id: uid('client'),
      type: lead.company ? 'COMPANY' : 'PRIVATE',
      name: lead.company?.trim() || lead.name.split(' ')[0] || lead.name,
      surname: lead.company ? undefined : lead.name.split(' ').slice(1).join(' ') || undefined,
      email: lead.email,
      phone: lead.phone ?? undefined,
    };
    state.clients.unshift(client);
    lead.status = 'CONVERTED';
    lead.clientId = client.id;
    lead.updatedAt = new Date().toISOString();
    return ok({ ok: true, client: clone(client), lead: clone(lead) });
  },

  createClient: async (payload: Partial<Client>) => {
    const client = { id: uid('cli'), type: 'PRIVATE' as const, name: payload.name || 'Cliente', ...payload };
    state.clients.unshift(client as Client);
    return ok(client as Client);
  },
  updateClient: async (id: string, payload: Partial<Client>) => {
    const idx = state.clients.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error('Cliente non trovato');
    state.clients[idx] = { ...state.clients[idx], ...payload };
    return ok(state.clients[idx]);
  },
  deleteClient: async (id: string) => {
    state.clients = state.clients.filter((c) => c.id !== id);
    return ok({ ok: true });
  },
  getClientPriceHistory: noopList,

  getMaterialCategories: (): Promise<MaterialCategory[]> => ok(state.materialCategories),
  createMaterialCategory: noopList,
  updateMaterialCategory: noopList,
  deleteMaterialCategory: noopObj,

  getOrders: (_since?: string) => ok(state.orders),
  createOrder: async (payload: Omit<Order, 'id'> & { id?: string }) => {
    const order: Order = {
      ...payload,
      id: payload.id || uid('ord'),
      orderNumber: payload.orderNumber || nextOrderNumber(),
      date: payload.date || new Date().toISOString().slice(0, 10),
    };
    state.orders.unshift(order);
    return ok({ order, products: state.products });
  },
  updateOrder: async (id: string, payload: Partial<Order>) => {
    const idx = state.orders.findIndex((o) => o.id === id);
    if (idx < 0) throw new Error('Ordine non trovato');
    state.orders[idx] = { ...state.orders[idx], ...payload };
    return ok({ order: state.orders[idx], products: state.products });
  },
  confirmOrder: async (id: string, _forceConfirm: boolean | string = false) => {
    const idx = state.orders.findIndex((o) => o.id === id);
    if (idx < 0) throw new Error('Ordine non trovato');
    const order = state.orders[idx];
    if (order.status !== 'CONFIRMED' && order.status !== 'CANCELLED') {
      deductStockForOrder(order);
    }
    state.orders[idx] = { ...order, status: 'CONFIRMED' };
    return ok({ order: state.orders[idx], products: state.products });
  },
  cancelOrder: async (id: string, reason?: string) => {
    const idx = state.orders.findIndex((o) => o.id === id);
    if (idx < 0) throw new Error('Ordine non trovato');
    state.orders[idx] = { ...state.orders[idx], status: 'CANCELLED' };
    return ok({
      order: state.orders[idx],
      products: state.products,
      message: reason || 'Annullato',
    });
  },
  deleteOrder: async (id: string) => {
    state.orders = state.orders.filter((o) => o.id !== id);
    return ok({ ok: true });
  },

  getShipments: (_since?: string) => ok(state.shipments),
  createShipment: async (payload: Omit<Shipment, 'id'> & { id?: string }) => {
    const items = payload.items ?? [];
    const enriched = enrichShipmentFromProducts(
      { ...payload, items, status: 'PROVISIONAL' } as Shipment,
      state.products,
      state.materialCategories,
    );
    const shipment: Shipment = {
      ...enriched,
      id: payload.id || uid('ship'),
      status: 'PROVISIONAL',
    };
    state.shipments.unshift(shipment);
    return ok({ shipment, products: clone(state.products) });
  },
  updateShipment: async (id: string, payload: Partial<Shipment>) => {
    const idx = state.shipments.findIndex((s) => s.id === id);
    if (idx < 0) throw new Error('DDT non trovato');
    const oldShipment = state.shipments[idx];
    if (oldShipment.status === 'CONFIRMED' && payload.status === 'PROVISIONAL') {
      throw new Error('Non puoi riportare a provvisorio un DDT confermato.');
    }

    const isConfirming = oldShipment.status === 'PROVISIONAL' && payload.status === 'CONFIRMED';
    const previousItems = [...oldShipment.items];
    let updated: Shipment = { ...oldShipment, ...payload };

    if (payload.items || isConfirming) {
      updated = enrichShipmentFromProducts(updated, state.products, state.materialCategories);
    }

    if (isConfirming) {
      state.shipments[idx] = updated;
      confirmDemoShipmentInStock(state, id);
      updated = state.shipments[idx];
    } else if (payload.items) {
      updated = updateDemoProvisionalShipment(state, updated, previousItems);
      state.shipments[idx] = updated;
    } else {
      state.shipments[idx] = updated;
    }

    return ok({ shipment: updated, products: clone(state.products) });
  },
  deleteShipment: async (id: string) => {
    const shipment = state.shipments.find((s) => s.id === id);
    if (!shipment) throw new Error('DDT non trovato');
    if (shipment.status === 'CONFIRMED') {
      throw new Error('Non è possibile eliminare un DDT confermato. Usa Annulla DDT per stornare lo stock.');
    }
    state.pallets = state.pallets.filter((p) => p.shipmentId !== id);
    state.shipments = state.shipments.filter((s) => s.id !== id);
    return ok({ ok: true, products: clone(state.products) });
  },
  getStockMovements: async (productId: string, limit = 50) =>
    ok(state.stockMovements.filter((m) => m.productId === productId).slice(0, limit)),

  getPallets: (_since?: string) => ok(palletsWithProducts()),
  getPalletByQrCode: async (qrCode: string) => {
    const pallet = state.pallets.find((p) => p.code === qrCode || p.code === qrCode.replace(/^PLT-/, 'PLT-'));
    if (!pallet) throw new Error('Bancale non trovato');
    return ok({ ...pallet, product: pallet.productId ? findProduct(pallet.productId) : null });
  },
  createPallet: async (qrCode: string) => {
    const pallet: Pallet = {
      id: uid('pal'),
      code: qrCode,
      productId: null,
      quantityBoxes: 0,
      status: 'TO_LABEL',
      location: 'RECEIVING',
    };
    state.pallets.unshift(pallet);
    return ok(pallet);
  },
  updatePallet: async (id: string, payload: Partial<Pallet>) => {
    const idx = state.pallets.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error('Bancale non trovato');
    state.pallets[idx] = { ...state.pallets[idx], ...payload };
    return ok(state.pallets[idx]);
  },
  deletePallet: async (id: string) => {
    state.pallets = state.pallets.filter((p) => p.id !== id);
    return ok({ ok: true });
  },
  createPalletLoad: noopObj,
  updatePalletLoadQty: noopObj,
  getNextPalletCode: async () => ok({ code: `PLT-${String(state.pallets.length + 45).padStart(5, '0')}` }),
  getPalletIssues: noopList,
  getShipmentAllocation: noopList,
  getPalletLabelData: noopObj,

  getQuickOrders: (status?: string, _since?: string) => {
    let list = state.quickOrders as Array<{ id: string; status?: string }>;
    if (status) list = list.filter((q) => q.status === status);
    return ok(list);
  },
  markQuickOrderSeen: async (id: string) => {
    state.quickOrders = (state.quickOrders as Array<{ id: string }>).filter((q) => q.id !== id);
    return ok({ ok: true });
  },
  convertQuickOrder: async (id: string) => {
    const qo = (state.quickOrders as Array<Record<string, unknown>>).find((q) => q.id === id);
    if (qo) {
      state.quickOrders = (state.quickOrders as Array<{ id: string }>).filter((q) => q.id !== id);
    }
    return ok({ ok: true, orderId: uid('ord') });
  },
  createQuickProduct: noopList,
  createQuickOrder: noopObj,
  createProvisionalOrder: noopObj,

  getDeliveries: async () => {
    const stats = dashboardStats();
    return ok(stats.deliveries.upcoming);
  },
  createDelivery: noopObj,
  updateDelivery: noopObj,

  getDashboardStats: async (_refresh = false): Promise<DashboardStats> => ok(dashboardStats()),

  getDashboardExtras: async (_refresh = false): Promise<DashboardExtras> => {
    const stats = dashboardStats();
    return ok({
      email: stats.email,
      catalog: stats.catalog,
      updatedAt: stats.updatedAt,
    });
  },

  getLocations: () => ok(state.locations),
  createLocation: async (payload: { code: string; label?: string; aisle?: string; rack?: string; slot?: string }) => {
    const loc = {
      id: uid('loc'),
      code: payload.code,
      label: payload.label ?? payload.code,
      aisle: payload.aisle ?? null,
      rack: payload.rack ?? null,
      slot: payload.slot ?? null,
      isActive: true,
    };
    state.locations.push(loc);
    return ok(loc);
  },
  updateLocation: noopList,
  deleteLocation: noopObj,
  getWarehouseMap: async () => ok({ floors: [], zones: [], racks: [], pallets: [] }),
  getWarehouseFloors: noopList,
  createWarehouseFloor: noopList,
  updateWarehouseFloor: noopList,
  deleteWarehouseFloor: noopObj,
  getWarehouseZones: noopList,
  createWarehouseZone: noopList,
  updateWarehouseZone: noopList,
  deleteWarehouseZone: noopObj,
  getLocationOccupancy: noopObj,

  getSuppliers: () => ok(state.suppliers),
  getSupplierContacts: () => ok(state.suppliers),
  getSupplier: async (id: string) => {
    const s = state.suppliers.find((x) => x.id === id);
    if (!s) throw new Error('Fornitore non trovato');
    return ok(s);
  },
  createSupplier: noopList,
  updateSupplier: noopList,
  deleteSupplier: noopObj,
  addSupplierEmail: noopObj,
  getSupplierEmails: noopList,
  deleteSupplierEmail: noopObj,

  getCatalogProducts: async (_params?: Record<string, string>) => ok(state.catalogProducts),
  getCatalogProduct: async (id: string) => {
    const p = state.catalogProducts.find((c) => c.id === id);
    if (!p) throw new Error('Prodotto catalogo non trovato');
    return ok(p);
  },
  getShowroomContext: async (catalogProductId: string) => {
    const cat = state.catalogProducts.find((c) => c.id === catalogProductId);
    if (!cat) throw new Error('Prodotto catalogo non trovato');
    const inv = cat.inventoryProductId ? findProduct(cat.inventoryProductId) : null;
    const pallets = state.pallets
      .filter((p) => p.productId === inv?.id)
      .map((p) => ({
        id: p.id,
        palletCode: p.code,
        location: p.location ?? null,
        status: p.status ?? 'AVAILABLE',
        boxesQty: p.quantityBoxes,
        sqmQty: p.quantitySqm ?? 0,
      }));
    return ok({
      catalogProduct: {
        id: cat.id,
        name: cat.name,
        format: cat.format,
        color: cat.color,
        imageUrl: cat.imageUrl,
        supplierCode: cat.supplierCode,
        collection: null,
      },
      linked: Boolean(inv),
      inventoryProduct: inv
        ? { id: inv.id, code: inv.code, boxesInStock: inv.boxesInStock, totalSqm: inv.totalSqm }
        : null,
      pallets,
      totals: {
        sqm: inv?.totalSqm ?? 0,
        boxes: inv?.boxesInStock ?? 0,
        palletCount: pallets.length,
      },
    });
  },
  createCatalogProduct: noopList,
  updateCatalogProduct: noopList,
  updateCatalogProductImages: noopList,
  deleteCatalogProduct: noopObj,

  getSupplierPricingConfig: noopObj,
  updateSupplierPricingSuppliers: noopObj,
  getSupplierPricingSummary: noopList,
  getSupplierPurchasePricingBreakdown: noopList,
  getSupplierInvoicePricingBreakdown: noopList,
  getSupplierShipmentPricingBreakdown: noopList,
  updateSupplierPricingPurchaseItem: noopObj,
  getSupplierPricingVaultIngestPreview: noopList,

  getSupplierInvoices: () => ok(state.supplierInvoices),
  getSupplierInvoicesSummary: async () => ok(dashboardStats().payables),
  createSupplierInvoice: async (payload: {
    supplierId: string;
    invoiceNumber: string;
    amount: number;
    invoiceDate?: string;
    notes?: string;
    payments?: Array<Partial<SupplierInvoicePayment>>;
  }) => {
    const supplier = state.suppliers.find((s) => s.id === payload.supplierId);
    const id = uid('inv');
    const payments: SupplierInvoicePayment[] = (payload.payments ?? []).map((p, index) => ({
      id: uid('pay'),
      invoiceId: id,
      label: p.label ?? `Rata ${index + 1}`,
      dueDate: p.dueDate ?? payload.invoiceDate ?? new Date().toISOString().slice(0, 10),
      amount: Number(p.amount) || 0,
      isPaid: p.isPaid === true,
      sortOrder: p.sortOrder ?? index,
    }));
    const invoice: SupplierInvoice = {
      id,
      supplierId: payload.supplierId,
      supplier,
      invoiceNumber: payload.invoiceNumber,
      amount: payload.amount,
      invoiceDate: payload.invoiceDate,
      dueDate: payments[0]?.dueDate ?? payload.invoiceDate ?? new Date().toISOString().slice(0, 10),
      isPaid: payments.length > 0 && payments.every((p) => p.isPaid),
      notes: payload.notes,
      payments,
    };
    state.supplierInvoices.unshift(invoice);
    return ok(invoice);
  },
  updateSupplierInvoice: async (
    id: string,
    payload: Partial<SupplierInvoice> & { payments?: Array<Partial<SupplierInvoicePayment>>; isPaid?: boolean },
  ) => {
    const idx = state.supplierInvoices.findIndex((i) => i.id === id);
    if (idx < 0) throw new Error('Fattura non trovata');
    const current = state.supplierInvoices[idx];
    let payments = current.payments;
    if (payload.payments) {
      payments = payload.payments.map((p, index) => ({
        id: p.id ?? uid('pay'),
        invoiceId: id,
        label: p.label ?? `Rata ${index + 1}`,
        dueDate: p.dueDate ?? current.dueDate,
        amount: Number(p.amount) || 0,
        isPaid: p.isPaid === true,
        sortOrder: p.sortOrder ?? index,
      }));
    } else if (payload.isPaid !== undefined && payments?.length) {
      payments = payments.map((p) => ({ ...p, isPaid: payload.isPaid === true }));
    }
    const updated: SupplierInvoice = {
      ...current,
      ...payload,
      payments,
      isPaid: payments?.length ? payments.every((p) => p.isPaid) : payload.isPaid ?? current.isPaid,
      dueDate: payments?.[0]?.dueDate ?? payload.dueDate ?? current.dueDate,
    };
    state.supplierInvoices[idx] = updated;
    return ok(updated);
  },
  updateSupplierInvoicePayment: async (paymentId: string, payload: { isPaid: boolean }) => {
    for (const invoice of state.supplierInvoices) {
      const payIdx = invoice.payments?.findIndex((p) => p.id === paymentId) ?? -1;
      if (payIdx < 0) continue;
      const payments = [...(invoice.payments ?? [])];
      payments[payIdx] = { ...payments[payIdx], isPaid: payload.isPaid };
      const updated: SupplierInvoice = {
        ...invoice,
        payments,
        isPaid: payments.every((p) => p.isPaid),
      };
      const invIdx = state.supplierInvoices.findIndex((i) => i.id === invoice.id);
      state.supplierInvoices[invIdx] = updated;
      return ok(updated);
    }
    throw new Error('Rata non trovata');
  },
  deleteSupplierInvoice: async (id: string) => {
    state.supplierInvoices = state.supplierInvoices.filter((i) => i.id !== id);
    return ok({ ok: true });
  },

  getInventoryDocuments: async (options?: {
    filter?: string;
    source?: 'UPLOAD' | 'EMAIL';
    search?: string;
    limit?: number;
    offset?: number;
  }) => ok(queryDemoVaultDocuments(state, options)),
  getShipmentDocuments: async (shipmentId: string) =>
    ok({
      items: buildDemoEmailVaultDocuments(state).filter((d) => d.linkedShipmentId === shipmentId),
    }),
  getInvoiceDocuments: async (invoiceId: string) =>
    ok({
      items: buildDemoEmailVaultDocuments(state).filter((d) => d.linkedInvoiceId === invoiceId),
    }),
  fetchInventoryDocumentBlob: async (id: string, source: 'EMAIL' | 'UPLOAD') => {
    const vaultDoc = buildDemoEmailVaultDocuments(state).find((d) => d.id === id && d.source === source);
    if (source === 'EMAIL' && vaultDoc && resolveDemoSupplierDocument(vaultDoc)) {
      throw new Error('Usa l\'anteprima integrata — il documento è identico a quello in Inbox');
    }
    throw new Error('Anteprima non disponibile in demo');
  },
  uploadInventoryDocuments: async () => ok({ items: [], count: 0 }),
  processInventoryDocument: async (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    options?: { supplierId?: string; forceAi?: boolean; reprocess?: boolean },
  ) => {
    const doc = buildDemoEmailVaultDocuments(state).find((d) => d.id === id && d.source === source);
    if (!doc) throw new Error('Documento non trovato');
    return ok(processDemoVaultDocument(state, doc, options));
  },
  batchProcessInventoryDocuments: async (payload?: {
    documents?: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>;
    limit?: number;
  }) => {
    const pending = queryDemoVaultDocuments(state, { filter: 'PENDING', source: 'EMAIL' }).items;
    const docs =
      payload?.documents?.length
        ? payload.documents
        : pending.slice(0, payload?.limit ?? 20).map((d) => ({ id: d.id, source: d.source as 'EMAIL' | 'UPLOAD' }));
    const results: Array<{ id: string; source: string; ok: boolean; filename?: string; error?: string }> = [];
    let succeeded = 0;
    let failed = 0;
    for (const d of docs) {
      const doc = buildDemoEmailVaultDocuments(state).find((x) => x.id === d.id && x.source === d.source);
      if (!doc) {
        failed += 1;
        results.push({ ...d, ok: false, error: 'Documento non trovato' });
        continue;
      }
      try {
        const result = processDemoVaultDocument(state, doc, {});
        if (result.ok) {
          succeeded += 1;
          results.push({ ...d, ok: true, filename: doc.filename });
        } else {
          failed += 1;
          results.push({ ...d, ok: false, filename: doc.filename, error: 'Elaborazione fallita' });
        }
      } catch (e: unknown) {
        failed += 1;
        results.push({
          ...d,
          ok: false,
          filename: doc.filename,
          error: e instanceof Error ? e.message : 'Errore',
        });
      }
    }
    return ok({
      processed: docs.length,
      succeeded,
      failed,
      results,
    });
  },
  batchArchiveInventoryDocuments: async (documents: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>) =>
    ok({
      archived: documents.length,
      failed: 0,
      results: documents.map((d) => ({ ...d, ok: true })),
    }),
  batchSetInventoryDocumentType: async () => ok({ updated: 0, failed: 0 }),
  archiveInventoryDocument: async () => ok({ ok: true }),
  inventoryDocumentPreviewUrl: (id: string, source: 'EMAIL' | 'UPLOAD') =>
    apiUrl(`/api/inventory/documents/${id}/preview?source=${source}`),
  markInventoryDocumentVerified: async () => ok({ ok: true, userVerified: true }),
  setInventoryDocumentType: async (id: string, source: 'EMAIL' | 'UPLOAD', detectedType: string) => {
    const doc = buildDemoEmailVaultDocuments(state).find((d) => d.id === id && d.source === source);
    if (!doc) throw new Error('Documento non trovato');
    setDemoVaultOverride(id, { detectedType });
    return ok({ ok: true, detectedType });
  },
  setInventoryDocumentSupplier: async () => ok({ ok: true }),
  linkInventoryDocumentInvoice: async () => ok({ ok: true }),
  previewInventoryDocumentParse: async (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    options?: { supplierId?: string; forceAi?: boolean; detectedType?: string },
  ) => {
    const doc = buildDemoEmailVaultDocuments(state).find((d) => d.id === id && d.source === source);
    if (!doc) return ok({ ok: false });
    return ok(previewDemoVaultDocumentParse(doc, options));
  },
  confirmInventoryDocumentLines: async (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    payload: Parameters<typeof confirmDemoVaultDocumentLines>[2],
  ) => {
    const doc = buildDemoEmailVaultDocuments(state).find((d) => d.id === id && d.source === source);
    if (!doc) throw new Error('Documento non trovato');
    return ok(confirmDemoVaultDocumentLines(state, doc, payload));
  },
  getSupplierParseProfile: async (supplierId: string) =>
    ok({
      profile: {
        supplierId,
        combinedFatturaDdt: supplierId === 'sup-gres-italia',
        combinedSeenCount: supplierId === 'sup-gres-italia' ? 4 : 1,
        docsSeenCount: 12,
        aiNeededCount: 0,
        parserCorrectCount: 11,
        deterministicTrust: 0.92,
        ddtRefPatterns: ['DDT n. {n}', '{n}/{year}'],
        layout: { engine: 'deterministic-demo' },
      },
      parserTrusted: true,
      templateCount: 1,
      templates: [],
      lineMemoryCount: 18,
      hasLineMemory: true,
    }),

  getEmails: async (
    _category?: string,
    searchTerm?: string,
    options?: {
      view?: string;
      forceFull?: boolean;
      limit?: number;
      offset?: number;
      paginated?: boolean;
    },
  ) => {
    let list = filterDemoEmailsByView([...state.emails], options?.view);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (e) =>
          e.subject?.toLowerCase().includes(q) ||
          e.from?.toLowerCase().includes(q) ||
          e.to?.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const enriched = list.map((e) => enrichDemoEmail(e, state.suppliers, state.clients));
    const paginated = options?.paginated === true || options?.offset !== undefined;
    if (paginated) {
      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? 80;
      return ok({
        emails: enriched.slice(offset, offset + limit),
        total: enriched.length,
        hasMore: offset + limit < enriched.length,
      });
    }
    return ok(enriched);
  },
  getEmail: async (id: string) => {
    const email = state.emails.find((e) => e.id === id);
    if (!email) throw new Error('Email non trovata');
    return ok(enrichDemoEmail(email, state.suppliers, state.clients));
  },
  getEmailThread: async (id: string) => {
    const email = state.emails.find((e) => e.id === id);
    if (!email) throw new Error('Email non trovata');
    return ok(enrichDemoEmail(email, state.suppliers, state.clients));
  },
  resyncAttachments: async (id: string) => {
    const email = state.emails.find((e) => e.id === id);
    if (!email) throw new Error('Email non trovata');
    const updatedEmail = enrichDemoEmail(email, state.suppliers, state.clients);
    return ok({ success: true, updatedEmail });
  },
  syncEmails: async (_limit = 20, _folder = 'INBOX') =>
    ok({ synced: 0, skipped: true, message: 'Demo — dati già in memoria' }),
  getEmailSyncStatus: async () =>
    ok({
      syncing: false,
      lastSync: new Date().toISOString(),
      lastSyncCompletedAt: new Date().toISOString(),
      unread: state.emails.filter((e) => !e.isRead).length,
      lastSyncResult: { autoDdt: { processed: 0, created: 0, linked: 0, skipped: 0, errors: [] } },
    }),
  getEmailFolders: async (includeHidden = false) => {
    const folders = [
      { id: 'f1', slug: 'inbox', label: 'Posta in arrivo', icon: 'inbox', sortOrder: 0, isSystem: true, isHidden: false, count: state.emails.length },
      { id: 'f2', slug: 'suppliers', label: 'Fornitori', icon: 'truck', sortOrder: 1, isSystem: true, isHidden: false, count: state.emails.filter((e) => e.supplierId).length },
      { id: 'f3', slug: 'clients', label: 'Clienti', icon: 'users', sortOrder: 2, isSystem: true, isHidden: false, count: state.emails.filter((e) => e.clientId).length },
    ];
    if (includeHidden) {
      folders.push({ id: 'f4', slug: 'archive', label: 'Archivio', icon: 'archive', sortOrder: 3, isSystem: true, isHidden: true, count: 0 });
    }
    return ok(folders);
  },
  getEmailDocuments: async (options?: { scope?: 'received' | 'sent' | 'all'; limit?: number; offset?: number }) => {
    const scope = options?.scope ?? 'received';
    const documents: Array<Record<string, unknown>> = [];
    for (const email of state.emails) {
      if (scope === 'received' && email.direction !== 'IN') continue;
      if (scope === 'sent' && email.direction !== 'OUT') continue;
      const atts = DEMO_EMAIL_ATTACHMENTS[email.id] ?? [];
      for (const att of atts) {
        documents.push({
          ...att,
          emailMessageId: email.id,
          documentOrigin: email.direction === 'OUT' ? 'SENT' : 'RECEIVED',
          createdAt: email.date,
          emailMessage: {
            id: email.id,
            subject: email.subject,
            from: email.from,
            to: email.to,
            direction: email.direction,
            date: email.date,
            category: email.category,
            workflowStatus: email.workflowStatus,
          },
        });
      }
    }
    documents.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const offset = options?.offset ?? 0;
    const limit = options?.limit ?? 80;
    return ok({
      documents: documents.slice(offset, offset + limit),
      total: documents.length,
      hasMore: offset + limit < documents.length,
    });
  },
  getEmailSuggestions: async (id: string) => {
    const email = state.emails.find((e) => e.id === id);
    if (!email) return ok([]);
    return ok(demoEmailSuggestions(email));
  },
  getEmailOperationalStats: async () => ok(dashboardStats().email),
  getEmailUnreadStats: async () =>
    ok({ total: state.emails.filter((e) => !e.isRead).length }),
  updateEmail: async (id: string, patch: Partial<EmailMessageSummary>) => {
    const idx = state.emails.findIndex((e) => e.id === id);
    if (idx < 0) throw new Error('Email non trovata');
    state.emails[idx] = { ...state.emails[idx], ...patch };
    return ok(state.emails[idx]);
  },
  getEmailTasks: () => ok(state.emailTasks),
  createEmailTask: noopList,
  updateEmailTask: noopList,
  deleteEmailTask: noopObj,

  getPurchaseRequests: () => ok(state.purchaseRequests),
  getPurchaseRequest: async (id: string) => {
    const pr = state.purchaseRequests.find((p) => p.id === id);
    if (!pr) throw new Error('Ordine acquisto non trovato');
    return ok(pr);
  },
  createPurchaseRequest: noopList,
  updatePurchaseRequest: noopList,
  deletePurchaseRequest: noopObj,

  getUsers: noopList,
  createUser: noopList,
  updateUser: noopList,
  deleteUser: noopObj,

  uploadOrganizationLogo: noopObj,
  searchAddresses: noopList,
  globalSearch: async (query: string) => {
    const q = query.toLowerCase();
    const results: Array<{ type: string; id: string; label: string; tab?: string }> = [];
    for (const c of state.clients) {
      if (c.name.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q)) {
        results.push({ type: 'client', id: c.id, label: clientName(c), tab: 'clients' });
      }
    }
    for (const o of state.orders) {
      if (o.orderNumber.toLowerCase().includes(q) || o.clientName.toLowerCase().includes(q)) {
        results.push({ type: 'order', id: o.id, label: `${o.orderNumber} — ${o.clientName}`, tab: 'orders' });
      }
    }
    for (const p of state.products) {
      if (p.code.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) {
        results.push({ type: 'product', id: p.id, label: `${p.code} — ${p.description}`, tab: 'inventory' });
      }
    }
    return ok(results.slice(0, 20));
  },
};

function clientName(c: Client): string {
  return c.type === 'PRIVATE' && c.surname ? `${c.name} ${c.surname}` : c.name;
}

type HttpApi = typeof import('./api.http').api;

export const api: HttpApi = new Proxy(implementedCore, {
  get(target, prop, receiver) {
    if (prop in target) {
      return Reflect.get(target, prop, receiver);
    }
    const name = String(prop);
    if (name.startsWith('get') || name.startsWith('list') || name.startsWith('search')) {
      return async () => [];
    }
    return async () => ({ ok: true });
  },
}) as HttpApi;

export function resetDemoState() {
  resetDemoSandboxMutables();
  applyDemoPlanToSettings(getDemoSelectedPlanId(), demoEffectiveSettings);
  state = createInitialDemoState();
  authToken = 'demo-token';
  localStorage.setItem('wmsToken', authToken);
  touchDemoActivity();
}

export function setDemoPlan(planId: PackageTier): OrganizationFeatures {
  if (!setDemoSelectedPlanId(planId)) {
    return demoEffectiveSettings.features;
  }
  return applyDemoPlanToSettings(planId, demoEffectiveSettings);
}

export function setDemoUserId(userId: string) {
  state.currentUserId = userId;
}
