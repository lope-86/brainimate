import { describe, expect, it } from 'vitest';
import { abortable } from './interpolation';
describe('interpolation cancellation',()=>{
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
