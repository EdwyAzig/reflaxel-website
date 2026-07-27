import type {
  BuiltinFieldKey,
  CustomTextField,
  LabelFieldLayout,
  QrLabelTemplate,
  QrLayoutAssist,
  QrPlacement,
} from '@cms/types/qrStudio';
import { DEFAULT_LAYOUT_ASSIST } from '@cms/types/qrStudio';

export type LayoutQuickMode =
  | 'free'
  | 'centerQr'
  | 'centerAll'
  | 'stackBelowQr'
  | 'classicStack';

function assistOf(template: QrLabelTemplate): QrLayoutAssist {
  return { ...DEFAULT_LAYOUT_ASSIST, ...template.layoutAssist };
}

export function snapMm(value: number, gridMm: number): number {
  if (!gridMm || gridMm <= 0) return Math.round(value * 10) / 10;
  return Math.round(value / gridMm) * gridMm;
}

export function centerQrHorizontal(template: QrLabelTemplate): QrPlacement {
  const qr = { ...template.qr };
  qr.xMm = snapMm((template.widthMm - qr.sizeMm) / 2, assistOf(template).snapGridMm);
  return qr;
}

export function centerQrVertical(template: QrLabelTemplate): QrPlacement {
  const qr = { ...template.qr };
  qr.yMm = snapMm((template.heightMm - qr.sizeMm) / 2, assistOf(template).snapGridMm);
  return qr;
}

export function centerFieldHorizontal(
  field: LabelFieldLayout,
  widthMm: number,
  snapGridMm = 0.5,
): LabelFieldLayout {
  return {
    ...field,
    xMm: snapMm(widthMm / 2, snapGridMm),
    align: 'center',
  };
}

/** Stack productName + details lines below QR with consistent gaps. */
export function stackTextBelowQr(template: QrLabelTemplate): QrLabelTemplate['fields'] {
  const assist = assistOf(template);
  const margin = 2;
  const gapAfterQr = 2;
  const gapBetweenBlocks = 1.5;
  let y = template.qr.yMm + template.qr.sizeMm + gapAfterQr;

  const fields = { ...template.fields };

  if (fields.productName?.visible) {
    const f = { ...fields.productName, yMm: snapMm(y, assist.snapGridMm) };
    if (assist.centerTextHorizontally) {
      fields.productName = centerFieldHorizontal(f, template.widthMm, assist.snapGridMm);
    } else {
      fields.productName = f;
    }
    y += fields.productName.fontSizePt * 0.5 + gapBetweenBlocks;
  }

  if (fields.details?.visible) {
    const f = { ...fields.details, yMm: snapMm(y, assist.snapGridMm) };
    if (assist.centerTextHorizontally) {
      fields.details = centerFieldHorizontal(f, template.widthMm, assist.snapGridMm);
    } else {
      fields.details = f;
    }
  }

  return fields;
}

/** Header (type + code) above QR, then stack name/details below. */
export function classicVerticalStack(template: QrLabelTemplate): Partial<QrLabelTemplate> {
  const assist = assistOf(template);
  const margin = 2;
  const w = template.widthMm;
  const qrSize = template.qr.sizeMm;

  let y = margin + 3;
  const fields = { ...template.fields };

  if (fields.qrType?.visible) {
    fields.qrType = centerFieldHorizontal({ ...fields.qrType, yMm: y }, w, assist.snapGridMm);
    y += 4;
  }

  if (fields.code?.visible) {
    fields.code = centerFieldHorizontal({ ...fields.code, yMm: y }, w, assist.snapGridMm);
    y += fields.code.fontSizePt * 0.45 + 1;
  }

  const qrY = snapMm(y, assist.snapGridMm);
  const qr = {
    ...template.qr,
    xMm: snapMm((w - qrSize) / 2, assist.snapGridMm),
    yMm: qrY,
  };

  const stacked = stackTextBelowQr({ ...template, qr, fields });
  return { qr, fields: stacked };
}

export function centerAllElements(template: QrLabelTemplate): Partial<QrLabelTemplate> {
  const assist = assistOf(template);
  const qr = {
    ...centerQrHorizontal(template),
    ...centerQrVertical({ ...template, qr: centerQrHorizontal(template) }),
  };

  const fields = { ...template.fields };
  for (const key of Object.keys(fields) as BuiltinFieldKey[]) {
    const f = fields[key];
    if (f?.visible) {
      fields[key] = centerFieldHorizontal(f, template.widthMm, assist.snapGridMm);
    }
  }

  const customTexts = (template.customTexts ?? []).map(ct =>
    ct.visible ? { ...ct, ...centerFieldHorizontal(ct, template.widthMm, assist.snapGridMm) } : ct,
  );

  return { qr, fields, customTexts };
}

export function applyLayoutQuickMode(template: QrLabelTemplate, mode: LayoutQuickMode): Partial<QrLabelTemplate> {
  switch (mode) {
    case 'free':
      return {
        layoutAssist: {
          ...assistOf(template),
          centerQrHorizontally: false,
          centerQrVertically: false,
          autoStackBelowQr: false,
          centerTextHorizontally: false,
        },
      };
    case 'centerQr':
      return {
        layoutAssist: {
          ...assistOf(template),
          centerQrHorizontally: true,
          centerQrVertically: false,
          autoStackBelowQr: false,
        },
        qr: centerQrHorizontal(template),
      };
    case 'centerAll':
      return {
        layoutAssist: {
          ...assistOf(template),
          centerQrHorizontally: true,
          centerQrVertically: true,
          centerTextHorizontally: true,
          autoStackBelowQr: false,
        },
        ...centerAllElements(template),
      };
    case 'stackBelowQr':
      return {
        layoutAssist: {
          ...assistOf(template),
          centerQrHorizontally: true,
          autoStackBelowQr: true,
          centerTextHorizontally: true,
        },
        qr: centerQrHorizontal(template),
        fields: stackTextBelowQr({ ...template, qr: centerQrHorizontal(template) }),
      };
    case 'classicStack':
      return {
        layoutAssist: {
          ...assistOf(template),
          centerQrHorizontally: true,
          autoStackBelowQr: true,
          centerTextHorizontally: true,
        },
        ...classicVerticalStack(template),
      };
  }
}

export function applyAssistToQr(template: QrLabelTemplate, qr: QrPlacement): QrPlacement {
  const assist = assistOf(template);
  let next = { ...qr };
  const grid = assist.snapGridMm;

  next.xMm = snapMm(next.xMm, grid);
  next.yMm = snapMm(next.yMm, grid);
  next.sizeMm = snapMm(next.sizeMm, grid);

  if (assist.centerQrHorizontally) {
    next.xMm = snapMm((template.widthMm - next.sizeMm) / 2, grid);
  }
  if (assist.centerQrVertically) {
    next.yMm = snapMm((template.heightMm - next.sizeMm) / 2, grid);
  }

  next.xMm = Math.max(0, Math.min(template.widthMm - next.sizeMm, next.xMm));
  next.yMm = Math.max(0, Math.min(template.heightMm - next.sizeMm, next.yMm));
  next.sizeMm = Math.max(8, Math.min(Math.min(template.widthMm, template.heightMm), next.sizeMm));

  return next;
}

export function applyAssistAfterQrChange(template: QrLabelTemplate, qr: QrPlacement): Partial<QrLabelTemplate> {
  const adjustedQr = applyAssistToQr(template, qr);
  const assist = assistOf(template);
  const patch: Partial<QrLabelTemplate> = { qr: adjustedQr };

  if (assist.autoStackBelowQr) {
    patch.fields = stackTextBelowQr({ ...template, qr: adjustedQr });
  }

  return patch;
}

export function applyAssistToField(
  template: QrLabelTemplate,
  field: LabelFieldLayout,
): LabelFieldLayout {
  const assist = assistOf(template);
  let next = { ...field };
  next.xMm = snapMm(next.xMm, assist.snapGridMm);
  next.yMm = snapMm(next.yMm, assist.snapGridMm);

  if (assist.centerTextHorizontally) {
    next = centerFieldHorizontal(next, template.widthMm, assist.snapGridMm);
  }

  next.xMm = Math.max(0, Math.min(template.widthMm, next.xMm));
  next.yMm = Math.max(0, Math.min(template.heightMm, next.yMm));

  return next;
}

export function createCustomTextField(template: QrLabelTemplate): CustomTextField {
  const id = `txt-${Date.now().toString(36)}`;
  const y = template.qr.yMm + template.qr.sizeMm + 4;
  return {
    id,
    text: 'Testo personalizzato',
    xMm: template.widthMm / 2,
    yMm: y,
    fontSizePt: 6,
    align: 'center',
    maxWidthMm: template.widthMm - 4,
    visible: true,
    bold: false,
  };
}

export function resolveBuiltinFieldText(
  key: BuiltinFieldKey,
  label: import('@cms/types').PalletLabelData,
): string {
  switch (key) {
    case 'qrType': return label.qrType || '';
    case 'code': return label.palletCode || '';
    case 'productName': return label.productName || '';
    case 'details': return '';
  }
}
