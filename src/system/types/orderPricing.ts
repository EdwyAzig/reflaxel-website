import type { CollectionType } from './catalog';
import type { Order, OrderItem } from '../types';

export type OrderPricingLineStatus = 'confirmed' | 'tbd' | 'omaggio' | 'hidden' | 'no_cost_data';
export type OrderPricingCostSource = 'catalog' | 'excluded_tiles' | 'missing' | 'inventory_only';

export interface OrderPricingLine {
  lineIndex: number;
  productId: string;
  productCode: string;
  description: string;
  format: string;
  quantityBoxes: number;
  quantitySqm: number;
  billingSqm?: number;
  priceType: OrderItem['priceType'] | string;
  lineStatus: OrderPricingLineStatus;
  costSource: OrderPricingCostSource;
  isTile: boolean;
  collectionType?: CollectionType | string | null;
  supplierId?: string | null;
  supplierName?: string | null;
  catalogProductId?: string | null;
  costUnitNet: number | null;
  costTotalNet: number | null;
  suggestedUnitPriceGross: number | null;
  orderUnitPrice: number;
  orderTotalPrice: number;
  marginNet: number | null;
  marginPercent: number | null;
  inventoryPriceGross?: number | null;
  quantityLabel: string;
}

export interface OrderPricingBreakdown {
  orderId: string;
  orderNumber: string;
  clientName: string;
  date: string;
  status: Order['status'];
  lines: OrderPricingLine[];
  sellTotal: number;
  costTotalNet: number;
  marginNet: number;
  marginPercent: number | null;
  linesWithCost: number;
  linesWithoutCost: number;
  linesTbd: number;
}

export interface OrderPricingSummaryRow {
  orderId: string;
  orderNumber: string;
  clientName: string;
  date: string;
  status: Order['status'];
  sellTotal: number;
  costTotalNet: number;
  marginNet: number;
  marginPercent: number | null;
  lineCount: number;
  linesWithCost: number;
  linesWithoutCost: number;
  linesTbd: number;
}

export interface OrderPricingSummaryResponse {
  orders: OrderPricingSummaryRow[];
  commercial: {
    defaultMarkup: number;
    defaultVat: number;
  };
}
