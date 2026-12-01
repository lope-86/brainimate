import { describe, expect, it } from 'vitest';
import { makeLayer } from '$lib/editor/editor';
import { makeImageItem } from '$lib/core/items';
import { exposureTicks, exposures, interpolationPlan, writeExposures } from './image-sequence';

const key = (name: string) => ({ frame: 0, items: [makeImageItem(name, name, 20, 10)], pose: {}, tween: null, label: name });
describe('artwork timing on existing keyframes', () => {
  it.each([12, 24, 30])('places a second of artwork at %i FPS', (fps) => {
    expect(exposureTicks(fps, fps, fps)).toEqual(Array(fps).fill(1));
    expect(exposureTicks(fps, fps, fps).reduce((a, b) => a + b, 0)).toBe(fps);
  });
  it('holds 12 drawings at 24 FPS and rounds 30 FPS without accumulated drift', () => {
    expect(exposureTicks(12, 24, 12)).toEqual(Array(12).fill(2));
    const ticks = exposureTicks(120, 30, 12);
    expect(ticks.slice(0, 4)).toEqual([3, 2, 3, 2]);
    expect(ticks.reduce((a, b) => a + b, 0)).toBe(300);
  });
  it.each([[0, 24, 12], [1001, 24, 12], [2, 12, 24], [2, 24, 15], [2, 24.5, 12]])('rejects invalid timing %j/%j/%j', (count, scene, artwork) => {
    expect(() => exposureTicks(count, scene, artwork)).toThrow();
  });
  it('rebases snapshots and holds without aliasing artwork, and leaves empty layers usable', () => {
    const layer = makeLayer('Sequence', '#123456');
    const original = key('A');
    writeExposures(layer, [{ key: original, ticks: 4 }, { key: original, ticks: 2 }]);
    expect(layer.keyframes.map((k) => k.frame)).toEqual([0, 4]);
    expect(exposures(layer).map((e) => e.ticks)).toEqual([4, 2]);
    layer.keyframes[0].items[0].opacity = 0.25;
    expect(layer.keyframes[1].items[0].opacity).toBe(1);
    expect(original.items[0].opacity).toBe(1);
    layer.imageSequence = { version: 1, artworkFps: 12 };
    writeExposures(layer, []);
    expect(layer.length).toBe(1);
    expect(layer.keyframes[0].items).toEqual([]);
    expect(layer.imageSequence).toBeUndefined();
  });
  it('rejects fractional, negative and excessive holds before altering the layer', () => {
    const layer = makeLayer('Sequence', '#123456');
    const before = JSON.stringify(layer);
    for (const ticks of [0, -1, 1.5, Infinity, 100001]) {
      expect(() => writeExposures(layer, [{ key: key('A'), ticks }])).toThrow();
      expect(JSON.stringify(layer)).toBe(before);
    }
  });
  it('plans future local in-betweens without producing pixels or changing the document', () => {
    const layer = makeLayer('Sequence', '#123456');
    writeExposures(layer, [{ key: key('A'), ticks: 3 }, { key: key('B'), ticks: 1 }]);
    const before = JSON.stringify(layer);
    expect(interpolationPlan(layer)).toEqual([{ fromAsset: 'A', toAsset: 'B', fromTick: 0, toTick: 3, interiorTicks: [1, 2] }]);
    expect(JSON.stringify(layer)).toBe(before);
    layer.keyframes[0].items.push(makeImageItem('C', 'C', 10, 10));
    expect(interpolationPlan(layer)).toEqual([]);
    layer.keyframes[0].items.pop();
    layer.keyframes[1].frame = 1e9;
    expect(interpolationPlan(layer)).toEqual([]);
  });
});
