// Local colour/alpha isolation. This is not semantic or generative segmentation.
export interface Pixels {width:number;height:number;data:Uint8ClampedArray}
export interface Bounds {x:number;y:number;width:number;height:number}
export interface Point {x:number;y:number}
export interface Isolation {alpha:Uint8Array;removed:number;color:[number,number,number]|null;warnings:string[]}
const abort=(signal?:AbortSignal)=>{if(signal?.aborted)throw new DOMException('Character preparation cancelled','AbortError');};
export function validatePixels(p:Pixels){if(!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width*p.height>4_194_304||p.data.length!==p.width*p.height*4)throw Error('Analysis requires a valid proxy of at most four megapixels. Original artwork is retained separately.');}
export function borderColor(p:Pixels):[number,number,number]|null{
 validatePixels(p);const samples:number[][]=[];let transparent=0,total=0;const step=Math.max(1,Math.floor(Math.max(p.width,p.height)/128));
 const sample=(x:number,y:number)=>{const at=(y*p.width+x)*4;total++;if(p.data[at+3]<16)transparent++;else samples.push([p.data[at],p.data[at+1],p.data[at+2]]);};
 for(let x=0;x<p.width;x+=step){sample(x,0);sample(x,p.height-1);}for(let y=1;y<p.height-1;y+=step){sample(0,y);sample(p.width-1,y);}
 if(transparent>total*.7)return null;if(!samples.length)return null;const median=(n:number)=>samples.map(c=>c[n]).sort((a,b)=>a-b)[Math.floor(samples.length/2)];const c:[number,number,number]=[median(0),median(1),median(2)];
 if(samples.filter(s=>Math.max(...s.map((v,i)=>Math.abs(v-c[i])))<=24).length<samples.length*.8)throw Error('The border is not a consistent solid background. Pick a background colour or use manual masks; no artwork was changed.');return c;
}
export async function isolateSolid(p:Pixels,tolerance=24,signal?:AbortSignal,onprogress:(p:number)=>void=()=>{},chosen?:[number,number,number]):Promise<Isolation>{
 validatePixels(p);if(!Number.isFinite(tolerance)||tolerance<0||tolerance>128||chosen&&(!chosen.every(v=>Number.isFinite(v)&&v>=0&&v<=255)||chosen.length!==3))throw Error('Use a colour tolerance from 0 to 128.');abort(signal);
 const color=chosen??borderColor(p),count=p.width*p.height,alpha=new Uint8Array(count);for(let i=0;i<count;i++)alpha[i]=p.data[i*4+3]>0?255:0;
 if(!color)return{alpha,removed:0,color:null,warnings:['Existing transparency retained. Opaque interior artwork is not semantically separated.']};
 const seen=new Uint8Array(count),queue=new Uint32Array(count);let head=0,tail=0,removed=0;
 const enqueue=(at:number)=>{if(seen[at])return;seen[at]=1;const o=at*4;if(p.data[o+3]>15&&Math.max(Math.abs(p.data[o]-color[0]),Math.abs(p.data[o+1]-color[1]),Math.abs(p.data[o+2]-color[2]))>tolerance)return;queue[tail++]=at;};
 for(let x=0;x<p.width;x++){enqueue(x);enqueue((p.height-1)*p.width+x);}for(let y=1;y<p.height-1;y++){enqueue(y*p.width);enqueue(y*p.width+p.width-1);}
 while(head<tail){const at=queue[head++],x=at%p.width;if(alpha[at])removed++;alpha[at]=0;if(x)enqueue(at-1);if(x+1<p.width)enqueue(at+1);if(at>=p.width)enqueue(at-p.width);if(at+p.width<count)enqueue(at+p.width);if((head&16383)===0){abort(signal);onprogress(Math.min(.99,head/count));await new Promise<void>(r=>setTimeout(r,0));}}
 abort(signal);onprogress(1);return{alpha,removed,color,warnings:['Only border-connected matching colours were removed. Review hair, edges and same-colour clothing; hidden artwork is not reconstructed.']};
}
export function maskBounds(alpha:Uint8Array,width:number,height:number):Bounds{if(width*height!==alpha.length)throw Error('Mask dimensions do not match.');let minX=width,minY=height,maxX=-1,maxY=-1;for(let at=0;at<alpha.length;at++)if(alpha[at]>8){const x=at%width,y=Math.floor(at/width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}if(maxX<0)throw Error('The mask is empty. Restore artwork or reduce background tolerance.');return{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1};}
export function paintMask(alpha:Uint8Array,width:number,height:number,point:Point,radius:number,restore:boolean){if(alpha.length!==width*height||![point.x,point.y,radius].every(Number.isFinite)||radius<1||radius>512)throw Error('Invalid correction brush.');const r2=radius*radius;for(let y=Math.max(0,Math.floor(point.y-radius));y<Math.min(height,Math.ceil(point.y+radius));y++)for(let x=Math.max(0,Math.floor(point.x-radius));x<Math.min(width,Math.ceil(point.x+radius));x++)if((x-point.x)**2+(y-point.y)**2<=r2)alpha[y*width+x]=restore?255:0;}
export function inside(point:Point,polygon:Point[]):boolean{let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;}
