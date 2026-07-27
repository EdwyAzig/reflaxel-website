import type { CatalogProduct, CollectionType, PublicCatalogProduct } from '../../../types/catalog';

export interface ProductLayoutProps {
  product: CatalogProduct | PublicCatalogProduct;
  collectionType?: CollectionType | null;
  isAuthenticatedCustomer?: boolean;
  showStaffActions?: boolean;
  onLinkInventory?: () => void;
  onCreateInventory?: () => void;
  quoteButton?: React.ReactNode;
  showPrice: boolean;
  customerPrice?: number | null;
  galleryAspectClass?: string;
  emphasizedKeys?: string[];
  variant?: 'default' | 'showroom';
}
