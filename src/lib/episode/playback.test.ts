import {it,expect} from 'vitest';
import {audibleContextTime} from './playback';
it('uses the audio device timestamp for visual timing, bounds it during buffering, and falls back to output latency',()=>{const ctx={currentTime:5,outputLatency:.1,getOutputTimestamp:()=>({contextTime:4.8,performanceTime:1000})} as AudioContext;expect(audibleContextTime(ctx,1100)).toBeCloseTo(4.9);expect(audibleContextTime(ctx,1800)).toBe(5);expect(audibleContextTime({...ctx,getOutputTimestamp:()=>({})} as AudioContext,1000)).toBe(4.9);});
