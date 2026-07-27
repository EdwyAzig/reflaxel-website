import QRCode from 'qrcode';
import type { QrGenerationOptions, StandaloneQrConfig } from '@cms/types/qrStudio';

export function qrSizePxFromMm(sizeMm: number, dpi = 203.2): number {
  return Math.round(sizeMm * (dpi / 25.4));
}

export async function generateQrDataUrl(
  payload: string,
  options: QrGenerationOptions,
  sizePx: number,
): Promise<string> {
  if (!payload) return '';
  return QRCode.toDataURL(payload, {
    margin: options.margin,
    width: sizePx,
    errorCorrectionLevel: options.errorCorrectionLevel,
    color: { dark: '#000000', light: '#ffffff' },
  });
}

export async function generateStandaloneQrDataUrl(
  payload: string,
  config: StandaloneQrConfig,
): Promise<string> {
  return generateQrDataUrl(payload, {
    margin: config.margin,
    errorCorrectionLevel: config.errorCorrectionLevel,
  }, config.sizePx);
}
