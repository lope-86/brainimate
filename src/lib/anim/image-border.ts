import type { Pixels } from './interpolation';
export type BorderColor = [number, number, number, number];
const channel = (data:ArrayLike<number>,i:number,c:number) => c===3 ? data[i+3] : data[i+c]*data[i+3]/255;
// Verify every supplied native edge sample. Hidden RGB under alpha zero is irrelevant.
export function verifiedBorder(samples:Uint8ClampedArray, tolerance=3):BorderColor {
  if(!samples.length||samples.length%4)throw new Error('An image border could not be sampled.');
  const min=[255,255,255,255],max=[0,0,0,0],sum=[0,0,0,0];
  for(let i=0;i<samples.length;i+=4)for(let c=0;c<4;c++){
    const v=channel(samples,i,c);min[c]=Math.min(min[c],v);max[c]=Math.max(max[c],v);sum[c]+=v;
  }
  if(max.some((v,c)=>v-min[c]>tolerance))throw new Error('The source image has a detailed or mixed border. Padding cannot infer its background; use a prepared copy with a matching flat or transparent border.');
  const alpha=sum[3]/(samples.length/4);
  return [...sum.slice(0,3).map(v=>alpha ? Math.round(v/(samples.length/4)*255/alpha) : 0),Math.round(alpha)] as BorderColor;
}
export function normalizePerimeter(image:Pixels,color:BorderColor):Pixels {
  const data=new Uint8ClampedArray(image.data);
  for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
    if(x&&y&&x!==image.width-1&&y!==image.height-1)continue;
    const i=(y*image.width+x)*4;
    if([0,1,2,3].some(c=>Math.abs(channel(data,i,c)-channel(color,0,c))>4))throw new Error('Artwork is clipped or has mixed colors at the scene edge after its transform. Fit it inside the scene or prepare a padded copy; no pixels were applied.');
    data.set(color,i);
  }
  return {...image,data};
}
export function padOutsideFootprint(image:Pixels,mask:Uint8ClampedArray,color:BorderColor):Pixels {
  if(mask.length!==image.data.length)throw new Error('The padding mask does not match the working image.');
  const data=new Uint8ClampedArray(image.data.length);
  for(let i=0;i<data.length;i+=4){
    const a=image.data[i+3]/255,b=color[3]/255*(1-mask[i+3]/255),alpha=a+b;
    data[i+3]=Math.round(alpha*255);
    for(let c=0;c<3;c++)data[i+c]=alpha?Math.round((image.data[i+c]*a+color[c]*b)/alpha):0;
  }
  return {...image,data};
}
