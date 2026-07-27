import { company } from '@/data/company';

export function getSiteUrl(): string {
  const envUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');

  const fromCompany = company.contact.website?.trim();
  if (fromCompany) return fromCompany.replace(/\/+$/, '');

  if (typeof window !== 'undefined') return window.location.origin;
  return '';
}

