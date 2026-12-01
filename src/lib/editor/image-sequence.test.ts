import { beforeEach, describe, expect, it } from 'vitest';
import { editor, makeLayer } from './editor';
import { editArtwork, placeSequence } from './image-sequence';
import { exposures } from '$lib/anim/image-sequence';
import { itemsAt } from '$lib/render/frame';
import { onionFrames } from '$lib/render/onion';
import { packDoc, parseBytes, bytesDataUrl, dataUrlBytes } from '$lib/io/project';
import { makePathItem } from '$lib/core/items';
import { rectPath } from '$lib/core/shapes';
import { defaultStyle } from '$lib/core/style';
import type { SequenceImage } from '$lib/io/image-sequence';

const images: SequenceImage[] = [
  { id: 'a', name: 'frame1.png', width: 1600, height: 800, bytes: 5, data: bytesDataUrl(new Uint8Array([137,80,78,71,1]), 'image/png') },
  { id: 'b', name: 'frame2.jpg', width: 800, height: 600, bytes: 5, data: bytesDataUrl(new Uint8Array([255,216,255,217,2]), 'image/jpeg') }
];
const options = { artworkFps: 12, sceneFps: 24, fit: true };
function sequence() { return editor.doc.layers.find((l) => l.imageSequence)!; }
describe('image sequence editor transactions', () => {
  beforeEach(() => editor.newDoc(800, 600, 24));
  it('adds a normal layer, reuses existing frame rendering and keeps other artwork untouched', () => {
    const existing = editor.doc.layers[0];
    placeSequence(images, options);
    expect(editor.doc.layers[0]).toEqual(existing);
    expect(sequence().keyframes.map((k) => k.frame)).toEqual([0, 2]);
    expect(sequence().length).toBe(4);
    const item = itemsAt(sequence(), 1)[0];
    expect(item.type).toBe('image');
    if (item.type !== 'image') throw new Error('Expected image');
    expect([item.width, item.height]).toEqual([1600, 800]);
    expect(item.transform).toEqual([0.5, 0, 0, 0.5, 0, 100]);
    expect(itemsAt(sequence(), 2)[0].name).toBe('frame2.jpg');
    expect(onionFrames([sequence()], 0, 1, 1, true, 4)).toEqual({ before: [], after: [2] });
    expect(editor.doc.fps).toBe(24);
    editor.undo();
    expect(editor.doc.layers).toEqual([existing]);
    expect(editor.doc.assets).toEqual({});
    editor.redo();
    expect(sequence().keyframes).toHaveLength(2);
  });
  it('round trips original PNG/JPEG bytes, source dimensions and duration metadata', () => {
    placeSequence(images, options);
    editArtwork(sequence().id, 0, { kind: 'hold', ticks: 7 });
    const back = parseBytes(packDoc(editor.doc)).doc;
    expect(back.layers[1]).toEqual(sequence());
    for (const source of images) {
      const asset = Object.values(back.assets).find((asset) => asset.name === source.name)!;
      expect(asset.data).toBe(source.data);
      expect(dataUrlBytes(asset.data)).toEqual(dataUrlBytes(source.data));
    }
  });
  it('preserves additions to artwork, moves their holds, duplicates independently and supports undo/redo', () => {
    const id = placeSequence(images, options);
    editor.commit('Draw on imported artwork', (doc) => { doc.layers[1].keyframes[0].items.push(makePathItem('Ink', rectPath(0,0,10,10), defaultStyle())); });
    editArtwork(id, 0, { kind: 'hold', ticks: 5 });
    editArtwork(id, 0, { kind: 'move', to: 1 });
    expect(exposures(sequence()).map((e) => e.ticks)).toEqual([2, 5]);
    expect(sequence().keyframes[1].items).toHaveLength(2);
    editArtwork(id, 1, { kind: 'duplicate' });
    expect(exposures(sequence()).map((e) => e.ticks)).toEqual([2, 5, 5]);
    editor.commit('Change duplicate', (doc) => { doc.layers[1].keyframes[2].items[1].opacity = 0.25; });
    expect(sequence().keyframes[1].items[1].opacity).toBe(1);
    editArtwork(id, 1, { kind: 'delete' });
    expect(sequence().keyframes).toHaveLength(2);
    editor.undo();
    expect(sequence().keyframes).toHaveLength(3);
    editor.redo();
    expect(sequence().keyframes).toHaveLength(2);
  });
  it('appends atomically, deduplicates source assets and undoes an explicit scene FPS change', () => {
    const id = placeSequence(images, options);
    editArtwork(id, 0, { kind: 'hold', ticks: 9 });
    placeSequence(images, { ...options, target: id, sceneFps: 30, artworkFps: 30 });
    expect(exposures(sequence()).map((e) => e.ticks)).toEqual([9, 2, 1, 1]);
    expect(Object.keys(editor.doc.assets)).toHaveLength(2);
    expect(editor.doc.fps).toBe(30);
    editor.undo();
    expect(editor.doc.fps).toBe(24);
    expect(exposures(sequence()).map((e) => e.ticks)).toEqual([9, 2]);
  });
  it('leaves the final deleted frame as a usable blank layer and restores it on undo', () => {
    const id = placeSequence([images[0]], options);
    editArtwork(id, 0, { kind: 'delete' });
    expect(editor.doc.layers[1].imageSequence).toBeUndefined();
    expect(editor.doc.layers[1].keyframes[0].items).toEqual([]);
    editor.undo();
    expect(sequence().keyframes[0].items).toHaveLength(1);
  });
  it('rejects locked layers and folders, invalid edits and invalid imports without partial writes', () => {
    const id = placeSequence(images, options);
    for (const edit of [{kind:'hold',ticks:0}, {kind:'move',to:20}] as const) {
      const before = editor.doc;
      expect(() => editArtwork(id, 0, edit)).toThrow();
      expect(editor.doc).toBe(before);
    }
    expect(() => editArtwork(id, -1, {kind:'delete'})).toThrow();
    editor.commit('Lock folder', (doc) => { const folder = makeLayer('Folder', '#123456', 'folder'); folder.locked = true; doc.layers.push(folder); doc.layers[1].parent = folder.id; });
    const before = editor.doc;
    expect(() => editArtwork(id, 0, {kind:'delete'})).toThrow(/unlocked/);
    expect(() => placeSequence(images, {...options,target:id})).toThrow(/unlocked/);
    expect(() => placeSequence(images, {...options,artworkFps:30})).toThrow();
    expect(editor.doc).toBe(before);
  });
});
