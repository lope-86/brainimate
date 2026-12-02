import type {Doc,Symbol} from '$lib/core/types';
import {setLibrary} from '$lib/render/frame';
import {pruneAssets} from '$lib/core/assets';
import {abortable} from '$lib/io/interpolation';
import {prepareExport,frameCanvas,type FrameCanvas} from '$lib/io/render';
export async function prepareDirectorRenderer(source:Doc,signal:AbortSignal,restore:()=>Record<string,Symbol>):Promise<FrameCanvas>{
 const doc=pruneAssets(source);let bytes=0;
 for(const asset of Object.values(doc.assets)){bytes+=asset.data.length*.75;if(bytes>32*1024*1024)throw new Error('Director preview exceeds 32 MiB of embedded assets. Use a smaller preview copy; the project is retained.');}
 try{const pending=prepareExport(doc);setLibrary(restore());await abortable(pending,signal);}finally{setLibrary(restore());}
 if(signal.aborted)throw new DOMException('Director preview cancelled','AbortError');
 const k=Math.min(1,704/Math.max(doc.width,doc.height)),renderer=frameCanvas(doc,Math.max(1,Math.round(doc.width*k)),Math.max(1,Math.round(doc.height*k)),false),draw=renderer.draw;
 return{...renderer,draw(tick){try{draw(tick);}finally{setLibrary(restore());}}};
}
