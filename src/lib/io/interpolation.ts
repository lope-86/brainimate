import { canvasBlob } from './render';
import { imageHeader } from './image-sequence';
import { readDataUrl } from '$lib/editor/importer';
import { type GeneratedPair, type InterpolationPreview, type InterpolationRequest } from '$lib/editor/interpolation';
import type { MotionMatch, Pixels } from '$lib/anim/interpolation';
import type { FlowReport } from '$lib/anim/optical-flow';
import { verifiedBorder, normalizePerimeter, padOutsideFootprint, type BorderColor } from '$lib/anim/image-border';

const abortError = () => new DOMException('Interpolation cancelled', 'AbortError');
function check(signal: AbortSignal) { if (signal.aborted) throw abortError(); }
export function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) { work.catch(() => {}); return Promise.reject(abortError()); }
  return new Promise((resolve, reject) => {
    const cancel = () => { signal.removeEventListener('abort', cancel); reject(abortError()); };
    signal.addEventListener('abort', cancel, { once: true });
    work.then((value) => { signal.removeEventListener('abort', cancel); resolve(value); }, (error) => { signal.removeEventListener('abort', cancel); reject(error); });
  });
}
function nativeBorder(image:HTMLImageElement):BorderColor {
  const w=image.naturalWidth,h=image.naturalHeight;
  if(w>8192||h>8192)throw new Error('Verified border padding supports sources up to 8192px per side. Use a smaller copy or leave padding off.');
  // Read native one-pixel strips, not a downsample that could hide a detailed edge.
  const c=document.createElement('canvas');
  const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Could not inspect the source border.');
  const samples=new Uint8ClampedArray((w+h)*2*4);let at=0;
  for(const [x,y,sw,sh]of [[0,0,w,1],[0,h-1,w,1],[0,0,1,h],[w-1,0,1,h]]){
    c.width=sw;c.height=sh;ctx.drawImage(image,x,y,sw,sh,0,0,sw,sh);
    const data=ctx.getImageData(0,0,sw,sh).data;samples.set(data,at);at+=data.length;
  }
  return verifiedBorder(samples);
}
async function sourceFrame(r: InterpolationRequest, index: number, signal: AbortSignal, cache: Map<string, HTMLImageElement>): Promise<{ pixels: Pixels; preview: string }> {
  check(signal);
  const layer = r.doc.layers.find((l) => l.id === r.layerId)!, key = layer.keyframes[index], item = key.items[0];
  if (item.type !== 'image') throw new Error('Choose a single-image frame.');
  const asset = r.doc.assets[item.asset];
  // A request-local decode avoids coupling a source snapshot to the editor's rendering cache.
  let decoded = cache.get(item.asset);
  if (!decoded) {
    decoded = new Image(); decoded.src = asset.data;
    await abortable(decoded.decode(), signal); check(signal);
    if (!decoded.naturalWidth || !decoded.naturalHeight) throw new Error('A source image could not be decoded.');
    cache.set(item.asset, decoded);
  }
  const canvas = document.createElement('canvas'); canvas.width = r.width; canvas.height = r.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('A source preview canvas could not be created.');
  let border:BorderColor|undefined;
  if(r.options.background==='border'){
    try { border=nativeBorder(decoded); }
    catch(error){throw new Error(`Artwork ${index+1}: ${error instanceof Error?error.message:'Could not verify the border.'}`);}
  }
  const m = item.transform, sx = r.width / r.doc.width, sy = r.height / r.doc.height;
  ctx.setTransform(sx * m[0], sy * m[1], sx * m[2], sy * m[3], sx * m[4], sy * m[5]);
  ctx.globalAlpha = item.opacity;
  ctx.drawImage(decoded, 0, 0, item.width, item.height);
  const raw=ctx.getImageData(0,0,r.width,r.height);
  let pixels:Pixels={width:r.width,height:r.height,data:raw.data};
  if(border){
    const mask=document.createElement('canvas');mask.width=r.width;mask.height=r.height;const coverage=mask.getContext('2d');
    if(!coverage)throw new Error('Could not prepare the padding coverage mask.');
    coverage.setTransform(sx*m[0],sy*m[1],sx*m[2],sy*m[3],sx*m[4],sy*m[5]);coverage.fillStyle='#fff';coverage.fillRect(0,0,item.width,item.height);
    const color:BorderColor=[border[0],border[1],border[2],Math.round(border[3]*item.opacity)];
    // Add only uncovered rectangle coverage; transparent holes within the image remain transparent.
    pixels=normalizePerimeter(padOutsideFootprint(pixels,coverage.getImageData(0,0,r.width,r.height).data,color),color);
  }
  if(border){ctx.resetTransform();ctx.putImageData(new ImageData(pixels.data as Uint8ClampedArray<ArrayBuffer>,r.width,r.height),0,0);}
  const preview = await abortable(canvasBlob(canvas).then(readDataUrl), signal);
  return { pixels: { width: r.width, height: r.height, data: pixels.data }, preview };
}
function workerPair(from: Pixels, to: Pixels, r: InterpolationRequest, signal: AbortSignal, progress: (text: string) => void, span: number): Promise<{ frames: Pixels[]; match: MotionMatch; flow?: FlowReport }> {
  check(signal);
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try { worker = new Worker(new URL('../workers/interpolation.worker.ts', import.meta.url), { type: 'module' }); }
    catch { reject(new Error('This browser could not start a local worker. No frames were applied.')); return; }
    const finish = () => { clearTimeout(timer); signal.removeEventListener('abort', cancel); worker.terminate(); };
    const cancel = () => { finish(); reject(abortError()); };
    const timer = setTimeout(() => { finish(); reject(new Error('This pair took over 20 seconds. Try Fast detail, a smaller motion range or fewer frames.')); }, 20000);
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = () => { finish(); reject(new Error('The local worker failed. Try a smaller preview; no project changes were applied.')); };
    worker.onmessage = (event) => {
      const message = event.data;
      if (message.type === 'progress') { progress(message.stage ?? `Generating ${message.done} of ${message.total} frames…`); return; }
      finish();
      if (message.type === 'complete') resolve(message);
      else reject(new Error(message.error ?? 'Local interpolation failed.'));
    };
    const times = Array.from({ length: r.options.count }, (_, j) => r.options.timing === 'keep' ? Math.round((j + 1) * span / (r.options.count + 1)) / span : (j + 1) / (r.options.count + 1));
    worker.postMessage({ from, to, count: r.options.count, mode: r.options.mode, range: r.options.range, times, flowQuality:r.options.flowQuality, contentBounds:r.options.background==='border', poseModel:r.options.poseModel,overlap:r.options.overlap,detailLock:r.options.detailLock }, [from.data.buffer as ArrayBuffer, to.data.buffer as ArrayBuffer]);
  });
}
async function generateRun(r: InterpolationRequest, signal: AbortSignal, onprogress: (text: string) => void = () => {}): Promise<InterpolationPreview> {
  const started = performance.now(), source = r.doc.layers.find((l) => l.id === r.layerId)!;
  check(signal);
  // Bound source decoding before loading images. Originals remain in the document without recompression.
  const sources = new Set<string>();
  for (const index of [...r.indices, r.indices.at(-1)! + 1]) {
    const item = source.keyframes[index].items[0]; if (item.type === 'image') sources.add(item.asset);
  }
  let pixels = 0, bytes = 0;
  for (const id of sources) {
    const data = r.doc.assets[id].data;
    if (data.length > 88 * 1024 * 1024) throw new Error('This source is too large for the local prototype. Use a smaller copy.');
    const comma = data.indexOf(',');
    if (comma < 0 || !data.slice(0, comma).includes(';base64')) throw new Error('This prototype needs embedded base64 PNG/JPEG sources.');
    const body = data.slice(comma + 1), length = Math.floor(body.length * 3 / 4) - (body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0);
    // Read only the header prefix, not another full copy of every compressed source on the UI thread.
    const prefix = atob(body.slice(0, data.startsWith('data:image/png') ? 44 : 349528));
    let header: ReturnType<typeof imageHeader>;
    try { header = imageHeader(Uint8Array.from(prefix, c => c.charCodeAt(0))); }
    catch { throw new Error('A source has an unreadable or unusually long image header. Re-export a PNG/JPEG copy.'); }
    pixels += header.width * header.height; bytes += length;
    if (!header.width || !header.height || header.width * header.height > 24000000 || pixels > 32000000 || bytes > 64 * 1024 * 1024) {
      throw new Error('Selected source artwork exceeds the 32 MP / 64 MiB decode budget (24 MP per image). Use fewer pairs or smaller source copies.');
    }
    check(signal);
  }
  const pairs: GeneratedPair[] = [], cache = new Map<string, HTMLImageElement>();
  let outputBytes = 0;
  for (const index of r.indices) {
    check(signal);
    const prefix = `Pair ${pairs.length + 1}/${r.indices.length}: `;
    onprogress(prefix + 'Preparing source images…');
    const from = await sourceFrame(r, index, signal, cache), to = await sourceFrame(r, index + 1, signal, cache);
    onprogress(prefix + 'Matching artwork locally…');
    const generated = await workerPair(from.pixels, to.pixels, r, signal, (text) => onprogress(prefix + text), source.keyframes[index + 1].frame - source.keyframes[index].frame).catch(error=>{if(signal.aborted)throw error;throw new Error(prefix+(error instanceof Error?error.message:'Local matching failed.'));});
    const frames: string[] = [];
    for (const image of generated.frames) {
      check(signal); onprogress(prefix + `Preparing preview ${frames.length + 1}/${generated.frames.length}…`);
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('A preview canvas could not be created.');
      ctx.putImageData(new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.width, image.height), 0, 0);
      const data = await abortable(canvasBlob(canvas).then(readDataUrl), signal); frames.push(data); outputBytes += data.length;
      if (outputBytes > 32 * 1024 * 1024) throw new Error('Generated images exceed 32 MiB. Use Fast detail or fewer frames.');
      await abortable(new Promise<void>((resolve) => setTimeout(resolve, 0)), signal);
    }
    // Keep only the next endpoint decoded; do not retain every native source in a
    // scene batch. Native decoder/GC memory release is browser controlled.
    const nextItem=source.keyframes[index+1].items[0];
    for(const id of cache.keys())if(nextItem.type!=='image'||id!==nextItem.asset)cache.delete(id);
    pairs.push({ index, frames, fromPreview: from.preview, toPreview: to.preview, match: generated.match, ...(generated.flow?{flow:generated.flow}:{}) });
  }
  check(signal);
  return { request: r, pairs, elapsed: performance.now() - started };
}

// Safari-compatible combined cancellation without requiring AbortSignal.any/timeout.
export async function generateInterpolation(r: InterpolationRequest, signal: AbortSignal, onprogress: (text: string) => void = () => {}): Promise<InterpolationPreview> {
  check(signal);
  const controller = new AbortController(), cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, 60000);
  try { return await generateRun(r, controller.signal, onprogress); }
  catch (error) {
    if (controller.signal.aborted && !signal.aborted) throw new Error('Preview exceeded 60 seconds. Use Fast detail, fewer frames or fewer pairs.');
    throw error;
  } finally { clearTimeout(timer); signal.removeEventListener('abort', cancel); }
}
