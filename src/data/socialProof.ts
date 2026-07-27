export interface SocialProofLogo {
  id: string;
  name: string;
  /** Placeholder until real logo assets are available */
  placeholder?: boolean;
}

export const socialProofLogos: readonly SocialProofLogo[] = [
  { id: 'showroom-nord', name: 'Showroom Nord Italia', placeholder: true },
  { id: 'rivendita-edile', name: 'Rivendita Edile', placeholder: true },
  { id: 'ceramica-partner', name: 'Partner Ceramica', placeholder: true },
  { id: 'parquet-design', name: 'Parquet & Design', placeholder: true },
  { id: 'sanitari-pro', name: 'Sanitari Pro', placeholder: true },
  { id: 'materiali-edili', name: 'Materiali Edili', placeholder: true },
] as const;

export const socialProofStats = [
  { value: '40+', label: 'funzioni operative oggi' },
  { value: '4', label: 'programmi partner' },
  { value: '0', label: 'login per la demo' },
] as const;
