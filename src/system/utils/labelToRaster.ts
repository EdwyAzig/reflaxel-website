import type { PalletLabelData } from '@cms/types';
import type { QrLabelTemplate } from '@cms/types/qrStudio';
import {
  PHOMEMO_BYTES_PER_LINE,
  PHOMEMO_DPI,
  PHOMEMO_HEIGHT_PX,
  PHOMEMO_LABEL_HEIGHT_MM,
  PHOMEMO_WIDTH_PX,
} from '@cms/utils/phomemoConstants';
import { renderLabelToImageData as renderFromTemplate } from '@cms/utils/qrLabelRenderer';

const PX_PER_MM = PHOMEMO_DPI / 25.4;

export {
  PHOMEMO_BYTES_PER_LINE,
  PHOMEMO_DPI,
  PHOMEMO_HEIGHT_PX,
  PHOMEMO_LABEL_HEIGHT_MM,
  PHOMEMO_WIDTH_PX,
} from '@cms/utils/phomemoConstants';

export function phomemoQrSizePx(layout: 'compact' | 'large' = 'large'): number {
  const qrSizeMm = layout === 'large' ? 34 : 28;
  return Math.round(qrSizeMm * PX_PER_MM);
}

export async function renderLabelToImageData(
  label: PalletLabelData,
  qrDataUrl: string | undefined,
  template: QrLabelTemplate,
): Promise<ImageData> {
  return renderFromTemplate(label, template, qrDataUrl);
}

function isThermalBlack(r: number, g: number, b: number, a: number): boolean {
  if (a < 48) return false;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum < 145 || (r < 150 && g < 150 && b < 150);
}

/** Hard binarize anti-aliased canvas output before packing bits. */
export function binarizeImageDataForThermal(imageData: ImageData): ImageData {
  const { width, height, data } = imageData;
  for (let i = 0; i < data.length; i += 4) {
    const black = isThermalBlack(data[i], data[i + 1], data[i + 2], data[i + 3]);
    const v = black ? 0 : 255;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return imageData;
}

/** Converts RGBA ImageData to 1-bit raster bytes (MSB = left pixel, 1 = black). */
export function imageDataToRaster(imageData: ImageData, bytesPerLine = PHOMEMO_BYTES_PER_LINE): Uint8Array {
  const { width, height, data } = imageData;
  const raster = new Uint8Array(bytesPerLine * height);

  for (let y = 0; y < height; y++) {
    for (let byteIdx = 0; byteIdx < bytesPerLine; byteIdx++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = byteIdx * 8 + bit;
        if (x < width) {
          const i = (y * width + x) * 4;
          if (isThermalBlack(data[i], data[i + 1], data[i + 2], data[i + 3])) {
            byte |= 1 << (7 - bit);
          }
        }
      }
      raster[y * bytesPerLine + byteIdx] = byte;
    }
  }

  return raster;
}
