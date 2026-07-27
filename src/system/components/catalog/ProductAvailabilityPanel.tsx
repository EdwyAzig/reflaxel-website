import React from 'react';
import { Package, Store } from 'lucide-react';
import type { AvailabilityStatus, CatalogProduct, PublicCatalogProduct } from '../../types/catalog';
import { AVAILABILITY_LABELS } from '../../types/catalog';

const BADGE_STYLES: Record<AvailabilityStatus, string> = {
  IN_STOCK: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ON_ORDER: 'bg-amber-100 text-amber-800 border-amber-200',
  MADE_TO_ORDER: 'bg-blue-100 text-blue-800 border-blue-200',
  UNKNOWN: 'bg-slate-100 text-slate-600 border-slate-200',
};

type ProductLike = CatalogProduct | PublicCatalogProduct;

interface Props {
  product: ProductLike;
  isAuthenticatedCustomer?: boolean;
  showStaffActions?: boolean;
  onLinkInventory?: () => void;
  onCreateInventory?: () => void;
  quoteButton?: React.ReactNode;
  variant?: 'default' | 'showroom';
}

function getAvailabilityStatus(product: ProductLike): AvailabilityStatus {
  const stockStatus = 'stock' in product && product.stock?.availabilityStatus;
  if (stockStatus) return stockStatus as AvailabilityStatus;
  if ('availabilityStatus' in product && product.availabilityStatus) {
    return product.availabilityStatus as AvailabilityStatus;
  }
  const inv = 'inventoryProduct' in product ? product.inventoryProduct : null;
  if (inv && inv.boxesInStock > 0) return 'IN_STOCK';
  return 'UNKNOWN';
}

export function ProductAvailabilityPanel({
  product,
  isAuthenticatedCustomer = false,
  showStaffActions = false,
  onLinkInventory,
  onCreateInventory,
  quoteButton,
  variant = 'default',
}: Props) {
  const status = getAvailabilityStatus(product);
  const soldInShowroom = 'soldInShowroom' in product ? product.soldInShowroom !== false : true;
  const onDisplay = 'onDisplay' in product ? Boolean(product.onDisplay) : false;
  const stock = 'stock' in product ? product.stock : null;
  const inventoryProduct = 'inventoryProduct' in product ? product.inventoryProduct : null;
  const hasInventoryLink = Boolean(
    ('inventoryProductId' in product && product.inventoryProductId)
    || inventoryProduct,
  );

  return (
    <div className={`rounded-2xl p-5 space-y-4 ${
      variant === 'showroom'
        ? 'bg-stone-50/80 border border-stone-200/60'
        : 'bg-white border border-slate-200'
    }`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${BADGE_STYLES[status]}`}>
          <Package size={12} />
          {variant === 'showroom' && status === 'UNKNOWN'
            ? 'Chiedi disponibilità'
            : AVAILABILITY_LABELS[status]}
        </span>
        {soldInShowroom && variant !== 'showroom' && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-900 text-white">
            <Store size={12} />
            Venduto in sede
          </span>
        )}
        {onDisplay && (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
            variant === 'showroom'
              ? 'bg-violet-100 text-violet-800 border border-violet-200'
              : 'bg-violet-100 text-violet-800 border border-violet-200'
          }`}>
            Esposto in showroom
          </span>
        )}
      </div>

      {variant === 'showroom' && soldInShowroom && !showStaffActions && (
        <p className="text-sm text-stone-600 text-center">
          Prodotto disponibile presso il nostro showroom
        </p>
      )}

      {isAuthenticatedCustomer && stock && stock.boxesInStock > 0 && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-1">Disponibilità magazzino</p>
          {stock.totalSqm > 0 && (
            <p className="text-2xl font-black text-emerald-900">{stock.totalSqm.toFixed(1)} m²</p>
          )}
          <p className="text-sm text-emerald-700 mt-1">{stock.boxesInStock} colli disponibili</p>
        </div>
      )}

      {showStaffActions && (
        <div className="space-y-2 text-sm">
          {inventoryProduct ? (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              Collegato a inventario: <strong>{inventoryProduct.code}</strong>
              {' '}· {inventoryProduct.boxesInStock} colli
            </div>
          ) : (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
              Non collegato a inventario
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {!hasInventoryLink && onCreateInventory && (
              <button type="button" onClick={onCreateInventory} className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm">
                Crea in inventario
              </button>
            )}
            {onLinkInventory && (
              <button type="button" onClick={onLinkInventory} className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm">
                Collega inventario
              </button>
            )}
          </div>
        </div>
      )}

      {quoteButton}
    </div>
  );
}

export function AvailabilityBadge({ status }: { status?: AvailabilityStatus | string | null }) {
  const key = (status || 'UNKNOWN') as AvailabilityStatus;
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${BADGE_STYLES[key] || BADGE_STYLES.UNKNOWN}`}>
      {AVAILABILITY_LABELS[key] || AVAILABILITY_LABELS.UNKNOWN}
    </span>
  );
}
