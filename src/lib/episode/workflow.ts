import type {Doc} from '$lib/core/types';
import {newId} from '$lib/core/ids';
import {eachItem} from '$lib/core/library';
import {editor,makeDoc} from '$lib/editor/editor';
import {cloneCharacterLayers,characterLayers} from '$lib/rig/character';
import {directorDepthLayers} from '$lib/director/camera';
import {checkpointCommitted} from '$lib/io/autosave';
import {currentDirector,type DirectorRequest} from '$lib/director/workflow';
import {frame} from '$lib/stores/app';
import {pause} from '$lib/anim/playback';
import {contentOf,currentEpisode,sanitizeEpisode,sceneDoc,EPISODE_LIMITS,type Episode,type LibraryEntry,type EpisodeScene} from './model';

function copy<T>(v:T):T{return JSON.parse(JSON.stringify(v));}
export function editEpisode(label:string,edit:(e:Episode,d:Doc)=>void,request?:DirectorRequest){
 if(editor.editStack.length||request&&!currentDirector(request))throw new Error('The project changed or a symbol is open. Close symbol editing and retry.');
 pause();editor.commit(label,d=>{d.episode=copy(currentEpisode(d));edit(d.episode,d);d.episode=sanitizeEpisode(copy(currentEpisode(d)),d);});void checkpointCommitted();
}
export function initializeEpisode(){if(!editor.doc.episode)editEpisode('Create episode',()=>{});}
export function switchScene(id:string){editEpisode('Switch editable scene',(e,d)=>{const s=e.scenes.find(s=>s.id===id);if(!s)throw new Error('Scene not found.');Object.assign(d,copy(s.content));if(!s.content.director)delete d.director;e.active=id;});frame.set(0);}
export function addScene(duplicate=false){let id='';editEpisode(duplicate?'Duplicate scene':'Add scene',(e,d)=>{
 if(e.scenes.length>=EPISODE_LIMITS.scenes)throw new Error('Episode supports up to 24 scenes.');
 const source=e.scenes.find(s=>s.id===e.active)!,doc=duplicate?sceneDoc(d,source):makeDoc(d.width,d.height,d.fps);id=newId();
 const s:EpisodeScene={id,name:duplicate?source.name+' copy':`Scene ${e.scenes.length+1}`,frames:duplicate?source.frames:e.fps*3,content:copy(contentOf(doc)),lips:duplicate?copy(source.lips).map(c=>({...c,id:newId()})):[]};
 const at=e.scenes.findIndex(s=>s.id===e.active)+1;e.scenes.splice(at,0,s);
 for(const c of [...e.audio])if(duplicate&&c.sceneId===source.id){const next=newId();e.audio.push({...c,id:next,sceneId:id});for(const cue of s.lips)if(cue.audio?.clipId===c.id)cue.audio.clipId=next;}
 if(e.audio.length>EPISODE_LIMITS.clips)throw new Error('Too many audio clips to duplicate this scene.');
 Object.assign(d,copy(s.content));if(!s.content.director)delete d.director;e.active=id;
 });frame.set(0);return id;}
export function moveScene(id:string,delta:-1|1){editEpisode('Reorder scene',e=>{const at=e.scenes.findIndex(s=>s.id===id),to=at+delta;if(at<0||to<0||to>=e.scenes.length)return;[e.scenes[at],e.scenes[to]]=[e.scenes[to],e.scenes[at]];});}
export function deleteScene(id:string){editEpisode('Delete scene',(e,d)=>{
 if(e.scenes.length===1)throw new Error('Keep at least one scene.');const index=e.scenes.findIndex(s=>s.id===id);if(index<0)return;
 e.scenes.splice(index,1);e.audio=e.audio.filter(c=>c.sceneId!==id);
 if(e.active===id){const next=e.scenes[Math.min(index,e.scenes.length-1)];Object.assign(d,copy(next.content));if(!next.content.director)delete d.director;e.active=next.id;}
 });frame.set(0);}
function renew(content:LibraryEntry['content']):LibraryEntry['content']{
 const value=copy(content),ids=new Map(Object.keys(value.symbols).map(id=>[id,newId()]));
 value.layers=cloneCharacterLayers(value.layers,'').layers;
 const fix=(layers:Doc['layers'])=>{for(const layer of layers)if(layer.character?.profileId)layer.character.profileId=ids.get(layer.character.profileId)??layer.character.profileId;eachItem(layers,i=>{if(i.type==='instance')i.symbol=ids.get(i.symbol)??i.symbol;});};fix(value.layers);
 value.symbols=Object.fromEntries(Object.values(value.symbols).map(s=>{const id=ids.get(s.id)!;const layers=cloneCharacterLayers(s.layers,s.character?.rigLayer??'');fix(layers.layers);return [id,{...s,id,layers:layers.layers,...(s.character?{character:{...s.character,rigLayer:layers.rigId}}:{})}];}));
 delete value.director;return value;
}
export function saveReusable(kind:LibraryEntry['kind'],name:string,rigId?:string){editEpisode('Save reusable '+kind,(e,d)=>{
 if(e.library.length>=EPISODE_LIMITS.library)throw new Error('Library supports up to 32 reusable entries.');
 const layers=kind==='character'?characterLayers(d,rigId??''):kind==='background'?directorDepthLayers(d):d.layers;
 if(!layers.length)throw new Error('No artwork is available for this reusable asset.');
 e.library.push({id:newId(),kind,name:name.trim().slice(0,80)||kind,content:copy({...contentOf(d),layers,director:undefined})});
 });}
export function insertReusable(id:string){editEpisode('Insert reusable asset',(e,d)=>{const entry=e.library.find(a=>a.id===id);if(!entry)throw new Error('Reusable asset not found.');const copy=renew(entry.content);if(copy.width!==d.width||copy.height!==d.height||copy.fps!==d.fps)throw new Error('Use matching scene size and FPS to preserve original geometry and timing.');if(entry.kind==='background')d.layers.unshift(...copy.layers);else d.layers.push(...copy.layers);Object.assign(d.symbols,copy.symbols);});}
export function replaceWithEpisode(doc:Doc,request:DirectorRequest){if(!currentDirector(request))throw new Error('Newer edits were retained. Retry after saving them.');editEpisode('Load isolated episode demo',(_e,d)=>{Object.assign(d,copy(doc));},request);frame.set(0);}
