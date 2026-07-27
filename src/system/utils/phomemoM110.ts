import { imageDataToRaster, PHOMEMO_BYTES_PER_LINE, PHOMEMO_WIDTH_PX } from './labelToRaster';

export type PhomemoPaperType = 'gap' | 'continuous' | 'marks';
export type PhomemoPrintProtocol = 'm110' | 'm110-blocks' | 'm-series' | 'm02';

export interface PhomemoPrintOptions {
  speed?: number;
  density?: number;
  paperType?: PhomemoPaperType;
  bytesPerLine?: number;
  protocol?: PhomemoPrintProtocol;
  feedDots?: number;
  maxLinesPerBlock?: number;
}

export interface PhomemoPrintStep {
  data: Uint8Array;
  delayAfterMs?: number;
}

const PAPER_TYPE_BYTE: Record<PhomemoPaperType, number> = {
  gap: 0x0a,
  continuous: 0x0b,
  marks: 0x26,
};

const M02_PREFIX = new Uint8Array([0x10, 0xff, 0xfe, 0x01]);
const M110_TOOLS_BYTES_PER_LINE = 43;
const M110_TOOLS_MAX_LINES = 240;

const DEFAULT_OPTIONS: Required<Omit<PhomemoPrintOptions, 'protocol'>> & { protocol: PhomemoPrintProtocol } = {
  speed: 0x05,
  density: 10,
  paperType: 'gap',
  bytesPerLine: PHOMEMO_BYTES_PER_LINE,
  protocol: 'm110',
  feedDots: 32,
  maxLinesPerBlock: M110_TOOLS_MAX_LINES,
};

export function getBytesPerLineForProtocol(protocol: PhomemoPrintProtocol): number {
  if (protocol === 'm110-blocks') return M110_TOOLS_BYTES_PER_LINE;
  return PHOMEMO_BYTES_PER_LINE;
}

/** Guess protocol from BLE advertised name (M110/M120 often show as Q199E…). */
export function detectPhomemoProtocol(
  deviceName: string | null | undefined,
  serviceUuid?: string | null,
): PhomemoPrintProtocol {
  const svc = String(serviceUuid || '').toLowerCase();
  if (svc.includes('ff00')) return 'm02';

  const n = String(deviceName || '').toUpperCase();
  if (n.startsWith('M110') || n.startsWith('M120') || n.startsWith('M1')) return 'm110';
  if (n.startsWith('Q') && !n.startsWith('Q30')) return 'm110';
  return 'm110';
}

export function buildRasterHeader(widthBytes: number, heightLines: number): Uint8Array {
  return new Uint8Array([
    0x1d, 0x76, 0x30, 0x00,
    widthBytes & 0xff,
    (widthBytes >> 8) & 0xff,
    heightLines & 0xff,
    (heightLines >> 8) & 0xff,
  ]);
}

export function buildM110Footer(): Uint8Array {
  return new Uint8Array([0x1f, 0xf0, 0x05, 0x00, 0x1f, 0xf0, 0x03, 0x00]);
}

function buildM110SetupSteps(options: Required<Omit<PhomemoPrintOptions, 'protocol'>> & { protocol: PhomemoPrintProtocol }): PhomemoPrintStep[] {
  const density = Math.min(15, Math.max(1, options.density));
  return [
    { data: new Uint8Array([0x1b, 0x4e, 0x0d, options.speed]), delayAfterMs: 40 },
    { data: new Uint8Array([0x1b, 0x4e, 0x04, density]), delayAfterMs: 40 },
    { data: new Uint8Array([0x1f, 0x11, PAPER_TYPE_BYTE[options.paperType]]), delayAfterMs: 40 },
  ];
}

function appendRasterChunks(steps: PhomemoPrintStep[], raster: Uint8Array) {
  const chunkSize = 128;
  for (let i = 0; i < raster.length; i += chunkSize) {
    steps.push({
      data: raster.slice(i, Math.min(i + chunkSize, raster.length)),
      delayAfterMs: 25,
    });
  }
}

/** phomymo-style M110: setup commands + single raster header + stream + footer */
export function buildM110BlePrintSteps(
  imageData: ImageData,
  options: PhomemoPrintOptions = {},
): PhomemoPrintStep[] {
  const opts = { ...DEFAULT_OPTIONS, ...options, bytesPerLine: options.bytesPerLine ?? PHOMEMO_BYTES_PER_LINE };
  const widthBytes = opts.bytesPerLine;
  const heightLines = imageData.height;
  const raster = imageDataToRaster(imageData, widthBytes);

  const steps: PhomemoPrintStep[] = [
    ...buildM110SetupSteps(opts),
    { data: buildRasterHeader(widthBytes, heightLines), delayAfterMs: 20 },
  ];
  appendRasterChunks(steps, raster);
  steps.push({ data: buildM110Footer(), delayAfterMs: 600 });
  return steps;
}

/**
 * phomemo-tools USB-style blocks (43 bytes/line, max 240 lines/block).
 * Many M110 units with Q… BLE names need this layout.
 */
export function buildM110BlockedPrintSteps(
  imageData: ImageData,
  options: PhomemoPrintOptions = {},
): PhomemoPrintStep[] {
  const opts = {
    ...DEFAULT_OPTIONS,
    ...options,
    bytesPerLine: M110_TOOLS_BYTES_PER_LINE,
    protocol: 'm110-blocks' as const,
  };
  const widthBytes = opts.bytesPerLine;
  const heightLines = imageData.height;
  const raster = imageDataToRaster(imageData, widthBytes);

  const steps: PhomemoPrintStep[] = [...buildM110SetupSteps(opts)];

  let startLine = 0;
  while (startLine < heightLines) {
    const lineCount = Math.min(opts.maxLinesPerBlock, heightLines - startLine);
    steps.push({ data: buildRasterHeader(widthBytes, lineCount), delayAfterMs: 25 });
    const offset = startLine * widthBytes;
    appendRasterChunks(steps, raster.subarray(offset, offset + widthBytes * lineCount));
    startLine += lineCount;
  }

  steps.push({ data: buildM110Footer(), delayAfterMs: 600 });
  return steps;
}

function densityToHeatTime(density: number): number {
  return Math.min(255, Math.max(3, Math.round(40 + density * 15)));
}

export function buildMSeriesBlePrintSteps(
  imageData: ImageData,
  options: PhomemoPrintOptions = {},
): PhomemoPrintStep[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const widthBytes = opts.bytesPerLine;
  const heightLines = imageData.height;
  const raster = imageDataToRaster(imageData, widthBytes);
  const density = Math.min(8, Math.max(1, Math.round(opts.density / 2)));
  const heatTime = densityToHeatTime(density);

  const steps: PhomemoPrintStep[] = [
    { data: new Uint8Array([0x1b, 0x40]), delayAfterMs: 120 },
    { data: new Uint8Array([0x1b, 0x37, 7, heatTime, 2]), delayAfterMs: 40 },
    { data: new Uint8Array([0x1d, 0x7c, density]), delayAfterMs: 60 },
    { data: buildRasterHeader(widthBytes, heightLines), delayAfterMs: 20 },
  ];
  appendRasterChunks(steps, raster);
  steps.push({ data: new Uint8Array([0x1b, 0x4a, opts.feedDots & 0xff]), delayAfterMs: 900 });
  return steps;
}

/** For printers on service 0xFF00 (M02-style prefix). */
export function buildM02BlePrintSteps(
  imageData: ImageData,
  options: PhomemoPrintOptions = {},
): PhomemoPrintStep[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const widthBytes = opts.bytesPerLine;
  const heightLines = imageData.height;
  const raster = imageDataToRaster(imageData, widthBytes);
  const density = Math.min(8, Math.max(1, Math.round(opts.density / 2)));
  const heatTime = densityToHeatTime(density);

  const steps: PhomemoPrintStep[] = [
    { data: M02_PREFIX, delayAfterMs: 60 },
    { data: new Uint8Array([0x1b, 0x40]), delayAfterMs: 120 },
    { data: new Uint8Array([0x1b, 0x37, 7, heatTime, 2]), delayAfterMs: 40 },
    { data: buildRasterHeader(widthBytes, heightLines), delayAfterMs: 20 },
  ];
  appendRasterChunks(steps, raster);
  steps.push({ data: new Uint8Array([0x1b, 0x4a, 8]), delayAfterMs: 900 });
  return steps;
}

export function buildPhomemoBlePrintSteps(
  imageData: ImageData,
  options: PhomemoPrintOptions = {},
): PhomemoPrintStep[] {
  const protocol = options.protocol ?? DEFAULT_OPTIONS.protocol;
  switch (protocol) {
    case 'm110-blocks':
      return buildM110BlockedPrintSteps(imageData, options);
    case 'm-series':
      return buildMSeriesBlePrintSteps(imageData, options);
    case 'm02':
      return buildM02BlePrintSteps(imageData, options);
    default:
      return buildM110BlePrintSteps(imageData, options);
  }
}

/** Minimal test pattern to verify the BLE print path (black bar + border). */
export function buildTestPatternImageData(widthPx = PHOMEMO_WIDTH_PX, heightPx = 240): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas non supportato');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, widthPx, heightPx);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, widthPx - 16, heightPx - 16);
  ctx.fillStyle = '#000000';
  ctx.fillRect(20, 60, widthPx - 40, 80);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEST PHOMEMO', widthPx / 2, 40);

  return ctx.getImageData(0, 0, widthPx, heightPx);
}
