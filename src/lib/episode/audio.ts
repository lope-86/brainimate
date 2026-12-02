import type {Doc,Asset} from '$lib/core/types';
import {makeAsset} from '$lib/core/assets';
import {bytesDataUrl,dataUrlBytes} from '$lib/io/project';
import {abortable} from '$lib/io/interpolation';
import {checkAbort,breath} from '$lib/io/render';
import {clipStart,currentEpisode,episodeLength,episodeLayout,EPISODE_LIMITS,type AudioClip} from './model';

export interface PCM {samples:Float32Array;sampleRate:number}
export function mixPCM(sources:{pcm:PCM;start:number;offset:number;duration:number;gain:number}[],seconds:number,sampleRate=24000,signal?:AbortSignal):PCM {
 if(!Number.isFinite(seconds)||seconds<=0||seconds>EPISODE_LIMITS.seconds)throw new Error('Audio mix duration must be 0–300 seconds.');
 const samples=new Float32Array(Math.ceil(seconds*sampleRate));
 for(const s of sources){checkAbort(signal);const begin=Math.max(0,Math.round(s.start*sampleRate)),end=Math.min(samples.length,Math.ceil((s.start+s.duration)*sampleRate));
  for(let i=begin;i<end;i++){if(i%16384===0)checkAbort(signal);const at=(s.offset+i/sampleRate-s.start)*s.pcm.sampleRate,index=Math.floor(at);if(index<0||index>=s.pcm.samples.length)continue;const u=at-index,a=s.pcm.samples[index],b=s.pcm.samples[Math.min(index+1,s.pcm.samples.length-1)];samples[i]+=(a+(b-a)*u)*s.gain;}
 }
 for(let i=0;i<samples.length;i++)samples[i]=Math.max(-1,Math.min(1,samples[i]));return {samples,sampleRate};
}
export async function decodeAudioAssets(assets:Asset[],signal?:AbortSignal):Promise<Map<string,PCM>> {
 const ctx=new AudioContext({sampleRate:24000}),result=new Map<string,PCM>();let samples=0,bytes=0;
 try{for(const asset of assets){checkAbort(signal);const raw=dataUrlBytes(asset.data).bytes;bytes+=raw.length;if(bytes>EPISODE_LIMITS.audioBytes)throw new Error('Audio exceeds the 32 MiB project budget.');const decoded=await abortable(ctx.decodeAudioData(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer),signal??new AbortController().signal);samples+=decoded.length*decoded.numberOfChannels;if(decoded.duration>300||samples>EPISODE_LIMITS.decodedSamples)throw new Error('Decoded audio exceeds the mobile budget (8 million samples).');const mono=new Float32Array(decoded.length);for(let c=0;c<decoded.numberOfChannels;c++){const channel=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]+=channel[i]/decoded.numberOfChannels;}result.set(asset.id,{samples:mono,sampleRate:decoded.sampleRate});await breath();}return result;}finally{void ctx.close();}
}
export async function importAudio(file:File,signal:AbortSignal){
 if(!/\.(wav|mp3|m4a|aac|ogg|flac|webm)$/i.test(file.name)||file.size>EPISODE_LIMITS.audioBytes)throw new Error('Choose WAV, MP3, M4A, AAC, Ogg, FLAC or WebM audio up to 32 MiB. Browser codec support varies.');
 const ext=file.name.split('.').at(-1)!.toLowerCase(),mime:Record<string,string>={wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',flac:'audio/flac',webm:'audio/webm'};
 const asset=makeAsset('audio',file.name,bytesDataUrl(new Uint8Array(await file.arrayBuffer()),mime[ext]));const decoded=await decodeAudioAssets([asset],signal);return {asset,seconds:decoded.get(asset.id)!.samples.length/decoded.get(asset.id)!.sampleRate};
}
export async function episodeAudio(doc:Doc,sceneId?:string,signal?:AbortSignal):Promise<PCM|null>{
 const e=currentEpisode(doc),row=sceneId?episodeLayout(e).find(r=>r.scene.id===sceneId):null;if(sceneId&&!row)throw new Error('Scene not found.');
 const from=row?row.from/e.fps:0,seconds=(row?row.scene.frames:episodeLength(e))/e.fps;
 const clips=e.audio.filter(c=>!c.muted&&c.gain>0&&clipStart(e,c)<from+seconds&&clipStart(e,c)+c.duration>from);
 if(!clips.length)return null;const ids=new Set(clips.map(c=>c.asset)),assets=[...ids].map(id=>doc.assets[id]);if(assets.some(a=>!a||a.type!=='audio'))throw new Error('A soundtrack source is missing.');
 const decoded=await decodeAudioAssets(assets,signal);return mixPCM(clips.map(c=>{const start=clipStart(e,c)-from,trim=Math.max(0,-start);return {pcm:decoded.get(c.asset)!,start:Math.max(0,start),offset:c.offset+trim,duration:c.duration-trim,gain:c.gain};}),seconds,24000,signal);
}
export function audioBuffer(pcm:PCM,ctx:BaseAudioContext):AudioBuffer {const b=ctx.createBuffer(1,pcm.samples.length,pcm.sampleRate);b.copyToChannel(new Float32Array(pcm.samples),0);return b;}
export function wavBytes(pcm:PCM):Uint8Array{const bytes=new Uint8Array(44+pcm.samples.length*2),v=new DataView(bytes.buffer),text=(at:number,s:string)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,pcm.sampleRate,true);v.setUint32(28,pcm.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,bytes.length-44,true);for(let i=0;i<pcm.samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,pcm.samples[i]))*32767),true);return bytes;}
