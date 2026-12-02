// Original bounded CPU patch-flow experiment. No copied library code or learned model.
// Sparse bidirectional patch matches -> edge-aware displacement -> foreground splats.
import { blendIntermediate, type Pixels, type PreparedPair } from './interpolation';
import { matchRegions, regionPosition, type Regions, type RegionMotion } from './motion-regions';

type Raster = PreparedPair['a'];
export type FlowQuality = 'strict' | 'balanced';
interface Track { x: number; y: number; dx: number; dy: number; error: number }
interface AnalysisBox { x:number;y:number;width:number;height:number }
export interface FlowOptions { contentBounds?:boolean; poseModel?:'standard'|'wide'; overlap?:'blend'|'sharp'; detailLock?:0|0.25|0.4 }
interface Field { dx: Float32Array; dy: Float32Array; valid: Uint8Array; region:Int32Array; motions:Map<number,RegionMotion> }
export interface FlowReport {
  tracks: number; candidates: number; coverage: number; error: number;
  localCoverage: number; regions?:number; reliable: boolean; analysisWidth: number; analysisHeight: number; analysisBox?:AnalysisBox;
}
export interface LocalFlow {
  pair: PreparedPair; forward: Field; backward: Field; report: FlowReport;
  background: number[]; options:FlowOptions;
}
const delta = (a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number) => {
  let d = 0;
  for (let c = 0; c < 4; c++) d += (a[ai+c]-b[bi+c])**2 * (c===3 ? 3 : 1);
  return d / 6;
};
function pixel(f: Raster, x: number, y: number, c: number) {
  return x<0 || y<0 || x>=f.width || y>=f.height ? f.outside?.[c] ?? 0 : f.data[(y*f.width+x)*4+c];
}
function resized(f: Raster, width: number, height: number): Raster {
  const data=new Float32Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const x0=Math.floor(x*f.width/width),x1=Math.max(x0+1,Math.floor((x+1)*f.width/width));
    const y0=Math.floor(y*f.height/height),y1=Math.max(y0+1,Math.floor((y+1)*f.height/height));
    for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++)for(let c=0;c<4;c++)data[(y*width+x)*4+c]+=pixel(f,xx,yy,c)/((x1-x0)*(y1-y0));
  }
  return {width,height,data,outside:f.outside};
}
function contentBox(pair:PreparedPair):AnalysisBox {
  const {width,height}=pair.a;let left=width,top=height,right=-1,bottom=-1;
  for(const f of [pair.a,pair.b])for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(delta(f.data,(y*width+x)*4,f.outside!,0)<.0001)continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<left)return {x:0,y:0,width,height};
  const pad=Math.max(4,Math.ceil(Math.min(width,height)*.04));
  left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(width-1,right+pad);bottom=Math.min(height-1,bottom+pad);
  return {x:left,y:top,width:right-left+1,height:bottom-top+1};
}
function crop(f:Raster,box:AnalysisBox):Raster {
  if(box.x===0&&box.y===0&&box.width===f.width&&box.height===f.height)return f;
  const data=new Float32Array(box.width*box.height*4);
  for(let y=0;y<box.height;y++)data.set(f.data.subarray(((y+box.y)*f.width+box.x)*4,((y+box.y)*f.width+box.x+box.width)*4),y*box.width*4);
  return {width:box.width,height:box.height,data,outside:f.outside};
}
function pyramid(f: Raster) {
  const levels=[f];
  while(Math.min(levels.at(-1)!.width,levels.at(-1)!.height)>24){
    const prev=levels.at(-1)!;levels.push(resized(prev,Math.ceil(prev.width/2),Math.ceil(prev.height/2)));
  }
  return levels;
}
function patch(a: Raster,b: Raster,x: number,y: number,dx: number,dy: number,radius=2) {
  let sum=0;
  for(let yy=-radius;yy<=radius;yy++)for(let xx=-radius;xx<=radius;xx++)for(let c=0;c<4;c++){
    const d=pixel(a,x+xx,y+yy,c)-pixel(b,x+xx+dx,y+yy+dy,c);sum+=d*d*(c===3?3:1);
  }
  return sum/(6*(radius*2+1)**2);
}
function track(a: Raster[],b: Raster[],x: number,y: number,range: number): Track {
  // Exact stationary neighborhoods protect unchanged details, including faces, without a face detector.
  if(patch(a[0],b[0],x,y,0,0)<1e-9)return {x,y,dx:0,dy:0,error:0};
  let dx=0,dy=0;
  for(let level=a.length-1;level>=0;level--){
    const from=a[level],to=b[level],sx=from.width/a[0].width,sy=from.height/a[0].height;
    const px=Math.round(x*sx),py=Math.round(y*sy),limit=Math.floor(Math.min(from.width,from.height)*range);
    if(level<a.length-1){dx=Math.round(dx*from.width/a[level+1].width);dy=Math.round(dy*from.height/a[level+1].height);}
    const radius=level===a.length-1||level===0?limit:3;
    const ox=dx,oy=dy;let best=Infinity;
    for(let vy=Math.max(-limit,oy-radius);vy<=Math.min(limit,oy+radius);vy++)for(let vx=Math.max(-limit,ox-radius);vx<=Math.min(limit,ox+radius);vx++){
      if(px+vx<0||py+vy<0||px+vx>=to.width||py+vy>=to.height)continue;
      const score=patch(from,to,px,py,vx,vy,level===0?1:2)+(vx*vx+vy*vy)*1e-7;
      if(score<best){best=score;dx=vx;dy=vy;}
    }
  }
  return {x,y,dx,dy,error:Math.sqrt(patch(a[0],b[0],x,y,dx,dy,1))};
}
function candidates(f: Raster): {x:number;y:number}[] {
  const points=[],step=Math.max(3,Math.floor(Math.min(f.width,f.height)/32));
  for(let y=2;y<f.height-2;y+=step)for(let x=2;x<f.width-2;x+=step){
    let best=0,bx=x,by=y;
    for(let yy=y;yy<Math.min(f.height-2,y+step);yy++)for(let xx=x;xx<Math.min(f.width-2,x+step);xx++){
      let edge=0;
      for(let c=0;c<4;c++)edge+=Math.abs(pixel(f,xx+1,yy,c)-pixel(f,xx-1,yy,c))+Math.abs(pixel(f,xx,yy+1,c)-pixel(f,xx,yy-1,c));
      if(edge>best){best=edge;bx=xx;by=yy;}
    }
    if(best>.15)points.push({x:bx,y:by});
  }
  return points;
}
function tracks(a: Raster[],b: Raster[],range: number,quality: FlowQuality) {
  const points=candidates(a[0]),accepted:Track[]=[];
  const tolerance=quality==='strict'?.09:.16;
  for(const p of points){
    const f=track(a,b,p.x,p.y,range);
    if(f.error>tolerance)continue;
    const back=track(b,a,p.x+f.dx,p.y+f.dy,range);
    if(back.error>tolerance||Math.hypot(f.dx+back.dx,f.dy+back.dy)>(quality==='strict'?1.5:3))continue;
    accepted.push(f);
  }
  return {accepted,candidates:points.length};
}
function field(full: Raster,other: Raster,small: Raster,tracks: Track[],background: number[],regions:Regions,box:AnalysisBox): {field:Field;covered:number;foreground:number;localCoverage:number} {
  const size=full.width*full.height,dx=new Float32Array(size),dy=new Float32Array(size),valid=new Uint8Array(size);
  const bins=new Map<number,Track[]>(),bw=Math.ceil(small.width/8);
  const region=new Int32Array(size);region.fill(-1);const motions=new Map<number,RegionMotion>();
  for(const [id,m]of regions.motions)motions.set(id,{cx:box.x+m.cx*box.width/small.width,cy:box.y+m.cy*box.height/small.height,tx:m.tx*box.width/small.width,ty:m.ty*box.height/small.height,angle:m.angle,...(m.pivotX===undefined?{}:{pivotX:box.x+m.pivotX*box.width/small.width,pivotY:box.y+m.pivotY!*box.height/small.height})});
  for(const p of tracks){const id=Math.floor(p.y/8)*bw+Math.floor(p.x/8);if(!bins.has(id))bins.set(id,[]);bins.get(id)!.push(p);}
  let covered=0,foreground=0;
  const cells=Array.from({length:64},()=>({count:0,covered:0}));
  for(let y=0;y<full.height;y++)for(let x=0;x<full.width;x++){
    const i=y*full.width+x;
    if(delta(full.data,i*4,background,0)<.0001)continue;
    foreground++;
    const cell=cells[Math.min(7,Math.floor(y*8/full.height))*8+Math.min(7,Math.floor(x*8/full.width))];cell.count++;
    const rx=Math.min(small.width-1,Math.max(0,Math.floor((x-box.x+.5)*small.width/box.width))),ry=Math.min(small.height-1,Math.max(0,Math.floor((y-box.y+.5)*small.height/box.height))),id=regions.labels[ry*small.width+rx];
    const motion=motions.get(id);
    if(motion&&delta(full.data,i*4,small.data,(ry*small.width+rx)*4)<.01){
      region[i]=id;valid[i]=1;covered++;cell.covered++;continue;
    }
    if(patch(full,other,x,y,0,0)<1e-9){valid[i]=1;covered++;cell.covered++;continue;}
    const px=(x-box.x)*small.width/box.width,py=(y-box.y)*small.height/box.height,bx=Math.floor(px/8),by=Math.floor(py/8);
    const nearest:{track:Track;cost:number}[]=[];
    for(let yy=Math.max(0,by-2);yy<=Math.min(Math.ceil(small.height/8)-1,by+2);yy++)for(let xx=Math.max(0,bx-2);xx<=Math.min(bw-1,bx+2);xx++)for(const p of bins.get(yy*bw+xx)??[]){
      const dist=(p.x-px)**2+(p.y-py)**2;if(dist>144)continue;
      const color=delta(full.data,i*4,small.data,(p.y*small.width+p.x)*4);
      const cost=(1+dist)*(1+color*8);
      nearest.push({track:p,cost});
    }
    nearest.sort((a,b)=>a.cost-b.cost);
    if(!nearest.length)continue;
    let vx=0,vy=0,weights=0;
    for(const n of nearest.slice(0,4)){const w=1/(n.cost*n.cost);vx+=n.track.dx*w;vy+=n.track.dy*w;weights+=w;}
    dx[i]=vx/weights*box.width/small.width;dy[i]=vy/weights*box.height/small.height;
    const tx=Math.round(x+dx[i]),ty=Math.round(y+dy[i]);
    if(tx<0||ty<0||tx>=other.width||ty>=other.height||delta(full.data,i*4,other.data,(ty*other.width+tx)*4)>.04)continue;
    valid[i]=1;covered++;cell.covered++;
  }
  const localCoverage=Math.min(1,...cells.filter(c=>c.count>=8).map(c=>c.covered/c.count));
  return {field:{dx,dy,valid,region,motions},covered,foreground,localCoverage};
}
export function prepareLocalFlow(pair: PreparedPair,range=.25,quality:FlowQuality='strict',options:FlowOptions={}):LocalFlow {
  if(!Number.isFinite(range)||range<0||range>.4||!['strict','balanced'].includes(quality))throw new Error('Invalid local-flow settings.');
  if(options.poseModel!==undefined&&!['standard','wide'].includes(options.poseModel)||options.overlap!==undefined&&!['blend','sharp'].includes(options.overlap)||options.detailLock!==undefined&&![0,.25,.4].includes(options.detailLock))throw new Error('Invalid advanced flow settings.');
  if(options.detailLock){
    for(let i=0;i<pair.a.width*Math.floor(pair.a.height*options.detailLock);i++)if(delta(pair.a.data,i*4,pair.b.data,i*4)>1e-9)throw new Error('The protected top area changes between sources. Turn off Unchanged detail lock or prepare matching artwork; no facial reconstruction is performed.');
  }
  if(!pair.a.outside||!pair.b.outside||delta(pair.a.outside,0,pair.b.outside,0)>.0001)throw new Error('The sampled scene borders are mixed or do not match. Square artwork fitted to a wide or tall scene can mix transparent bars with an opaque image edge. Try Extend verified source border (opt-in). Detailed or clipped borders need a prepared copy; no frames were applied.');
  const box=options.contentBounds?contentBox(pair):{x:0,y:0,width:pair.a.width,height:pair.a.height};
  const scale=Math.min(1,128/Math.max(box.width,box.height));
  const width=Math.max(1,Math.round(box.width*scale)),height=Math.max(1,Math.round(box.height*scale));
  const a=resized(crop(pair.a,box),width,height),b=resized(crop(pair.b,box),width,height),ap=pyramid(a),bp=pyramid(b);
  const localRange=Math.min(.4,range*Math.min(pair.a.width,pair.a.height)/Math.min(box.width,box.height));
  const forward=tracks(ap,bp,localRange,quality),backward=tracks(bp,ap,localRange,quality),background=[...pair.a.outside];
  const regions=matchRegions(a,b,localRange,options.poseModel==='wide');
  const fa=field(pair.a,pair.b,a,forward.accepted,background,regions.forward,box),fb=field(pair.b,pair.a,b,backward.accepted,background,regions.backward,box);
  const count=forward.accepted.length+backward.accepted.length,total=forward.candidates+backward.candidates;
  const coverage=(fa.covered+fb.covered)/Math.max(1,fa.foreground+fb.foreground);
  const error=[...forward.accepted,...backward.accepted].reduce((n,t)=>n+t.error,0)/Math.max(1,count);
  const localCoverage=Math.min(fa.localCoverage,fb.localCoverage);
  const reliable=total===0 ? fa.foreground+fb.foreground===0 : count>=6 && count/total>=(quality==='strict'?.6:.4)&&coverage>=(quality==='strict'?.95:.85)&&localCoverage>=(quality==='strict'?.6:.35);
  return {pair,options:{...options},forward:fa.field,backward:fb.field,background,report:{tracks:count,candidates:total,coverage,localCoverage,error,regions:regions.count,reliable,analysisWidth:width,analysisHeight:height,...(options.contentBounds?{analysisBox:box}:{})}};
}
function splat(image: Raster,flow: Field,t: number,sharp=false) {
  const size=image.width*image.height,data=new Float32Array(size*4),weights=new Float32Array(size),owners=new Float64Array(sharp?size:0);
  for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
    const i=y*image.width+x;if(!flow.valid[i])continue;
    const m=flow.motions.get(flow.region[i]);
    const [px,py]=m?regionPosition(m,x,y,t):[x+flow.dx[i]*t,y+flow.dy[i]*t];
    // A stable color ordering resolves crossing surface ownership without mixing
    // their colors. It is deliberately NOT an inferred front/back depth model.
    const owner=1+Math.round(image.data[i*4]*255)*65536+Math.round(image.data[i*4+1]*255)*256+Math.round(image.data[i*4+2]*255);
    const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy;
    for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){
      const xx=ix+ox,yy=iy+oy;if(xx<0||yy<0||xx>=image.width||yy>=image.height)continue;
      const w=(ox?fx:1-fx)*(oy?fy:1-fy),at=yy*image.width+xx;if(w<=0)continue;
      if(sharp){if(owner<owners[at])continue;if(owner>owners[at]){owners[at]=owner;weights[at]=0;data.fill(0,at*4,at*4+4);}}
      weights[at]+=w;
      for(let c=0;c<4;c++)data[at*4+c]+=image.data[i*4+c]*w;
    }
  }
  for(let i=0;i<size;i++)if(weights[i]>0)for(let c=0;c<4;c++)data[i*4+c]/=weights[i];
  return {data,weights};
}
const srgb=(n:number)=>Math.round(255*(n<=.0031308?12.92*n:1.055*Math.max(0,n)**(1/2.4)-.055));
export function warpLocalFlow(flow:LocalFlow,t:number):Pixels {
  if(!Number.isFinite(t)||t<0||t>1)throw new Error('Invalid interpolation position.');
  if(t===0||t===1)return blendIntermediate(flow.pair,t);
  if(!flow.report.reliable)throw new Error('Too little consistent local motion. Try smaller pose changes or Balanced matching; no frames were applied.');
  const a=splat(flow.pair.a,flow.forward,t,flow.options.overlap==='sharp'),b=splat(flow.pair.b,flow.backward,1-t,flow.options.overlap==='sharp');
  const {width,height}=flow.pair.from,data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<width*height;i++){
    const ai=a.weights[i],bi=b.weights[i],at=i*4;
    // Keep opaque contours: blend agreeing warps only. Where they disagree, select one endpoint.
    // This avoids translucent double exposure but can create a visible switch at the midpoint.
    const agree=ai>0&&bi>0&&delta(a.data,at,b.data,at)<.0064;
    const chooseA=ai>0&&(bi===0||t<.5);
    const w=agree ? Math.min(1,ai*(1-t)+bi*t) : Math.min(1,chooseA?ai:bi);
    const p=[0,0,0,0];
    for(let c=0;c<4;c++){
      const v=agree?a.data[at+c]*(1-t)+b.data[at+c]*t:chooseA?a.data[at+c]:bi>0?b.data[at+c]:flow.background[c];
      p[c]=v*w+flow.background[c]*(1-w);
    }
    if(flow.options.detailLock&&i<width*Math.floor(height*flow.options.detailLock)&&delta(flow.pair.a.data,at,flow.background,0)>=.0001){
      data.set(flow.pair.from.data.subarray(at,at+4),at);continue;
    }
    data[at+3]=Math.round(p[3]*255);
    for(let c=0;c<3;c++)data[at+c]=p[3]>1e-7?srgb(p[c]/p[3]):0;
  }
  return {width,height,data};
}
