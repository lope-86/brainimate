import { describe, expect, it } from 'vitest';
import { editor } from '$lib/editor/editor';
import { placeSequence } from '$lib/editor/image-sequence';
import { captureInterpolation } from '$lib/editor/interpolation';
import { abortable, generateInterpolation } from './interpolation';
describe('interpolation cancellation',()=>{
 it('rejects phone-scene source memory budgets before attempting any native decode',async()=>{
  editor.newDoc(128,128,24);
  const header=new Uint8Array(33);header.set([137,80,78,71,13,10,26,10]);header.set([0,0,0,13,73,72,68,82],8);const view=new DataView(header.buffer);view.setUint32(16,3000);view.setUint32(20,3000);
  const data='data:image/png;base64,'+btoa(String.fromCharCode(...header));
  const id=placeSequence([1,2,3,4,5].map(n=>({id:String(n),name:`budget${n}.png`,data:data.slice(0,-2)+String(n)+'=',width:64,height:64,bytes:33})),{artworkFps:12,sceneFps:24,fit:true});
  const request=captureInterpolation(id,{start:0,pairs:4,count:8,side:256,range:.25,mode:'flow',timing:'extend',sceneBatch:true});
  await expect(generateInterpolation(request,new AbortController().signal)).rejects.toThrow(/32 MP \/ 64 MiB decode budget/);
 });
 it('returns promptly while an unabortable browser decode continues',async()=>{
  const controller=new AbortController();let finish!:(value:number)=>void;
  const pending=new Promise<number>(resolve=>finish=resolve);
  const result=abortable(pending,controller.signal);controller.abort();
  await expect(result).rejects.toMatchObject({name:'AbortError'});finish(3);
 });
 it('preserves decode errors and values without swallowing failures',async()=>{
  const controller=new AbortController();expect(await abortable(Promise.resolve(3),controller.signal)).toBe(3);
  await expect(abortable(Promise.reject(new Error('Decode failed')),controller.signal)).rejects.toThrow('Decode failed');
 });
});
