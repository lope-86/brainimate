import type { DirectorTrack } from '$lib/director/camera';
import type { Episode } from '$lib/episode/model';
import type { AutomationRecord } from '$lib/automation/model';

export type Vec = { x: number; y: number };
// a b c d e f, the order canvas setTransform takes
export type Mat = [number, number, number, number, number, number];

export interface Anchor {
  // anchor point, in item local space
  x: number;
  y: number;
  // in handle, offset from the anchor (0, 0 is none)
  ix: number;
  iy: number;
  // out handle, offset from the anchor
  ox: number;
  oy: number;
  kind: 'corner' | 'smooth' | 'symmetric';
}

export interface PathData {
  anchors: Anchor[];
  closed: boolean;
}

export type Paint =
  // color is '#rrggbb'
  | { type: 'solid'; color: string; alpha: number }
  | { type: 'linear'; stops: Stop[]; x1: number; y1: number; x2: number; y2: number }
  | { type: 'radial'; stops: Stop[]; cx: number; cy: number; r: number; fx: number; fy: number };

export interface Stop {
  t: number;
  color: string;
  alpha: number;
}

export interface Style {
  fill: Paint | null;
  stroke: Paint | null;
  width: number;
  cap: 'butt' | 'round' | 'square';
  join: 'miter' | 'round' | 'bevel';
  dash: number[];
  scaleStroke: boolean;
}

export interface Skin {
  // one entry per anchor, the outline first and then the subpaths, up to 4 bone weights that sum to 1
  weights: { bone: string; w: number }[][];
  // if set, the whole item follows this bone and weights is empty
  rigid: string | null;
}

interface ItemBase {
  id: string;
  name: string;
  transform: Mat;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blend: string;
}

export interface PathItem extends ItemBase {
  type: 'path';
  // the outline, for a compound path the outer ring
  path: PathData;
  // more closed contours filled together with path, holes run the other way round
  subpaths: PathData[];
  style: Style;
  skin: Skin | null;
}

export interface GroupItem extends ItemBase {
  type: 'group';
  children: Item[];
  skin: Skin | null;
}

export interface TextItem extends ItemBase {
  type: 'text';
  text: string;
  font: string;
  size: number;
  weight: number;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  // a multiple of the size
  lineHeight: number;
  // letter spacing in pixels at the item's size
  spacing: number;
  // box text wraps its words at this width, point text has none
  width: number | null;
  style: Style;
  // text only follows a bone rigidly
  skin: Skin | null;
}

export interface ImageItem extends ItemBase {
  // Opt-in Pro deformation: regular UV grid, native skin.weights per vertex.
  // vertices are resolved render geometry; stored source images retain their bytes.
  mesh?: { columns: number; rows: number; vertices?: Vec[] };
  type: 'image';
  asset: string;
  width: number;
  height: number;
  // a picture only follows a bone rigidly
  skin: Skin | null;
}

export interface InstanceItem extends ItemBase {
  type: 'instance';
  symbol: string;
  mode: 'loop' | 'once' | 'single';
  // the symbol frame the instance starts on, 0 based
  first: number;
  skin: Skin | null;
  tint: string | null;
  // 0 shows the symbol as it is, 1 all in the tint color
  tintAmount: number;
  alpha: number;
}

export type Item = PathItem | GroupItem | TextItem | ImageItem | InstanceItem;

export interface Bone {
  id: string;
  name: string;
  parent: string | null;
  // local origin relative to the parent origin, a root bone is in world space
  x: number;
  y: number;
  length: number;
  // how far the bone reaches out to the artwork around it when binding, in its own units
  radius: number;
  // local radians, rest pose
  rotation: number;
  // world matrix at bind time
  bind: Mat;
  pinned: boolean;
  color: string;
}

// deltas from the rest pose
export interface BonePose {
  rotation: number;
  x: number;
  y: number;
  scale: number;
}

export interface Keyframe {
  drawing?: import('$lib/drawing/record').CelRecord;
  frame: number;
  // snapshot for normal layers
  items: Item[];
  // for rig layers
  pose: Record<string, BonePose>;
  // ease is 'linear', 'in', 'out', 'inout' or 'cubic(x1,y1,x2,y2)'
  tween: null | { ease: string; interpolation?: 'monotone' };
  label: string;
}

// Optional production metadata only: animation remains native v1 rig/normal layers.
export type CharacterRole = 'hip'|'body'|'chest'|'neck'|'head'|'upperArmL'|'lowerArmL'|'handL'|'upperArmR'|'lowerArmR'|'handR'|'upperLegL'|'lowerLegL'|'footL'|'upperLegR'|'lowerLegR'|'footR';
export interface JointLimit { min:number;max:number }
export interface CharacterDefinition {
  version:1;
  // Immutable originals and correction provenance, retained by project/profile I/O.
  sourceAssets?:string[];
  universal?:{version:1;assetId:string;revision:number;license?:{spdx:string;attribution:string;source?:string};semantics:Record<string,string>;sockets:{id:string;joint:string;point:Vec;accepts:string[];orientation?:'bone'|'world'}[];capabilities:string[]};
  preparation?:{version:1;source:string;mask:string;width:number;height:number;landmarks:Record<string,Vec>;parts:{name:string;role:string;asset:string;original?:string;polygon:Vec[];pivot:Vec}[]};
  roles:Partial<Record<CharacterRole,string>>;
  limits:Record<string,JointLimit>;
  artworkLayers:string[];
  profileId?:string;
}
export interface CharacterProfile { version:1;rigLayer:string;canvas?:{width:number;height:number} }

export interface Layer {
  drawingRole?: 'character'|'background'|'foreground'|'effects'|'prop'|'rough'|'colour';
  character?:CharacterDefinition;
  // optional UI metadata; image artwork remains ordinary keyframes and assets in v1 projects
  imageSequence?: { version: 1; artworkFps: number };
  id: string;
  name: string;
  type: 'normal' | 'rig' | 'guide' | 'folder';
  visible: boolean;
  locked: boolean;
  outline: boolean;
  color: string;
  // folder id
  parent: string | null;
  // sorted by frame, the first one is always frame 0
  keyframes: Keyframe[];
  // last frame index + 1 that this layer occupies
  length: number;
  // rig layers only
  bones: Bone[];
}

export interface Symbol {
  character?:CharacterProfile;
  id: string;
  name: string;
  kind: 'graphic' | 'clip';
  layers: Layer[];
}

// data is a data url
export interface Asset {
  id: string;
  type: 'image' | 'font' | 'audio';
  name: string;
  data: string;
}

export interface Doc {
  drawingProduction?: import('$lib/drawing/record').DrawingProduction;
  version: 1;
  name: string;
  width: number;
  height: number;
  fps: number;
  bg: string;
  // bottom layer first, the timeline lists them the other way round
  layers: Layer[];
  symbols: Record<string, Symbol>;
  assets: Record<string, Asset>;
  swatches: string[];
  // h holds the y of each horizontal guide, v the x of each vertical one
  guides: Guides;
  // Optional output-only camera; the drawing canvas remains in scene space.
  director?: DirectorTrack;
  // Optional episode wrapper. The root stays the active native scene for existing tools.
  episode?: Episode;
  // Reviewable automation provenance; native scenes stay authoritative for editing.
  automation?: AutomationRecord;
}

export interface Guides {
  h: number[];
  v: number[];
}
