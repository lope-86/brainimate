import {describe,it,expect} from 'vitest';
import {animePixels} from '../../../scripts/lib/anime-art.js';
import {preparePair,blendIntermediate,type Pixels} from './interpolation';
import {prepareLocalFlow,warpLocalFlow} from './optical-flow';
const mse=(a:Pixels,b:Pixels)=>a.data.reduce((n,v,i)=>n+(v-b.data[i])**2,0)/a.data.length;
describe('original shaded anime-style feasibility fixtures',()=>{
 it('measures walking midpoints against independently rendered truth and keeps unchanged facial pixels',()=>{
  for(let i=0;i<4;i++){
   const a=animePixels(i/4),b=animePixels((i+1)/4),truth=animePixels((i+.5)/4),pair=preparePair(a,b),flow=prepareLocalFlow(pair,.25,'balanced',{detailLock:.4});
   expect(flow.report.reliable,JSON.stringify({pair:i,...flow.report})).toBe(true);
   const mid=warpLocalFlow(flow,.5);console.info('SHADED_MIDPOINT',JSON.stringify({pair:i,flowMSE:mse(mid,truth),dissolveMSE:mse(blendIntermediate(pair,.5),truth),coverage:flow.report.coverage}));
   expect(mid.data).not.toEqual(a.data);expect(mid.data).not.toEqual(b.data);
   // Pixel quality is measured and reported, not declared superior from coverage.
   for(let x=0;x<128;x++)expect(mid.data.subarray(x*4,x*4+4)).toEqual(a.data.subarray(x*4,x*4+4));
   for(let y=8;y<49;y++)for(let x=43;x<84;x++){const at=(y*128+x)*4;expect(mid.data.subarray(at,at+4)).toEqual(a.data.subarray(at,at+4));}
  }
 });
 it('evaluates running and action stress poses without silently accepting unsupported anatomy',()=>{
  for(const motion of ['run','action'] as const){
   const pair=preparePair(animePixels(0,motion),animePixels(.25,motion)),flow=prepareLocalFlow(pair,.4,'strict',{poseModel:'wide',overlap:'sharp',detailLock:.4});
   // Complex connected outlines/occlusion are outside current evidence. An explicit
   // rejection is the expected safety result, not a successful pose reconstruction.
   expect(flow.report.reliable,JSON.stringify({motion,...flow.report})).toBe(false);expect(()=>warpLocalFlow(flow,.5)).toThrow(/consistent/);
  }
 });
});
