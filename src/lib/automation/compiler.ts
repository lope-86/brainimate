import type {Doc} from '$lib/core/types';
import {newId} from '$lib/core/ids';
import {pruneAssets} from '$lib/core/assets';
import {layersLength,poseAt} from '$lib/render/frame';
import {characterLayers} from '$lib/rig/character';
import {generateProTake,DEFAULT_PRO_OPTIONS} from '$lib/pro/motion';
import {sanitizeDirectorTrack,type DirectorTrack,type CameraKey} from '$lib/director/camera';
import {contentOf,sanitizeEpisode,mouthTargets,type EpisodeScene,type AudioClip,type LibraryEntry} from '$lib/episode/model';
import {AudioSession} from '$lib/episode/audio';
import {analyseDialogue} from '$lib/episode/lipsync';
import {checkAbort,breath} from '$lib/io/render';
import {validatePlan,validateRecord,type Plan,type Recipe,type DialogueBinding,type AutomationRecord} from './model';
import type {Catalog} from './catalog';
const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export interface CompileResult {doc:Doc;warnings:string[];seconds:number;scenes:number;spokenLines:number}
function hold(doc:Doc,seconds:number){for(const l of doc.layers){l.keyframes=[{...l.keyframes[0],frame:0,pose:poseAt(l,0),tween:null}];l.length=Math.max(1,Math.round(seconds*doc.fps));}}
function camera(doc:Doc,s:Recipe,rig:string|undefined){
 if(s.camera==='source')return;const end=layersLength(doc.layers)-1,half=Math.max(1,Math.floor(end/2)),scale={wide:1.04,medium:1.22,close:1.55,track:1.2}[s.camera],w=doc.width,h=doc.height;
 const key=(frame:number,zoom:number,x=w/2):CameraKey=>({frame,x,y:h*.55,zoom,roll:0,ease:'smooth'});
 const first={id:newId(),name:`${s.name} · ${s.camera}`,from:0,to:half,transition:'cut' as const,transitionFrames:0,followRigId:s.camera==='track'?rig??null:null,keys:[key(0,scale),key(half,scale+.04,w*.51)]};
 const track:DirectorTrack={shots:[first,{...first,id:newId(),name:s.name+' · continuation',from:half+1,to:end,transition:s.transition,transitionFrames:s.transition==='cut'?0:Math.min(8,end-half),keys:[key(half+1,scale+.08,w*.51),key(end,scale+.02)]}],parallax:doc.director?.parallax??{},impacts:doc.director?.impacts??[]};doc.director=sanitizeDirectorTrack(track,doc);
}
export async function compilePlan(sourceDoc:Doc,catalog:Catalog,input:Plan,bindings:DialogueBinding[],signal:AbortSignal,progress:(done:number,total:number,label:string)=>void=()=>{},shared?:AudioSession):Promise<CompileResult>{
 const p=validatePlan(input),session=shared??new AudioSession(),warnings=new Set<string>(),scenes:EpisodeScene[]=[],audio:AudioClip[]=[],used=new Set(p.scenes.map(s=>s.source)),recordBindings:DialogueBinding[]=[],map:{recipe:string;scene:string}[]=[];let spokenLines=0;
 if(used.size>8)throw Error('Use at most eight source templates.');for(const id of used)if(!catalog.sources.some(s=>s.id===id))throw Error(`Source ${id} is unavailable. Choose an existing native scene.`);
 const rawBytes=Object.values(sourceDoc.assets).filter(a=>a.type==='audio').reduce((n,a)=>n+a.data.length*.75,0);if(rawBytes>32*1024*1024)throw Error('Source audio exceeds 32 MiB. Keep the original and use shorter sources.');
 try{for(let i=0;i<p.scenes.length;i++){
  checkAbort(signal);const recipe=p.scenes[i],source=catalog.sources.find(s=>s.id===recipe.source)!,doc:Doc={version:1,name:recipe.name,...copy(source.content),assets:sourceDoc.assets};progress(i,p.scenes.length,'Planning '+recipe.name);
  const assigned=(name:string)=>{const cast=p.cast.find(c=>c.source===source.id&&c.name.toLowerCase()===name.toLowerCase());if(!cast||!source.content.layers.some(l=>l.type==='rig'&&l.id===cast.rig&&l.character))throw Error(`Map character "${name}" to a rig in ${source.name}.`);return cast.rig;};
  const scheduled:{line:Recipe['lines'][number];binding:DialogueBinding;start:number;seconds:number}[]=[];let cursor=.5,seconds=recipe.seconds;
  for(const line of recipe.lines){assigned(line.speaker);const binding=bindings.find(b=>b.line===line.id);if(!binding){warnings.add(`No recorded audio for ${line.speaker}: ${line.text}. Text is retained; no speech was generated.`);continue;}if(binding.text!==line.text)throw Error('Dialogue text changed after audio binding. Review and bind that line again.');const asset=sourceDoc.assets[binding.asset];if(asset?.type!=='audio')throw Error('A bound dialogue source is missing.');const pcm=await session.load(asset,signal),duration=pcm.samples.length/pcm.sampleRate,start=line.at??cursor;if(start<cursor-.3-1e-9&&scheduled.length)throw Error('Explicit dialogue timings overlap. Correct the line start.');scheduled.push({line,binding,start,seconds:duration});cursor=start+duration+.3;seconds=Math.max(seconds,cursor+.1);recordBindings.push({...binding,seconds:duration});}
  if(seconds>recipe.seconds&&!p.fitDialogue)throw Error(`${recipe.name}: dialogue exceeds scene duration. Enable fit dialogue or extend the scene.`);if(seconds>30||['walk','run','jump'].includes(recipe.motion)&&(Math.min(seconds,recipe.motionSeconds??seconds)<1||Math.min(seconds,recipe.motionSeconds??seconds)>10))throw Error('Scene or generated-motion duration exceeds the local 30s /Pro 1–10s budget.');recipe.seconds=Math.ceil(seconds*p.fps)/p.fps;
  const actor=recipe.actor?assigned(recipe.actor):undefined,rigMap=new Map<string,string>();
  if(recipe.motion!=='source')hold(doc,recipe.seconds);
  if(['walk','run','jump'].includes(recipe.motion)){if(!actor)throw Error('Choose the named actor for new procedural motion.');const owned=new Set(characterLayers(doc,actor).map(l=>l.id)),take=await generateProTake(doc,{...DEFAULT_PRO_OPTIONS,kind:recipe.motion as 'walk'|'run'|'jump',duration:Math.min(recipe.seconds,recipe.motionSeconds??recipe.seconds),background:false},signal,(_d,_t,label)=>progress(i,p.scenes.length,recipe.name+' · '+label),actor);const at=doc.layers.findIndex(l=>owned.has(l.id));doc.layers=doc.layers.filter(l=>!owned.has(l.id));for(const layer of take.layers)layer.length=Math.round(recipe.seconds*doc.fps);doc.layers.splice(at,0,...take.layers);rigMap.set(actor,take.rigIds[0]);for(const warning of take.report.warnings)warnings.add(warning);if(take.report.maximumIKError>10)warnings.add(`${recipe.name}: inspect reach/contact error ${take.report.maximumIKError.toFixed(1)}px.`);}
  camera(doc,recipe,actor?rigMap.get(actor)??actor:undefined);const s:EpisodeScene={id:newId(),name:recipe.name,frames:Math.round(recipe.seconds*p.fps),content:contentOf(doc),lips:[]};scenes.push(s);map.push({recipe:recipe.id,scene:s.id});
  if(recipe.motion==='source')for(const clip of source.audio.filter(c=>c.kind==='sfx')){if(clip.start<recipe.seconds)audio.push({...clip,id:newId(),sceneId:s.id,duration:Math.min(clip.duration,recipe.seconds-clip.start)});}
  for(const entry of scheduled){checkAbort(signal);const id=assigned(entry.line.speaker),targetRig=rigMap.get(id)??id,target=mouthTargets({...s.content,layers:characterLayers(doc,targetRig)}).find(t=>/mouth/i.test(t.name))?.id,clip:AudioClip={id:newId(),name:entry.line.speaker+': '+entry.line.text,kind:'dialogue',asset:entry.binding.asset,sceneId:s.id,start:entry.start,offset:0,duration:entry.seconds,gain:1,muted:false};audio.push(clip);spokenLines++;
   if(target){const pcm=await session.load(sourceDoc.assets[clip.asset],signal),e={version:1 as const,active:s.id,fps:p.fps,scenes,library:[],audio};const analysed=await analyseDialogue(pcm,e,s,clip,{target,sensitivity:1.2,minimumFrames:2},signal);s.lips.push(...analysed.cues);for(const warning of analysed.warnings)warnings.add(warning);}else warnings.add(`${entry.line.speaker}: no editable Mouth target; add mouth timing manually.`);
  }await breath();
 }
 checkAbort(signal);const seconds=scenes.reduce((n,s)=>n+s.frames,0)/p.fps;if(seconds>300)throw Error('Fitted dialogue exceeds the five-minute production budget.');for(const c of catalog.music)if(c.start<seconds)audio.unshift({...c,id:newId(),sceneId:null,duration:Math.min(c.duration,seconds-c.start)});if(audio.length>64)throw Error('Assembled soundtrack exceeds 64 clips.');
 const previousSources=new Set(sourceDoc.automation?.sources.map(s=>s.library)??[]),library:LibraryEntry[]=(sourceDoc.episode?.library??[]).filter(l=>!previousSources.has(l.id)).map(copy),saved:AutomationRecord['sources']=[];
 for(const source of catalog.sources.filter(s=>used.has(s.id))){const id=newId();library.push({id,name:'Automation source · '+source.name,kind:'animation',content:copy(source.content)});saved.push({id:source.id,name:source.name,library:id,audio:copy(source.audio),lips:copy(source.lips)});}if(library.length>32)throw Error('Source preservation exceeds the 32-entry project library budget.');
 const out:Doc={version:1,name:p.title,...copy(scenes[0].content),assets:{...sourceDoc.assets},episode:{version:1,active:scenes[0].id,fps:p.fps,scenes,library,audio},automation:{version:1,plan:p,sources:saved,music:copy(catalog.music),dialogue:recordBindings,generated:map}};out.episode=sanitizeEpisode(out.episode,out);validateRecord(out.automation,out);progress(p.scenes.length,p.scenes.length,'Editable episode ready for review');return{doc:pruneAssets(out),warnings:[...warnings],seconds,scenes:scenes.length,spokenLines};
 }finally{if(!shared)session.dispose();}
}
