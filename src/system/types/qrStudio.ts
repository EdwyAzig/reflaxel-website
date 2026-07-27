import type { LabelPrintFormat } from '@cms/utils/labelPdf';

export type QrEntityType = 'PALLET' | 'PRODUCT' | 'CATALOG' | 'LOCATION' | 'DDT' | 'COLLECTION';
export type QrPayloadMode = 'raw' | 'scanUrl';
export type LabelLayoutPreset = 'compact' | 'large';

export type BuiltinFieldKey = 'qrType' | 'code' | 'productName' | 'details';
export type StudioElementId = 'qr' | BuiltinFieldKey | `custom:${string}`;

export interface QrPlacement {
  xMm: number;
  yMm: number;
  sizeMm: number;
}

export interface QrGenerationOptions {
  margin: number;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
}

export interface LabelFieldLayout {
  xMm: number;
  yMm: number;
  fontSizePt: number;
  align: 'left' | 'center' | 'right';
  maxWidthMm?: number;
  visible: boolean;
  bold?: boolean;
}

export interface CustomTextField extends LabelFieldLayout {
  id: string;
  text: string;
}

/** Assist modes keep layout tidy while editing. */
export interface QrLayoutAssist {
  snapGridMm: number;
  centerQrHorizontally: boolean;
  centerQrVertically: boolean;
  autoStackBelowQr: boolean;
  centerTextHorizontally: boolean;
}

export const DEFAULT_LAYOUT_ASSIST: QrLayoutAssist = {
  snapGridMm: 0.5,
  centerQrHorizontally: false,
  centerQrVertically: false,
  autoStackBelowQr: false,
  centerTextHorizontally: false,
};

export interface QrLabelTemplate {
  format: LabelPrintFormat;
  entityType: QrEntityType;
  widthMm: number;
  heightMm: number;
  qr: QrPlacement;
  qrGen: QrGenerationOptions;
  payloadMode: QrPayloadMode;
  layoutAssist?: QrLayoutAssist;
  fields: {
    qrType?: LabelFieldLayout;
    code?: LabelFieldLayout;
    productName?: LabelFieldLayout;
    details?: LabelFieldLayout;
  };
  customTexts?: CustomTextField[];
}

export interface StandaloneQrConfig {
  sizePx: number;
  margin: number;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
}

export interface QrStudioConfig {
  templates: Record<string, QrLabelTemplate>;
  standalone: StandaloneQrConfig;
  updatedAt?: string;
}

export const QR_ENTITY_TYPES: QrEntityType[] = ['PALLET', 'PRODUCT', 'CATALOG', 'LOCATION', 'DDT', 'COLLECTION'];

export const BUILTIN_FIELD_LABELS: Record<BuiltinFieldKey, string> = {
  qrType: 'Tipo',
  code: 'Codice',
  productName: 'Nome prodotto',
  details: 'Dettagli',
};

export const DEFAULT_STANDALONE_QR: StandaloneQrConfig = {
  sizePx: 300,
  margin: 2,
  errorCorrectionLevel: 'M',
};

export function templateKey(format: LabelPrintFormat, entityType: QrEntityType): string {
  return `${format}:${entityType}`;
}

export function normalizeTemplate(template: QrLabelTemplate): QrLabelTemplate {
  return {
    ...template,
    layoutAssist: { ...DEFAULT_LAYOUT_ASSIST, ...template.layoutAssist },
    customTexts: template.customTexts ?? [],
  };
}
