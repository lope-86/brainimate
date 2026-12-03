import type {Doc} from '$lib/core/types';
import {currentEpisode,clipStart,episodeLayout,type SceneContent,type AudioClip,type LipCue} from '$lib/episode/model';
import type {Cast,DialogueBinding} from './model';
export interface Source {id:string;name:string;content:SceneContent;audio:AudioClip[];lips:LipCue[]}
export interface Catalog {sources:Source[];music:AudioClip[];dialogue:DialogueBinding[];cast:Cast[]}
export function catalogOf(doc:Doc):Catalog{
 const e=currentEpisode(doc),saved=doc.automation;
 const sources:Source[]=saved?saved.sources.flatMap(s=>{const entry=e.library.find(l=>l.id===s.library);return entry?[{...s,content:entry.content}]:[];}):episodeLayout(e).map(row=>({id:row.scene.id,name:row.scene.name,content:row.scene.content,lips:row.scene.lips,audio:e.audio.filter(c=>c.sceneId===row.scene.id).map(c=>({...c,start:clipStart(e,c)-row.from/e.fps}))}));
 const cast=saved?saved.plan.cast:sources.flatMap(s=>s.content.layers.filter(l=>l.type==='rig'&&l.character).map((l,i)=>({source:s.id,rig:l.id,name:l.name.split('·')[0].trim()||`Actor ${i+1}`})));
 return {sources:sources.slice(0,8),music:saved?.music??e.audio.filter(c=>c.sceneId===null&&c.kind==='music'),dialogue:saved?.dialogue??[],cast};
}
