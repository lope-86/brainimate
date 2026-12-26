// Episode metadata wraps native scenes; no parallel animation engine.
import type {Doc, Item, Layer} from '$lib/core/types';
import {validateCelRecord} from '$lib/drawing/record';
import {newId} from '$lib/core/ids';
import {migrateDoc} from '$lib/core/migrate';
import {eachItem} from '$lib/core/library';
import {layersLength} from '$lib/render/frame';
import {sanitizeDirectorTrack} from '$lib/director/camera';

export type SceneContent=Pick<Doc,'width'|'height'|'fps'|'bg'|'layers'|'symbols'|'swatches'|'guides'|'director'>;
export interface LipCue {id:string;target:string;from:number;to:number;shape:'closed'|'open'|'wide';audio?:{clipId:string;sourceFrom:number;sourceTo:number}}
export interface EpisodeScene {id:string;name:string;frames:number;content:SceneContent;lips:LipCue[]}
export interface LibraryEntry {id:string;name:string;kind:'character'|'background'|'animation';content:SceneContent}
export interface AudioClip {id:string;name:string;asset:string;kind:'dialogue'|'music'|'sfx';sceneId:string|null;start:number;offset:number;duration:number;gain:number;muted:boolean}
export interface Episode {version:1;active:string;fps:12|24|30;scenes:EpisodeScene[];library:LibraryEntry[];audio:AudioClip[]}
export const EPISODE_LIMITS={scenes:24,library:32,clips:64,cues:512,seconds:300,audioBytes:32*1024*1024,decodedSamples:8_000_000};
export function contentOf(doc:Doc):SceneContent {
 const {width,height,fps,bg,layers,symbols,swatches,guides,director}=doc;
 return {width,height,fps,bg,layers,symbols,swatches,guides,...(director?{director}:{})};
}
export function sceneDoc(doc:Doc,scene:EpisodeScene):Doc{return {version:1,name:scene.name,...scene.content,assets:doc.assets};}
export function makeEpisode(doc:Doc):Episode {
 const id=newId(),fps=([12,24,30].includes(doc.fps)?doc.fps:24) as Episode['fps'];
 return {version:1,active:id,fps,scenes:[{id,name:doc.name,frames:Math.max(1,Math.round(layersLength(doc.layers)*fps/doc.fps)),content:contentOf(doc),lips:[]}],library:[],audio:[]};
}
// The root is authoritative while a native scene is edited. Every consumer uses this view.
export function currentEpisode(doc:Doc):Episode {
 const e=doc.episode??makeEpisode(doc);
 return {...e,scenes:e.scenes.map(s=>s.id===e.active?{...s,content:contentOf(doc)}:s)};
}
export function episodeLayout(e:Episode){let from=0;return e.scenes.map(scene=>{const item={scene,from,to:from+scene.frames-1};from+=scene.frames;return item;});}
export function episodeLength(e:Episode){return e.scenes.reduce((n,s)=>n+s.frames,0);}
export function locateEpisodeFrame(e:Episode,tick:number){const rows=episodeLayout(e),end=episodeLength(e)-1,t=Math.max(0,Math.min(end,Math.floor(tick)));const row=rows.find(r=>r.from<=t&&r.to>=t)!;return {...row,frame:Math.min(layersLength(row.scene.content.layers)-1,Math.floor((t-row.from)*row.scene.content.fps/e.fps+1e-8))};}
export function clipStart(e:Episode,c:AudioClip):number {const row=c.sceneId?episodeLayout(e).find(r=>r.scene.id===c.sceneId):null;return c.start+(row?row.from/e.fps:0);}

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
function finite(v:unknown,lo:number,hi:number){return typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;}
function validContent(v:unknown,root:Doc):SceneContent {
 if(!object(v)||!finite(v.width,1,16384)||!finite(v.height,1,16384)||!finite(v.fps,1,120)||!Array.isArray(v.layers)||!v.layers.length||v.layers.length>256||!object(v.symbols)||Object.keys(v.symbols).length>256)throw new Error('Invalid or oversized episode scene. The original file has not been changed.');
 let keys=0,items=0;
 const check=(layers:unknown)=>{if(!Array.isArray(layers)||layers.length>256)throw new Error('Invalid scene layers.');for(const l of layers){if(!object(l)||!Array.isArray(l.keyframes)||!finite(l.length,1,36000)||!Array.isArray(l.bones)||l.bones.length>256)throw new Error('Invalid scene timing or skeleton.');for(const k of l.keyframes){if(!object(k)||!Array.isArray(k.items)||++keys>20000)throw new Error('Invalid scene keyframes.');const walk=(list:unknown[],depth=0)=>{if(depth>16)throw new Error('Scene groups are too deep.');for(const item of list){if(!object(item)||++items>100000||!['path','group','image','text','instance'].includes(String(item.type)))throw new Error('Invalid or oversized scene artwork.');if(item.type==='group'){if(!Array.isArray(item.children))throw new Error('Invalid scene group.');walk(item.children,depth+1);}}};walk(k.items);}}};
 check(v.layers);for(const s of Object.values(v.symbols)){if(!object(s))throw new Error('Invalid scene symbol.');check(s.layers);}
 const d=migrateDoc({...root,...v,director:v.director,episode:undefined,automation:undefined} as Doc),director=d.director?sanitizeDirectorTrack(d.director,d):undefined;
 for(const layers of [d.layers,...Object.values(d.symbols).map(s=>s.layers)])for(const l of layers)for(const k of l.keyframes)if(k.drawing)validateCelRecord(k.drawing);
 return {...contentOf(d),director};
}
// Reject broken episode metadata rather than quietly dropping stored scenes/audio.
export function sanitizeEpisode(value:unknown,doc:Doc):Episode {
 if(!object(value)||value.version!==1||![12,24,30].includes(Number(value.fps))||!Array.isArray(value.scenes)||!value.scenes.length||value.scenes.length>EPISODE_LIMITS.scenes||!Array.isArray(value.library)||value.library.length>EPISODE_LIMITS.library||!Array.isArray(value.audio)||value.audio.length>EPISODE_LIMITS.clips)throw new Error('Unsupported or oversized episode. Keep the original file.');
 const e=value as unknown as Episode,ids=new Set<string>();
 const id=(v:unknown)=>{if(typeof v!=='string'||!v||v.length>128||ids.has(v))throw new Error('Episode IDs must be unique.');ids.add(v);return v;};
 const name=(v:unknown)=>typeof v==='string'?v.slice(0,120):'Untitled';
 const scenes=e.scenes.map(raw=>{
  if(!object(raw)||!Number.isInteger(raw.frames)||!finite(raw.frames,1,EPISODE_LIMITS.seconds*e.fps)||!Array.isArray(raw.lips)||raw.lips.length>EPISODE_LIMITS.cues)throw new Error('Invalid scene duration or lip-sync cues.');
  const content=validContent(raw.content,doc),targets=new Set<string>();eachItem(content.layers,i=>targets.add(i.id));
  const lips=raw.lips.map(c=>{if(!object(c)||typeof c.target!=='string'||!Number.isInteger(c.from)||!Number.isInteger(c.to)||!finite(c.from,0,36000)||!finite(c.to,c.from,36000)||!['closed','open','wide'].includes(String(c.shape)))throw new Error('Invalid lip-sync timing or mouth target.');if(c.audio&&(!object(c.audio)||typeof c.audio.clipId!=='string'||!finite(c.audio.sourceFrom,0,300)||!finite(c.audio.sourceTo,c.audio.sourceFrom,300)))throw new Error('Invalid linked dialogue timing.');return {...c,id:id(c.id)} as LipCue;});
  return {id:id(raw.id),name:name(raw.name),frames:raw.frames,content,lips} as EpisodeScene;
 });
 if(!scenes.some(s=>s.id===e.active)||episodeLength({...e,scenes})/e.fps>EPISODE_LIMITS.seconds)throw new Error('Episode active scene or total duration is invalid.');
 const library=e.library.map(raw=>{if(!object(raw)||!['character','background','animation'].includes(String(raw.kind)))throw new Error('Invalid reusable asset.');return {id:id(raw.id),name:name(raw.name),kind:raw.kind,content:validContent(raw.content,doc)} as LibraryEntry;});
 const audio=e.audio.map(c=>{if(!object(c)||!['dialogue','music','sfx'].includes(String(c.kind))||typeof c.asset!=='string'||doc.assets[c.asset]?.type!=='audio'||c.sceneId!==null&&!scenes.some(s=>s.id===c.sceneId)||!finite(c.start,0,EPISODE_LIMITS.seconds)||!finite(c.offset,0,EPISODE_LIMITS.seconds)||!finite(c.duration,.001,EPISODE_LIMITS.seconds)||!finite(c.gain,0,2)||typeof c.muted!=='boolean')throw new Error('Invalid or missing episode audio.');return {...c,id:id(c.id),name:name(c.name)} as AudioClip;});
 return {version:1,active:e.active,fps:e.fps,scenes,library,audio};
}

export function mouthTargets(content:SceneContent):{id:string;name:string}[]{const out:{id:string;name:string}[]=[];eachItem(content.layers,i=>{if(i.type==='instance'||i.type==='path'&&/mouth/i.test(i.name))out.push({id:i.id,name:i.name});});return out;}
export function lipSceneDoc(doc:Doc,cues:LipCue[],frame:number):Doc {
 const active=new Map(cues.filter(c=>c.from<=frame&&c.to>=frame).map(c=>[c.target,c]));if(!active.size)return doc;
 const change=(item:Item):Item=>{
  if(item.type==='group'){const children=item.children.map(change);return children.some((v,i)=>v!==item.children[i])?{...item,children}:item;}
  const cue=active.get(item.id);if(!cue||cue.shape==='closed')return item;
  if(item.type==='instance')return {...item,mode:'single',first:cue.shape==='open'?1:2};
  if(item.type!=='path'||item.path.anchors.length<2)return item;
  const xs=item.path.anchors.map(a=>a.x),ys=item.path.anchors.map(a=>a.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,w=Math.max(.2,Math.max(...xs)-Math.min(...xs)),h=w*(cue.shape==='open'?.48:.20);
  const anchors=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return {x:cx+Math.cos(a)*w*.5,y:cy+Math.sin(a)*h*.5,ix:0,iy:0,ox:0,oy:0,kind:'smooth' as const};});
  return {...item,path:{closed:true,anchors},subpaths:[],style:{...item.style,fill:{type:'solid',color:'#6e374a',alpha:1}}};
 };
 const layers:Layer[]=doc.layers.map(l=>({...l,keyframes:l.keyframes.map(k=>({...k,items:k.items.map(change)}))}));return {...doc,layers};
}
