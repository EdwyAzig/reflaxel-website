import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { CatalogProductDetailViews } from '../../components/catalog/ProductViews';
import type { PublicCatalogProduct } from '../../types/catalog';

interface Props {
  initialProductId: string;
  isCustomerUser?: boolean;
  customerName?: string;
  collectionId?: string;
  collectionName?: string;
  siblingVariants?: PublicCatalogProduct[];
  onSelectVariant?: (productId: string) => void;
  onNavigateCollection?: () => void;
  onNavigateShowroom?: () => void;
  onBack?: () => void;
}

export function CatalogProducts({
  initialProductId,
  isCustomerUser = false,
  customerName,
  collectionId,
  collectionName,
  siblingVariants = [],
  onSelectVariant,
  onNavigateCollection,
  onNavigateShowroom,
  onBack,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [publicProduct, setPublicProduct] = useState<PublicCatalogProduct | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pub = isCustomerUser
        ? await api.getCustomerCatalogProduct(initialProductId)
        : await api.getPublicCatalogProduct(initialProductId);
      setPublicProduct(pub);
    } catch (e: unknown) {
      setPublicProduct(null);
      setError(e instanceof Error ? e.message : 'Impossibile aprire il prodotto');
    } finally {
      setLoading(false);
    }
  }, [initialProductId, isCustomerUser]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-gradient-to-b from-stone-50 to-white">
        <Loader2 className="animate-spin text-stone-300" size={36} />
      </div>
    );
  }

  if (error || !publicProduct) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 bg-gradient-to-b from-stone-50 to-white">
        {onBack && (
          <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800">
            <ArrowLeft size={16} /> Indietro
          </button>
        )}
        <p className="text-stone-500">{error || 'Prodotto non trovato'}</p>
        <button
          type="button"
          onClick={loadProduct}
          className="mt-4 px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-xl"
        >
          Riprova
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-stone-100 via-stone-50 to-white">
      <div className="border-b border-stone-200/60 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <nav className="flex items-center gap-1.5 text-sm text-stone-500 min-w-0 flex-wrap">
            {onNavigateShowroom && (
              <button type="button" onClick={onNavigateShowroom} className="hover:text-stone-900 font-medium shrink-0">
                Vetrina
              </button>
            )}
            {collectionName && onNavigateCollection && (
              <>
                <span className="text-stone-300">/</span>
                <button type="button" onClick={onNavigateCollection} className="hover:text-stone-900 font-medium truncate max-w-[140px]">
                  {collectionName}
                </button>
              </>
            )}
            <span className="text-stone-300">/</span>
            <span className="text-stone-800 font-medium truncate max-w-[160px]">{publicProduct.name}</span>
          </nav>
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-stone-400 font-bold shrink-0">
            <Sparkles size={12} />
            Showroom
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-12">
        <CatalogProductDetailViews
          product={publicProduct}
          viewMode="customer"
          customerName={customerName}
          isAuthenticatedCustomer={isCustomerUser}
          siblingVariants={siblingVariants}
          currentProductId={initialProductId}
          onSelectVariant={onSelectVariant}
        />
      </div>
    </div>
  );
}
