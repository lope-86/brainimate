// Original CPU-only prototype. No learned model, external library or semantic face reconstruction.
export interface Pixels { width: number; height: number; data: Uint8ClampedArray }
interface Linear { width: number; height: number; data: Float32Array; outside?: number[] }
export interface PreparedPair { from: Pixels; to: Pixels; a: Linear; b: Linear }
export interface MotionMatch { dx: number; dy: number; error: number; mismatch: number; localMismatch: number; reliable: boolean }
export type InterpolationMode = 'motion' | 'dissolve' | 'flow';
export const INTERPOLATION_LIMITS = { side: 512, perPair: 8, pairs: 8, outputs: 24 };
const linearTable = Float32Array.from({ length: 256 }, (_, n) => {
  const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const srgb = (v: number) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055));
function linear(image: Pixels): Linear {
  const data = new Float32Array(image.data.length);
  for (let i = 0; i < data.length; i += 4) {
    const a = image.data[i + 3] / 255;
    data[i] = linearTable[image.data[i]] * a; data[i + 1] = linearTable[image.data[i + 1]] * a;
    data[i + 2] = linearTable[image.data[i + 2]] * a; data[i + 3] = a;
  }
  const outside = [...data.subarray(0, 4)];
  let flatBorder = true;
  for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
    if (x && y && x !== image.width - 1 && y !== image.height - 1) continue;
    for (let c = 0; c < 4; c++) if (Math.abs(data[(y * image.width + x) * 4 + c] - outside[c]) > 0.005) flatBorder = false;
  }
  return { width: image.width, height: image.height, data, outside: flatBorder ? outside : undefined };
}
export function preparePair(from: Pixels, to: Pixels): PreparedPair {
  if (![from, to].every((f) => Number.isInteger(f.width) && Number.isInteger(f.height) && f.width >= 1 && f.height >= 1 &&
      f.width <= 512 && f.height <= 512 && f.data.length === f.width * f.height * 4) || from.width !== to.width || from.height !== to.height) {
    throw new Error('Interpolation needs matching canvases up to 512 pixels per side.');
  }
  return { from, to, a: linear(from), b: linear(to) };
}
function value(f: Linear, x: number, y: number, c: number): number {
  if (x < 0 || x >= f.width || y < 0 || y >= f.height) return f.outside?.[c] ?? 0;
  return f.data[(y * f.width + x) * 4 + c];
}
function sample(f: Linear, x: number, y: number, c: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  return (value(f, ix, iy, c) * (1 - fx) + value(f, ix + 1, iy, c) * fx) * (1 - fy) +
    (value(f, ix, iy + 1, c) * (1 - fx) + value(f, ix + 1, iy + 1, c) * fx) * fy;
}
interface Point { x: number; y: number; edge: number }
function points(f: Linear): Point[] {
  const cells: Point[][] = Array.from({ length: 64 }, () => []);
  for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) {
    let edge = 0;
    for (let c = 0; c < 4; c++) {
      edge += Math.abs(value(f, Math.min(x + 1, f.width - 1), y, c) - value(f, Math.max(0, x - 1), y, c));
      edge += Math.abs(value(f, x, Math.min(y + 1, f.height - 1), c) - value(f, x, Math.max(0, y - 1), c));
    }
    if (edge > 0.12) cells[Math.min(7, Math.floor(y * 8 / f.height)) * 8 + Math.min(7, Math.floor(x * 8 / f.width))].push({ x, y, edge });
  }
  return cells.flatMap((cell) => {
    cell.sort((a, b) => b.edge - a.edge);
    return Array.from({ length: Math.min(8, cell.length) }, (_, i) => cell[Math.floor(i * cell.length / Math.min(8, cell.length))]);
  });
}
function distance(a: Linear, b: Linear, x: number, y: number, dx: number, dy: number): number {
  let sum = 0;
  for (let c = 0; c < 4; c++) { const d = value(a, x, y, c) - value(b, x + dx, y + dy, c); sum += d * d * (c === 3 ? 3 : 1); }
  return sum / 6;
}
function cost(a: Linear, b: Linear, pa: Point[], pb: Point[], dx: number, dy: number): number {
  let sum = 0;
  for (const p of pa) sum += distance(a, b, p.x, p.y, dx, dy);
  for (const p of pb) sum += distance(b, a, p.x, p.y, -dx, -dy);
  return sum / Math.max(1, pa.length + pb.length);
}
function coarse(f: Linear): Linear {
  const scale = Math.min(1, 64 / Math.max(f.width, f.height));
  const width = Math.max(1, Math.round(f.width * scale)), height = Math.max(1, Math.round(f.height * scale));
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let c = 0; c < 4; c++) {
    data[(y * width + x) * 4 + c] = value(f, Math.min(f.width - 1, Math.floor((x + 0.5) * f.width / width)), Math.min(f.height - 1, Math.floor((y + 0.5) * f.height / height)), c);
  }
  return { width, height, data };
}
export function matchTranslation(pair: PreparedPair, range = 0.25): MotionMatch {
  if (!Number.isFinite(range) || range < 0 || range > 0.4) throw new Error('Choose a motion range up to 40%.');
  const ca = coarse(pair.a), cb = coarse(pair.b), cpa = points(ca), cpb = points(cb);
  const smallRange = Math.floor(Math.min(ca.width, ca.height) * range);
  let best = { dx: 0, dy: 0, score: cost(ca, cb, cpa, cpb, 0, 0) };
  for (let dy = -smallRange; dy <= smallRange; dy++) for (let dx = -smallRange; dx <= smallRange; dx++) {
    const score = cost(ca, cb, cpa, cpb, dx, dy) + (dx * dx + dy * dy) * 1e-8;
    if (score < best.score) best = { dx, dy, score };
  }
  const pa = points(pair.a), pb = points(pair.b), limit = Math.floor(Math.min(pair.a.width, pair.a.height) * range);
  const startX = Math.round(best.dx * pair.a.width / ca.width), startY = Math.round(best.dy * pair.a.height / ca.height);
  const refine = Math.ceil(Math.max(pair.a.width / ca.width, pair.a.height / ca.height));
  best = { dx: startX, dy: startY, score: Infinity };
  for (let dy = Math.max(-limit, startY - refine); dy <= Math.min(limit, startY + refine); dy++) {
    for (let dx = Math.max(-limit, startX - refine); dx <= Math.min(limit, startX + refine); dx++) {
      const score = cost(pair.a, pair.b, pa, pb, dx, dy) + (dx * dx + dy * dy) * 1e-8;
      if (score < best.score) best = { dx, dy, score };
    }
  }
  // Flat images have no trackable edges; compare their complete pixels at zero shift instead.
  if (!pa.length && !pb.length) {
    let sum = 0;
    for (let y = 0; y < pair.a.height; y++) for (let x = 0; x < pair.a.width; x++) sum += distance(pair.a, pair.b, x, y, 0, 0);
    const error = Math.sqrt(sum / (pair.a.width * pair.a.height));
    return { dx: 0, dy: 0, error, mismatch: error > 0.01 ? 1 : 0, localMismatch: error > 0.01 ? 1 : 0, reliable: error <= 0.01 };
  }
  const cells = Array.from({ length: 64 }, () => ({ count: 0, bad: 0 }));
  let sum = 0, bad = 0, count = 0;
  for (const [a, b, pts, dx, dy] of [[pair.a, pair.b, pa, best.dx, best.dy], [pair.b, pair.a, pb, -best.dx, -best.dy]] as const) {
    for (const p of pts) {
      const d = distance(a, b, p.x, p.y, dx, dy), mismatch = Math.sqrt(d) > 0.18;
      const cell = cells[Math.min(7, Math.floor(p.y * 8 / a.height)) * 8 + Math.min(7, Math.floor(p.x * 8 / a.width))];
      cell.count++; if (mismatch) { cell.bad++; bad++; } sum += d; count++;
    }
  }
  const error = Math.sqrt(sum / Math.max(1, count)), mismatch = bad / Math.max(1, count);
  const localMismatch = Math.max(0, ...cells.filter((cell) => cell.count >= 4).map((cell) => cell.bad / cell.count));
  const borderSafe = (best.dx === 0 && best.dy === 0) || (!!pair.a.outside && !!pair.b.outside);
  const reliable = borderSafe && error <= 0.04 && mismatch <= 0.1 && localMismatch <= 0.3;
  return { dx: best.dx, dy: best.dy, error, mismatch, localMismatch, reliable };
}
export function blendIntermediate(pair: PreparedPair, t: number, dx = 0, dy = 0): Pixels {
  if (!Number.isFinite(t) || t < 0 || t > 1 || !Number.isFinite(dx) || !Number.isFinite(dy)) throw new Error('Invalid interpolation position.');
  if (t === 0 || t === 1) return { ...(t === 0 ? pair.from : pair.to), data: new Uint8ClampedArray(t === 0 ? pair.from.data : pair.to.data) };
  const data = new Uint8ClampedArray(pair.from.data.length), { width, height } = pair.from;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, ax = x - t * dx, ay = y - t * dy, bx = x + (1 - t) * dx, by = y + (1 - t) * dy;
    const alpha = sample(pair.a, ax, ay, 3) * (1 - t) + sample(pair.b, bx, by, 3) * t;
    data[i + 3] = Math.round(alpha * 255);
    for (let c = 0; c < 3; c++) data[i + c] = alpha > 1e-7 ? srgb((sample(pair.a, ax, ay, c) * (1 - t) + sample(pair.b, bx, by, c) * t) / alpha) : 0;
  }
  return { width, height, data };
}
