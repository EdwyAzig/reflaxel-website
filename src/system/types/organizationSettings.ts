export type DocumentVaultProcessingMode = 'dual' | 'smart';
export type DocumentParserMode = 'deterministic' | 'hybrid' | 'ai_only';

export interface DocumentVaultSettings {
  processingMode: DocumentVaultProcessingMode;
  defaultPaymentTerms: '30_60_90' | '30' | '60' | '90' | 'single' | 'custom';
  preferSupplierPaymentTerms: boolean;
  autoAnalyzeAfterUpload: boolean;
  batchSize: number;
  includeEmailInBulk: boolean;
  includeUploadInBulk: boolean;
  minDdtConfidence: number;
  minInvoiceConfidence: number;
  linkInvoiceToDdt: boolean;
  defaultSupplierId?: string;
  parserMode?: DocumentParserMode;
  parserMinConfidence?: number;
}

export const DEFAULT_DOCUMENT_VAULT_SETTINGS: DocumentVaultSettings = {
  processingMode: 'dual',
  defaultPaymentTerms: '30_60_90',
  preferSupplierPaymentTerms: true,
  autoAnalyzeAfterUpload: false,
  batchSize: 20,
  includeEmailInBulk: true,
  includeUploadInBulk: true,
  minDdtConfidence: 0.5,
  minInvoiceConfidence: 0.5,
  linkInvoiceToDdt: true,
  defaultSupplierId: '',
  parserMode: 'deterministic',
  parserMinConfidence: 0.55,
};

export interface OrganizationFeatures {
  showroomPublic: boolean;
  emailInbox: boolean;
  geminiAi: boolean;
  purchasing: boolean;
  supplierInvoices: boolean;
  mobileWarehouse: boolean;
}

export interface OrganizationSettingsData {
  defaultMarkup: number;
  defaultVat: number;
  defaultSqmTolerance: number;
  defaultMlTolerance: number;
  allowUserCommercialOverrides: boolean;
  orderNumberPrefix: string;
  supplierFollowupDays: number;
  lowStockThreshold: number | null;
  autoDdtImportFromEmail: boolean;
  pricingSupplierIds?: string[];
  documentVaultSettings?: DocumentVaultSettings | null;
  features: OrganizationFeatures;
  updatedAt?: string;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  legalName: string | null;
  vatNumber: string;
  taxId: string | null;
  fiscalRegime: string;
  address: string;
  city: string;
  zip: string;
  province: string;
  country: string;
  phone: string | null;
  email: string | null;
  pec: string | null;
  website: string | null;
  logoUrl: string | null;
  documentFooter: string | null;
  updatedAt?: string;
  settings: OrganizationSettingsData | null;
}

export interface OrganizationIntegrations {
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUser: string | null;
  smtpPassSet: boolean;
  imapHost: string | null;
  imapPort: number | null;
  imapUser: string | null;
  imapPassSet: boolean;
  geminiKeysSet: boolean;
  source: 'database' | 'env' | 'none';
}

export interface EffectiveCommercial {
  defaultMarkup: number;
  defaultVat: number;
  defaultSqmTolerance: number;
  defaultMlTolerance: number;
  allowUserCommercialOverrides: boolean;
}

export interface EffectiveSettings {
  organization: OrganizationProfile;
  commercial: EffectiveCommercial;
  features: OrganizationFeatures;
  canManageSettings: boolean;
  canViewOrganization: boolean;
  canOverrideCommercial: boolean;
}

export const DEFAULT_FEATURES: OrganizationFeatures = {
  showroomPublic: true,
  emailInbox: true,
  geminiAi: false,
  purchasing: true,
  supplierInvoices: true,
  mobileWarehouse: true,
};

export type OrganizationProfileUpdate = Partial<
  Pick<
    OrganizationProfile,
    | 'name'
    | 'legalName'
    | 'vatNumber'
    | 'taxId'
    | 'fiscalRegime'
    | 'address'
    | 'city'
    | 'zip'
    | 'province'
    | 'country'
    | 'phone'
    | 'email'
    | 'pec'
    | 'website'
    | 'documentFooter'
  >
>;

export type OrganizationSettingsUpdate = Partial<
  Pick<
    OrganizationSettingsData,
    | 'defaultMarkup'
    | 'defaultVat'
    | 'defaultSqmTolerance'
    | 'defaultMlTolerance'
    | 'allowUserCommercialOverrides'
    | 'orderNumberPrefix'
    | 'supplierFollowupDays'
    | 'lowStockThreshold'
    | 'autoDdtImportFromEmail'
    | 'pricingSupplierIds'
    | 'documentVaultSettings'
  >
>;

export interface IntegrationsUpdate {
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpPass?: string | null;
  imapHost?: string | null;
  imapPort?: number | null;
  imapUser?: string | null;
  imapPass?: string | null;
  geminiKeys?: string | null;
  importFromEnv?: boolean;
}
