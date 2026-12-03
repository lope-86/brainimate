import type {Doc,Asset} from '$lib/core/types';
import {makeAsset} from '$lib/core/assets';
import {bytesDataUrl,dataUrlBytes} from '$lib/io/project';
import {abortable} from '$lib/io/interpolation';
import {checkAbort,breath} from '$lib/io/render';
import {clipStart,currentEpisode,episodeLength,episodeLayout,EPISODE_LIMITS,type AudioClip} from './model';
import {Input,BufferSource,ALL_FORMATS} from 'mediabunny';

export interface PCM {samples:Float32Array;sampleRate:number}
const audioCancelled=()=>new DOMException('Audio preparation cancelled','AbortError');
export class AudioSession {
 private cache=new Map<string,{data:string;pcm:PCM}>();private pending=new Map<string,{data:string;work:Promise<PCM>}>();private tail:Promise<unknown>=Promise.resolve();private disposed=false;
 constructor(readonly budget=EPISODE_LIMITS.decodedSamples,private decoder:(asset:Asset)=>Promise<PCM>=decodeNativeAudio){}
 get samples(){return [...this.cache.values()].reduce((n,v)=>n+v.pcm.samples.length,0);}
 get entries(){return this.cache.size;}
 load(asset:Asset,signal?:AbortSignal):Promise<PCM>{
  if(this.disposed)return Promise.reject(audioCancelled());const old=this.cache.get(asset.id);if(old?.data===asset.data){this.cache.delete(asset.id);this.cache.set(asset.id,old);return signal?.aborted?Promise.reject(audioCancelled()):Promise.resolve(old.pcm);}
  const inFlight=this.pending.get(asset.id);let work=inFlight?.data===asset.data?inFlight.work:undefined;
  if(!work){work=this.tail.catch(()=>{}).then(async()=>{if(this.disposed)throw audioCancelled();const pcm=await this.decoder(asset);if(this.disposed)throw audioCancelled();if(pcm.samples.length>this.budget)throw new Error('Decoded audio exceeds the mobile cache budget. Use a shorter source copy.');this.cache.delete(asset.id);while(this.samples+pcm.samples.length>this.budget&&this.cache.size)this.cache.delete(this.cache.keys().next().value!);this.cache.set(asset.id,{data:asset.data,pcm});return pcm;});this.pending.set(asset.id,{data:asset.data,work});const current=work;work.finally(()=>{if(this.pending.get(asset.id)?.work===current)this.pending.delete(asset.id);}).catch(()=>{});this.tail=work.then(()=>undefined,()=>undefined);}
  return signal?abortable(work,signal):work;
 }
 dispose(){this.disposed=true;this.cache.clear();this.pending.clear();this.tail=Promise.resolve();}
}
async function decodeNativeAudio(asset:Asset):Promise<PCM>{
 const raw=dataUrlBytes(asset.data).bytes;if(raw.length>EPISODE_LIMITS.audioBytes)throw new Error('Audio exceeds 32 MiB.');
 const input=new Input({source:new BufferSource(raw),formats:ALL_FORMATS});let finished=false;let ctx:AudioContext|null=null,timer:ReturnType<typeof setTimeout>|undefined;
 const work=(async()=>{const track=await input.getPrimaryAudioTrack();if(!track)throw new Error('No audio track found.');const seconds=await track.computeDuration(),channels=track.numberOfChannels;if(!Number.isFinite(seconds)||seconds<=0||seconds>300.1||channels>2)throw new Error('Mobile audio sources support up to five minutes and one or two channels. Original files are retained.');if(finished)throw audioCancelled();ctx=new AudioContext({sampleRate:24000});const decoded=await ctx.decodeAudioData(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer);if(finished)throw audioCancelled();if(decoded.length>EPISODE_LIMITS.decodedSamples||decoded.numberOfChannels>2)throw new Error('Decoded audio exceeds the mobile budget.');const mono=new Float32Array(decoded.length);for(let c=0;c<decoded.numberOfChannels;c++){const channel=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]+=channel[i]/decoded.numberOfChannels;}return {samples:mono,sampleRate:decoded.sampleRate};})();
 try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Audio decode timed out. Your project is retained; try a WAV copy.')),20000);})]);}finally{finished=true;clearTimeout(timer);input.dispose();if(ctx){const current=ctx as AudioContext;let closeTimer:ReturnType<typeof setTimeout>|undefined;try{await Promise.race([current.close().catch(()=>{}),new Promise<void>(r=>{closeTimer=setTimeout(r,1000);})]);}finally{clearTimeout(closeTimer);}}}
}
export function mixPCM(sources:{pcm:PCM;start:number;offset:number;duration:number;gain:number}[],seconds:number,sampleRate=24000,signal?:AbortSignal,clamp=true):PCM {
 if(!Number.isFinite(seconds)||seconds<=0||seconds>EPISODE_LIMITS.seconds)throw new Error('Audio mix duration must be 0–300 seconds.');
 const samples=new Float32Array(Math.ceil(seconds*sampleRate));
 for(const s of sources){checkAbort(signal);const begin=Math.max(0,Math.round(s.start*sampleRate)),end=Math.min(samples.length,Math.ceil((s.start+s.duration)*sampleRate));
  for(let i=begin;i<end;i++){if(i%16384===0)checkAbort(signal);const at=(s.offset+i/sampleRate-s.start)*s.pcm.sampleRate,index=Math.floor(at);if(index<0||index>=s.pcm.samples.length)continue;const u=at-index,a=s.pcm.samples[index],b=s.pcm.samples[Math.min(index+1,s.pcm.samples.length-1)];samples[i]+=(a+(b-a)*u)*s.gain;}
 }
 if(clamp)for(let i=0;i<samples.length;i++)samples[i]=Math.max(-1,Math.min(1,samples[i]));return {samples,sampleRate};
}
export async function decodeAudioAssets(assets:Asset[],signal?:AbortSignal,shared?:AudioSession):Promise<Map<string,PCM>> {
 const session=shared??new AudioSession(),result=new Map<string,PCM>();let bytes=0,samples=0;
 try{for(const a of assets){checkAbort(signal);bytes+=a.data.length*.75;if(bytes>EPISODE_LIMITS.audioBytes)throw new Error('Audio exceeds 32 MiB.');const pcm=await session.load(a,signal);samples+=pcm.samples.length;if(samples>EPISODE_LIMITS.decodedSamples)throw new Error('Use windowed audio preparation for this longer production.');result.set(a.id,pcm);}return result;}finally{if(!shared)session.dispose();}
}
export async function importAudio(file:File,signal:AbortSignal,session?:AudioSession){
 if(!/\.(wav|mp3|m4a|aac|ogg|flac|webm)$/i.test(file.name)||file.size>EPISODE_LIMITS.audioBytes)throw new Error('Choose WAV, MP3, M4A, AAC, Ogg, FLAC or WebM audio up to 32 MiB. Browser codec support varies.');
 const ext=file.name.split('.').at(-1)!.toLowerCase(),mime:Record<string,string>={wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',flac:'audio/flac',webm:'audio/webm'};
 const asset=makeAsset('audio',file.name,bytesDataUrl(new Uint8Array(await file.arrayBuffer()),mime[ext]));const decoded=await decodeAudioAssets([asset],signal,session);return {asset,seconds:Math.min(300,decoded.get(asset.id)!.samples.length/decoded.get(asset.id)!.sampleRate)};
}
export async function episodeAudioWindow(doc:Doc,sceneId:string|undefined,offset:number,seconds:number,session:AudioSession,signal?:AbortSignal):Promise<PCM|null>{
 const e=currentEpisode(doc),row=sceneId?episodeLayout(e).find(r=>r.scene.id===sceneId):null;if(sceneId&&!row)throw new Error('Scene not found.');
 const base=row?row.from/e.fps:0,length=(row?row.scene.frames:episodeLength(e))/e.fps,from=base+Math.max(0,offset),duration=Math.min(seconds,length-Math.max(0,offset));if(duration<=0)return null;
 const clips=e.audio.filter(c=>!c.muted&&c.gain>0&&clipStart(e,c)<from+duration&&clipStart(e,c)+c.duration>from);if(!clips.length)return null;
 const samples=new Float32Array(Math.ceil(duration*24000));for(const c of clips){const asset=doc.assets[c.asset];if(!asset||asset.type!=='audio')throw new Error('A soundtrack source is missing.');const pcm=await session.load(asset,signal),start=clipStart(e,c)-from,trim=Math.max(0,-start);const part=mixPCM([{pcm,start:Math.max(0,start),offset:c.offset+trim,duration:c.duration-trim,gain:c.gain}],duration,24000,signal,false);for(let i=0;i<samples.length;i++)samples[i]+=part.samples[i];await breath();}
 checkAbort(signal);for(let i=0;i<samples.length;i++)samples[i]=Math.max(-1,Math.min(1,samples[i]));return {samples,sampleRate:24000};
}
export async function episodeAudio(doc:Doc,sceneId?:string,signal?:AbortSignal):Promise<PCM|null>{
 const e=currentEpisode(doc),scene=sceneId?e.scenes.find(s=>s.id===sceneId):null;if(sceneId&&!scene)throw new Error('Scene not found.');const seconds=(scene?scene.frames:episodeLength(e))/e.fps,session=new AudioSession(),samples=new Float32Array(Math.ceil(seconds*24000));let audible=false;
 try{for(let from=0;from<seconds;from+=8){checkAbort(signal);const part=await episodeAudioWindow(doc,sceneId,from,Math.min(8,seconds-from),session,signal);if(part){audible=true;samples.set(part.samples,Math.round(from*24000));}await breath();}return audible?{samples,sampleRate:24000}:null;}finally{session.dispose();}
}

export function audioBuffer(pcm:PCM,ctx?:BaseAudioContext):AudioBuffer {const b=ctx?ctx.createBuffer(1,pcm.samples.length,pcm.sampleRate):new AudioBuffer({numberOfChannels:1,length:pcm.samples.length,sampleRate:pcm.sampleRate});b.copyToChannel(new Float32Array(pcm.samples),0);return b;}
export function wavBytes(pcm:PCM):Uint8Array{const bytes=new Uint8Array(44+pcm.samples.length*2),v=new DataView(bytes.buffer),text=(at:number,s:string)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,pcm.sampleRate,true);v.setUint32(28,pcm.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,bytes.length-44,true);for(let i=0;i<pcm.samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,pcm.samples[i]))*32767),true);return bytes;}
