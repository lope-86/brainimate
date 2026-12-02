// A camera-only reframe of the approved Pro motion. The generated actors,
// their rig keys and facial artwork are not touched by Director Mode.
import type { Doc, Item, Layer } from '$lib/core/types';
import { makeDoc } from '$lib/editor/editor';
import { proLayer } from '$lib/pro/character';
import { DEFAULT_PRO_OPTIONS, generateProTake } from '$lib/pro/motion';
import type { CameraKey, DirectorShot } from './camera';

function splitCourtyard(layer: Layer): Layer[] {
  // The original drawing is ordered back-to-front. Split only at its existing
  // drawing boundaries, preserving every path, gradient and painter order.
  const items = layer.keyframes[0].items;
  const wall = items.findIndex(i => i.name === 'Garden wall');
  const floor = items.findIndex(i => i.name === 'Courtyard ground');
  const trees = items.findIndex(i => i.name === 'Tree trunk');
  const shadows = items.findIndex(i => i.name === 'Aki ground shadow');
  if (wall < 0 || floor < wall || trees < floor || shadows < trees) return [layer];
  const plane = (name: string, art: Item[]) => {
    const result = proLayer(name);
    result.length = layer.length;
    result.keyframes[0].items = art;
    return result;
  };
  return [
    plane('Distant sky and skyline', items.slice(0, wall)),
    plane('Courtyard walls and lanterns', items.slice(wall, floor)),
    plane('Courtyard floor', items.slice(floor, trees)),
    plane('Foreground pines', items.slice(trees, shadows)),
    plane('Ground shadows', items.slice(shadows))
  ];
}

export async function createDirectorDemo(signal = new AbortController().signal, progress?:(done:number,total:number,label:string)=>void): Promise<Doc> {
  const doc = makeDoc(640, 360, 24);
  doc.name = 'Moonlit Exchange · Director study';
  doc.bg = '#343c4c';
  const take = await generateProTake(doc, DEFAULT_PRO_OPTIONS, signal, progress);
  const [background, ...scene] = take.layers;
  const planes = splitCourtyard(background);
  doc.layers = [...planes, ...scene];
  const key = (frame: number, x: number, y: number, zoom: number, roll = 0): CameraKey =>
    ({ frame, x, y, zoom, roll, ease: 'smooth' });
  const shot = (
    id: string, name: string, from: number, to: number, keys: CameraKey[],
    transition: DirectorShot['transition'] = 'cut', transitionFrames = 0, followRigId: string | null = null
  ): DirectorShot => ({ id, name, from, to, keys, transition, transitionFrames, followRigId });
  doc.director = {
    shots: [
      shot('establishing', '01 · Establish the courtyard', 0, 35,
        [key(0, 320, 190, 1.08), key(35, 330, 210, 1.28)]),
      shot('contact', '02 · Impact and counter', 36, 101,
        [key(36, 328, 226, 1.64, -2), key(58, 328, 228, 1.54), key(85, 310, 226, 1.38, 2), key(101, 321, 222, 1.30)],
        'cut', 0, take.rigIds[0]),
      shot('settle', '03 · Reset in the moonlight', 102, 143,
        [key(102, 316, 209, 1.23), key(143, 320, 190, 1.08)], 'move', 8)
    ],
    parallax: planes.length > 1 ? Object.fromEntries(planes.map((layer, i) =>
      [layer.id, [0.26, 0.58, 1, 1.15, 1][i]])) : {},
    impacts: [
      { frame: 37, frames: 7, strength: 9, flash: 0.10 },
      { frame: 81, frames: 6, strength: 6, flash: 0 }
    ]
  };
  return doc;
}
