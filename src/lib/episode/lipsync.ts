// Local acoustic mouth activity; no transcription, model or external service.
import {newId} from '$lib/core/ids';
import type {PCM} from './audio';
import {checkAbort,breath} from '$lib/io/render';
import {clipStart,episodeLayout,type AudioClip,type Episode,type EpisodeScene,type LipCue} from './model';
export interface LipAnalysis {cues:LipCue[];warnings:string[];seconds:number;activeFrames:number}
export interface LipOptions {sensitivity:number;minimumFrames:number;target:string}
export async function analyseDialogue(pcm:PCM,e:Episode,scene:EpisodeScene,clip:AudioClip,o:LipOptions,signal:AbortSignal):Promise<LipAnalysis>{
 if(clip.kind!=='dialogue'||!o.target||!Number.isFinite(o.sensitivity)||o.sensitivity<.5||o.sensitivity>3||!Number.isInteger(o.minimumFrames)||o.minimumFrames<1||o.minimumFrames>12)throw new Error('Choose dialogue, a mouth target, sensitivity 0.5–3 and minimum hold 1–12 frames.');
 const fps=scene.content.fps,sceneStart=episodeLayout(e).find(r=>r.scene.id===scene.id)!.from/e.fps,sceneEnd=sceneStart+scene.frames/e.fps,start=clipStart(e,clip),from=Math.max(clip.offset,clip.offset+sceneStart-start),to=Math.min(pcm.samples.length/pcm.sampleRate,clip.offset+clip.duration,clip.offset+sceneEnd-start);
 if(to<=from)throw new Error('This dialogue does not overlap the active scene.');
 const first=Math.floor(from*fps),last=Math.ceil(to*fps),energy:number[]=[],crossings:number[]=[];let clipped=0;
 for(let frame=first;frame<last;frame++){checkAbort(signal);let sum=0,count=0,z=0,previous=0;for(let i=Math.max(0,Math.floor(frame/fps*pcm.sampleRate));i<Math.min(pcm.samples.length,Math.ceil((frame+1)/fps*pcm.sampleRate));i++){const v=pcm.samples[i];sum+=v*v;count++;if(v*previous<0)z++;if(Math.abs(v)>.995)clipped++;previous=v;}energy.push(Math.sqrt(sum/Math.max(1,count)));crossings.push(z/Math.max(1,count));if(frame%32===0)await breath();}
 const sorted=[...energy].sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.2)]??0,peak=sorted[Math.floor(sorted.length*.95)]??0,threshold=Math.max(.008,Math.min(peak*.45,floor*2.2+.006)/o.sensitivity),warnings:string[]=[];
 if(peak<.012)warnings.push('Dialogue is very quiet; inspect the result and adjust sensitivity.');if(floor>peak*.55&&peak>.02)warnings.push('Background noise or continuous sound may open the mouth. Review the cues manually.');if(clipped>pcm.sampleRate*.01)warnings.push('Dialogue is clipped; automatic mouth activity may be inaccurate.');
 const active=energy.map((v,i)=>v>=threshold||i>0&&energy[i-1]>=threshold&&v>=threshold*.6);
 // Fill one-frame gaps and reject one-frame transients at the chosen native rate.
 for(let i=1;i<active.length-1;i++)if(!active[i]&&active[i-1]&&active[i+1])active[i]=true;
 const cues:LipCue[]=[];let at=0,activeFrames=0;
 while(at<active.length){if(!active[at]){at++;continue;}const a=at;while(at<active.length&&active[at])at++;if(at-a<o.minimumFrames)continue;activeFrames+=at-a;const sourceFrom=Math.max(from,(first+a)/fps),sourceTo=Math.min(to,(first+at)/fps),shape=crossings.slice(a,at).reduce((n,v)=>n+v,0)/(at-a)>.12?'wide':'open';
  const localFrom=Math.max(0,Math.round((start-sceneStart+sourceFrom-clip.offset)*fps)),localTo=Math.max(localFrom,Math.ceil((start-sceneStart+sourceTo-clip.offset)*fps)-1);
  cues.push({id:newId(),target:o.target,from:localFrom,to:localTo,shape,audio:{clipId:clip.id,sourceFrom,sourceTo}});
 }
 if(cues.length>512)throw new Error('More than 512 cues were detected. Use a shorter dialogue clip.');if(!cues.length)warnings.push('No sustained speech activity detected. Silence, music and flat images cannot produce verified speech shapes.');
 return {cues,warnings,seconds:to-from,activeFrames};
}
// Bind generated cues to source audio time, so start/trim/scene-order edits remain synchronized.
export function effectiveLipCues(e:Episode,scene:EpisodeScene):LipCue[]{
 const start=episodeLayout(e).find(r=>r.scene.id===scene.id)!.from/e.fps,fps=scene.content.fps;
 return scene.lips.flatMap(c=>{if(!c.audio)return [c];const clip=e.audio.find(a=>a.id===c.audio!.clipId);if(!clip||clip.muted||clip.gain<=0)return [];const from=Math.max(c.audio.sourceFrom,clip.offset),to=Math.min(c.audio.sourceTo,clip.offset+clip.duration);if(to<=from)return [];const a=Math.round((clipStart(e,clip)-start+from-clip.offset)*fps),b=Math.ceil((clipStart(e,clip)-start+to-clip.offset)*fps)-1;if(b<0||a>=scene.frames/e.fps*fps)return [];return [{...c,from:Math.max(0,a),to:Math.max(0,b)}];});
}
