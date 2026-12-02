import type {Doc,Symbol} from '$lib/core/types';
import {exportRenderedVideo,type VideoFormat} from '$lib/io/video';
import {checkAbort,type Progress} from '$lib/io/render';
import {currentEpisode,episodeLength} from './model';
import {episodeAudio,audioBuffer} from './audio';
import {prepareEpisodeRenderer} from './render';
export async function exportEpisode(doc:Doc,format:VideoFormat,sceneId:string|undefined,signal:AbortSignal,progress?:Progress,restore:()=>Record<string,Symbol>=()=>doc.symbols,includeAudio=true):Promise<Blob>{
 const e=currentEpisode(doc),scene=sceneId?e.scenes.find(s=>s.id===sceneId):null;if(sceneId&&!scene)throw new Error('Scene not found.');
 const pcm=includeAudio?await episodeAudio(doc,sceneId,signal):null;checkAbort(signal);
 const out=await prepareEpisodeRenderer(doc,sceneId,4096,signal,restore);let ctx:AudioContext|null=null;
 try{if(pcm)ctx=new AudioContext({sampleRate:pcm.sampleRate});const count=scene?scene.frames:episodeLength(e);return await exportRenderedVideo(out,e.fps,count,{format,range:{from:0,to:count-1},scale:1,quality:.8,transparent:false},pcm&&ctx?audioBuffer(pcm,ctx):undefined,signal,progress);}finally{if(ctx)void ctx.close();}
}
