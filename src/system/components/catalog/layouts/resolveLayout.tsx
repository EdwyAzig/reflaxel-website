import React from 'react';
import type { CollectionType } from '../../../types/catalog';
import {
  GresProductLayout,
  SanitaryProductLayout,
  ShowerBoxProductLayout,
  GenericProductLayout,
} from './ProductTypeLayouts';
import type { ProductLayoutProps } from './types';

export function getCollectionTypeFromProduct(
  product: ProductLayoutProps['product'],
): CollectionType | null {
  if ('collectionRef' in product && product.collectionRef?.type) {
    return product.collectionRef.type;
  }
  if ('collection' in product && product.collection?.type) {
    return product.collection.type;
  }
  return null;
}

export function getLayoutForType(type: CollectionType | null | undefined) {
  switch (type) {
    case 'PIASTRELLE_GRES':
      return GresProductLayout;
    case 'SANITARI':
      return SanitaryProductLayout;
    case 'BOX_DOCCIA':
    case 'PIATTI_DOCCIA':
      return ShowerBoxProductLayout;
    default:
      return GenericProductLayout;
  }
}

function getLayoutExtras(type: CollectionType | null | undefined): Partial<ProductLayoutProps> {
  switch (type) {
    case 'MOBILI_BAGNO':
      return {
        galleryAspectClass: 'aspect-[3/4]',
        emphasizedKeys: ['width', 'finish', 'basin', 'mirror'],
      };
    case 'RUBINETTERIA':
      return {
        galleryAspectClass: 'aspect-[4/3]',
        emphasizedKeys: ['finish', 'mounting', 'series'],
      };
    default:
      return {};
  }
}

export function ProductTypeLayout(props: ProductLayoutProps) {
  const collectionType = props.collectionType ?? getCollectionTypeFromProduct(props.product);
  const Layout = getLayoutForType(collectionType);
  const extras = getLayoutExtras(collectionType);

  return (
    <Layout
      {...props}
      collectionType={collectionType}
      {...extras}
    />
  );
}
