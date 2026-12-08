import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, WebMOutputFormat, canEncodeAudio } from 'mediabunny';
import { canEncodeVideo } from 'mediabunny';
import {encodingStep,boundedCleanup,keepExportAwake} from './export-lifecycle';
import type { Doc } from '$lib/core/types';
import { abortError, breath, checkAbort, frameCanvas, prepareExport, scaledSize } from './render';
import type { ExportRange, Progress, FrameCanvas } from './render';
import type {VideoDestination} from './video-target';
export interface AudioFeed {numberOfChannels:number;sampleRate:number;chunks():AsyncIterable<AudioBuffer>}
export async function audioCodecFor(format:VideoFormat,channels:number,rate:number){
 const config={numberOfChannels:channels,sampleRate:rate};
 if(format==='webm'){if(await canEncodeAudio('opus',config))return 'opus' as const;}
 else{if(await canEncodeAudio('aac',config))return 'aac' as const;if(await canEncodeAudio('pcm-s16',config))return 'pcm-s16' as const;}
 throw new Error(`${format.toUpperCase()} audio encoding is unavailable in this browser. Try the other format or download the WAV soundtrack; audio was not silently omitted.`);
}

export type VideoFormat = 'webm' | 'mp4';

export interface VideoOptions {
  format: VideoFormat;
  range: ExportRange;
  scale: number;
  // 0 to 1, the slider maps it to a bitrate
  quality: number;
  // webm only, vp9 keeps the alpha
  transparent: boolean;
}

// bits per pixel and frame from 0.02 to 0.2, a flat drawing needs far less than film
export function videoBitrate(width: number, height: number, fps: number, quality: number): number {
  const q = Math.max(0, Math.min(1, quality));
  const bpp = 0.02 + q * 0.18;
  return Math.round(Math.max(200_000, Math.min(40_000_000, width * height * fps * bpp)));
}

const CODECS = { webm: 'vp9', mp4: 'avc' } as const;

// mp4 needs an h.264 encoder, not every browser has one
export async function canExport(format: VideoFormat, width: number, height: number): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined') return false;
  try {
    return await canEncodeVideo(CODECS[format], { width, height });
  } catch {
    return false;
  }
}

export async function exportVideo(doc: Doc, o: VideoOptions, signal?: AbortSignal, progress?: Progress): Promise<Blob> {
  await prepareExport(doc);
  const { width, height } = scaledSize(doc, o.scale, true);
  const alpha = o.format === 'webm' && o.transparent;
  const out = frameCanvas(doc, width, height, alpha);
  return exportRenderedVideo(out,doc.fps,o.range.to-o.range.from+1,o,undefined,signal,progress,o.range.from);
}

// Existing encoder loop, shared by single-scene and episode output.
export async function exportRenderedVideo(out:FrameCanvas,fps:number,count:number,o:VideoOptions,audio?:AudioBuffer|AudioFeed,signal?:AbortSignal,progress?:Progress,from=0,destination?:VideoDestination):Promise<Blob>{
  checkAbort(signal);
  const wait=<T>(work:Promise<T>,label='Video encoding')=>encodingStep(work,signal,label);
  const {width,height}=out,alpha=o.format==='webm'&&o.transparent;
  const audioCodec=audio?await wait(audioCodecFor(o.format,audio.numberOfChannels,audio.sampleRate)):null;
  const target = destination?.target??new BufferTarget();
  const format = o.format === 'mp4' ? new Mp4OutputFormat({ fastStart: destination?'fragmented':'in-memory' }) : new WebMOutputFormat();
  const output = new Output({ format, target });
  const source = new CanvasSource(out.canvas, {
    codec: CODECS[o.format],
    quality: new Quality({ bitrate: videoBitrate(width, height, fps, o.quality) }),
    alpha: alpha ? 'keep' : 'discard',
    latencyMode: 'quality'
  });
  output.addVideoTrack(source, { frameRate: fps });
  const sound=audioCodec?new AudioBufferSource({codec:audioCodec,...(audioCodec==='pcm-s16'?{}:{bitrate:96000})}):null;
  if(sound)output.addAudioTrack(sound);
  const releaseScreen=keepExportAwake(signal);
  try {
    await wait(output.start(),'Starting export');
    let audioError:unknown;
    const audioTask=sound&&audio?(async()=>{if('chunks' in audio){for await(const chunk of audio.chunks()){checkAbort(signal);await wait(sound.add(chunk),'Audio encoding');}}else await wait(sound.add(audio),'Audio encoding');sound.close();})().catch(e=>{audioError=e;}):Promise.resolve();
    for (let i = 0; i < count; i++) {
      checkAbort(signal);
      if(audioError)throw audioError;
      if(out.prepare)await wait(out.prepare(from+i),'Loading scene');
      out.draw(from + i);
      await wait(source.add(i / fps, 1 / fps));
      progress?.(.99 * (i + 1) / count);
      if (i % 2 === 1) await breath();
    }
    source.close();
    await wait(audioTask,'Finishing audio');if(audioError)throw audioError;checkAbort(signal);
    await wait(output.finalize(),'Finalizing video');
    progress?.(1);
  } catch (e) {
    await boundedCleanup(()=>output.cancel());
    if(destination)await boundedCleanup(()=>destination.abort());
    throw signal?.aborted ? abortError() : e;
  }finally{releaseScreen();}
  if(destination)return destination.finish(format.mimeType);
  if (!('buffer' in target)||!target.buffer) throw new Error('The video came out empty');
  return new Blob([target.buffer as ArrayBuffer], { type: format.mimeType });
}
