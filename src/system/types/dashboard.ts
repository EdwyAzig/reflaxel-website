import type { Order } from '../types';
import type { SupplierInvoicesSummary } from '../services/api';

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'READY'
  | 'SCHEDULED'
  | 'DELIVERED'
  | 'CLOSED'
  | 'CANCELLED';

export interface DashboardStats {
  sales: {
    thisMonthRevenue: number;
    prevMonthRevenue: number;
    trendPct: number | null;
    ordersThisMonth: number;
    avgOrderValue: number;
    revenueByMonth: { month: string; revenue: number; orders: number }[];
  };
  receivables: {
    totalOpen: number;
    overdueCount: number;
  };
  payables: SupplierInvoicesSummary;
  orders: {
    pipeline: Record<OrderStatus, number>;
    recent: Order[];
  };
  deliveries: {
    today: number;
    thisWeek: number;
    upcoming: {
      id: string;
      orderId: string;
      orderNumber: string;
      clientName: string;
      scheduledAt: string;
      status: string;
      city?: string;
    }[];
  };
  inventory: {
    totalBoxes: number;
    totalSqm: number;
    productsInStock: number;
    lowStockCount: number;
    provisionalDdtCount: number;
    stockByCategory: { slug: string; label: string; boxes: number; sqm: number }[];
  };
  wms: {
    palletsWithoutLocation: number;
    openQuickOrders: number;
  };
  purchases: {
    awaitingReply: number;
    incomingMaterial: number;
    supplierFollowUps: number;
  };
  email: {
    toWork: number;
    documents: number;
    supplierFollowUps: number;
    unclassified: number;
  };
  catalog: {
    totalProducts: number;
    qualityIssues: number;
    topIssues: { label: string; count: number; tab: string; filter?: string }[];
  };
  updatedAt: string;
}

export interface DashboardExtras {
  email: DashboardStats['email'];
  catalog: DashboardStats['catalog'];
  updatedAt: string;
}

export interface DashboardNavigateOptions {
  tab: string;
  view?: string;
  filter?: string;
}
