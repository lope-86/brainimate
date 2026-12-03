import type {Doc} from '$lib/core/types';
import {makeAsset,pruneAssets} from '$lib/core/assets';
import {newId} from '$lib/core/ids';
import {bytesDataUrl} from '$lib/io/project';
import {checkAbort} from '$lib/io/render';
import {createEpisodeDemo} from './demo';
import {AudioSession} from './audio';
import {mouthTargets} from './model';
import {analyseDialogue} from './lipsync';
export async function createReliabilityDemo(signal:AbortSignal,progress?:(done:number,total:number,label:string)=>void):Promise<Doc>{
 const doc=await createEpisodeDemo(signal,progress),e=doc.episode!,session=new AudioSession();doc.name='Moonlit Exchange · synchronized dialogue';e.audio=e.audio.filter(c=>c.kind!=='dialogue');for(const s of e.scenes)s.lips=[];for(const c of e.audio)if(c.kind==='music')c.gain=.25;
 const lines=[{file:'aki-opening',scene:0,mouth:0,start:.5,text:'Ready, Ren?'},{file:'ren-action',scene:1,mouth:1,start:.5,text:'Your move.'},{file:'aki-closing',scene:2,mouth:0,start:1,text:'Again. Follow my lead.'},{file:'ren-closing',scene:2,mouth:1,start:5,text:'All right.'}];
 try{for(let i=0;i<lines.length;i++){checkAbort(signal);const line=lines[i];progress?.(i,lines.length,'Preparing local example dialogue and automatic mouth timing');const response=await fetch(`/examples/reliability/dialogue-${line.file}.wav`,{signal});if(!response.ok)throw new Error('Example dialogue could not load. Your open project is retained.');const asset=makeAsset('audio',line.text,bytesDataUrl(new Uint8Array(await response.arrayBuffer()),'audio/wav'));doc.assets[asset.id]=asset;const pcm=await session.load(asset,signal),clip={id:newId(),name:line.text,asset:asset.id,kind:'dialogue' as const,sceneId:e.scenes[line.scene].id,start:line.start,offset:0,duration:pcm.samples.length/pcm.sampleRate,gain:1,muted:false};e.audio.push(clip);const scene=e.scenes[line.scene],target=mouthTargets(scene.content)[line.mouth]?.id;if(!target)throw new Error('Example mouth artwork is missing.');const result=await analyseDialogue(pcm,e,scene,clip,{target,sensitivity:1.2,minimumFrames:2},signal);scene.lips.push(...result.cues);}
  progress?.(lines.length,lines.length,'18-second dialogue/action/camera example ready');return pruneAssets(doc);
 }finally{session.dispose();}
}
