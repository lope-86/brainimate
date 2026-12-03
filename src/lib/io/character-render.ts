import {pruneAssets} from '$lib/core/assets';
import type {Doc,Layer,Symbol} from '$lib/core/types';
import {setLibrary} from '$lib/render/frame';
import {abortable} from './interpolation';
import {characterRenderDoc,validateCharacterAssets} from './character-profiles';
import {frameCanvas,prepareExport,type FrameCanvas} from './render';
export async function prepareCharacterRenderer(doc:Doc,layers:Layer[],signal:AbortSignal,restore:()=>Record<string,Symbol>=()=>doc.symbols,includeLibrary=false):Promise<FrameCanvas>{
 const isolated=includeLibrary?pruneAssets({...doc,episode:undefined,automation:undefined,layers}):characterRenderDoc(doc,layers);if(!includeLibrary)delete isolated.director;validateCharacterAssets(isolated);
 try{const ready=prepareExport(isolated);setLibrary(restore());await abortable(ready,signal);}finally{setLibrary(restore());}
 if(signal.aborted)throw new DOMException('Character preview cancelled','AbortError');
 const k=Math.min(1,512/Math.max(doc.width,doc.height)),renderer=frameCanvas(isolated,Math.max(1,Math.round(doc.width*k)),Math.max(1,Math.round(doc.height*k)),false),draw=renderer.draw;
 return{...renderer,draw(frame){try{draw(frame);}finally{setLibrary(restore());}}};
}
