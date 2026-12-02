import {describe,it,expect} from 'vitest';
import {preparePair,blendIntermediate,type Pixels} from './interpolation';
import {prepareLocalFlow,warpLocalFlow} from './optical-flow';
import {regionPosition,rotationPivot} from './motion-regions';
const white=[255,255,255,255];
function image(draw:(x:number,y:number)=>number[]):Pixels{const data=new Uint8ClampedArray(96*96*4);for(let y=0;y<96;y++)for(let x=0;x<96;x++)data.set(draw(x,y),(y*96+x)*4);return{width:96,height:96,data};}
const mse=(a:Pixels,b:Pixels)=>a.data.reduce((n,v,i)=>n+(v-b.data[i])**2,0)/a.data.length;
function arm(t:number){const a=(-35+70*t)*Math.PI/180,ax=36,ay=64,bx=ax+26*Math.cos(a),by=ay+26*Math.sin(a);return image((x,y)=>{const u=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/676));if((x-ax-u*(bx-ax))**2+(y-ay-u*(by-ay))**2<36)return[220,50,60,255];if(x>=40&&x<56&&y>=12&&y<28)return[30,50,80,255];return white;});}
const crossing=(t:number)=>image((x,y)=>{if(x>=32&&x<64&&y>=28+32*t&&y<36+32*t)return[240,20,20,255];if(x>=32&&x<64&&y>=60-32*t&&y<68-32*t)return[20,170,60,255];return white;});
describe('opt-in advanced pose safeguards',()=>{
 it('uses an estimated rigid pivot for a curved centroid path and retains exact endpoints',()=>{
  const m={cx:60,cy:40,tx:-20,ty:20,angle:Math.PI/2};rotationPivot(m,96,96);
  expect(regionPosition(m,60,40,0)).toEqual([60,40]);const mid=regionPosition(m,60,40,.5),end=regionPosition(m,60,40,1);
  expect(mid[0]).toBeCloseTo(40+20/Math.sqrt(2));expect(mid[1]).toBeCloseTo(40+20/Math.sqrt(2));expect(end[0]).toBeCloseTo(40);expect(end[1]).toBeCloseTo(60);
 });
 it('prototypes a 70-degree limb arc against independently drawn midpoint truth',()=>{
  const a=arm(0),b=arm(1),pair=preparePair(a,b),standard=prepareLocalFlow(pair,.4,'balanced'),wide=prepareLocalFlow(pair,.4,'balanced',{poseModel:'wide'});
  expect(wide.report.regions).toBeGreaterThan(standard.report.regions!);expect(wide.report.reliable,JSON.stringify(wide.report)).toBe(true);
  expect(mse(warpLocalFlow(wide,.5),arm(.5))).toBeLessThan(mse(blendIntermediate(pair,.5),arm(.5))*.2);
  expect(warpLocalFlow(wide,0).data).toEqual(a.data);expect(warpLocalFlow(wide,1).data).toEqual(b.data);
 });
 it('keeps crossing colors separate under explicit ownership, without claiming depth recovery',()=>{
  const pair=preparePair(crossing(0),crossing(1)),flow=prepareLocalFlow(pair,.4,'balanced',{overlap:'sharp'});
  expect(flow.report.reliable).toBe(true);const result=warpLocalFlow(flow,.5),at=(48*96+48)*4;
  expect([...result.data.subarray(at,at+4)]).toEqual([240,20,20,255]);
 });
 it('locks unchanged upper detail exactly and explicitly rejects a changed protected face',()=>{
  const a=arm(0),b=arm(1),flow=prepareLocalFlow(preparePair(a,b),.4,'balanced',{poseModel:'wide',detailLock:.4});
  const mid=warpLocalFlow(flow,.5);for(let y=12;y<28;y++)for(let x=40;x<56;x++){const at=(y*96+x)*4;expect(mid.data.subarray(at,at+4)).toEqual(a.data.subarray(at,at+4));}
  const changed={...b,data:new Uint8ClampedArray(b.data)};changed.data[(20*96+48)*4]=230;
  expect(()=>prepareLocalFlow(preparePair(a,changed),.4,'balanced',{detailLock:.4})).toThrow(/protected top area changes/);
 });
 it('does not allow the new options to reconstruct a disappearing part or accept invalid settings',()=>{
  const a=arm(0),blank=image(()=>white);expect(prepareLocalFlow(preparePair(a,blank),.4,'balanced',{poseModel:'wide',overlap:'sharp'}).report.reliable).toBe(false);
  expect(()=>prepareLocalFlow(preparePair(a,a),.25,'strict',{detailLock:.5 as .4})).toThrow(/settings/);
 });
});
