import { describe, expect, it } from 'vitest';
import { makeDoc } from '$lib/editor/editor';
import { applyPoint } from '$lib/core/mat';
import { addBone } from '$lib/rig/bones';
import type { Layer } from '$lib/core/types';
import { cameraTransform, directorFramePlan, interpolateCamera, makeDirectorTrack, sanitizeDirectorTrack, type CameraKey, type DirectorShot } from './camera';

const key = (frame: number, x: number, ease: CameraKey['ease'] = 'linear'): CameraKey => ({ frame, x, y: 180, zoom: 1, roll: 0, ease });
function scene() {
  const doc = makeDoc(640, 360, 24);
  doc.layers[0].length = 24;
  return doc;
}

describe('Director track', () => {
  it('defaults to a full-duration identity camera with no underlying document changes', () => {
    const doc = scene();
    const original = structuredClone(doc);
    const track = makeDirectorTrack(doc);
    expect(track.shots[0]).toMatchObject({ from: 0, to: 23, transition: 'cut' });
    const plan = directorFramePlan(doc, track, 8);
    expect(plan.incomingFrom).toBeNull();
    expect(cameraTransform(doc, plan.camera)).toEqual([1, 0, 0, 1, 0, 0]);
    expect(doc).toEqual(original);
  });

  it('normalizes clipped ranges, drops out-of-range/duplicate keys, and caps imported settings', () => {
    const doc = scene();
    const layer = doc.layers[0].id;
    expect(sanitizeDirectorTrack(null, doc)).toBeUndefined();
    expect(sanitizeDirectorTrack({ shots: [] }, doc)).toBeUndefined();
    const track = sanitizeDirectorTrack({
      shots: [
        { id: 'same', name: '  Match cut  ', from: 6, to: 40, transition: 'dissolve', transitionFrames: 4,
          followRigId: 'missing', keys: [{ ...key(3, 123) }, { ...key(10, 100) }, { ...key(10, 110), zoom: 19, roll: -90 }] },
        { id: 'same', from: -4, to: 9, transition: 'dip', transitionFrames: 8 }
      ],
      parallax: { [layer]: 7, missing: 1 },
      impacts: [{ frame: -2, frames: 121, strength: 90, flash: 1 }]
    }, doc)!;
    expect(track.shots).toHaveLength(2);
    expect(track.shots[0]).toMatchObject({ id: 'same', from: 0, to: 9, transition: 'cut' });
    expect(track.shots[1]).toMatchObject({ id: 'same-2', name: 'Match cut', from: 10, to: 23, transition: 'dissolve', followRigId: null });
    expect(track.shots[1].keys).toEqual([{ ...key(10, 110), zoom: 5, roll: -35 }]);
    expect(track.parallax).toEqual({ [layer]: 2 });
    expect(track.impacts[0]).toEqual({ frame: 0, frames: 120, strength: 48, flash: .6 });
  });

  it('interpolates pan, zoom and roll, smoothly eases the outgoing key, and holds when asked', () => {
    const end = { ...key(8, 400), zoom: 3, roll: 20 };
    const linear = { ...key(0, 320), zoom: 1, roll: 0 };
    expect(interpolateCamera([linear, end], 4, linear)).toEqual({ x: 360, y: 180, zoom: 2, roll: 10 });
    expect(interpolateCamera([{ ...linear, ease: 'smooth' }, end], 2, linear).x).toBeCloseTo(332.5);
    expect(interpolateCamera([{ ...linear, ease: 'hold' }, end], 7, linear).x).toBe(320);
    expect(interpolateCamera([{ ...linear, ease: 'hold' }, end], 8, linear).x).toBe(400);
  });

  it('starts and finishes adjacent incoming dissolves/dips exactly; gaps and cuts never bleed', () => {
    const doc = scene();
    const make = (transition: DirectorShot['transition'], to = 9) => sanitizeDirectorTrack({
      shots: [
        { id: 'first', from: 0, to, keys: [key(0, 200)] },
        { id: 'second', from: 10, to: 19, transition, transitionFrames: 5, keys: [key(10, 400)] }
      ]
    }, doc)!;
    const track = make('dissolve');
    expect(directorFramePlan(doc, track, 9)).toMatchObject({ camera: { x: 200 }, incomingFrom: null });
    expect(directorFramePlan(doc, track, 10)).toMatchObject({ camera: { x: 400 }, incomingFrom: { x: 200 }, mix: 0, transition: 'dissolve' });
    expect(directorFramePlan(doc, track, 12)).toMatchObject({ mix: .5, transition: 'dissolve' });
    expect(directorFramePlan(doc, track, 14)).toMatchObject({ camera: { x: 400 }, incomingFrom: null, mix: 1 });
    expect(directorFramePlan(doc, make('dip'), 12)).toMatchObject({ mix: .5, transition: 'dip' });
    expect(directorFramePlan(doc, make('cut'), 10)).toMatchObject({ incomingFrom: null, transition: 'cut' });
    expect(directorFramePlan(doc, make('dissolve', 8), 9)).toMatchObject({ camera: { x: 320 }, incomingFrom: null });
    expect(directorFramePlan(doc, make('dissolve', 8), 10)).toMatchObject({ incomingFrom: null, transition: 'cut' });
  });

  it('tracks a posed rig smoothly without moving its source artwork or changing the initial framing', () => {
    const doc = scene();
    const bones: Layer['bones'] = [];
    const root = addBone(bones, null, { x: 40, y: 80 }, { x: 40, y: 64 }, {}, {name: 'Root', color: '#345678'});
    const rig: Layer = { ...doc.layers[0], id: 'hero', length: 24, type: 'rig', bones,
      keyframes: [0, 9].map((frame) => ({ frame, pose: { [root.id]: { x: frame ? 60 : 0, y: 0, scale: 1, rotation: 0 } },
        tween: null, label: '', items: [] })) };
    doc.layers.push(rig);
    const track = makeDirectorTrack(doc);
    track.shots[0].followRigId = rig.id;
    const before = structuredClone(doc);
    expect(directorFramePlan(doc, track, 0).camera.x).toBe(320);
    expect(directorFramePlan(doc, track, 8).camera.x).toBeGreaterThan(320);
    expect(directorFramePlan(doc, track, 12).camera.x).toBeCloseTo(380);
    expect(doc).toEqual(before);
    expect(directorFramePlan(doc, makeDirectorTrack(doc), 12).camera.x).toBe(320);
  });

  it('applies per-layer parallax without squeezing characters, and impact effects are deterministic', () => {
    const doc = scene();
    const track = makeDirectorTrack(doc);
    track.shots[0].keys[0] = { ...key(0, 400), zoom: 2, roll: 20 };
    track.impacts.push({ frame: 6, frames: 6, strength: 12, flash: .4 });
    const plan = directorFramePlan(doc, track, 7);
    expect(plan).toEqual(directorFramePlan(doc, track, 7));
    expect(plan.camera.shakeX).not.toBe(0);
    expect(plan.flash).toBeGreaterThan(0);
    expect(directorFramePlan(doc, track, 10).flash).toBe(0);
    expect(directorFramePlan(doc, track, 12).camera.shakeX).toBe(0);
    const world = cameraTransform(doc, plan.camera);
    const backdrop = cameraTransform(doc, plan.camera, 0);
    expect(applyPoint(backdrop, { x: 320, y: 180 })).toEqual({ x: 320, y: 180 });
    expect(applyPoint(world, { x: 320, y: 180 })).not.toEqual({ x: 320, y: 180 });
    expect(Math.hypot(world[0], world[1])).toBeCloseTo(2);
    expect(Math.hypot(world[2], world[3])).toBeCloseTo(2);
    expect(world.slice(0, 4)).toEqual(backdrop.slice(0, 4));
  });
});

it('moves one camera smoothly between adjacent shots without compositing double images',()=>{const doc=scene(),track=sanitizeDirectorTrack({shots:[{id:'a',from:0,to:9,keys:[key(0,200)]},{id:'b',from:10,to:23,transition:'move',transitionFrames:5,keys:[key(10,400)]}]},doc)!;expect(directorFramePlan(doc,track,10)).toMatchObject({camera:{x:200},incomingFrom:null,transition:'move'});expect(directorFramePlan(doc,track,12)).toMatchObject({camera:{x:300},incomingFrom:null,transition:'move'});expect(directorFramePlan(doc,track,14)).toMatchObject({camera:{x:400},incomingFrom:null});});
