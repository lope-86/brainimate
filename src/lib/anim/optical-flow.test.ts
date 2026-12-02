import { describe, expect, it } from 'vitest';
import { blendIntermediate, matchTranslation, preparePair, type Pixels } from './interpolation';
import { prepareLocalFlow, warpLocalFlow } from './optical-flow';
function image(draw:(x:number,y:number)=>number[],w=96,h=96):Pixels{
 const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(draw(x,y),(y*w+x)*4);return {width:w,height:h,data};
}
const mse=(a:Pixels,b:Pixels)=>a.data.reduce((n,v,i)=>n+(v-b.data[i])**2,0)/a.data.length;
function pose(t:number){return image((x,y)=>{
 let c=[255,255,255,255];
 if((x-48)**2+(y-22)**2<12**2)c=(y===20&&(x===44||x===52))||(y===27&&x>=44&&x<=52)?[0,0,0,255]:[240,180,100,255];
 if(x>=39&&x<=57&&y>=38&&y<=66)c=[30,100,220,255];
 // Independent local translations, joined to an unchanged central body by shoulder blocks.
 if(x>=20&&x<=33&&y>=44-12*t&&y<=54-12*t)c=[230,60,60,255];
 if(x>=63&&x<=76&&y>=44+12*t&&y<=54+12*t)c=[30,180,80,255];
 if((x>=38&&x<=44||x>=52&&x<=58)&&y>=67&&y<=83)c=[30,30,50,255];
 return c;
});}
function jointPose(t:number){const base=pose(0);return image((x,y)=>{
 const angle=(45-35*t)*Math.PI/180,ax=39,ay=42,bx=ax-28*Math.cos(angle),by=ay+28*Math.sin(angle);
 const u=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)));
 if((x-ax-u*(bx-ax))**2+(y-ay-u*(by-ay))**2<16)return [220,60,50,255];
 if(x>=40&&x<=56&&y>=38&&y<=72)return [30,100,220,255];
 if(x>=20&&x<=33&&y>=44&&y<=54||x>=63&&x<=76&&y>=44&&y<=54)return [255,255,255,255];
 return [...base.data.subarray((y*96+x)*4,(y*96+x)*4+4)];
});}
describe('bounded bidirectional local pose flow',()=>{
 it('can analyze opted-in content bounds on a wide padded scene without retiming or moving the scene origin',()=>{
  const ball=(cx:number)=>image((x,y)=>(x-cx)**2+(y-48)**2<100?[230,50,40,255]:[255,255,255,255],192,96);
  const a=ball(70),b=ball(78),flow=prepareLocalFlow(preparePair(a,b),.25,'strict',{contentBounds:true});
  expect(flow.report.reliable).toBe(true);expect(flow.report.analysisBox!.x).toBeGreaterThan(0);expect(flow.report.analysisWidth).toBeLessThan(128);
  expect(mse(warpLocalFlow(flow,.5),ball(74))).toBe(0);
 });
 it('moves separate parts while whole-image alignment rejects the pose change',()=>{
  const a=pose(0),b=pose(1),pair=preparePair(a,b),flow=prepareLocalFlow(pair,.25,'balanced');
  expect(matchTranslation(pair,.25).reliable).toBe(false);expect(flow.report.reliable).toBe(true);
  const mid=warpLocalFlow(flow,.5),truth=pose(.5),dissolve=blendIntermediate(pair,.5);
  expect(mse(mid,truth)).toBeLessThan(mse(dissolve,truth)*.6);
  for(let y=8;y<36;y++)for(let x=34;x<63;x++){const i=(y*96+x)*4;expect(mid.data.subarray(i,i+4)).toEqual(a.data.subarray(i,i+4));}
 });
 it('preserves endpoint bytes, alpha and input buffers',()=>{
  const a=pose(0),b=pose(1),before=new Uint8ClampedArray(a.data),flow=prepareLocalFlow(preparePair(a,b),.25,'balanced');
  expect(warpLocalFlow(flow,0).data).toEqual(a.data);expect(warpLocalFlow(flow,1).data).toEqual(b.data);warpLocalFlow(flow,.3);expect(a.data).toEqual(before);
  const clear=image(()=>[17,40,60,0]),staticFlow=prepareLocalFlow(preparePair(clear,clear));
  expect([...warpLocalFlow(staticFlow,.5).data].every(n=>n===0)).toBe(true);
 });
 it('prototypes a rotating joined arm with less error than a dissolve',()=>{
  const a=jointPose(0),b=jointPose(1),pair=preparePair(a,b),flow=prepareLocalFlow(pair,.25,'balanced');
  expect(flow.report.reliable,JSON.stringify(flow.report)).toBe(true);
  expect(flow.report.regions).toBeGreaterThan(0);
  const mid=warpLocalFlow(flow,.5),truth=jointPose(.5);
  expect(mse(mid,truth)).toBeLessThan(mse(blendIntermediate(pair,.5),truth)*.35);
 });
 it('rejects different or textured borders and invalid settings',()=>{
  const a=pose(0),textured=image((x,y)=>[(x+y)%2?0:255,0,0,255]);
  expect(()=>prepareLocalFlow(preparePair(a,textured))).toThrow(/border/);
  expect(()=>prepareLocalFlow(preparePair(a,a),NaN)).toThrow();
  expect(()=>warpLocalFlow(prepareLocalFlow(preparePair(a,a)),NaN)).toThrow();
 });
 it('rejects a disappeared limb instead of blending in translucent duplicates',()=>{
  const a=pose(0),blank=image(()=>[255,255,255,255]);
  const flow=prepareLocalFlow(preparePair(a,blank));expect(flow.report.reliable).toBe(false);
  expect(()=>warpLocalFlow(flow,.5)).toThrow(/consistent/);
  const missing=image((x,y)=>x>=20&&x<=33&&y>=44&&y<=54?[255,255,255,255]:[...a.data.subarray((y*96+x)*4,(y*96+x)*4+4)]);
  expect(prepareLocalFlow(preparePair(a,missing),.25,'balanced').report.reliable).toBe(false);
 });
 it('keeps semitransparent moving colors free of dark fringes',()=>{
  const part=(dx:number)=>image((x,y)=>(x-28-dx)**2+(y-48)**2<100?[255,30,20,128]:[0,0,0,0]);
  const flow=prepareLocalFlow(preparePair(part(0),part(12)),.25,'balanced');
  expect(flow.report.reliable).toBe(true);const mid=warpLocalFlow(flow,.5),i=(48*96+34)*4;
  expect([...mid.data.subarray(i,i+4)]).toEqual([255,30,20,128]);
 });
});
