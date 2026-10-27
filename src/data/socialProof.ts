// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export interface SocialProofLogo {
  id: string;
  name: string;
  /** Placeholder until real logo assets are available */
  placeholder?: boolean;
}

export const socialProofLogos: readonly SocialProofLogo[] = [
  { id: 'showroom-nord', name: tr("Showroom Nord Italia"), placeholder: true },
  { id: 'rivendita-edile', name: tr("Rivendita Edile"), placeholder: true },
  { id: 'ceramica-partner', name: tr("Partner Ceramica"), placeholder: true },
  { id: 'parquet-design', name: tr("Parquet & Design"), placeholder: true },
  { id: 'sanitari-pro', name: tr("Sanitari Pro"), placeholder: true },
  { id: 'materiali-edili', name: tr("Materiali Edili"), placeholder: true },
] as const;

export const socialProofStats = [
  { value: '40+', label: tr("funzioni operative oggi") },
  { value: '4', label: tr("programmi partner") },
  { value: '0', label: tr("login per la demo") },
] as const;
