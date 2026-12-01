import type { Layer } from '$lib/core/types';
import { makeAsset } from '$lib/core/assets';
import { makeImageItem } from '$lib/core/items';
import { exposureTicks, exposures, writeExposures } from '$lib/anim/image-sequence';
import { pause } from '$lib/anim/playback';
import { activeLayer, frame, frameSelection, selection } from '$lib/stores/app';
import { editor, LAYER_COLORS, makeLayer } from './editor';
import { isLayerLocked } from '$lib/anim/timeline';
import type { SequenceImage } from '$lib/io/image-sequence';

export function editableSequence(layer: Layer | undefined): layer is Layer {
  return !!layer && layer.type === 'normal' && layer.imageSequence?.version === 1 && !isLayerLocked(editor.doc.layers, layer);
}

export function focusArtwork(layerId: string, index: number) {
  const layer = editor.doc.layers.find((item) => item.id === layerId);
  if (!layer) return;
  pause();
  editor.exitTo(0);
  activeLayer.set(layerId);
  frame.set(layer.keyframes[Math.max(0, Math.min(index, layer.keyframes.length - 1))]?.frame ?? 0);
  frameSelection.set(null);
  selection.set(new Set());
}

export function placeSequence(images: readonly SequenceImage[], options: {
  artworkFps: number; sceneFps: number; target?: string; fit: boolean;
}): string {
  if (images.reduce((sum, image) => sum + image.width * image.height, 0) > 32_000_000) throw new Error('Use a batch within the 32-megapixel decoded budget.');
  const ticks = exposureTicks(images.length, options.sceneFps, options.artworkFps);
  const target = options.target ? editor.doc.layers.find((layer) => layer.id === options.target) : undefined;
  if (options.target && !editableSequence(target)) throw new Error('Choose an unlocked image sequence layer.');
  const layer = target ?? makeLayer('Image sequence', LAYER_COLORS[editor.doc.layers.length % LAYER_COLORS.length]);
  const size = editor.doc;
  const assets = images.map((image) => makeAsset('image', image.name, image.data));
  const newFrames = images.map((image, i) => {
    const k = options.fit ? Math.min(1, size.width / image.width, size.height / image.height) : 1;
    const width = image.width * k, height = image.height * k;
    return { ticks: ticks[i], key: { frame: 0, items: [makeImageItem(assets[i].id, image.name, image.width, image.height,
      [k, 0, 0, k, (size.width - width) / 2, (size.height - height) / 2])], pose: {}, tween: null, label: image.name } };
  });
  const offset = target?.keyframes.length ?? 0;
  editor.commit(target ? 'Append image sequence' : 'Import image sequence', (doc) => {
    doc.fps = options.sceneFps;
    if (!target) doc.layers.push(layer);
    const draft = doc.layers.find((item) => item.id === layer.id)!;
    for (const asset of assets) if (!doc.assets[asset.id]) doc.assets[asset.id] = asset;
    draft.imageSequence = { version: 1, artworkFps: options.artworkFps };
    writeExposures(draft, [...(target ? exposures(draft) : []), ...newFrames]);
  });
  focusArtwork(layer.id, offset);
  return layer.id;
}

export type ArtworkEdit = { kind: 'hold'; ticks: number } | { kind: 'duplicate' } | { kind: 'delete' } | { kind: 'move'; to: number };
export function editArtwork(layerId: string, index: number, edit: ArtworkEdit): number {
  const layer = editor.doc.layers.find((item) => item.id === layerId);
  if (!editableSequence(layer) || !Number.isInteger(index) || !layer.keyframes[index]) throw new Error('Choose an artwork frame on an unlocked sequence layer.');
  let selected = index;
  const label = edit.kind === 'hold' ? 'Change artwork hold' : edit.kind === 'duplicate' ? 'Duplicate artwork frame' : edit.kind === 'delete' ? 'Delete artwork frame' : 'Reorder artwork frames';
  editor.commit(label, (doc) => {
    const draft = doc.layers.find((item) => item.id === layerId)!;
    const list = exposures(draft);
    if (edit.kind === 'hold') list[index].ticks = edit.ticks;
    else if (edit.kind === 'duplicate') { list.splice(index + 1, 0, list[index]); selected++; }
    else if (edit.kind === 'delete') { list.splice(index, 1); selected = Math.max(0, Math.min(index, list.length - 1)); }
    else {
      if (!Number.isInteger(edit.to) || edit.to < 0 || edit.to >= list.length) throw new Error('Choose a valid artwork position.');
      list.splice(edit.to, 0, list.splice(index, 1)[0]); selected = edit.to;
    }
    writeExposures(draft, list);
  });
  focusArtwork(layerId, selected);
  return selected;
}
