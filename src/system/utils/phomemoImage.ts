import { getBytesPerLineForProtocol, type PhomemoPrintProtocol } from './phomemoM110';

/** Scale/prepare ImageData for the selected print protocol width. */
export function prepareImageForProtocol(imageData: ImageData, protocol: PhomemoPrintProtocol): ImageData {
  const bytesPerLine = getBytesPerLineForProtocol(protocol);
  const targetWidth = bytesPerLine * 8;
  if (imageData.width === targetWidth) return imageData;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return imageData;

  const src = document.createElement('canvas');
  src.width = imageData.width;
  src.height = imageData.height;
  src.getContext('2d')!.putImageData(imageData, 0, 0);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, imageData.height);
  const scale = targetWidth / imageData.width;
  const drawW = imageData.width * scale;
  const offsetX = (targetWidth - drawW) / 2;
  ctx.drawImage(src, offsetX, 0, drawW, imageData.height);

  return ctx.getImageData(0, 0, targetWidth, imageData.height);
}
