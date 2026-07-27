import type {
  LabelFieldLayout,
  LabelLayoutPreset,
  QrEntityType,
  QrLabelTemplate,
  QrStudioConfig,
} from '@cms/types/qrStudio';
import {
  DEFAULT_LAYOUT_ASSIST,
  DEFAULT_STANDALONE_QR,
  QR_ENTITY_TYPES,
  templateKey,
} from '@cms/types/qrStudio';
import type { LabelPrintFormat } from '@cms/utils/labelPdf';
import { getLabelDimensions } from '@cms/utils/labelDimensions';

const LABEL_FORMATS: LabelPrintFormat[] = ['50x80', '70x50', 'A4', 'A6', 'A7'];

function field(
  xMm: number,
  yMm: number,
  fontSizePt: number,
  align: LabelFieldLayout['align'] = 'center',
  maxWidthMm?: number,
): LabelFieldLayout {
  return { xMm, yMm, fontSizePt, align, maxWidthMm, visible: true };
}

/** Phomemo 50×80 layout matching legacy compact/large presets. */
function phomemoTemplate(
  entityType: QrEntityType,
  preset: LabelLayoutPreset,
): QrLabelTemplate {
  const { widthMm, heightMm } = getLabelDimensions('50x80');
  const margin = 2;
  const qrSize = preset === 'large' ? 34 : 28;
  const codeY = margin + 3 + 4;
  const codeSize = preset === 'large' ? 14 : 11;
  const codeAdvance = preset === 'large' ? 6 : 5;
  const qrY = codeY + codeAdvance;
  const qrX = (widthMm - qrSize) / 2;
  const nameY = qrY + qrSize + 2;

  return {
    format: '50x80',
    entityType,
    widthMm,
    heightMm,
    qr: { xMm: qrX, yMm: qrY, sizeMm: qrSize },
    qrGen: { margin: 1, errorCorrectionLevel: 'M' },
    payloadMode: entityType === 'PALLET' || entityType === 'CATALOG' ? 'scanUrl' : 'raw',
    layoutAssist: { ...DEFAULT_LAYOUT_ASSIST },
    customTexts: [],
    fields: {
      qrType: field(widthMm / 2, margin + 3, 7),
      code: field(widthMm / 2, codeY, codeSize),
      productName: field(widthMm / 2, nameY, 6.5, 'center', widthMm - margin * 2),
      details: field(widthMm / 2, nameY + 7, 5.5, 'center', widthMm - margin * 2),
    },
  };
}

function format70x50Template(entityType: QrEntityType, preset: LabelLayoutPreset): QrLabelTemplate {
  const { widthMm, heightMm } = getLabelDimensions('70x50');
  const codeSize = preset === 'large' ? 14 : 11;

  return {
    format: '70x50',
    entityType,
    widthMm,
    heightMm,
    qr: { xMm: 4, yMm: 6, sizeMm: 22 },
    qrGen: { margin: 1, errorCorrectionLevel: 'M' },
    payloadMode: entityType === 'PALLET' || entityType === 'CATALOG' ? 'scanUrl' : 'raw',
    layoutAssist: { ...DEFAULT_LAYOUT_ASSIST },
    customTexts: [],
    fields: {
      code: field(28, 14, codeSize, 'left'),
      productName: field(28, 20, 7, 'left'),
      details: field(4, 30, 5.5, 'left'),
    },
  };
}

function standardSheetTemplate(
  format: LabelPrintFormat,
  entityType: QrEntityType,
  preset: LabelLayoutPreset,
): QrLabelTemplate {
  const { widthMm, heightMm } = getLabelDimensions(format);
  const codeSize = preset === 'large' ? 22 : 16;

  return {
    format,
    entityType,
    widthMm,
    heightMm,
    qr: { xMm: 10, yMm: 10, sizeMm: 30 },
    qrGen: { margin: 1, errorCorrectionLevel: 'M' },
    payloadMode: entityType === 'PALLET' || entityType === 'CATALOG' ? 'scanUrl' : 'raw',
    layoutAssist: { ...DEFAULT_LAYOUT_ASSIST },
    customTexts: [],
    fields: {
      qrType: field(45, 12, 10, 'left'),
      code: field(45, 20, codeSize, 'left'),
      productName: field(45, 28, 10, 'left'),
      details: field(10, 38, 10, 'left'),
    },
  };
}

export function getDefaultTemplate(
  format: LabelPrintFormat,
  entityType: QrEntityType,
  preset: LabelLayoutPreset = 'large',
): QrLabelTemplate {
  if (format === '50x80') return phomemoTemplate(entityType, preset);
  if (format === '70x50') return format70x50Template(entityType, preset);
  return standardSheetTemplate(format, entityType, preset);
}

export function buildDefaultQrStudioConfig(): QrStudioConfig {
  const templates: Record<string, QrLabelTemplate> = {};

  for (const format of LABEL_FORMATS) {
    for (const entityType of QR_ENTITY_TYPES) {
      const key = templateKey(format, entityType);
      templates[key] = getDefaultTemplate(format, entityType, 'large');
    }
  }

  return {
    templates,
    standalone: { ...DEFAULT_STANDALONE_QR },
    updatedAt: new Date().toISOString(),
  };
}

export function applyLayoutPreset(
  template: QrLabelTemplate,
  preset: LabelLayoutPreset,
): QrLabelTemplate {
  const defaults = getDefaultTemplate(template.format, template.entityType, preset);
  return {
    ...template,
    qr: { ...defaults.qr },
    fields: { ...defaults.fields },
    customTexts: defaults.customTexts ?? [],
  };
}
