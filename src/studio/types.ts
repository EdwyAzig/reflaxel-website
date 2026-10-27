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
export type View = 'gallery' | 'projects' | 'library' | 'brand' | 'content' | 'campaigns' | 'editor';
export interface Brand {
  id: string; name: string; industry: string; accent: string; background: string; ink: string;
  font: 'sans-serif' | 'Georgia' | 'monospace'; logo: string; description: string; cta: string; hashtags: string;
}
export interface Asset {
  id: string; brandId: string; name: string; src: string; kind: 'image' | 'product' | 'background';
  description: string; price: string; color?: string;
}
export interface Layer {
  id: string; role: string; name: string; type: 'text' | 'image' | 'rect' | 'ellipse';
  x: number; y: number; width: number; height: number; rotation: number; opacity: number;
  hidden: boolean; locked: boolean; fill: string; text?: string; src?: string;
  fontSize?: number; fontWeight?: number; fontFamily?: Brand['font']; radius?: number;
  fit?: 'cover' | 'contain'; shadow?: boolean; brightness?: number; contrast?: number; saturation?: number;
}
export interface Project {
  id: string; brandId: string; name: string; format: Format; style: Style; layout: Layout; card: CardStyle;
  background: string; ink: string; accent: string; title: string; description: string; cta: string;
  price: string; image: string; layers: Layer[]; updatedAt: string; favorite: boolean; template: boolean;
  caption: string; scheduledFor: string; status: 'draft' | 'review' | 'ready';
}
export interface StudioData { version: 1; brands: Brand[]; assets: Asset[]; projects: Project[]; activeBrandId: string }
export interface DesignIssue { id: string; level: 'warning' | 'tip'; title: string; detail: string; layerId?: string; fix?: 'contrast' | 'bounds' | 'type' }
