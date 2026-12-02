// Original color-region correspondence helper for the local optical-flow prototype.
// Only mutually matched, shape-verified regions can override a noisy patch field.
import type { PreparedPair } from './interpolation';
type Raster=PreparedPair['a'];
export interface RegionMotion { cx:number;cy:number;tx:number;ty:number;angle:number; pivotX?:number;pivotY?:number }
interface Region { pixels:number[];color:number[];cx:number;cy:number;angle:number;elongation:number }
export interface Regions { labels:Int32Array; motions:Map<number,RegionMotion> }
const difference=(a:ArrayLike<number>,ai:number,b:ArrayLike<number>,bi:number)=>{
 let sum=0;for(let c=0;c<4;c++)sum+=(a[ai+c]-b[bi+c])**2;return sum/4;
};
function components(f:Raster){
 const labels=new Int32Array(f.width*f.height);labels.fill(-1);const regions:Region[]=[];
 for(let start=0;start<labels.length;start++){
  if(labels[start]!==-1)continue;
  if(difference(f.data,start*4,f.outside!,0)<.0001){labels[start]=-2;continue;}
  const id=regions.length,pixels=[start];labels[start]=id;
  for(let q=0;q<pixels.length;q++){
   const at=pixels[q],x=at%f.width,y=Math.floor(at/f.width);
   for(const n of [x?at-1:-1,x+1<f.width?at+1:-1,y?at-f.width:-1,y+1<f.height?at+f.width:-1]){
    if(n<0||labels[n]!==-1||difference(f.data,n*4,f.data,start*4)>.0004)continue;
    labels[n]=id;pixels.push(n);
   }
  }
  let cx=0,cy=0;const color=[0,0,0,0];
  for(const i of pixels){cx+=i%f.width;cy+=Math.floor(i/f.width);for(let c=0;c<4;c++)color[c]+=f.data[i*4+c];}
  cx/=pixels.length;cy/=pixels.length;for(let c=0;c<4;c++)color[c]/=pixels.length;
  let xx=0,xy=0,yy=0;for(const i of pixels){const x=i%f.width-cx,y=Math.floor(i/f.width)-cy;xx+=x*x;xy+=x*y;yy+=y*y;}
  const d=Math.sqrt((xx-yy)**2+4*xy*xy),small=(xx+yy-d)/2;
  regions.push({pixels,color,cx,cy,angle:.5*Math.atan2(2*xy,xx-yy),elongation:(xx+yy+d)/2/Math.max(1,small)});
 }
 return {labels,regions};
}
function matches(from:Region[],to:Region[],range:number){
 return from.map(a=>{
  if(a.pixels.length<8)return -1;
  let best=-1,score=Infinity;
  to.forEach((b,i)=>{
   const color=difference(a.color,0,b.color,0),distance=Math.hypot(a.cx-b.cx,a.cy-b.cy),ratio=b.pixels.length/a.pixels.length;
   if(b.pixels.length<8||color>.0004||distance>range||ratio<.8||ratio>1.25)return;
   const cost=distance*distance+Math.abs(Math.log(ratio))*100;
   if(cost<score){score=cost;best=i;}
  });return best;
 });
}
function motion(a:Region,b:Region):RegionMotion{
 let angle=a.elongation>2&&b.elongation>2?b.angle-a.angle:0;
 while(angle>Math.PI/2)angle-=Math.PI;while(angle<-Math.PI/2)angle+=Math.PI;
 return {cx:a.cx,cy:a.cy,tx:b.cx-a.cx,ty:b.cy-a.cy,angle};
}
function overlap(a:Region,b:Region,labels:Int32Array,id:number,m:RegionMotion,width:number,height:number){
 const cos=Math.cos(m.angle),sin=Math.sin(m.angle);let hits=0;
 for(const i of a.pixels){
  const dx=i%width-a.cx,dy=Math.floor(i/width)-a.cy,x=Math.round(b.cx+cos*dx-sin*dy),y=Math.round(b.cy+sin*dx+cos*dy);
  if(x>=0&&y>=0&&x<width&&y<height&&labels[y*width+x]===id)hits++;
 }
 return hits/a.pixels.length;
}
export function matchRegions(a:Raster,b:Raster,range:number,wide=false):{forward:Regions;backward:Regions;count:number}{
 const from=components(a),to=components(b),ab=matches(from.regions,to.regions,Math.min(a.width,a.height)*range),ba=matches(to.regions,from.regions,Math.min(a.width,a.height)*range);
 const forward:Regions={labels:from.labels,motions:new Map()},backward:Regions={labels:to.labels,motions:new Map()};
 for(let i=0;i<ab.length;i++){
  const j=ab[i];if(j<0||ba[j]!==i)continue;
  const f=motion(from.regions[i],to.regions[j]),r=motion(to.regions[j],from.regions[i]);
  const limit=Math.min(a.width,a.height)*range+1,cos=Math.cos(f.angle),sin=Math.sin(f.angle);
  if(from.regions[i].pixels.some(p=>{const x=p%a.width-f.cx,y=Math.floor(p/a.width)-f.cy;return Math.abs(f.tx+(cos-1)*x-sin*y)>limit||Math.abs(f.ty+sin*x+(cos-1)*y)>limit;}))continue;
  const maxAngle=wide?75*Math.PI/180:Math.PI/4,minimumOverlap=wide?.92:.88;
  if(Math.abs(f.angle)>maxAngle||overlap(from.regions[i],to.regions[j],to.labels,j,f,a.width,a.height)<minimumOverlap||overlap(to.regions[j],from.regions[i],from.labels,i,r,a.width,a.height)<minimumOverlap)continue;
  if(wide){rotationPivot(f,a.width,a.height);rotationPivot(r,a.width,a.height);}
  forward.motions.set(i,f);backward.motions.set(j,r);
 }
 return {forward,backward,count:forward.motions.size};
}

// A rigid transform's finite rotation centre gives a curved centroid path. It is an
// estimated image-space pivot, not a semantic shoulder/joint or a recovered skeleton.
export function rotationPivot(m:RegionMotion,width:number,height:number):void {
 if(Math.abs(m.angle)<2*Math.PI/180)return;
 const c=Math.cos(m.angle),s=Math.sin(m.angle),a=1-c,d=a*a+s*s;
 const u=m.cx+m.tx-c*m.cx+s*m.cy,v=m.cy+m.ty-s*m.cx-c*m.cy;
 const x=(a*u-s*v)/d,y=(s*u+a*v)/d;
 if(Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x-m.cx,y-m.cy)<=2*Math.hypot(width,height)){m.pivotX=x;m.pivotY=y;}
}
export function regionPosition(m:RegionMotion,x:number,y:number,t:number):[number,number]{
 const c=Math.cos(m.angle*t),s=Math.sin(m.angle*t);
 const px=m.pivotX??m.cx,py=m.pivotY??m.cy;
 return [px+c*(x-px)-s*(y-py)+(m.pivotX===undefined?m.tx*t:0),py+s*(x-px)+c*(y-py)+(m.pivotY===undefined?m.ty*t:0)];
}
