import {pruneAssets} from '$lib/core/assets';
import type {Doc,Symbol} from '$lib/core/types';
import {exportRenderedVideo,type VideoFormat,type AudioFeed} from '$lib/io/video';
import {chunkedVideoDestination} from '$lib/io/video-target';
import {checkAbort,type Progress} from '$lib/io/render';
import {currentEpisode,episodeLength,episodeLayout,clipStart} from './model';
import {AudioSession,episodeAudioWindow,audioBuffer} from './audio';
import {prepareEpisodeRenderer} from './render';
export async function exportEpisode(doc:Doc,format:VideoFormat,sceneId:string|undefined,signal:AbortSignal,progress?:Progress,restore:()=>Record<string,Symbol>=()=>doc.symbols,includeAudio=true,maxSide=4096):Promise<Blob>{
 const e=currentEpisode(doc),row=sceneId?episodeLayout(e).find(s=>s.scene.id===sceneId):null;if(sceneId&&!row)throw new Error('Scene not found.');const count=row?row.scene.frames:episodeLength(e),seconds=count/e.fps,from=row?row.from/e.fps:0;
 const audible=includeAudio&&e.audio.some(c=>!c.muted&&c.gain>0&&clipStart(e,c)<from+seconds&&clipStart(e,c)+c.duration>from),session=new AudioSession(),destination=chunkedVideoDestination();
 const out=await prepareEpisodeRenderer(doc,sceneId,maxSide,signal,restore,()=>pruneAssets({...doc,episode:undefined,automation:undefined}).assets);
 try{checkAbort(signal);
 const feed:AudioFeed|undefined=audible?{numberOfChannels:1,sampleRate:24000,async *chunks(){for(let offset=0;offset<seconds;offset+=8){checkAbort(signal);const duration=Math.min(8,seconds-offset),pcm=await episodeAudioWindow(doc,sceneId,offset,duration,session,signal);yield audioBuffer(pcm??{samples:new Float32Array(Math.ceil(duration*24000)),sampleRate:24000});}}}:undefined;
 return await exportRenderedVideo(out,e.fps,count,{format,range:{from:0,to:count-1},scale:1,quality:.8,transparent:false},feed,signal,progress,0,destination);
 }finally{out.dispose?.();session.dispose();await destination.abort();}
}
