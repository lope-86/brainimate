import type {Doc,Symbol} from '$lib/core/types';
import {pruneAssets} from '$lib/core/assets';
import {setLibrary} from '$lib/render/frame';
import {prepareExport,frameCanvas,checkAbort,scaledSize,type FrameCanvas} from '$lib/io/render';
import {abortable} from '$lib/io/interpolation';
import {currentEpisode,episodeLayout,episodeLength,locateEpisodeFrame,sceneDoc,lipSceneDoc} from './model';
// Decode once, retain one native renderer at a time, and letterbox differing scenes.
export async function prepareEpisodeRenderer(doc:Doc,sceneId:string|undefined,maxSide:number,signal:AbortSignal,restore:()=>Record<string,Symbol>):Promise<FrameCanvas>{
 const full=currentEpisode(doc),selected=sceneId?full.scenes.find(s=>s.id===sceneId):null;if(sceneId&&!selected)throw new Error('Scene not found.');
 const e=selected?{...full,scenes:[selected]}:full;
 const first=e.scenes[0].content,k=Math.min(1,maxSide/Math.max(first.width,first.height)),{width,height}=scaledSize(first,k,true);
 const prepared=new Map<string,Doc>();let bytes=0;const seen=new Set<string>();
 for(const scene of e.scenes){checkAbort(signal);const native=pruneAssets(sceneDoc(doc,scene));for(const a of Object.values(native.assets))if(!seen.has(a.id)){seen.add(a.id);bytes+=a.data.length*.75;}if(bytes>32*1024*1024)throw new Error('Episode preview/export exceeds 32 MiB of embedded artwork. Original sources are retained.');
  try{const pending=prepareExport(native);setLibrary(restore());await abortable(pending,signal);}finally{setLibrary(restore());}prepared.set(scene.id,native);
 }
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d')!;
 let renderer:FrameCanvas|null=null,lastKey='';
 return {canvas,ctx,width,height,draw(tick){checkAbort(signal);const row=locateEpisodeFrame(e,tick),s=row.scene,key=s.id+JSON.stringify(s.lips.filter(c=>c.from<=row.frame&&c.to>=row.frame).map(c=>[c.target,c.shape]));
  try{if(key!==lastKey){const native=lipSceneDoc(prepared.get(s.id)!,s.lips,row.frame),scale=Math.min(width/native.width,height/native.height);renderer=frameCanvas(native,Math.max(1,Math.round(native.width*scale)),Math.max(1,Math.round(native.height*scale)),false);lastKey=key;}renderer!.draw(row.frame);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=s.content.bg;ctx.fillRect(0,0,width,height);ctx.drawImage(renderer!.canvas,(width-renderer!.width)/2,(height-renderer!.height)/2);}finally{setLibrary(restore());}
 }};
}
