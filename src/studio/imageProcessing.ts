export interface PixelImage { width: number; height: number; data: Uint8ClampedArray }
export interface SelectionRect { x: number; y: number; width: number; height: number }
const distance = (data: Uint8ClampedArray, a: number, b: number) => (data[a] - data[b]) ** 2 + (data[a + 1] - data[b + 1]) ** 2 + (data[a + 2] - data[b + 2]) ** 2;

/** Connected colour selection. A white detail enclosed by the subject is preserved. */
export function magicRemove(image: PixelImage, alpha: Uint8ClampedArray, x: number, y: number, tolerance: number) {
  const { width: w, height: h, data } = image, out = alpha.slice(), visited = new Uint8Array(w * h), queue = new Int32Array(w * h);
  const seed = Math.max(0, Math.min(h - 1, Math.floor(y))) * w + Math.max(0, Math.min(w - 1, Math.floor(x)));
  const limit = 3 * Math.max(0, tolerance) ** 2; let start = 0, end = 1; queue[0] = seed; visited[seed] = 1;
  while (start < end) {
    const p = queue[start++]; if (data[p * 4 + 3] && distance(data, p * 4, seed * 4) > limit) continue;
    out[p] = 0;
    for (const n of [p % w > 0 ? p - 1 : -1, p % w < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < w * (h - 1) ? p + w : -1]) if (n >= 0 && !visited[n]) { visited[n] = 1; queue[end++] = n; }
  }
  return out;
}
export function paintMask(image: PixelImage, mask: Uint8ClampedArray, x: number, y: number, radius: number, keep: boolean) {
  const { width: w, height: h, data } = image;
  for (let py = Math.max(0, Math.floor(y - radius)); py <= Math.min(h - 1, Math.ceil(y + radius)); py++) for (let px = Math.max(0, Math.floor(x - radius)); px <= Math.min(w - 1, Math.ceil(x + radius)); px++) {
    if ((px - x) ** 2 + (py - y) ** 2 <= radius ** 2) mask[py * w + px] = keep ? data[(py * w + px) * 4 + 3] : 0;
  }
}
export function featherMask(mask: Uint8ClampedArray, w: number, h: number, radius: number) {
  radius = Math.round(Math.max(0, Math.min(12, radius))); if (!radius) return mask.slice();
  const temp = new Float32Array(mask.length), out = new Uint8ClampedArray(mask.length);
  const diameter = 2 * radius + 1;
  for (let y = 0; y < h; y++) { let sum = 0; for (let k = -radius; k <= radius; k++) sum += mask[y * w + Math.max(0, Math.min(w - 1, k))]; for (let x = 0; x < w; x++) { temp[y * w + x] = sum / diameter; sum += mask[y * w + Math.min(w - 1, x + radius + 1)] - mask[y * w + Math.max(0, x - radius)]; } }
  for (let x = 0; x < w; x++) { let sum = 0; for (let k = -radius; k <= radius; k++) sum += temp[Math.max(0, Math.min(h - 1, k)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = sum / diameter; sum += temp[Math.min(h - 1, y + radius + 1) * w + x] - temp[Math.max(0, y - radius) * w + x]; } }
  return out;
}
export function renderMask(image: PixelImage, mask: Uint8ClampedArray, feather = 0, despill = 0, background = [255, 255, 255]): PixelImage {
  const data = image.data.slice(), alpha = featherMask(mask, image.width, image.height, feather);
  for (let p = 0; p < alpha.length; p++) {
    const a = Math.min(alpha[p], image.data[p * 4 + 3]); data[p * 4 + 3] = a;
    if (!a) { data[p*4]=0; data[p*4+1]=0; data[p*4+2]=0; }
    else if (despill && a < 250) for (let c = 0; c < 3; c++) data[p * 4 + c] = data[p * 4 + c] + despill * ((data[p * 4 + c] - background[c] * (1 - a / 255)) / Math.max(.1, a / 255) - data[p * 4 + c]);
  }
  return { ...image, data };
}

/** Classical colour graph cut. Two Gaussian colour models + spatial neighbour terms; no model download or AI. */
export function extractObject(image: PixelImage, rect: SelectionRect, guidance = new Uint8Array(image.width * image.height), previous?: Uint8ClampedArray): Uint8ClampedArray {
  const { width: w, height: h, data } = image, n = w * h;
  const inside = (p: number) => p % w >= rect.x && p % w < rect.x + rect.width && Math.floor(p / w) >= rect.y && Math.floor(p / w) < rect.y + rect.height;
  const labels = new Uint8Array(n);
  for (let p = 0; p < n; p++) labels[p] = guidance[p] === 1 ? 1 : guidance[p] === 2 || !data[p * 4 + 3] ? 0 : inside(p) && (!previous || previous[p] >= 128) ? 1 : 0;
  const foregroundCount = labels.reduce((sum, label) => sum + label, 0);
  if (foregroundCount < 5 || n - foregroundCount < 5) throw new Error('Disegna un rettangolo che includa il prodotto e lasci un bordo di sfondo all’esterno.');
  for (let round = 0; round < 3; round++) {
    const sums = [new Float64Array(7), new Float64Array(7)];
    for (let p = 0; p < n; p++) { const v = sums[labels[p]]; v[6]++; for (let c = 0; c < 3; c++) { v[c] += data[p * 4 + c]; v[c + 3] += data[p * 4 + c] ** 2; } }
    if (sums.some(s => s[6] < 2)) break;
    const cost = (p: number, label: number) => { const v = sums[label]; let result = 0; for (let c = 0; c < 3; c++) { const mean = v[c] / v[6], variance = Math.max(180, v[c + 3] / v[6] - mean * mean); result += Math.log(variance) / 2 + (data[p * 4 + c] - mean) ** 2 / (2 * variance); } return result; };
    const source = n, sink = n + 1, heads = new Int32Array(n + 2).fill(-1), to: number[] = [], next: number[] = [], capacity: number[] = [];
    const edge = (a: number, b: number, cap: number, reverse = 0) => { const e = to.length; to.push(b, a); capacity.push(cap, reverse); next.push(heads[a], heads[b]); heads[a] = e; heads[b] = e + 1; };
    for (let p = 0; p < n; p++) {
      const fg = cost(p, 1), bg = cost(p, 0), offset = Math.min(fg, bg);
      edge(source, p, guidance[p] === 1 ? 100000 : inside(p) ? Math.max(.01, bg - offset) : 0);
      edge(p, sink, guidance[p] === 2 || !data[p * 4 + 3] ? 100000 : guidance[p] === 1 || inside(p) ? Math.max(.01, fg - offset) : 100000);
      for (const q of [p % w < w - 1 ? p + 1 : -1, p + w < n ? p + w : -1]) if (q >= 0) { const weight = .15 + 4 * Math.exp(-distance(data, p * 4, q * 4) / 2400); edge(p, q, weight, weight); }
    }
    const levels = new Int32Array(n + 2), queue = new Int32Array(n + 2), cursor = new Int32Array(n + 2);
    const bfs = () => { levels.fill(-1); levels[source] = 0; let a = 0, b = 1; queue[0] = source; while (a < b) { const v = queue[a++]; for (let e = heads[v]; e >= 0; e = next[e]) if (capacity[e] > 1e-7 && levels[to[e]] < 0) { levels[to[e]] = levels[v] + 1; queue[b++] = to[e]; } } return levels[sink] >= 0; };
    // Iterative augmenting paths avoid stack overflow for high-contrast thin subjects.
    while (bfs()) {
      cursor.set(heads); const vertices = [source], path: number[] = [];
      while (vertices.length) {
        const v = vertices.at(-1)!;
        if (v === sink) { let flow = Infinity; for (const e of path) flow = Math.min(flow, capacity[e]); for (const e of path) { capacity[e] -= flow; capacity[e ^ 1] += flow; } vertices.length = 1; path.length = 0; continue; }
        let e = cursor[v]; while (e >= 0 && (capacity[e] <= 1e-7 || levels[to[e]] !== levels[v] + 1)) e = next[e]; cursor[v] = e;
        if (e < 0) { levels[v] = -1; vertices.pop(); path.pop(); } else { path.push(e); vertices.push(to[e]); }
      }
    }
    bfs(); for (let p = 0; p < n; p++) labels[p] = levels[p] >= 0 ? 1 : 0;
  }
  return Uint8ClampedArray.from(labels, (value, p) => value ? data[p * 4 + 3] : 0);
}
