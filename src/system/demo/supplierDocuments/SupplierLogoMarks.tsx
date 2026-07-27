import React from 'react';
import type { SupplierDocCategory } from './types';
import { FLEXIUS_BUYER_BRAND } from './branding';

type LogoProps = { className?: string; style?: React.CSSProperties };

export const FLEXIUS_LOGO_SRC = FLEXIUS_BUYER_BRAND.logoUrl;

export function ProfiliDesignLogo({ className, style }: LogoProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" fill="none" className={className} style={style} role="img" aria-label="Profili & Design">
      <rect width="240" height="64" rx="8" fill="#1e293b" />
      <path d="M14 48V16h8v12h14l10-12h10L40 30l16 18h-10L34 38H22v10H14z" fill="#94a3b8" />
      <path d="M48 16h8v32h-8V16z" fill="#3b82f6" />
      <text x="68" y="28" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="700" fill="#f8fafc">Profili &amp; Design</text>
      <text x="68" y="44" fontFamily="Arial,sans-serif" fontSize="9" fill="#64748b" letterSpacing="1.2">PROFILI ALLUMINIO · VICENZA</text>
    </svg>
  );
}

export function GresItaliaLogo({ className, style }: LogoProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" fill="none" className={className} style={style} role="img" aria-label="Gres Italia">
      <rect width="240" height="64" rx="8" fill="#7c2d12" />
      <rect x="12" y="14" width="18" height="18" rx="2" fill="#fed7aa" stroke="#fdba74" strokeWidth="1" />
      <rect x="32" y="14" width="18" height="18" rx="2" fill="#fdba74" />
      <rect x="12" y="34" width="18" height="18" rx="2" fill="#fdba74" />
      <rect x="32" y="34" width="18" height="18" rx="2" fill="#fed7aa" stroke="#fdba74" strokeWidth="1" />
      <text x="62" y="28" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="700" fill="#fff7ed">Gres Italia</text>
      <text x="62" y="44" fontFamily="Arial,sans-serif" fontSize="9" fill="#fdba74" letterSpacing="1">DISTRIBUZIONE · SASSUOLO</text>
    </svg>
  );
}

export function RubinetteriaLombardaLogo({ className, style }: LogoProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" fill="none" className={className} style={style} role="img" aria-label="Rubinetteria Lombarda">
      <rect width="240" height="64" rx="8" fill="#0f172a" />
      <circle cx="28" cy="36" r="10" fill="#38bdf8" opacity="0.25" />
      <path d="M22 20v8a6 6 0 0 0 12 0v-4h6v4a12 12 0 0 1-24 0v-8h6z" fill="#e2e8f0" />
      <path d="M28 36c0 3 2 5 4 5s4-2 4-5" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      <text x="52" y="28" fontFamily="Arial,sans-serif" fontSize="13" fontWeight="700" fill="#f1f5f9">Rubinetteria Lombarda</text>
      <text x="52" y="44" fontFamily="Arial,sans-serif" fontSize="9" fill="#64748b" letterSpacing="0.8">MADE IN ITALY · LUMEZZANE</text>
    </svg>
  );
}

export function ArredoBagnoNordLogo({ className, style }: LogoProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" fill="none" className={className} style={style} role="img" aria-label="Arredo Bagno Nord">
      <rect width="240" height="64" rx="8" fill="#1e3a5f" />
      <rect x="12" y="22" width="36" height="26" rx="3" fill="#e2e8f0" />
      <rect x="16" y="26" width="12" height="8" rx="1" fill="#94a3b8" />
      <rect x="30" y="26" width="12" height="8" rx="1" fill="#94a3b8" />
      <circle cx="30" cy="18" r="6" fill="#cbd5e1" />
      <text x="58" y="28" fontFamily="Arial,sans-serif" fontSize="13" fontWeight="700" fill="#f8fafc">Arredo Bagno Nord</text>
      <text x="58" y="44" fontFamily="Arial,sans-serif" fontSize="9" fill="#93c5fd" letterSpacing="0.8">SANITARI &amp; MOBILI · PORDENONE</text>
    </svg>
  );
}

export function FlexiusIndustriesLogo({ className, style }: LogoProps) {
  return (
    <img
      src={FLEXIUS_BUYER_BRAND.logoUrl}
      alt="Flexius Industries"
      className={className}
      style={{ objectFit: 'contain', ...style }}
      draggable={false}
    />
  );
}

const SUPPLIER_LOGOS: Record<SupplierDocCategory, React.FC<LogoProps>> = {
  profili: ProfiliDesignLogo,
  ceramiche: GresItaliaLogo,
  rubinetteria: RubinetteriaLombardaLogo,
  mobiletti: ArredoBagnoNordLogo,
};

export function SupplierLogoMark({ category, className, style }: LogoProps & { category: SupplierDocCategory }) {
  const Logo = SUPPLIER_LOGOS[category];
  return <Logo className={className} style={style} />;
}
