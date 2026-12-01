import type { Keyframe, Layer } from '$lib/core/types';
import { cloneItems } from '$lib/core/items';

export const ARTWORK_FPS = [12, 24, 30] as const;
export const MAX_SEQUENCE_TICKS = 100_000;
export interface Exposure { key: Keyframe; ticks: number }

export function exposureTicks(count: number, sceneFps: number, artworkFps: number): number[] {
  if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error('Use between 1 and 1000 artwork frames.');
  if (!Number.isInteger(sceneFps) || sceneFps < artworkFps || sceneFps > 120 || !(ARTWORK_FPS as readonly number[]).includes(artworkFps)) {
    throw new Error('Scene FPS must be at least the artwork FPS, up to 120.');
  }
  return Array.from({ length: count }, (_, i) => Math.round((i + 1) * sceneFps / artworkFps) - Math.round(i * sceneFps / artworkFps));
}

export function exposures(layer: Layer): Exposure[] {
  return layer.keyframes.map((key, index) => ({ key,
    ticks: Math.max(1, (layer.keyframes[index + 1]?.frame ?? layer.length) - key.frame) }));
}

// only an adapter over existing keyframes and holds; rendering, tweening and playback stay unchanged
export function writeExposures(layer: Layer, list: readonly Exposure[]) {
  if (list.length > 1000) throw new Error('A sequence can contain at most 1000 artwork frames.');
  if (list.some((entry) => !Number.isInteger(entry.ticks) || entry.ticks < 1) ||
      list.reduce((sum, entry) => sum + entry.ticks, 0) > MAX_SEQUENCE_TICKS) throw new Error('Use positive whole-frame holds, at most 100000 timeline frames in total.');
  if (!list.length) {
    layer.keyframes = [{ frame: 0, items: [], pose: {}, tween: null, label: '' }];
    layer.length = 1;
    delete layer.imageSequence;
    return;
  }
  let at = 0;
  layer.keyframes = list.map(({ key, ticks }) => {
    const copy: Keyframe = { ...key, frame: at, items: cloneItems(key.items),
      pose: Object.fromEntries(Object.entries(key.pose).map(([id, pose]) => [id, { ...pose }])),
      tween: key.tween ? { ...key.tween } : null };
    at += ticks;
    return copy;
  });
  layer.length = at;
}

// a future local generator can consume this plan and return new image assets through normal imports.
// this does not create pixels, alter source images or enable interpolation.
export interface InterpolationPair {
  fromAsset: string; toAsset: string; fromTick: number; toTick: number; interiorTicks: number[];
}
export function interpolationPlan(layer: Layer): InterpolationPair[] {
  const pairs: InterpolationPair[] = [];
  for (let i = 0; i < layer.keyframes.length - 1; i++) {
    const from = layer.keyframes[i], to = layer.keyframes[i + 1];
    const a = from.items.length === 1 ? from.items[0] : null;
    const b = to.items.length === 1 ? to.items[0] : null;
    const gap = to.frame - from.frame;
    if (a?.type !== 'image' || b?.type !== 'image' || from.tween || !Number.isInteger(gap) || gap < 2 || gap > MAX_SEQUENCE_TICKS) continue;
    pairs.push({ fromAsset: a.asset, toAsset: b.asset, fromTick: from.frame, toTick: to.frame,
      interiorTicks: Array.from({ length: to.frame - from.frame - 1 }, (_, n) => from.frame + n + 1) });
  }
  return pairs;
}
