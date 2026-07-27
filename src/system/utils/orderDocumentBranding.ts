import type { OrganizationProfile } from '../types/organizationSettings';
import { IS_WEBSITE_DEMO } from '../demo/demoConfig';

export interface OrderDocumentBranding {
  legalName: string;
  representativeName: string;
  pickupAddress: string;
  showroomTagline: string;
  vatNumber: string;
  signatureAlt: string;
  showSignatureImage: boolean;
  /** Nome società nelle clausole (maiuscolo). */
  clausesCompanyName: string;
  /** Sede + P.IVA per pagina clausole. */
  clausesAddressLine: string;
}

function formatOrgAddress(org: OrganizationProfile): string {
  const cityLine = [org.zip, org.city].filter(Boolean).join(' ');
  const province = org.province ? ` (${org.province})` : '';
  return [org.address, `${cityLine}${province}`.trim()].filter(Boolean).join(', ');
}

export function getOrderDocumentBranding(
  org: OrganizationProfile | null | undefined,
): OrderDocumentBranding {
  if (IS_WEBSITE_DEMO) {
    const legalName = org?.legalName ?? org?.name ?? 'Flexius Industries Srl';
    const address = org ? formatOrgAddress(org) : "Via dell'Industria 12, 35100 Padova (PD)";
    const vat = org?.vatNumber ?? 'IT01234567890';
    return {
      legalName,
      representativeName: 'Marco Rossi',
      pickupAddress: address,
      showroomTagline: 'Showroom di piastrelle e arredo bagno in pronta consegna',
      vatNumber: vat,
      signatureAlt: 'Firma Flexius',
      showSignatureImage: true,
      clausesCompanyName: legalName.toUpperCase(),
      clausesAddressLine: `${address}, P.IVA ${vat}`,
    };
  }

  const legalName = org?.legalName ?? org?.name ?? 'ALDEM s.r.l.';
  const vat = org?.vatNumber ?? '12937930019';
  return {
    legalName,
    representativeName: 'Mucea Ionel',
    pickupAddress: 'Via Lonna, 70, Leini TO',
    showroomTagline: 'Showroom di piastrelle e arredo bagno in pronta consegna',
    vatNumber: vat,
    signatureAlt: 'Firma Aldem',
    showSignatureImage: true,
    clausesCompanyName: 'ALDEM S.R.L.',
    clausesAddressLine: `Via Lonna 70, 10040 Leinì (TO), P.IVA ${vat}`,
  };
}
