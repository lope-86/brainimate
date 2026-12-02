import { beforeEach, describe, expect, it } from 'vitest';
import { editor, makeLayer } from './editor';
import { placeSequence } from './image-sequence';
import { applyInterpolation, captureInterpolation, currentInterpolation, interpolationTimeline, type InterpolationOptions, type InterpolationPreview } from './interpolation';
import { packDoc, parseBytes } from '$lib/io/project';
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const defaults:InterpolationOptions={start:0,pairs:1,count:1,side:256,range:0.25,mode:'motion',timing:'keep'};
function setup(){return placeSequence([1,2,3].map(n=>({id:String(n),name:`art${n}.png`,data:PNG+'',width:64,height:64,bytes:80})),{artworkFps:12,sceneFps:24,fit:true});}
function preview(id:string,options=defaults):InterpolationPreview{
 const request=captureInterpolation(id,options);
 return {request,elapsed:20,pairs:request.indices.map(index=>({index,fromPreview:PNG,toPreview:PNG,frames:Array(options.count).fill(PNG),match:{dx:2,dy:0,error:0,mismatch:0,localMismatch:0,reliable:true}}))};
}
describe('non-destructive in-between result layers',()=>{
 beforeEach(()=>editor.newDoc(64,64,24));
 it('previews and applies a 3.083-second five-source phone scene without duplicate junctions',()=>{
  const id=placeSequence([1,2,3,4,5].map(n=>({id:String(n),name:`art${n}.png`,data:PNG,width:64,height:64,bytes:80})),{artworkFps:12,sceneFps:24,fit:true});
  editor.commit('Holds',d=>{const l=d.layers.find(l=>l.id===id)!;l.keyframes.forEach((k,i)=>k.frame=i*18);l.length=74;});
  const work=preview(id,{...defaults,pairs:4,count:8,sceneBatch:true}),before=editor.doc;
  const steps=interpolationTimeline(work);expect(steps).toHaveLength(37);expect(steps.reduce((n,s)=>n+s.hold,0)).toBe(74);expect(steps.every(s=>s.hold===2)).toBe(true);
  expect(interpolationTimeline(work,1)).toHaveLength(10);expect(steps.filter(s=>s.label.startsWith('Source'))).toHaveLength(5);
  const result=applyInterpolation(work),layer=editor.doc.layers.find(l=>l.id===result)!;
  expect(layer.keyframes.map(k=>k.frame)).toEqual(Array.from({length:37},(_,i)=>i*2));expect(layer.length/24).toBeCloseTo(3.083333);expect(editor.undo()).not.toBeNull();expect(editor.doc).toEqual(before);
 });
 it('keeps standard output limits and validates the explicit phone batch before decode',()=>{
  const id=placeSequence([1,2,3,4,5].map(n=>({id:String(n),name:`art${n}.png`,data:PNG,width:64,height:64,bytes:80})),{artworkFps:12,sceneFps:24,fit:true});
  expect(()=>preview(id,{...defaults,pairs:4,count:8,timing:'extend'})).toThrow(/24/);
  expect(()=>preview(id,{...defaults,pairs:4,count:8,timing:'extend',sceneBatch:true,side:512})).toThrow(/Fast 256/);
  expect(()=>preview(id,{...defaults,pairs:1,sceneBatch:true})).toThrow(/3–5/);
  const work=preview(id,{...defaults,pairs:4,count:8,timing:'extend',sceneBatch:true});expect(interpolationTimeline(work).reduce((n,s)=>n+s.hold,0)).toBe(42);
 });
 it('fits in-betweens into held ticks without changing endpoints, source assets, other layers or FPS',()=>{
  const id=setup(),source=editor.doc.layers[1],other=editor.doc.layers[0],assets=editor.doc.assets;
  const output=applyInterpolation(preview(id));const layer=editor.doc.layers.find(l=>l.id===output)!;
  expect(layer.keyframes.map(k=>k.frame)).toEqual([0,1,2,4]);expect(layer.length).toBe(6);expect(editor.doc.fps).toBe(24);
  expect(editor.doc.layers[0]).toEqual(other);
  expect({...editor.doc.layers[1],visible:true}).toEqual(source);
  expect(editor.doc.layers[1].visible).toBe(false);
  expect(layer.keyframes[0].items[0].id).not.toBe(source.keyframes[0].items[0].id);
  expect(layer.keyframes[0].items[0].transform).toEqual(source.keyframes[0].items[0].transform);
  for(const [id,asset] of Object.entries(assets))expect(editor.doc.assets[id]).toEqual(asset);
 });
 it('extends only the result, retaining original holds and keeping all sources recoverable by undo',()=>{
  const id=setup(),before=editor.doc;
  const output=applyInterpolation(preview(id,{...defaults,pairs:2,count:2,timing:'extend'}));
  const layer=editor.doc.layers.find(l=>l.id===output)!;
  expect(layer.keyframes.map(k=>k.frame)).toEqual([0,2,3,4,6,7,8]);expect(layer.length).toBe(10);
  expect(editor.undo()).toBe('Apply in-between result layer');expect(editor.doc).toEqual(before);
  editor.redo();expect(editor.doc.layers.find(l=>l.id===output)!.length).toBe(10);
 });
 it('round trips originals, generated PNGs, output timing, hidden source and sequence metadata',()=>{
  const id=setup();applyInterpolation(preview(id));
  const back=parseBytes(packDoc(editor.doc)).doc;
  expect(back.layers).toEqual(editor.doc.layers);expect(back.assets).toEqual(editor.doc.assets);
 });
 it('rejects stale work after a newer edit, including edit-then-undo',()=>{
  const id=setup(),work=preview(id);
  editor.commit('New edit',d=>{d.name='New';});editor.undo();
  expect(currentInterpolation(work.request)).toBe(false);const before=editor.doc;
  expect(()=>applyInterpolation(work)).toThrow(/changed/);expect(editor.doc).toBe(before);
 });
 it('rejects document replacement, locks and composite/tween input without partial mutation',()=>{
  const id=setup(),work=preview(id);editor.newDoc(64,64,24);expect(()=>applyInterpolation(work)).toThrow(/changed/);
  const next=setup();editor.commit('Lock parent',d=>{const folder=makeLayer('Folder','#123456','folder');folder.locked=true;d.layers.push(folder);d.layers[1].parent=folder.id;});
  expect(()=>captureInterpolation(next,defaults)).toThrow(/unlocked/);
  editor.undo();editor.commit('Tween',d=>{d.layers[1].keyframes[0].tween={ease:'linear'};});
  expect(()=>captureInterpolation(next,defaults)).toThrow(/single-image/);
 });
 it('enforces held-tick, pair, generated-frame and detail budgets before rendering',()=>{
  const id=setup();
  for(const change of [{count:2},{count:0},{pairs:9},{side:4096},{start:-1},{pairs:2,count:8,timing:'keep'}]){
    expect(()=>captureInterpolation(id,{...defaults,...change} as InterpolationOptions)).toThrow();
  }
  expect(()=>captureInterpolation(id,{...defaults,count:8,timing:'extend'})).not.toThrow();
 });
 it('rejects incomplete or low-confidence motion previews',()=>{
  const id=setup(),work=preview(id),before=editor.doc;work.pairs[0].match.reliable=false;
  expect(()=>applyInterpolation(work)).toThrow(/incomplete/);expect(editor.doc).toBe(before);
  work.pairs=[];expect(()=>applyInterpolation(work)).toThrow(/incomplete/);
 });
 it('requires a reliable local-flow report before applying an advanced result',()=>{
  const id=setup(),work=preview(id,{...defaults,mode:'flow',flowQuality:'balanced'}),before=editor.doc;
  expect(()=>applyInterpolation(work)).toThrow(/incomplete/);expect(editor.doc).toBe(before);
  work.pairs[0].flow={tracks:20,candidates:22,coverage:.99,localCoverage:.9,error:.01,reliable:false,analysisWidth:64,analysisHeight:64};
  expect(()=>applyInterpolation(work)).toThrow(/incomplete/);
  work.pairs[0].flow.reliable=true;applyInterpolation(work);
  expect(editor.doc.layers.length).toBe(before.layers.length+1);editor.undo();expect(editor.doc).toEqual(before);
  expect(()=>captureInterpolation(id,{...defaults,flowQuality:'unverified'} as unknown as InterpolationOptions)).toThrow();
 });
});
