import {it,expect} from 'vitest';
import {mixPCM,wavBytes} from './audio';
it('mixes overlapping tracks with source trim, delayed start, interpolation and clipping',()=>{
 const pcm={samples:Float32Array.from([.1,.2,.3,.4]),sampleRate:4};const out=mixPCM([{pcm,start:.5,offset:.25,duration:.5,gain:2},{pcm,start:.5,offset:0,duration:.5,gain:1}],1,4);expect([...out.samples].map(x=>+x.toFixed(3))).toEqual([0,0,.5,.8]);expect([...mixPCM([{pcm,start:0,offset:0,duration:1,gain:10}],1,4).samples]).toEqual([1,1,1,1]);
});
it('keeps soundtrack bounds and cancellation explicit; emits a valid PCM WAV header and samples',()=>{const a=new AbortController();a.abort();expect(()=>mixPCM([{pcm:{samples:new Float32Array(8),sampleRate:4},start:0,offset:0,duration:2,gain:1}],2,4,a.signal)).toThrow();expect(()=>mixPCM([],301)).toThrow();const bytes=wavBytes({samples:Float32Array.from([-1,0,1]),sampleRate:24000}),v=new DataView(bytes.buffer);expect(new TextDecoder().decode(bytes.subarray(0,4))).toBe('RIFF');expect(v.getUint32(24,true)).toBe(24000);expect(v.getUint32(40,true)).toBe(6);expect(v.getInt16(44,true)).toBe(-32767);expect(v.getInt16(48,true)).toBe(32767);});
