import React from 'react';
import type { CatalogProduct, PublicCatalogProduct } from '../../../types/catalog';
import { ProductImageGallery } from '../ProductImageGallery';
import { ProductSpecGrid, ProductSpecPills } from '../ProductSpecGrid';
import { ProductTechnicalSheet } from '../ProductTechnicalSheet';
import { ProductAvailabilityPanel } from '../ProductAvailabilityPanel';
import { formatEuro } from '../../../utils/catalogPricing';
import type { ProductLayoutProps } from './types';

type ProductLike = CatalogProduct | PublicCatalogProduct;

function ProductHeader({ product }: { product: ProductLike }) {
  const collectionName = 'collectionRef' in product
    ? product.collectionRef?.name
    : product.collection?.name;
  const mood = 'collectionRef' in product
    ? product.collectionRef?.mood
    : product.collection?.mood;

  return (
    <div className="text-center px-4">
      {collectionName && (
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400 font-bold mb-2">{collectionName}</p>
      )}
      <h1 className="text-3xl font-light text-slate-900 tracking-tight">{product.name}</h1>
      {mood && <p className="text-slate-500 mt-2">{mood}</p>}
    </div>
  );
}

function ProductPriceBlock({
  product,
  showPrice,
  price,
  unit,
}: {
  product: ProductLike;
  showPrice: boolean;
  price?: number | null;
  unit?: string;
}) {
  return (
    <div className="text-center pb-2">
      {showPrice && price != null ? (
        <div className="text-2xl font-semibold text-slate-900">{formatEuro(price, unit || product.unit)}</div>
      ) : (
        <div className="text-slate-500">Prezzo su richiesta</div>
      )}
    </div>
  );
}

export function GresProductLayout({
  product,
  collectionType,
  isAuthenticatedCustomer,
  showStaffActions,
  onLinkInventory,
  onCreateInventory,
  quoteButton,
  showPrice,
  customerPrice,
  variant = 'default',
}: ProductLayoutProps) {
  const cover = 'collectionRef' in product
    ? product.collectionRef?.coverImageUrl
    : product.collection?.coverImageUrl;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <ProductImageGallery
          images={product.images}
          imageUrl={product.imageUrl}
          coverImageUrl={cover}
          alt={product.name}
          aspectClass="aspect-square"
        />
        <div className="space-y-6">
          <ProductHeader product={product} />
          <ProductSpecPills values={[product.format, product.color, product.surface, product.thickness]} />
          <ProductPriceBlock product={product} showPrice={showPrice} price={customerPrice} />
          <ProductAvailabilityPanel
            product={product}
            isAuthenticatedCustomer={isAuthenticatedCustomer}
            showStaffActions={showStaffActions}
            onLinkInventory={onLinkInventory}
            onCreateInventory={onCreateInventory}
            quoteButton={quoteButton}
            variant={variant}
          />
        </div>
      </div>
      <ProductSpecGrid
        product={product}
        collectionType={collectionType}
        emphasizedKeys={['sqmPerBox', 'slipRating', 'usage', 'rectified']}
        columns={3}
      />
      {product.description && (
        <p className="text-center text-slate-600 leading-relaxed px-4">{product.description}</p>
      )}
      <ProductTechnicalSheet url={product.technicalSheetUrl} collectionType={collectionType} />
    </div>
  );
}

export function SanitaryProductLayout({
  product,
  collectionType,
  isAuthenticatedCustomer,
  showStaffActions,
  onLinkInventory,
  onCreateInventory,
  quoteButton,
  showPrice,
  customerPrice,
  variant = 'default',
}: ProductLayoutProps) {
  const attrs = product.typeAttributes || {};
  const cover = 'collectionRef' in product
    ? product.collectionRef?.coverImageUrl
    : product.collection?.coverImageUrl;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <ProductHeader product={product} />
      <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
        <div className="md:col-span-2">
          <ProductImageGallery
            images={product.images}
            imageUrl={product.imageUrl}
            coverImageUrl={cover}
            alt={product.name}
            aspectClass="aspect-[3/4]"
            thumbnailPosition="side"
          />
        </div>
        <div className="md:col-span-3 space-y-6">
          <ProductSpecPills values={[
            String(attrs.productKind || ''),
            String(attrs.mounting || ''),
            product.format,
            product.color,
          ].filter(Boolean)} />
          <ProductSpecGrid
            product={product}
            collectionType={collectionType}
            emphasizedKeys={['rimless', 'drain']}
          />
          <ProductPriceBlock product={product} showPrice={showPrice} price={customerPrice} />
          <ProductAvailabilityPanel
            product={product}
            isAuthenticatedCustomer={isAuthenticatedCustomer}
            showStaffActions={showStaffActions}
            onLinkInventory={onLinkInventory}
            onCreateInventory={onCreateInventory}
            quoteButton={quoteButton}
            variant={variant}
          />
        </div>
      </div>
      {product.description && (
        <p className="text-center text-slate-600 leading-relaxed px-4">{product.description}</p>
      )}
      <ProductTechnicalSheet url={product.technicalSheetUrl} collectionType={collectionType} />
    </div>
  );
}

export function ShowerBoxProductLayout({
  product,
  collectionType,
  isAuthenticatedCustomer,
  showStaffActions,
  onLinkInventory,
  onCreateInventory,
  quoteButton,
  showPrice,
  customerPrice,
  variant = 'default',
}: ProductLayoutProps) {
  const attrs = product.typeAttributes || {};
  const cover = 'collectionRef' in product
    ? product.collectionRef?.coverImageUrl
    : product.collection?.coverImageUrl;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <ProductHeader product={product} />
      <ProductImageGallery
        images={product.images}
        imageUrl={product.imageUrl}
        coverImageUrl={cover}
        alt={product.name}
        aspectClass="aspect-[16/9]"
      />
      <ProductSpecPills values={[
        String(attrs.size || product.format || ''),
        String(attrs.opening || ''),
        String(attrs.glass || ''),
      ].filter(Boolean)} />
      <ProductSpecGrid product={product} collectionType={collectionType} columns={3} />
      <ProductPriceBlock product={product} showPrice={showPrice} price={customerPrice} />
      <ProductAvailabilityPanel
        product={product}
        isAuthenticatedCustomer={isAuthenticatedCustomer}
        showStaffActions={showStaffActions}
        onLinkInventory={onLinkInventory}
        onCreateInventory={onCreateInventory}
        quoteButton={quoteButton}
        variant={variant}
      />
      {product.description && (
        <p className="text-center text-slate-600 leading-relaxed px-4">{product.description}</p>
      )}
      <ProductTechnicalSheet url={product.technicalSheetUrl} collectionType={collectionType} />
    </div>
  );
}

export function GenericProductLayout(props: ProductLayoutProps) {
  const {
    product,
    collectionType,
    galleryAspectClass = 'aspect-[16/9]',
    emphasizedKeys,
  } = props;
  const cover = 'collectionRef' in product
    ? product.collectionRef?.coverImageUrl
    : product.collection?.coverImageUrl;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <ProductImageGallery
        images={product.images}
        imageUrl={product.imageUrl}
        coverImageUrl={cover}
        alt={product.name}
        aspectClass={galleryAspectClass}
      />
      <ProductHeader product={product} />
      <ProductSpecPills values={[product.format, product.color, product.surface, product.thickness, product.material]} />
      <ProductSpecGrid
        product={product}
        collectionType={collectionType}
        emphasizedKeys={emphasizedKeys}
      />
      {product.description && (
        <p className="text-center text-slate-600 leading-relaxed px-4">{product.description}</p>
      )}
      <ProductPriceBlock
        product={product}
        showPrice={props.showPrice}
        price={props.customerPrice}
      />
      <ProductAvailabilityPanel
        product={product}
        isAuthenticatedCustomer={props.isAuthenticatedCustomer}
        showStaffActions={props.showStaffActions}
        onLinkInventory={props.onLinkInventory}
        onCreateInventory={props.onCreateInventory}
        quoteButton={props.quoteButton}
        variant={props.variant}
      />
      <ProductTechnicalSheet url={product.technicalSheetUrl} collectionType={collectionType} />
    </div>
  );
}
