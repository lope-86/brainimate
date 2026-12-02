import { describe, expect, it } from 'vitest';
import { blendIntermediate, matchTranslation, preparePair, type Pixels } from './interpolation';
function image(draw: (x: number,y: number)=>number[], w=64,h=64):Pixels {
  const data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(draw(x,y),(y*w+x)*4);
  return {width:w,height:h,data};
}
function ball(cx:number,cy=32){return image((x,y)=>(x-cx)**2+(y-cy)**2<=36?[40,180,240,255]:[0,0,0,0]);}
function face(dx=0,changed=false){return image((x,y)=>{
 x-=dx;
 if((x-25)**2+(y-30)**2>18**2)return [255,255,255,255];
 const eye=((x-19)**2+(y-25)**2<5)||((x-31)**2+(y-25)**2<5);
 const mouth=changed?(x>=18&&x<=32&&y>=31&&y<=34):(x>=18&&x<=32&&y>=37&&y<=39);
 return eye||mouth?[0,0,0,255]:[240,180,100,255];
});}
const mse=(a:Pixels,b:Pixels)=>a.data.reduce((sum,v,i)=>sum+(v-b.data[i])**2,0)/a.data.length;
describe('bounded local motion prototype',()=>{
 it('finds rigid translation and avoids the double exposure of a dissolve',()=>{
  const pair=preparePair(ball(18),ball(42));const match=matchTranslation(pair,0.4);
  expect(match.reliable).toBe(true);expect([match.dx,match.dy]).toEqual([24,0]);
  const result=blendIntermediate(pair,0.5,match.dx,match.dy),reference=blendIntermediate(pair,0.5);
  expect(mse(result,ball(30))).toBe(0);
  for(const t of [0.25,0.5,0.75])expect(mse(blendIntermediate(pair,t,match.dx,match.dy),ball(18+24*t))).toBe(0);
  expect(mse(reference,ball(30))).toBeGreaterThan(100);
 });
 it('keeps a synthetic face rigid when translated, without bending eyes or mouth',()=>{
  const pair=preparePair(face(),face(10));const match=matchTranslation(pair,0.25);
  expect(match.reliable).toBe(true);expect([match.dx,match.dy]).toEqual([10,0]);
  expect(mse(blendIntermediate(pair,0.5,match.dx,match.dy),face(5))).toBeLessThan(0.1);
 });
 it('rejects a changed synthetic facial expression rather than claiming character consistency',()=>{
  const match=matchTranslation(preparePair(face(),face(0,true)),0.25);
  expect(match.reliable).toBe(false);expect(match.localMismatch).toBeGreaterThan(0.55);
 });
 it('rejects a stretched synthetic face instead of inventing a local deformation field',()=>{
  const a=face(),b=image((x,y)=>{const ix=Math.round(25+(x-25)/1.35);const at=(y*64+Math.max(0,Math.min(63,ix)))*4;return [...a.data.subarray(at,at+4)];});
  expect(matchTranslation(preparePair(a,b),0.25).reliable).toBe(false);
 });
 it('rejects movement beyond the selected search range',()=>{
  expect(matchTranslation(preparePair(ball(14),ball(50)),0.12).reliable).toBe(false);
 });
 it('rejects independently moving parts that a whole-image transform cannot explain',()=>{
  const a=image((x,y)=>(x-22)**2+(y-18)**2<25||(x-42)**2+(y-46)**2<25?[0,0,0,255]:[255,255,255,255]);
  const b=image((x,y)=>(x-32)**2+(y-18)**2<25||(x-32)**2+(y-46)**2<25?[0,0,0,255]:[255,255,255,255]);
  expect(matchTranslation(preparePair(a,b),0.25).reliable).toBe(false);
 });
 it('supports negative and vertical translation',()=>{
  const match=matchTranslation(preparePair(ball(40,40),ball(30,28)),0.25);
  expect(match.reliable).toBe(true);expect([match.dx,match.dy]).toEqual([-10,-12]);
 });
 it('preserves endpoint pixel bytes and never mutates source buffers',()=>{
  const a=ball(20),b=ball(32),before=new Uint8ClampedArray(a.data),pair=preparePair(a,b);
  expect(blendIntermediate(pair,0).data).toEqual(a.data);expect(blendIntermediate(pair,1).data).toEqual(b.data);
  blendIntermediate(pair,0.4,12,0);expect(a.data).toEqual(before);
 });
 it('blends alpha in premultiplied linear light, avoiding dark transparency fringes',()=>{
  const clear=image(()=>[0,0,0,0],1,1),red=image(()=>[255,0,0,255],1,1);
  expect([...blendIntermediate(preparePair(clear,red),0.5).data]).toEqual([255,0,0,128]);
  const black=image(()=>[0,0,0,255],1,1),white=image(()=>[255,255,255,255],1,1);
  expect([...blendIntermediate(preparePair(black,white),0.5).data]).toEqual([188,188,188,255]);
 });
 it('does not invent motion in flat/static frames and rejects unrelated flat colors',()=>{
  const a=image(()=>[40,40,40,255]);expect(matchTranslation(preparePair(a,a)).reliable).toBe(true);
  expect(matchTranslation(preparePair(a,image(()=>[240,20,20,255]))).reliable).toBe(false);
 });
 it('rejects malformed or excessive working buffers before allocation',()=>{
  expect(()=>preparePair(ball(20),{...ball(20),width:65})).toThrow();
  expect(()=>preparePair({...ball(20),width:10000},ball(20))).toThrow();
  expect(()=>blendIntermediate(preparePair(ball(20),ball(20)),NaN)).toThrow();
 });
});
