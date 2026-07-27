import React, { useState } from 'react';
import type { CatalogProduct, CatalogViewMode, PublicCatalogProduct } from '../../types/catalog';
import { COLLECTION_TYPE_LABELS, VISIBILITY_LABELS } from '../../types/catalog';
import { computePricing, formatEuro, getActiveCustomerPrice, pricingFromProduct } from '../../utils/catalogPricing';
import { api } from '../../services/api';
import { ProductTypeLayout } from './layouts/resolveLayout';

interface Props {
  product: CatalogProduct | PublicCatalogProduct;
  viewMode: CatalogViewMode;
  customerName?: string;
  isAuthenticatedCustomer?: boolean;
  siblingVariants?: PublicCatalogProduct[];
  currentProductId?: string;
  onSelectVariant?: (productId: string) => void;
  onRequestSupplier?: () => void;
  onLinkInventory?: () => void;
  onCreateInventory?: () => void;
  onAddToOrder?: () => void;
  onShowQR?: () => void;
}

function useCustomerPricing(product: CatalogProduct | PublicCatalogProduct) {
  const isPublic = 'showPrice' in product && !('supplierCode' in product);

  if (isPublic) {
    const pub = product as PublicCatalogProduct;
    return {
      isPublic: true,
      showPrice: pub.showPrice,
      customerPrice: pub.customerPrice ?? null,
    };
  }

  const fullProduct = product as CatalogProduct;
  const computed = computePricing(pricingFromProduct(fullProduct));
  const activePrice = getActiveCustomerPrice(fullProduct.pricing, computed);
  const showPrice = fullProduct.showSalePrice !== false
    && activePrice.mode !== 'INTERNAL'
    && activePrice.mode !== 'TBD';

  return {
    isPublic: false,
    showPrice,
    customerPrice: showPrice ? activePrice.price : null,
  };
}

export function ProductInternalView({
  product,
  onRequestSupplier,
  onLinkInventory,
  onCreateInventory,
  onAddToOrder,
  onShowQR,
}: Omit<Props, 'viewMode'> & { product: CatalogProduct }) {
  const computed = computePricing(pricingFromProduct(product));
  const activePrice = getActiveCustomerPrice(product.pricing, computed);
  const showPrice = product.showSalePrice !== false
    && activePrice.mode !== 'INTERNAL'
    && activePrice.mode !== 'TBD';

  return (
    <div className="space-y-8">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">{product.supplier?.name}</p>
          <h2 className="text-xl font-bold text-slate-900">{product.name}</h2>
          <p className="font-mono text-sm text-slate-500 mt-1">{product.supplierCode}</p>
        </div>
        {product.collectionRef && (
          <div className="text-sm">
            <span className="text-slate-500">Collezione: </span>
            <strong>{product.collectionRef.name}</strong>
            <span className="text-slate-400 ml-2">
              ({COLLECTION_TYPE_LABELS[product.collectionRef.type]})
            </span>
          </div>
        )}
        <div className="text-sm text-slate-600">{VISIBILITY_LABELS[product.visibility || 'DRAFT']}</div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-slate-500">Netto acquisto</div>
            <div className="font-bold font-mono">{formatEuro(computed.netPurchasePrice, product.unit)}</div>
          </div>
          <div>
            <div className="text-slate-500">Costo reale</div>
            <div className="font-bold font-mono">{formatEuro(computed.internalRealCost, product.unit)}</div>
          </div>
          <div>
            <div className="text-slate-500">Cliente ({activePrice.label})</div>
            <div className="font-bold font-mono text-emerald-700">
              {activePrice.mode === 'TBD' ? 'Da definire' : formatEuro(activePrice.price, product.unit)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Margine</div>
            <div className="font-bold font-mono">{formatEuro(computed.estimatedMargin, product.unit)}</div>
          </div>
        </div>
        {product.internalNotes && (
          <div className="text-sm bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <strong>Note interne:</strong> {product.internalNotes}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {onRequestSupplier && (
            <button onClick={onRequestSupplier} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium">
              Richiedi al fornitore
            </button>
          )}
          {onAddToOrder && (
            <button onClick={onAddToOrder} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium">
              Aggiungi a ordine
            </button>
          )}
          {onShowQR && (
            <button onClick={onShowQR} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium">
              QR
            </button>
          )}
        </div>
      </div>

      <ProductTypeLayout
        product={product}
        showPrice={showPrice}
        customerPrice={showPrice ? activePrice.price : null}
        showStaffActions
        onLinkInventory={onLinkInventory}
        onCreateInventory={onCreateInventory}
      />
    </div>
  );
}

export function ProductCustomerView({
  product,
  customerName,
  isAuthenticatedCustomer,
  siblingVariants = [],
  currentProductId,
  onSelectVariant,
}: {
  product: CatalogProduct | PublicCatalogProduct;
  customerName?: string;
  isAuthenticatedCustomer?: boolean;
  siblingVariants?: PublicCatalogProduct[];
  currentProductId?: string;
  onSelectVariant?: (productId: string) => void;
}) {
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteSent, setQuoteSent] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const { isPublic, showPrice, customerPrice } = useCustomerPricing(product);

  const handleRequestQuote = async () => {
    const pub = product as PublicCatalogProduct;
    const invId = pub.inventoryProductId;
    if (!invId) {
      setQuoteError('Prodotto non collegato al magazzino — contatta l\'ufficio per un preventivo.');
      return;
    }
    setQuoteBusy(true);
    setQuoteError(null);
    try {
      await api.createProvisionalOrder({
        clientName: customerName || 'Cliente showroom',
        note: `Richiesta preventivo da showroom — ${pub.name}${pub.format ? ` (${pub.format})` : ''}`,
        items: [{ productId: invId, quantitySqm: 1, quantityBoxes: 1 }],
      });
      setQuoteSent(true);
    } catch (e: unknown) {
      setQuoteError(e instanceof Error ? e.message : 'Errore invio richiesta');
    } finally {
      setQuoteBusy(false);
    }
  };

  const invLinked = isPublic ? Boolean((product as PublicCatalogProduct).inventoryProductId) : true;

  const variantSwitcher = siblingVariants.length > 0 && onSelectVariant ? (
    <div className="mb-6">
      <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Altre varianti</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          className="shrink-0 px-3 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white"
        >
          {(product as PublicCatalogProduct).format || (product as PublicCatalogProduct).name}
        </button>
        {siblingVariants.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelectVariant(v.id)}
            className={`shrink-0 px-3 py-2 rounded-xl text-sm font-medium border transition-colors min-h-[44px] ${
              v.id === currentProductId
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
            }`}
          >
            {v.format || v.color || v.name}
          </button>
        ))}
      </div>
    </div>
  ) : null;

  const quoteButton = isAuthenticatedCustomer && isPublic ? (
    <div className="text-center space-y-2">
      {quoteSent ? (
        <p className="text-emerald-700 font-bold">Richiesta inviata all&apos;ufficio. Ti contatteremo a breve.</p>
      ) : (
        <>
          {!invLinked && (
            <p className="text-xs text-stone-500">Preventivo online disponibile dopo collegamento al magazzino.</p>
          )}
          <button
            type="button"
            disabled={quoteBusy || !invLinked}
            onClick={handleRequestQuote}
            className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold disabled:opacity-50 min-h-[48px]"
          >
            {quoteBusy ? 'Invio...' : 'Richiedi preventivo'}
          </button>
          {quoteError && <p className="text-sm text-red-600">{quoteError}</p>}
        </>
      )}
    </div>
  ) : null;

  return (
    <>
      {variantSwitcher}
      <ProductTypeLayout
        product={product}
        showPrice={showPrice}
        customerPrice={customerPrice}
        isAuthenticatedCustomer={isAuthenticatedCustomer}
        quoteButton={quoteButton}
        variant="showroom"
      />
    </>
  );
}

export function CatalogProductDetailViews(props: Props) {
  if (props.viewMode === 'customer') {
    return (
      <ProductCustomerView
        product={props.product}
        customerName={props.customerName}
        isAuthenticatedCustomer={props.isAuthenticatedCustomer}
        siblingVariants={props.siblingVariants}
        currentProductId={props.currentProductId}
        onSelectVariant={props.onSelectVariant}
      />
    );
  }
  return (
    <ProductInternalView
      product={props.product as CatalogProduct}
      onRequestSupplier={props.onRequestSupplier}
      onLinkInventory={props.onLinkInventory}
      onCreateInventory={props.onCreateInventory}
      onAddToOrder={props.onAddToOrder}
      onShowQR={props.onShowQR}
    />
  );
}
