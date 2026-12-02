import { get } from 'svelte/store';
import type { Asset, Doc, ImageItem, Layer } from '$lib/core/types';
import { cloneItem, makeImageItem } from '$lib/core/items';
import { makeAsset } from '$lib/core/assets';
import { newId } from '$lib/core/ids';
import { isLayerLocked, isLayerShown } from '$lib/anim/timeline';
import { INTERPOLATION_LIMITS, type InterpolationMode, type MotionMatch } from '$lib/anim/interpolation';
import type { FlowQuality, FlowReport, FlowOptions } from '$lib/anim/optical-flow';
import { documentSessionToken } from '$lib/io/files';
import { editor, docVersion, makeLayer } from './editor';
import { focusArtwork } from './image-sequence';

export interface InterpolationOptions extends Pick<FlowOptions,'poseModel'|'overlap'|'detailLock'> {
  start: number; pairs: number; count: number; side: 256 | 512;
  range: number; mode: InterpolationMode; timing: 'keep' | 'extend'; flowQuality?: FlowQuality; background?: 'none'|'border'; sceneBatch?:boolean;
}
export interface InterpolationRequest {
  doc: Doc; revision: number; session: number; layerId: string;
  options: InterpolationOptions; indices: number[]; width: number; height: number;
}
export interface GeneratedPair {
  index: number; fromPreview: string; toPreview: string; frames: string[]; match: MotionMatch; flow?: FlowReport;
}
export interface InterpolationPreview { request: InterpolationRequest; pairs: GeneratedPair[]; elapsed: number }

function sourceImage(layer: Layer, index: number, doc: Doc): ImageItem {
  const key = layer.keyframes[index], item = key?.items[0];
  if (!key || key.items.length !== 1 || item?.type !== 'image' || !item.visible || item.skin || item.blend !== 'normal' || key.tween || Object.keys(key.pose).length) {
    throw new Error('This prototype needs single-image frames without tweens, rig bindings or extra drawings. Other editor features remain available.');
  }
  if (!Number.isFinite(item.width) || item.width <= 0 || !Number.isFinite(item.height) || item.height <= 0 || item.transform.length !== 6 || item.transform.some(v => !Number.isFinite(v)) || !Number.isFinite(item.opacity) || item.opacity < 0 || item.opacity > 1) throw new Error('A source frame has invalid image geometry or opacity.');
  if (doc.assets[item.asset]?.type !== 'image' || !/^data:image\/(png|jpeg);/i.test(doc.assets[item.asset]?.data ?? '')) throw new Error('Choose a PNG/JPEG artwork sequence.');
  return item;
}
export function planInterpolation(doc: Doc, layerId: string, options: InterpolationOptions) {
  if (!Number.isFinite(doc.fps) || doc.fps < 1 || doc.fps > 120) throw new Error('Set the scene rate between 1 and 120 FPS before using this prototype.');
  const layer = doc.layers.find((l) => l.id === layerId);
  if (!layer || layer.type !== 'normal' || layer.imageSequence?.version !== 1 || isLayerLocked(doc.layers, layer) || !isLayerShown(doc.layers, layer) || layer.outline) {
    throw new Error('Choose a visible, unlocked image sequence layer with layer outlines off.');
  }
  if (!Number.isInteger(options.start) || !Number.isInteger(options.pairs) || options.start < 0 || options.pairs < 1 || options.pairs > INTERPOLATION_LIMITS.pairs || options.start + options.pairs >= layer.keyframes.length) {
    throw new Error('Choose 1–8 adjacent pairs within this sequence.');
  }
  if(options.sceneBatch!==undefined&&typeof options.sceneBatch!=='boolean')throw new Error('Invalid scene batch option.');
  if(options.sceneBatch&&(options.side!==256||options.pairs<2||options.pairs>4))throw new Error('Phone scene batches support 3–5 source artworks (2–4 pairs) at Fast 256px detail.');
  const outputLimit=options.sceneBatch?32:INTERPOLATION_LIMITS.outputs;
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > INTERPOLATION_LIMITS.perPair || options.count * options.pairs > outputLimit ||
      ![256, 512].includes(options.side) || !['motion','dissolve','flow'].includes(options.mode) || !['keep','extend'].includes(options.timing) ||
      (options.flowQuality !== undefined && !['strict','balanced'].includes(options.flowQuality)) ||
      (options.poseModel !== undefined && !['standard','wide'].includes(options.poseModel)) ||
      (options.overlap !== undefined && !['blend','sharp'].includes(options.overlap)) ||
      (options.detailLock !== undefined && ![0,.25,.4].includes(options.detailLock)) ||
      (options.background !== undefined && !['none','border'].includes(options.background)) ||
      !Number.isFinite(options.range) || options.range < 0 || options.range > 0.4) throw new Error(`Use 1–8 in-betweens per pair, at most ${outputLimit} generated frames, with a supported detail setting.`);
  if (layer.keyframes.length + options.count * options.pairs > 1000) throw new Error('A result sequence can contain at most 1000 artwork frames.');
  for (let i = 0; i < layer.keyframes.length; i++) {
    sourceImage(layer, i, doc);
    const key = layer.keyframes[i];
    if (!Number.isInteger(key.frame) || key.frame < 0 || (i === 0 && key.frame !== 0) || (i && key.frame <= layer.keyframes[i - 1].frame)) throw new Error('This sequence has invalid keyframe timing.');
  }
  if (!Number.isInteger(layer.length) || layer.length <= layer.keyframes.at(-1)!.frame) throw new Error('This sequence has invalid length.');
  const indices = Array.from({ length: options.pairs }, (_, i) => options.start + i);
  if (options.timing === 'keep' && indices.some((i) => layer.keyframes[i + 1].frame - layer.keyframes[i].frame <= options.count)) {
    throw new Error('Not enough held scene ticks. Choose Extend result or increase the source holds in Images.');
  }
  if (layer.length + (options.timing === 'extend' ? options.count * options.pairs : 0) > 100000) throw new Error('The result would exceed 100000 scene ticks.');
  const scale = Math.min(1, options.side / Math.max(doc.width, doc.height));
  return { layer, indices, width: Math.max(1, Math.round(doc.width * scale)), height: Math.max(1, Math.round(doc.height * scale)) };
}
export function captureInterpolation(layerId: string, options: InterpolationOptions): InterpolationRequest {
  const doc = editor.doc, plan = planInterpolation(doc, layerId, options);
  return { doc, revision: get(docVersion), session: documentSessionToken(), layerId, options: { ...options }, indices: plan.indices, width: plan.width, height: plan.height };
}
export function currentInterpolation(request: InterpolationRequest): boolean {
  return editor.doc === request.doc && get(docVersion) === request.revision && documentSessionToken() === request.session;
}
export function applyInterpolation(preview: InterpolationPreview): string {
  const r = preview.request;
  if (!currentInterpolation(r)) throw new Error('The document changed. Generate a fresh preview before applying.');
  const { layer } = planInterpolation(editor.doc, r.layerId, r.options);
  if (preview.pairs.length !== r.indices.length || preview.pairs.some((pair, i) => pair.index !== r.indices[i] || pair.frames.length !== r.options.count ||
      (r.options.mode !== 'dissolve' && !pair.match.reliable) || (r.options.mode === 'flow' && !pair.flow?.reliable) || pair.frames.some((data) => !data.startsWith('data:image/png;base64,')))) throw new Error('The preview is incomplete or was rejected. Generate it again.');
  if (preview.pairs.reduce((sum, pair) => sum + pair.frames.reduce((n, data) => n + data.length, 0), 0) > 32 * 1024 * 1024) throw new Error('The generated preview exceeds 32 MiB. Use fewer frames or Fast detail.');
  const result = makeLayer(`${layer.name} · In-betweens`, layer.color);
  result.parent = layer.parent; result.imageSequence = { ...layer.imageSequence! };
  const ids = new Map<string, string>();
  const copyImage = (item: ImageItem) => { const copy = cloneItem(item); if (!ids.has(copy.id)) ids.set(copy.id, newId()); copy.id = ids.get(copy.id)!; return copy; };
  const assets: Asset[] = [];
  let offset = 0;
  result.keyframes = [];
  for (let i = 0; i < layer.keyframes.length; i++) {
    const key = layer.keyframes[i], at = key.frame + offset;
    result.keyframes.push({ ...key, frame: at, items: [copyImage(key.items[0] as ImageItem)], pose: {}, tween: null });
    const generated = preview.pairs.find((pair) => pair.index === i);
    if (!generated) continue;
    const span = layer.keyframes[i + 1].frame - key.frame;
    for (let j = 0; j < generated.frames.length; j++) {
      const name = `Generated ${i + 1}-${j + 1}.png`, asset = makeAsset('image', name, generated.frames[j]); assets.push(asset);
      const atFrame = r.options.timing === 'keep' ? at + Math.round((j + 1) * span / (r.options.count + 1)) : at + span + j;
      const image = makeImageItem(asset.id, name, r.width, r.height, [r.doc.width / r.width, 0, 0, r.doc.height / r.height, 0, 0]);
      result.keyframes.push({ frame: atFrame, items: [image], pose: {}, tween: null, label: `Generated ${j + 1}/${r.options.count} · ${r.options.mode}` });
    }
    if (r.options.timing === 'extend') offset += r.options.count;
  }
  result.length = layer.length + offset;
  editor.commit('Apply in-between result layer', (doc) => {
    const index = doc.layers.findIndex((item) => item.id === layer.id);
    doc.layers[index].visible = false;
    doc.layers.splice(index + 1, 0, result);
    for (const asset of assets) if (!doc.assets[asset.id]) doc.assets[asset.id] = asset;
  });
  focusArtwork(result.id, 0);
  return result.id;
}

export interface PreviewStep { data:string; hold:number; label:string; pair:number }
// Staged sequence timing mirrors Apply without editing the source or duplicating
// shared junction endpoints. Unselected artwork/layers remain outside this preview.
export function interpolationTimeline(preview:InterpolationPreview,selected?:number):PreviewStep[]{
 const r=preview.request,layer=r.doc.layers.find(l=>l.id===r.layerId)!;
 const chosen=selected===undefined?preview.pairs:[preview.pairs[selected]],steps:PreviewStep[]=[];
 for(const pair of chosen){
  if(!pair)continue;
  const span=layer.keyframes[pair.index+1].frame-layer.keyframes[pair.index].frame;
  const positions=[0,...pair.frames.map((_,j)=>r.options.timing==='keep'?Math.round((j+1)*span/(r.options.count+1)):span+j),r.options.timing==='keep'?span:span+r.options.count];
  const data=[pair.fromPreview,...pair.frames];
  data.forEach((data,j)=>steps.push({data,hold:positions[j+1]-positions[j],label:j===0?`Source ${pair.index+1}`:`Generated ${j}/${pair.frames.length} · pair ${pair.index+1}`,pair:preview.pairs.indexOf(pair)}));
 }
 const last=chosen.at(-1);
 if(last){const b=layer.keyframes[last.index+1],end=layer.keyframes[last.index+2]?.frame??layer.length;steps.push({data:last.toPreview,hold:end-b.frame,label:`Source ${last.index+2}`,pair:preview.pairs.indexOf(last)});}
 return steps;
}
