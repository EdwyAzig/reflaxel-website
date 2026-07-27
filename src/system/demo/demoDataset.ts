/**
 * Demo state bootstrap + dashboard stats computed from in-memory mock data.
 * Dates are regenerated on each session via buildDemoSeed() (anchored to today).
 */
import type {
  Client,
  MaterialCategory,
  Order,
  Pallet,
  Product,
  Shipment,
  StockMovement,
  WarehouseLocation,
  EmailMessageSummary,
  EmailTask,
} from '../types';
import type { CatalogProduct, PurchaseRequest, Supplier, SupplierInvoice } from '../services/api.http';
import type { DashboardStats } from '../types/dashboard';
import type { EffectiveSettings } from '../types/organizationSettings';
import { DEFAULT_FEATURES } from '../types/organizationSettings';
import { DEFAULT_PREFERENCES, type UserPreferences } from '../types/userPreferences';
import type { SupplierInvoicesSummary } from '../services/api.http';
import { DEFAULT_DEMO_USER } from './demoConfig';
import { buildDemoSeed } from './buildDemoSeed';
import { MONTH_LABELS, demoToday, isoDate, monthKey } from './demoDateUtils';

export const EMPTY_PAYABLES: SupplierInvoicesSummary = {
  totalUnpaid: 0,
  unpaidCount: 0,
  totalPaid: 0,
  overdueCount: 0,
  dueSoonCount: 0,
  dueSoonAmount: 0,
  thisMonthCount: 0,
  thisMonthAmount: 0,
};

export const demoPreferences: UserPreferences = {
  ...DEFAULT_PREFERENCES,
  autoRefresh: false,
  theme: 'light',
  accent: 'indigo',
  updatedAt: new Date().toISOString(),
};

export const demoEffectiveSettings: EffectiveSettings = {
  organization: {
    id: 'org-demo',
    name: 'Flexius Showroom Manager',
    legalName: 'Flexius Industries Srl',
    vatNumber: 'IT01234567890',
    taxId: null,
    fiscalRegime: null,
    address: 'Via dell\'Industria 12',
    city: 'Padova',
    zip: '35100',
    province: 'PD',
    country: 'IT',
    phone: '049 1234567',
    email: 'ufficio@flexius.it',
    pec: 'flexius@pec-demo.it',
    website: 'https://flexius-demo.it',
    logoUrl: null,
    documentFooter: null,
    settings: {
      defaultMarkup: 55,
      defaultVat: 22,
      defaultSqmTolerance: 10,
      defaultMlTolerance: 10,
      allowUserCommercialOverrides: true,
      orderNumberPrefix: String(new Date().getFullYear()),
      supplierFollowupDays: 7,
      lowStockThreshold: 8,
      autoDdtImportFromEmail: true,
      features: { ...DEFAULT_FEATURES, showroomPublic: false },
    },
  },
  commercial: {
    defaultMarkup: 55,
    defaultVat: 22,
    defaultSqmTolerance: 10,
    defaultMlTolerance: 10,
    allowUserCommercialOverrides: true,
  },
  features: { ...DEFAULT_FEATURES, showroomPublic: false },
  canManageSettings: true,
  canViewOrganization: true,
  canOverrideCommercial: true,
};

/** Populated on createInitialDemoState — kept for legacy imports. */
export let demoMaterialCategories: MaterialCategory[] = [];
export let demoProducts: Product[] = [];
export let demoClients: Client[] = [];
export let demoOrders: Order[] = [];
export let demoShipments: Shipment[] = [];
export let demoPallets: Pallet[] = [];
export let demoLocations: WarehouseLocation[] = [];
export let demoSuppliers: Supplier[] = [];
export let demoCatalogProducts: CatalogProduct[] = [];
export let demoPurchaseRequests: PurchaseRequest[] = [];
export let demoSupplierInvoices: SupplierInvoice[] = [];
export let demoQuickOrders: unknown[] = [];
export let demoStockMovements: StockMovement[] = [];
export let demoEmails: EmailMessageSummary[] = [];
export let demoEmailTasks: EmailTask[] = [];
export let demoPayables = EMPTY_PAYABLES;

function computePayables(invoices: SupplierInvoice[]): SupplierInvoicesSummary {
  const today = isoDate(demoToday());
  let totalUnpaid = 0;
  let unpaidCount = 0;
  let totalPaid = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;
  let dueSoonAmount = 0;
  const monthPrefix = monthKey(today);

  for (const inv of invoices) {
    for (const pay of inv.payments ?? []) {
      if (pay.isPaid) {
        totalPaid += pay.amount;
      } else {
        totalUnpaid += pay.amount;
        unpaidCount += 1;
        if (pay.dueDate < today) overdueCount += 1;
        const dueInDays = (new Date(pay.dueDate).getTime() - new Date(today).getTime()) / 86400000;
        if (dueInDays >= 0 && dueInDays <= 14) {
          dueSoonCount += 1;
          dueSoonAmount += pay.amount;
        }
      }
    }
  }

  const thisMonthInvoices = invoices.filter((i) => i.invoiceDate?.startsWith(monthPrefix));
  const thisMonthAmount = thisMonthInvoices.reduce((s, i) => s + i.amount, 0);

  return {
    totalUnpaid: Math.round(totalUnpaid * 100) / 100,
    unpaidCount,
    totalPaid: Math.round(totalPaid * 100) / 100,
    overdueCount,
    dueSoonCount,
    dueSoonAmount: Math.round(dueSoonAmount * 100) / 100,
    thisMonthCount: thisMonthInvoices.length,
    thisMonthAmount: Math.round(thisMonthAmount * 100) / 100,
  };
}

function computeReceivables(orders: Order[]) {
  let totalOpen = 0;
  let overdueCount = 0;
  const today = isoDate(demoToday());

  for (const o of orders) {
    if (o.status === 'CANCELLED') continue;
    const paid = o.payment.history.reduce((s, t) => s + t.amount, 0);
    const balance = o.payment.totalAmount - paid;
    if (balance > 0.05) {
      totalOpen += balance;
      if (o.delivery.date && o.delivery.date < today && !['DELIVERED', 'CLOSED'].includes(o.status)) {
        overdueCount += 1;
      }
    }
  }

  return { totalOpen: Math.round(totalOpen * 100) / 100, overdueCount };
}

function revenueByMonth(orders: Order[]): { month: string; revenue: number; orders: number }[] {
  const now = demoToday();
  const months: { month: string; revenue: number; orders: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const monthOrders = orders.filter((o) => o.date.startsWith(key) && o.status !== 'CANCELLED');
    months.push({
      month: MONTH_LABELS[d.getMonth()],
      revenue: Math.round(monthOrders.reduce((s, o) => s + o.payment.totalAmount, 0) * 100) / 100,
      orders: monthOrders.length,
    });
  }
  return months;
}

export function buildDashboardStats(
  orders: Order[],
  products: Product[],
  pallets: Pallet[],
  catalogCount: number,
  shipments: Shipment[] = [],
  supplierInvoices: SupplierInvoice[] = [],
  emails: EmailMessageSummary[] = [],
  purchaseRequests: PurchaseRequest[] = [],
  categories: MaterialCategory[] = demoMaterialCategories,
): DashboardStats {
  const now = demoToday();
  const monthKeyStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const pipeline = orders.reduce(
    (acc, o) => {
      acc[o.status] += 1;
      return acc;
    },
    {
      DRAFT: 0,
      PENDING: 0,
      CONFIRMED: 0,
      READY: 0,
      SCHEDULED: 0,
      DELIVERED: 0,
      CLOSED: 0,
      CANCELLED: 0,
    } as Record<Order['status'], number>,
  );

  const thisMonthOrders = orders.filter((o) => o.date.startsWith(monthKeyStr) && o.status !== 'CANCELLED');
  const prevMonthOrders = orders.filter((o) => o.date.startsWith(prevKey) && o.status !== 'CANCELLED');
  const thisMonthRevenue = thisMonthOrders.reduce((s, o) => s + o.payment.totalAmount, 0);
  const prevMonthRevenue = prevMonthOrders.reduce((s, o) => s + o.payment.totalAmount, 0);
  const trendPct =
    prevMonthRevenue > 0
      ? Math.round(((thisMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 1000) / 10
      : null;

  const lowStock = products.filter((p) => (p.minStock ?? 0) > 0 && p.boxesInStock <= (p.minStock ?? 0));
  const payables = computePayables(supplierInvoices);
  const receivables = computeReceivables(orders);
  const todayStr = isoDate(now);

  const upcomingDeliveries = orders
    .filter(
      (o) =>
        o.delivery.method === 'DELIVERY' &&
        o.delivery.date &&
        o.delivery.date >= todayStr &&
        ['CONFIRMED', 'READY', 'SCHEDULED', 'PENDING'].includes(o.status),
    )
    .sort((a, b) => (a.delivery.date ?? '').localeCompare(b.delivery.date ?? ''))
    .slice(0, 6)
    .map((o) => ({
      id: `del-${o.id}`,
      orderId: o.id,
      orderNumber: o.orderNumber,
      clientName: o.clientName,
      scheduledAt: o.delivery.date!,
      status: o.status,
      city: o.delivery.city,
    }));

  const deliveriesToday = orders.filter(
    (o) => o.delivery.date === todayStr && o.delivery.method === 'DELIVERY' && o.status !== 'CANCELLED',
  ).length;

  const weekEnd = new Date(now);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const deliveriesThisWeek = orders.filter((o) => {
    if (!o.delivery.date || o.delivery.method !== 'DELIVERY' || o.status === 'CANCELLED') return false;
    const d = new Date(o.delivery.date);
    return d >= now && d <= weekEnd;
  }).length;

  return {
    sales: {
      thisMonthRevenue: Math.round(thisMonthRevenue * 100) / 100,
      prevMonthRevenue: Math.round(prevMonthRevenue * 100) / 100,
      trendPct,
      ordersThisMonth: thisMonthOrders.length,
      avgOrderValue: thisMonthOrders.length ? Math.round(thisMonthRevenue / thisMonthOrders.length) : 0,
      revenueByMonth: revenueByMonth(orders),
    },
    receivables,
    payables,
    orders: {
      pipeline,
      recent: [...orders]
        .filter((o) => o.status !== 'CANCELLED')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 8),
    },
    deliveries: {
      today: deliveriesToday,
      thisWeek: deliveriesThisWeek,
      upcoming: upcomingDeliveries,
    },
    inventory: {
      totalBoxes: products.reduce((s, p) => s + p.boxesInStock, 0),
      totalSqm: Math.round(products.reduce((s, p) => s + p.totalSqm, 0) * 100) / 100,
      productsInStock: products.filter((p) => p.boxesInStock > 0).length,
      lowStockCount: lowStock.length,
      provisionalDdtCount: shipments.filter((s) => s.status === 'PROVISIONAL').length,
      stockByCategory: categories.map((c) => ({
        slug: c.slug,
        label: c.label,
        boxes: products.filter((p) => p.category === c.slug).reduce((s, p) => s + p.boxesInStock, 0),
        sqm: Math.round(products.filter((p) => p.category === c.slug).reduce((s, p) => s + p.totalSqm, 0) * 100) / 100,
      })),
    },
    wms: {
      palletsWithoutLocation: pallets.filter((p) => !p.location || p.location === 'RECEIVING').length,
      openQuickOrders: 0,
    },
    purchases: {
      awaitingReply: purchaseRequests.filter((p) => p.status === 'WAITING_REPLY' || p.status === 'SENT').length,
      incomingMaterial: purchaseRequests.filter((p) =>
        ['CONFIRMED', 'DELIVERY_SCHEDULED', 'REPLY_RECEIVED'].includes(p.status),
      ).length,
      supplierFollowUps: purchaseRequests.filter((p) => p.status === 'WAITING_REPLY').length,
    },
    email: {
      toWork: emails.filter(
        (e) =>
          !e.isRead &&
          ['ACTION_REQUIRED', 'TO_CLASSIFY', 'NEW'].includes(e.workflowStatus ?? ''),
      ).length,
      documents: emails.filter((e) => e.hasAttachments && e.workflowStatus !== 'IMPORTED').length,
      supplierFollowUps: emails.filter(
        (e) => e.supplierId && ['WAITING_REPLY', 'ACTION_REQUIRED'].includes(e.workflowStatus ?? ''),
      ).length,
      unclassified: emails.filter((e) => e.workflowStatus === 'TO_CLASSIFY').length,
    },
    catalog: { totalProducts: catalogCount, qualityIssues: 0, topIssues: [] },
    updatedAt: new Date().toISOString(),
  };
}

export interface DemoState {
  currentUserId: string;
  preferences: UserPreferences;
  materialCategories: MaterialCategory[];
  products: Product[];
  clients: Client[];
  orders: Order[];
  shipments: Shipment[];
  pallets: Pallet[];
  quickOrders: unknown[];
  orderSeq: number;
  locations: WarehouseLocation[];
  suppliers: Supplier[];
  catalogProducts: CatalogProduct[];
  purchaseRequests: PurchaseRequest[];
  supplierInvoices: SupplierInvoice[];
  stockMovements: StockMovement[];
  emails: EmailMessageSummary[];
  emailTasks: EmailTask[];
}

function syncLegacyExports(seed: ReturnType<typeof buildDemoSeed>) {
  demoMaterialCategories = seed.materialCategories;
  demoProducts = seed.products;
  demoClients = seed.clients;
  demoOrders = seed.orders;
  demoShipments = seed.shipments;
  demoPallets = seed.pallets;
  demoLocations = seed.locations;
  demoSuppliers = seed.suppliers;
  demoCatalogProducts = seed.catalogProducts;
  demoPurchaseRequests = seed.purchaseRequests;
  demoSupplierInvoices = seed.supplierInvoices;
  demoStockMovements = seed.stockMovements;
  demoEmails = seed.emails;
  demoEmailTasks = seed.emailTasks;
  demoPayables = computePayables(seed.supplierInvoices);
}

export function createInitialDemoState(): DemoState {
  const seed = buildDemoSeed();
  syncLegacyExports(seed);

  return {
    currentUserId: DEFAULT_DEMO_USER.id,
    preferences: structuredClone(demoPreferences),
    materialCategories: structuredClone(seed.materialCategories),
    products: structuredClone(seed.products),
    clients: structuredClone(seed.clients),
    orders: structuredClone(seed.orders),
    shipments: structuredClone(seed.shipments),
    pallets: structuredClone(seed.pallets),
    quickOrders: [],
    orderSeq: seed.orderSeq,
    locations: structuredClone(seed.locations),
    suppliers: structuredClone(seed.suppliers),
    catalogProducts: structuredClone(seed.catalogProducts),
    purchaseRequests: structuredClone(seed.purchaseRequests),
    supplierInvoices: structuredClone(seed.supplierInvoices),
    stockMovements: structuredClone(seed.stockMovements),
    emails: structuredClone(seed.emails),
    emailTasks: structuredClone(seed.emailTasks),
  };
}
