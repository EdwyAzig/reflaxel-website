// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export const formats = {
  portrait: { label: tr("Post Instagram"), width: 1080, height: 1350, ratio: '4:5' },
  square: { label: tr("Post quadrato"), width: 1080, height: 1080, ratio: '1:1' },
  story: { label: tr("Storia"), width: 1080, height: 1920, ratio: '9:16' },
  landscape: { label: tr("Annuncio"), width: 1920, height: 1080, ratio: '16:9' },
} as const;
export type Format = keyof typeof formats;
export type Style = 'editorial' | 'soft' | 'royal' | 'neon' | 'bold' | 'minimal';
export type Layout = 'split' | 'cover' | 'framed' | 'floating';
export type CardStyle = 'rounded' | 'solid' | 'glass' | 'neon';
export type View = 'workspace' | 'clients' | 'gallery' | 'projects' | 'library' | 'brand' | 'content' | 'campaigns' | 'editor' | 'delivery' | 'cloud' | 'packs' | 'inspiration';
export type IndustryId = 'construction' | 'showroom' | 'saas' | 'beauty';
export interface BrandFont { id: string; family: string; name: string; src: string; mime: 'font/woff2' | 'font/ttf' | 'font/otf'; rights: 'owned' | 'licensed'; license: string }
export type UsageRights = 'owned' | 'licensed' | 'illustrative' | 'unknown';
export type Purpose = 'product' | 'offer' | 'launch' | 'testimonial';
export interface ReviewRecord { id: string; at: string; author: string; note: string; decision: 'approved' | 'changes'; fingerprint: string }
export interface ProductFX { preset: 'clean' | 'royal' | 'editorial' | 'neon'; light: number; shadow: number; pedestal: boolean; reflection: boolean }
export interface CopyBlock { id: string; name: string; text: string; kind: 'headline' | 'body' | 'cta' | 'hashtags' }
export interface Brand {
  id: string; name: string; industry: string; accent: string; background: string; ink: string;
  font: string; logo: string; description: string; cta: string; hashtags: string;
  email?: string; contact?: string; guidelines?: string; preferredStyle?: Style;
  copyBlocks?: CopyBlock[];
  industryPack?: IndustryId; fonts?: BrandFont[]; personality?: string; audience?: string;
}
export interface Asset {
  id: string; brandId: string; name: string; src: string; kind: 'image' | 'product' | 'background';
  description: string; price: string; color?: string;
  scope?: 'company' | 'global'; rights?: UsageRights; license?: string; tags?: string[]; originalId?: string;
}
export interface Layer {
  id: string; role: string; name: string; type: 'text' | 'image' | 'rect' | 'ellipse' | 'triangle' | 'star' | 'line';
  x: number; y: number; width: number; height: number; rotation: number; opacity: number;
  hidden: boolean; locked: boolean; fill: string; text?: string; src?: string;
  fontSize?: number; fontWeight?: number; fontFamily?: Brand['font']; radius?: number;
  fit?: 'cover' | 'contain'; shadow?: boolean; brightness?: number; contrast?: number; saturation?: number;
  shadowBlur?: number; shadowOpacity?: number; shadowColor?: string; flipY?: boolean;
  flipX?: boolean; scaleX?: number; scaleY?: number; skewX?: number; skewY?: number; groupId?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify'; lineHeight?: number; charSpacing?: number;
  fontStyle?: 'normal' | 'italic'; underline?: boolean; linethrough?: boolean; stroke?: string; strokeWidth?: number;
  crop?: {x:number;y:number;width:number;height:number;sourceWidth:number;sourceHeight:number};
  clipShape?: 'rect'|'ellipse';
}
export interface Project {
  id: string; brandId: string; name: string; format: Format; style: Style; layout: Layout; card: CardStyle;
  background: string; ink: string; accent: string; title: string; description: string; cta: string;
  price: string; image: string; layers: Layer[]; updatedAt: string; favorite: boolean; template: boolean;
  caption: string; scheduledFor: string; status: 'draft' | 'review' | 'ready';
  purpose?: Purpose; fx?: ProductFX; reviews?: ReviewRecord[];
  structureId?: string; industryPack?: IndustryId; typography?: 'impact' | 'editorial' | 'centered' | 'vertical';
  creativeEvidence?: string; offerValidity?: string; testimonialConsent?: string;
  systemStyle?: { spacing: number; radius: number; card: CardStyle; shadow: number };
  brief?:string;
}
export interface InspirationNote { id: string; brandId: string; title: string; url: string; note: string; industry: IndustryId; objective: string; createdAt: string; style?:Style }
export interface StudioData { version: 1; brands: Brand[]; assets: Asset[]; projects: Project[]; activeBrandId: string; inspiration?: InspirationNote[] }
export interface DesignIssue { id: string; level: 'warning' | 'tip'; title: string; detail: string; layerId?: string; fix?: 'contrast' | 'bounds' | 'type' | 'safe' | 'align' | 'hierarchy' | 'visibility' }
