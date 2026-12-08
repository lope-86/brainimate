import {imageHeader} from '$lib/io/image-sequence';
import {makeAsset} from '$lib/core/assets';
import {bytesDataUrl} from '$lib/io/project';
import {abortable} from '$lib/io/interpolation';
import type {Asset,Mat} from '$lib/core/types';
import {inside,validatePixels,type Pixels} from './mask';
import {validatePart,type PartRegion} from './parts';
export interface PreparationSource {asset:Asset;width:number;height:number;image:HTMLImageElement;proxy:Pixels;dispose():void}
export interface Cutout {part:PartRegion;asset:Asset;x:number;y:number;width:number;height:number;placement?:Mat;original?:Asset}
const wait=<T>(work:Promise<T>,signal?:AbortSignal)=>signal?abortable(work,signal):work;
const check=(signal?:AbortSignal)=>{if(signal?.aborted)throw new DOMException('Character preparation cancelled','AbortError');};
export async function loadPreparationSource(file:File,signal?:AbortSignal):Promise<PreparationSource>{
 if(file.size>32*1024*1024)throw Error('This source exceeds the existing 32 MiB character asset budget. Keep the original and choose a smaller working copy.');
 const bytes=new Uint8Array(await wait(file.arrayBuffer(),signal)),h=imageHeader(bytes);if(h.width*h.height>24_000_000||h.width<1||h.height<1)throw Error('Source decode exceeds the existing 24-megapixel image budget.');check(signal);
 const data=bytesDataUrl(bytes,h.mime),image=new Image();try{await wait(new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Safari could not decode this artwork.'));image.src=data;}),signal);}catch(e){image.src='';throw e;}
 const width=image.naturalWidth,height=image.naturalHeight,scale=Math.min(1,1024/Math.max(width,height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx){image.src='';throw Error('An image analysis canvas is unavailable.');}ctx.drawImage(image,0,0,canvas.width,canvas.height);const proxy={width:canvas.width,height:canvas.height,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};canvas.width=canvas.height=0;if(signal?.aborted)image.src='';check(signal);return{asset:makeAsset('image',file.name,data),width,height,image,proxy,dispose(){image.src='';image.onload=image.onerror=null;}};
}
async function png(canvas:HTMLCanvasElement,signal?:AbortSignal){check(signal);const blob=await wait(new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed; your source is retained.')),'image/png')),signal);return bytesDataUrl(new Uint8Array(await wait(blob.arrayBuffer(),signal)),'image/png');}
export async function maskAsset(source:PreparationSource,alpha:Uint8Array,signal?:AbortSignal){if(alpha.length!==source.proxy.width*source.proxy.height)throw Error('Mask dimensions changed. Reanalyse the source.');const canvas=document.createElement('canvas');canvas.width=source.proxy.width;canvas.height=source.proxy.height;try{const ctx=canvas.getContext('2d')!,image=ctx.createImageData(canvas.width,canvas.height);for(let i=0;i<alpha.length;i++){image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=alpha[i];image.data[i*4+3]=255;}ctx.putImageData(image,0,0);return makeAsset('image',source.asset.name+' · editable isolation mask',await png(canvas,signal));}finally{canvas.width=canvas.height=0;}}
// Original-resolution tiles, processed sequentially; analysis is a separate proxy.
// No full-frame warp, inferred hidden surface or generative image replacement.
export async function extractCutouts(source:PreparationSource,alpha:Uint8Array,parts:PartRegion[],signal?:AbortSignal,progress:(done:number,total:number)=>void=()=>{}):Promise<Cutout[]>{
 validatePixels(source.proxy);if(alpha.length!==source.proxy.width*source.proxy.height||parts.length<1||parts.length>64)throw Error('Review 1–64 parts with the current isolation mask.');for(const part of parts){validatePart(part,source.width,source.height);if(!part.reviewed)throw Error('Review every part or remove unneeded suggestions before building.');}if(new Set(parts.map(p=>p.id)).size!==parts.length)throw Error('Part IDs must be unique.');
 const out:Cutout[]=[];let bytes=source.asset.data.length*.75,pixels=source.width*source.height;
 for(const [i,part]of parts.entries()){
  check(signal);const xs=part.polygon.map(p=>p.x),ys=part.polygon.map(p=>p.y),x0=Math.max(0,Math.floor(Math.min(...xs))),y0=Math.max(0,Math.floor(Math.min(...ys))),x1=Math.min(source.width,Math.ceil(Math.max(...xs))),y1=Math.min(source.height,Math.ceil(Math.max(...ys)));let nonempty=false;
  for(let y=y0;y<y1;y+=512)for(let x=x0;x<x1;x+=512){check(signal);const w=Math.min(512,x1-x),h=Math.min(512,y1-y),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;try{const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Part canvas unavailable.');ctx.drawImage(source.image,x,y,w,h,0,0,w,h);const image=ctx.getImageData(0,0,w,h);let visible=0;
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){const at=(py*w+px)*4,sx=x+px+.5,sy=y+py+.5,mx=Math.min(source.proxy.width-1,Math.floor(sx/source.width*source.proxy.width)),my=Math.min(source.proxy.height-1,Math.floor(sy/source.height*source.proxy.height));if(!inside({x:sx,y:sy},part.polygon))image.data[at+3]=0;else image.data[at+3]=Math.round(image.data[at+3]*alpha[my*source.proxy.width+mx]/255);if(image.data[at+3])visible++;}
    if(!visible)continue;nonempty=true;ctx.putImageData(image,0,0);const data=await png(canvas,signal);bytes+=data.length*.75;pixels+=w*h;if(bytes>32*1024*1024||pixels>32_000_000)throw Error('Prepared copies exceed the existing 32 MiB /32 MP character budget. Reduce overlap, remove unused parts, or use a smaller working source; the original remains unchanged.');out.push({part,asset:makeAsset('image',part.name+' · original-resolution PNG',data),x,y,width:w,height:h});
   }finally{canvas.width=canvas.height=0;}await new Promise<void>(r=>setTimeout(r,0));}
  if(!nonempty)throw Error(`Part "${part.name}" contains no visible artwork. Correct its polygon/mask or remove that suggestion.`);progress(i+1,parts.length);
 }check(signal);return out;
}

// Apply editable masks/regions to actual layered PNGs, never to the proxy composite.
export async function correctLayeredCutouts(source:PreparationSource,alpha:Uint8Array,input:Cutout[],signal:AbortSignal):Promise<Cutout[]>{
 const out:Cutout[]=[];for(const c of input){check(signal);validatePart(c.part,source.width,source.height);const image=new Image();try{await wait(new Promise<void>((r,j)=>{image.onload=()=>r();image.onerror=()=>j(Error('A source layer could not decode.'));image.src=c.asset.data;}),signal);let visiblePart=false;
  for(let y=0;y<c.height;y+=512)for(let x=0;x<c.width;x+=512){check(signal);const w=Math.min(512,c.width-x),h=Math.min(512,c.height-y),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;try{const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(image,x,y,w,h,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h);let visible=0;for(let py=0;py<h;py++)for(let px=0;px<w;px++){const at=(py*w+px)*4,gx=c.x+x+px+.5,gy=c.y+y+py+.5,mx=Math.floor(gx/source.width*source.proxy.width),my=Math.floor(gy/source.height*source.proxy.height),a=mx<0||my<0||mx>=source.proxy.width||my>=source.proxy.height?0:alpha[my*source.proxy.width+mx];pixels.data[at+3]=inside({x:gx,y:gy},c.part.polygon)?Math.round(pixels.data[at+3]*a/255):0;if(pixels.data[at+3])visible++;}if(!visible)continue;visiblePart=true;ctx.putImageData(pixels,0,0);out.push({...c,original:c.original??c.asset,asset:makeAsset('image',c.part.name+' · corrected source tile',await png(canvas,signal)),x:c.x+x,y:c.y+y,width:w,height:h});}finally{canvas.width=canvas.height=0;}await new Promise<void>(r=>setTimeout(r,0));}
  if(!visiblePart)throw Error(`Layer ${c.part.name} became empty. Correct its mask or remove the region.`);
 }finally{image.src='';image.onload=image.onerror=null;}}return out;
}
