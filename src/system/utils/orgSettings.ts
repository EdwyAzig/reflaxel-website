import type { OrganizationProfile } from '../types/organizationSettings';
import type { EffectiveCommercial } from '../types/organizationSettings';

let organizationCache: OrganizationProfile | null = null;
let commercialCache: EffectiveCommercial | null = null;

export function setOrganizationCache(
  org: OrganizationProfile | null,
  commercial?: EffectiveCommercial | null
) {
  organizationCache = org;
  if (commercial !== undefined) commercialCache = commercial;
}

export function getOrganizationCache(): OrganizationProfile | null {
  return organizationCache;
}

export function getCommercialCache(): EffectiveCommercial {
  return (
    commercialCache ?? {
      defaultMarkup: 50,
      defaultVat: 22,
      defaultSqmTolerance: 10,
      defaultMlTolerance: 10,
      allowUserCommercialOverrides: false,
    }
  );
}

export function getCompanyForDocuments() {
  const org = organizationCache;
  return {
    Name: org?.name ?? 'ALDEM S.R.L.',
    VatNumber: org?.vatNumber ?? '',
    TaxId: org?.taxId ?? org?.vatNumber ?? '',
    FiscalRegime: org?.fiscalRegime ?? 'RF01',
    Address: org?.address ?? '',
    City: org?.city ?? '',
    Zip: org?.zip ?? '',
    Province: org?.province ?? '',
    Country: org?.country ?? 'IT',
    documentFooter: org?.documentFooter ?? org?.name ?? 'ALDEM S.R.L.',
    legalName: org?.legalName ?? org?.name ?? 'ALDEM s.r.l.',
    logoUrl: org?.logoUrl ?? null,
  };
}
