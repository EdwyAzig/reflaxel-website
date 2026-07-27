import { DEMO_EMAIL_ATTACHMENTS, DEMO_EMAIL_ATTACHMENTS_INITIAL } from './buildDemoSeed';
import { resetDemoVaultOverrides } from './demoVaultDocuments';
import { clearDemoSessionPin } from './demoIdleSession';
import { resetDemoPlanSelection } from './demoPlanSession';
import { initDemoSupplierDocuments, buildDemoSupplierDocuments } from './supplierDocuments/buildDocuments';

export function restoreDemoEmailAttachments(): void {
  for (const key of Object.keys(DEMO_EMAIL_ATTACHMENTS)) {
    delete DEMO_EMAIL_ATTACHMENTS[key];
  }
  for (const [key, rows] of Object.entries(DEMO_EMAIL_ATTACHMENTS_INITIAL)) {
    DEMO_EMAIL_ATTACHMENTS[key] = structuredClone(rows);
  }
}

export function clearDemoBrowserCaches(): void {
  try {
    sessionStorage.removeItem('aldem-supplier-invoices-v2');
    sessionStorage.removeItem('aldem-supplier-invoices-v1');
  } catch {
    // ignore
  }
}

/** Full demo sandbox reset — in-memory state + seed mutables + session caches. */
export function resetDemoSandboxMutables(): void {
  resetDemoVaultOverrides();
  restoreDemoEmailAttachments();
  clearDemoBrowserCaches();
  clearDemoSessionPin();
  resetDemoPlanSelection();
  initDemoSupplierDocuments(buildDemoSupplierDocuments());
}
