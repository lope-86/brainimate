import type {Doc,Symbol,Asset} from '$lib/core/types';
import {eachItem} from '$lib/core/library';
import {pruneAssets} from '$lib/core/assets';
import {setLibrary} from '$lib/render/frame';
import {releaseImagesExcept,imageCacheKey} from '$lib/render/renderer';
import {prepareExport,frameCanvas,checkAbort,scaledSize,type FrameCanvas} from '$lib/io/render';
import {abortable} from '$lib/io/interpolation';
import {imageHeader} from '$lib/io/image-sequence';
import {currentEpisode,locateEpisodeFrame,sceneDoc,lipSceneDoc} from './model';
import {effectiveLipCues} from './lipsync';
// One scene is decoded at a time. Existing source artwork and the native drawing engine stay intact.
export async function prepareEpisodeRenderer(doc:Doc,sceneId:string|undefined,maxSide:number,signal:AbortSignal,restore:()=>Record<string,Symbol>,keepAssets:()=>Record<string,Asset>=()=>({}),initialFrame=0):Promise<FrameCanvas>{
 setLibrary(restore());const full=currentEpisode(doc),selected=sceneId?full.scenes.find(s=>s.id===sceneId):null;if(sceneId&&!selected)throw new Error('Scene not found.');const e=selected?{...full,scenes:[selected]}:full,first=e.scenes[0].content,k=Math.min(1,maxSide/Math.max(first.width,first.height)),{width,height}=scaledSize(first,k,true);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d')!;let native:Doc|null=null,sceneKey='',pendingScene='',closed=false,generation=0,work:Promise<void>=Promise.resolve();const variants=new Map<string,FrameCanvas>(),warm=new Map<string,Doc>();const initial=locateEpisodeFrame(e,initialFrame).scene.id;for(const scene of e.scenes){if(scene.id===initial)continue;const candidate=pruneAssets(sceneDoc(doc,scene));let text=false;eachItem(candidate.layers,i=>{if(i.type==='text')text=true;});for(const symbol of Object.values(candidate.symbols))eachItem(symbol.layers,i=>{if(i.type==='text')text=true;});if(!text&&!Object.values(candidate.assets).some(a=>a.type==='image'))warm.set(scene.id,candidate);}
 const clear=()=>{for(const r of variants.values()){r.canvas.width=1;r.canvas.height=1;}variants.clear();};
 const trim=(assets:Doc['assets'])=>releaseImagesExcept(new Set([...Object.values(assets),...Object.values(keepAssets())].filter(a=>a.type==='image').map(imageCacheKey)));
 const ready=(tick:number)=>!!native&&sceneKey===locateEpisodeFrame(e,tick).scene.id&&!closed;
 const prepare=(tick:number):Promise<void>=>{checkAbort(signal);if(closed)return Promise.reject(new DOMException('Preview released','AbortError'));if(ready(tick))return Promise.resolve();const row=locateEpisodeFrame(e,tick),cached=warm.get(row.scene.id);if(cached){generation++;pendingScene='';clear();native=cached;sceneKey=row.scene.id;trim(cached.assets);return Promise.resolve();}if(pendingScene===row.scene.id)return work;const id=++generation;pendingScene=row.scene.id;
  work=work.catch(()=>{}).then(async()=>{checkAbort(signal);if(closed||id!==generation)return;const candidate=pruneAssets(sceneDoc(doc,row.scene));let bytes=0,pixels=0;
   for(const asset of Object.values(candidate.assets)){bytes+=asset.data.length*.75;if(asset.type==='image'&&/^data:image\/(png|jpeg);base64,/i.test(asset.data)){const body=asset.data.slice(asset.data.indexOf(',')+1),prefix=atob(body.slice(0,asset.data.startsWith('data:image/png')?44:349528)),header=imageHeader(Uint8Array.from(prefix,c=>c.charCodeAt(0)));pixels+=header.width*header.height;}}
   if(bytes>32*1024*1024||pixels>32_000_000)throw new Error('Scene exceeds the 32 MiB /32 MP mobile decode budget. Use smaller source copies; original project data is retained.');
   clear();trim(candidate.assets);native=null;sceneKey='';
   try{const pending=prepareExport(candidate,true);setLibrary(restore());await abortable(pending,signal);}finally{setLibrary(restore());}
   checkAbort(signal);if(closed||id!==generation)return;native=candidate;sceneKey=row.scene.id;let hasText=false;eachItem(candidate.layers,i=>{if(i.type==='text')hasText=true;});for(const s of Object.values(candidate.symbols))eachItem(s.layers,i=>{if(i.type==='text')hasText=true;});if(!hasText&&!Object.values(candidate.assets).some(a=>a.type==='image'))warm.set(sceneKey,candidate);trim(candidate.assets);
  }).finally(()=>{if(id===generation)pendingScene='';});return work;
 };
 const result:FrameCanvas={canvas,ctx,width,height,ready,prepare,dispose(){if(closed)return;closed=true;generation++;clear();native=null;canvas.width=1;canvas.height=1;trim({});},draw(tick){checkAbort(signal);if(!ready(tick))throw new Error('This scene is still preparing. Wait for the monitor before playback.');const row=locateEpisodeFrame(e,tick),cues=effectiveLipCues(e,row.scene),key=JSON.stringify(cues.filter(c=>c.from<=row.frame&&c.to>=row.frame).map(c=>[c.target,c.shape]));
  try{let r=variants.get(key);if(!r){const source=lipSceneDoc(native!,cues,row.frame),scale=Math.min(width/source.width,height/source.height);r=frameCanvas(source,Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)),false);variants.set(key,r);const budget=width*height<=1_000_000?3:1;while(variants.size>budget){const oldest=variants.keys().next().value!,old=variants.get(oldest)!;old.canvas.width=1;old.canvas.height=1;variants.delete(oldest);}}else{variants.delete(key);variants.set(key,r);}r.draw(row.frame);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=row.scene.content.bg;ctx.fillRect(0,0,width,height);ctx.drawImage(r.canvas,(width-r.width)/2,(height-r.height)/2);}finally{setLibrary(restore());}
 }};
 try{await prepare(initialFrame);return result;}catch(error){result.dispose!();throw error;}
}
