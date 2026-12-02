import { describe,expect,it } from 'vitest';
import { verifiedBorder,normalizePerimeter,padOutsideFootprint } from './image-border';
describe('opt-in verified image-border extension',()=>{
 it('accepts a plain edge with bounded JPEG noise and transparent hidden RGB',()=>{
  expect(verifiedBorder(new Uint8ClampedArray([255,255,255,255,254,254,254,255]))).toEqual([255,255,255,255]);
  expect(verifiedBorder(new Uint8ClampedArray([255,0,0,0,0,255,255,0]))).toEqual([0,0,0,0]);
 });
 it('rejects detailed, mixed-alpha and empty edges',()=>{
  for(const data of [[],[255,255,255,255,0,0,0,255],[255,255,255,255,0,0,0,0]])expect(()=>verifiedBorder(new Uint8ClampedArray(data))).toThrow();
 });
 it('normalizes only the verified perimeter of a copy, preserving interior alpha and original bytes',()=>{
  const data=new Uint8ClampedArray(3*3*4).fill(255);data[0]=254;data.set([80,90,100,30],16);const before=data.slice();
  const out=normalizePerimeter({width:3,height:3,data},[255,255,255,255]);
  expect(out.data[0]).toBe(255);expect([...out.data.subarray(16,20)]).toEqual([80,90,100,30]);expect(data).toEqual(before);
  data.set([0,0,0,255],0);expect(()=>normalizePerimeter({width:3,height:3,data},[255,255,255,255])).toThrow(/clipped/);
 });
 it('adds padding outside an affine footprint without filling a transparent interior hole',()=>{
  const data=new Uint8ClampedArray([0,0,0,0,0,0,0,0,255,255,255,128]);
  const mask=new Uint8ClampedArray([255,255,255,255,0,0,0,0,255,255,255,128]);
  const p=padOutsideFootprint({width:3,height:1,data},mask,[255,255,255,255]);
  expect([...p.data]).toEqual([0,0,0,0,255,255,255,255,255,255,255,255]);expect(data[7]).toBe(0);
 });
});
