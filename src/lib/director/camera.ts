import type { CharacterRole, Doc, Item, Layer, Mat, Vec } from '$lib/core/types';
import { multiply, rotate, scale, translate } from '$lib/core/mat';
import { layersLength, poseAt } from '$lib/render/frame';
import { originOf, worldMatrices } from '$lib/rig/bones';

export interface CameraKey {
  frame: number;
  x: number;
  y: number;
  zoom: number;
  /** Camera roll in degrees, not a rotation of the underlying drawing. */
  roll: number;
  /** Interpolation from this key to the next one. */
  ease: 'linear' | 'smooth' | 'hold';
}

export interface DirectorShot {
  id: string;
  name: string;
  from: number;
  to: number;
  /** Incoming transition; gaps always cut to the original wide view. */
  transition: 'cut' | 'dissolve' | 'dip' | 'move';
  transitionFrames: number;
  followRigId: string | null;
  keys: CameraKey[];
}

export interface DirectorImpact {
  frame: number;
  frames: number;
  strength: number;
  flash: number;
}

export const MAX_DIRECTOR_KEYS = 2048;
export interface DirectorTrack {
  enabled?: boolean;
  shots: DirectorShot[];
  parallax: Record<string, number>;
  impacts: DirectorImpact[];
}

type Pose = Pick<CameraKey, 'x' | 'y' | 'zoom' | 'roll'>;
interface Motion extends Pose { shakeX: number; shakeY: number }
interface FramePlan {
  camera: Motion;
  incomingFrom: Motion | null;
  mix: number;
  transition: DirectorShot['transition'];
  flash: number;
}

const finite = (v: unknown, fallback: number) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const bounded = (v: unknown, fallback: number, lo: number, hi: number) => clamp(finite(v, fallback), lo, hi);
const tick = (v: unknown, fallback: number, lo: number, hi: number) => Math.round(bounded(v, fallback, lo, hi));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function wide(doc: Pick<Doc, 'width' | 'height'>): Pose {
  return { x: doc.width / 2, y: doc.height / 2, zoom: 1, roll: 0 };
}

export function makeDirectorTrack(doc: Doc): DirectorTrack {
  return {
    shots: [{ id: 'wide', name: 'Establishing wide', from: 0, to: layersLength(doc.layers) - 1,
      transition: 'cut', transitionFrames: 0, followRigId: null, keys: [{ frame: 0, ...wide(doc), ease: 'smooth' }] }],
    parallax: {},
    impacts: []
  };
}

/** Bound character parts must share the camera's world plane, even when
 * their body, face or clothing are drawn on separate layers. */
export function directorDepthLayers(doc: Doc): Layer[] {
  const owned = new Set(doc.layers.flatMap(layer => layer.type === 'rig' ? layer.character?.artworkLayers ?? [] : []));
  const bound = (item: Item): boolean =>
    Boolean(item.skin?.rigid || item.skin?.weights?.some(group => group.length)) ||
    (item.type === 'group' && item.children.some(bound));
  return doc.layers.filter(layer => layer.type === 'normal' && !owned.has(layer.id) &&
    !layer.keyframes.some(key => key.items.some(bound)));
}

/** Treat imported, edited and undo-restored tracks alike; do not mutate a document or its rig. */
export function sanitizeDirectorTrack(value: unknown, doc: Doc): DirectorTrack | undefined {
  if (!object(value) || !Array.isArray(value.shots)) return undefined;
  const end = Math.max(0, layersLength(doc.layers) - 1);
  const d = wide(doc);
  const inputs = value.shots.slice(0, 128).filter(object)
    .map((raw) => ({ raw, from: tick(raw.from, 0, 0, end), to: tick(raw.to, end, 0, end) }))
    .sort((a, b) => a.from - b.from);
  const layerIds = new Set(directorDepthLayers(doc).map(layer => layer.id));
  const rigIds = new Set(doc.layers.filter((layer) => layer.type === 'rig' && layer.bones.length).map((layer) => layer.id));
  const ids = new Set<string>();
  const shots: DirectorShot[] = [];
  let keyBudget=MAX_DIRECTOR_KEYS;
  for (const { raw, from: requested, to } of inputs) {
    const from = Math.max(requested, (shots.at(-1)?.to ?? -1) + 1);
    if (to < from) continue;
    const seed = typeof raw.id === 'string' && raw.id.trim() ? raw.id.slice(0, 128) : `shot-${from}`;
    let id = seed;
    for (let suffix = 2; ids.has(id); suffix++) id = `${seed}-${suffix}`;
    ids.add(id);
    const keys = new Map<number, CameraKey>();
    for (const k of Array.isArray(raw.keys) ? raw.keys.slice(0, Math.max(1,keyBudget-(inputs.length-shots.length-1))).filter(object) : []) {
      // Ignore out-of-shot keys rather than converting them into unexpected edits on the new edge.
      if (typeof k.frame !== 'number' || !Number.isFinite(k.frame) || k.frame < from || k.frame > to) continue;
      const frame = tick(k.frame, from, from, to);
      keys.set(frame, { frame, x: bounded(k.x, d.x, -doc.width, 2 * doc.width),
        y: bounded(k.y, d.y, -doc.height, 2 * doc.height), zoom: bounded(k.zoom, 1, .5, 5),
        roll: bounded(k.roll, 0, -35, 35), ease: k.ease === 'linear' || k.ease === 'hold' ? k.ease : 'smooth' });
    }
    if (!keys.size) keys.set(from, { frame: from, ...d, ease: 'smooth' });
    keyBudget-=keys.size;
    const transitionFrames = tick(raw.transitionFrames, 0, 0, Math.min(120, to - from + 1));
    const adjacent = shots.at(-1)?.to === from - 1;
    const transition = adjacent && transitionFrames >= 2 && (raw.transition === 'dissolve' || raw.transition === 'dip' || raw.transition === 'move') ? raw.transition : 'cut';
    shots.push({ id, name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 120) : `Shot ${shots.length + 1}`,
      from, to, transition, transitionFrames: transition === 'cut' ? 0 : transitionFrames,
      followRigId: typeof raw.followRigId === 'string' && rigIds.has(raw.followRigId) ? raw.followRigId : null,
      keys: [...keys.values()].sort((a, b) => a.frame - b.frame) });
  }
  if (!shots.length) return undefined;
  const parallax = Object.fromEntries(
    (object(value.parallax) ? Object.entries(value.parallax) : [])
      .filter(([id, factor]) => layerIds.has(id) && typeof factor === 'number' && Number.isFinite(factor))
      .map(([id, factor]) => [id, clamp(factor as number, 0, 2)])
  );
  const impacts: DirectorImpact[] = (Array.isArray(value.impacts) ? value.impacts.slice(0, 256).filter(object) : [])
    .map((raw) => ({ frame: tick(raw.frame, 0, 0, end), frames: tick(raw.frames, 1, 1, 120),
      strength: bounded(raw.strength, 0, 0, 48), flash: bounded(raw.flash, 0, 0, .6) }))
    .filter((entry) => entry.strength > 0 || entry.flash > 0)
    .sort((a, b) => a.frame - b.frame);
  return { shots, parallax, impacts, ...(value.enabled===false?{enabled:false}:{}) };
}

export function interpolateCamera(keys: CameraKey[], frame: number, fallback: Pose): Pose {
  if (!keys.length) return fallback;
  let left = 0, right = keys.length - 1;
  if (frame <= keys[left].frame) return keys[left];
  if (frame >= keys[right].frame) return keys[right];
  while (right - left > 1) {
    const mid = (left + right) >>> 1;
    if (keys[mid].frame <= frame) left = mid;
    else right = mid;
  }
  const a = keys[left], b = keys[right];
  if (frame === a.frame || a.ease === 'hold') return a;
  let u = (frame - a.frame) / (b.frame - a.frame);
  if (a.ease === 'smooth') u = smooth(u);
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), zoom: mix(a.zoom, b.zoom, u), roll: mix(a.roll, b.roll, u) };
}

function rigCenter(layer: Layer, frame: number): Vec | null {
  const world = worldMatrices(layer.bones, poseAt(layer, frame));
  const roles: [CharacterRole, number][] = [['head', 1], ['chest', 2], ['hip', 1]];
  let x = 0, y = 0, weight = 0;
  for (const [role, w] of roles) {
    const id = layer.character?.roles[role];
    const matrix = id ? world.get(id) : undefined;
    if (!matrix) continue;
    const p = originOf(matrix);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    x += p.x * w; y += p.y * w; weight += w;
  }
  if (weight) return { x: x / weight, y: y / weight };
  const root = layer.bones.find((b) => !b.parent) ?? layer.bones[0];
  const m = root ? world.get(root.id) : undefined;
  return m && Number.isFinite(m[4]) && Number.isFinite(m[5]) ? originOf(m) : null;
}

function smoothRigCenter(layer: Layer, frame: number): Vec | null {
  let x = 0, y = 0, weight = 0;
  for (let i = -2; i <= 2; i++) {
    const p = rigCenter(layer, clamp(frame + i, 0, Math.max(0, layer.length - 1)));
    if (!p) continue;
    const w = 3 - Math.abs(i);
    x += p.x * w; y += p.y * w; weight += w;
  }
  return weight ? { x: x / weight, y: y / weight } : null;
}

function shotCamera(doc: Doc, shot: DirectorShot, frame: number): Pose {
  const base = interpolateCamera(shot.keys, frame, wide(doc));
  const rig = shot.followRigId ? doc.layers.find((l) => l.id === shot.followRigId && l.type === 'rig') : undefined;
  if (!rig) return base;
  const start = smoothRigCenter(rig, shot.from), at = smoothRigCenter(rig, frame);
  return start && at ? { ...base, x: base.x + at.x - start.x, y: base.y + at.y - start.y } : base;
}

export function directorFramePlan(doc: Doc, track: DirectorTrack, frame: number): FramePlan {
  const index = track.shots.findIndex((s) => s.from <= frame && frame <= s.to);
  const shot = track.shots[index], previous = track.shots[index - 1];
  let shakeX = 0, shakeY = 0, flash = 0;
  for (const effect of track.impacts) {
    const t = frame - effect.frame;
    if (t < 0 || t >= effect.frames) continue;
    const decay = (1 - t / effect.frames) ** 2;
    // Deterministic sub-frame curve, not random state; jumping to a tick and exporting agree.
    shakeX += Math.cos(t * 2.37) * effect.strength * decay;
    shakeY += Math.sin(t * 3.69 + .6) * effect.strength * decay * .62;
    flash = Math.max(flash, effect.flash * (1 - t / Math.min(effect.frames, 4)) ** 2 * Number(t < 4));
  }
  const shake = { shakeX: clamp(shakeX, -48, 48), shakeY: clamp(shakeY, -48, 48) };
  const camera = { ...(shot ? shotCamera(doc, shot, frame) : wide(doc)), ...shake };
  if (shot && previous && previous.to + 1 === shot.from && shot.transition !== 'cut' && shot.transitionFrames >= 2) {
    const t = (frame - shot.from) / (shot.transitionFrames - 1);
    if(t<1&&shot.transition==='move'){
      const from=shotCamera(doc,previous,previous.to),u=smooth(t);
      return{camera:{...camera,x:mix(from.x,camera.x,u),y:mix(from.y,camera.y,u),zoom:mix(from.zoom,camera.zoom,u),roll:mix(from.roll,camera.roll,u)},incomingFrom:null,mix:1,transition:'move',flash:clamp(flash,0,.6)};
    }
    if (t < 1) return { camera, incomingFrom: { ...shotCamera(doc, previous, previous.to), ...shake },
      mix: smooth(t), transition: shot.transition, flash: clamp(flash, 0, .6) };
  }
  return { camera, incomingFrom: null, mix: 1, transition: 'cut', flash: clamp(flash, 0, .6) };
}

/** A single uniform scale in scene space preserves pose and silhouette proportions. */
export function cameraTransform(doc: Pick<Doc, 'width' | 'height'>, camera: Motion, depth = 1): Mat {
  const { x: cx, y: cy } = wide(doc);
  const dx = (camera.x - cx - camera.shakeX) * depth;
  const dy = (camera.y - cy - camera.shakeY) * depth;
  return multiply(translate(cx, cy), multiply(scale(camera.zoom),
    multiply(rotate(-camera.roll * Math.PI / 180), translate(-cx - dx, -cy - dy))));
}
